// ============================================================
//  FACTORY GAME — procedural pixel-art sprite generator
//  Generates all game sprites as PNG data-URIs -> build/assets.js
//  Run: node tools/gen-assets.mjs
// ============================================================
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------------- PNG encoder ----------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// ---------------- RNG / noise ----------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = (h ^ (h >>> 13)) | 0; h = Math.imul(h, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 3) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { sum += amp * vnoise(x * f, y * f, s + i * 77); amp *= 0.5; f *= 2; }
  return sum;
}

// ---------------- color helpers ----------------
function hex(s) {
  const v = parseInt(s.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255];
}
function withA(c, a) { return [c[0], c[1], c[2], a]; }
function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t | 0, a[1] + (b[1] - a[1]) * t | 0, a[2] + (b[2] - a[2]) * t | 0, a[3] + (b[3] - a[3]) * t | 0];
}
function mul(c, f) {
  return [Math.min(255, c[0] * f | 0), Math.min(255, c[1] * f | 0), Math.min(255, c[2] * f | 0), c[3]];
}
function jitter(c, r, amt) {
  const d = (r() - 0.5) * 2 * amt;
  return [clamp255(c[0] + d), clamp255(c[1] + d), clamp255(c[2] + d), c[3]];
}
function clamp255(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }

// ---------------- image surface ----------------
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4); }
  px(x, y, c) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.d, a = c[3] / 255;
    if (a >= 0.999) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    if (a <= 0.001) return;
    const oa = d[i + 3] / 255, na = a + oa * (1 - a);
    if (na <= 0) return;
    d[i] = (c[0] * a + d[i] * oa * (1 - a)) / na;
    d[i + 1] = (c[1] * a + d[i + 1] * oa * (1 - a)) / na;
    d[i + 2] = (c[2] * a + d[i + 2] * oa * (1 - a)) / na;
    d[i + 3] = na * 255;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0];
    const i = (y * this.w + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  }
  rect(x0, y0, w, h, cf) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++)
      this.px(x, y, typeof cf === 'function' ? cf(x, y) : cf);
  }
  rrect(x0, y0, w, h, r, cf) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const dx = x < x0 + r ? x0 + r - x : x > x0 + w - 1 - r ? x - (x0 + w - 1 - r) : 0;
      const dy = y < y0 + r ? y0 + r - y : y > y0 + h - 1 - r ? y - (y0 + h - 1 - r) : 0;
      if (dx * dx + dy * dy > r * r) continue;
      this.px(x, y, typeof cf === 'function' ? cf(x, y) : cf);
    }
  }
  circle(cx, cy, r, cf) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      this.px(x, y, typeof cf === 'function' ? cf(x, y, Math.sqrt(dx * dx + dy * dy) / r) : cf);
    }
  }
  ellipse(cx, cy, rx, ry, cf) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      const q = dx * dx + dy * dy;
      if (q > 1) continue;
      this.px(x, y, typeof cf === 'function' ? cf(x, y, Math.sqrt(q)) : cf);
    }
  }
  line(x0, y0, x1, y1, c, w = 1) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.max(1, Math.hypot(dx, dy));
    for (let t = 0; t <= len; t += 0.5) {
      const x = x0 + dx * t / len, y = y0 + dy * t / len;
      if (w <= 1) this.px(x, y, c);
      else this.circle(x, y, w / 2, c);
    }
  }
  // darken opaque pixels that touch transparency -> pixel-art outline
  outline(dark = 0.45, alphaMin = 40) {
    const src = new Uint8Array(this.d);
    const at = (x, y) => (x < 0 || y < 0 || x >= this.w || y >= this.h) ? 0 : src[(y * this.w + x) * 4 + 3];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = (y * this.w + x) * 4;
      if (src[i + 3] < alphaMin) continue;
      if (at(x - 1, y) < alphaMin || at(x + 1, y) < alphaMin || at(x, y - 1) < alphaMin || at(x, y + 1) < alphaMin) {
        this.d[i] *= dark; this.d[i + 1] *= dark; this.d[i + 2] *= dark;
      }
    }
  }
  // subtle per-pixel grain over opaque pixels
  grain(r, amt) {
    for (let i = 0; i < this.d.length; i += 4) {
      if (this.d[i + 3] < 10) continue;
      const dl = (r() - 0.5) * 2 * amt;
      this.d[i] = clamp255(this.d[i] + dl);
      this.d[i + 1] = clamp255(this.d[i + 1] + dl);
      this.d[i + 2] = clamp255(this.d[i + 2] + dl);
    }
  }
  // vertical top-light shading across opaque bounding box
  topLight(strength = 0.22) {
    let y0 = this.h, y1 = 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (this.d[(y * this.w + x) * 4 + 3] > 10) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (y1 <= y0) return;
    for (let y = y0; y <= y1; y++) {
      const f = 1 + strength - (y - y0) / (y1 - y0) * strength * 2;
      for (let x = 0; x < this.w; x++) {
        const i = (y * this.w + x) * 4;
        if (this.d[i + 3] < 10) continue;
        this.d[i] = clamp255(this.d[i] * f);
        this.d[i + 1] = clamp255(this.d[i + 1] * f);
        this.d[i + 2] = clamp255(this.d[i + 2] * f);
      }
    }
  }
  blit(src, ox, oy) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y);
      if (c[3] > 0) this.px(ox + x, oy + y, c);
    }
  }
  rotated(quarterTurns) {
    const q = ((quarterTurns % 4) + 4) % 4;
    if (q === 0) { const n = new Img(this.w, this.h); n.d.set(this.d); return n; }
    const n = (q === 2) ? new Img(this.w, this.h) : new Img(this.h, this.w);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.get(x, y);
      if (q === 1) n.px(this.h - 1 - y, x, c);
      else if (q === 2) n.px(this.w - 1 - x, this.h - 1 - y, c);
      else n.px(y, this.w - 1 - x, c);
    }
    return n;
  }
}

// ---------------- palette ----------------
const P = {
  grass1: hex('#4d7a34'), grass2: hex('#5d8f3f'), grass3: hex('#6ba14a'), grassD: hex('#3c6128'),
  dirt1: hex('#8a6a45'), dirt2: hex('#9a7a52'), dirtD: hex('#6d5236'),
  sand1: hex('#d8c082'), sand2: hex('#c9b071'), sandD: hex('#ac935c'),
  water1: hex('#2a5f8a'), water2: hex('#357099'), water3: hex('#4a86ad'), waterD: hex('#1e4a70'),
  ironOre: hex('#7a95a8'), ironOreD: hex('#556d7e'), ironOreL: hex('#a8c2d4'),
  copOre: hex('#c5763d'), copOreD: hex('#8f5228'), copOreL: hex('#e89b5f'),
  coal: hex('#33343c'), coalD: hex('#1f2026'), coalL: hex('#565a68'),
  stone: hex('#9a917f'), stoneD: hex('#6f695b'), stoneL: hex('#c0b7a2'),
  steel1: hex('#8e959e'), steel2: hex('#aab2bc'), steel3: hex('#6b727b'), steelD: hex('#494e56'),
  yellow: hex('#e8b93c'), yellowD: hex('#b3872a'),
  copper: hex('#d47f45'), copperL: hex('#eda368'),
  ironPl: hex('#b9c4cf'), ironPlD: hex('#8593a2'),
  circuit: hex('#3f9946'), circuitD: hex('#2b6e31'),
  red: hex('#c8452f'), redD: hex('#8f2f20'),
  wood1: hex('#8a5f34'), wood2: hex('#a5793f'), leaf1: hex('#2e5c2a'), leaf2: hex('#3f7a35'), leaf3: hex('#528f42'),
  biter1: hex('#8a4a3a'), biter2: hex('#a55b45'), biterL: hex('#c47a58'),
  nest1: hex('#7a5568'), nest2: hex('#94687e'), nestL: hex('#b58a9c'),
  skin: hex('#e0b088'), suit: hex('#d8722a'), suitD: hex('#a3541e'),
  dark: hex('#22242a'),
};

// ---------------- sprite registry ----------------
const sprites = {};
let seedCounter = 1;
function make(name, w, h, painter) {
  const img = new Img(w, h);
  const r = mulberry32(0xC0FFEE ^ (seedCounter++) * 2654435761);
  painter(img, r);
  sprites[name] = img;
  return img;
}

// ============================================================
//  TERRAIN TILES  (64x64, fully opaque, heavy texture)
// ============================================================
const T = 64;

// seamless (tileable) noise: 4-corner blend so tile edges match up.
// All variants of one terrain type share the same base seed, so any two
// adjacent tiles continue each other's pattern without visible seams.
function seamless(x, y, W, fn) {
  const u = x / W, v = y / W;
  return fn(x, y) * (1 - u) * (1 - v) + fn(x - W, y) * u * (1 - v)
    + fn(x, y - W) * (1 - u) * v + fn(x - W, y - W) * u * v;
}

function grassTile(v) {
  make(`t_grass_${v}`, T, T, (g, r) => {
    const s = 100;
    g.rect(0, 0, T, T, (x, y) => {
      const n = seamless(x, y, T, (a, b) => fbm(a / 11, b / 11, s, 3));
      let c = n < 0.42 ? P.grassD : n < 0.55 ? P.grass1 : n < 0.68 ? P.grass2 : P.grass3;
      return jitter(c, r, 9);
    });
    // blades / speckles
    const nBlades = 26 + (v % 3) * 8;
    for (let i = 0; i < nBlades; i++) {
      const x = (r() * T) | 0, y = (r() * T) | 0;
      const c = r() < 0.5 ? mul(P.grass3, 1.15) : P.grassD;
      g.px(x, y, c); if (r() < 0.6) g.px(x, y - 1, c);
    }
    if (v >= 6) { // flower variants
      for (let i = 0; i < 4; i++) {
        const x = 6 + r() * (T - 12), y = 6 + r() * (T - 12);
        const fc = r() < 0.5 ? hex('#e8d84a') : hex('#d86a6a');
        g.px(x, y, fc); g.px(x + 1, y, fc); g.px(x, y + 1, fc); g.px(x + 1, y + 1, mul(fc, 0.8));
      }
    }
  });
}
for (let v = 0; v < 8; v++) grassTile(v);

function dirtTile(v) {
  make(`t_dirt_${v}`, T, T, (g, r) => {
    const s = 300;
    g.rect(0, 0, T, T, (x, y) => {
      const n = seamless(x, y, T, (a, b) => fbm(a / 9, b / 9, s, 3));
      let c = n < 0.45 ? P.dirtD : n < 0.62 ? P.dirt1 : P.dirt2;
      return jitter(c, r, 10);
    });
    for (let i = 0; i < 14; i++) {
      const x = r() * T, y = r() * T;
      g.circle(x, y, 1 + r(), jitter(r() < 0.5 ? P.dirtD : mul(P.dirt2, 1.1), r, 8));
    }
  });
}
for (let v = 0; v < 4; v++) dirtTile(v);

function sandTile(v) {
  make(`t_sand_${v}`, T, T, (g, r) => {
    const s = 500;
    g.rect(0, 0, T, T, (x, y) => {
      const n = seamless(x, y, T, (a, b) => fbm(a / 10 + Math.sin(b / 9) * 0.6, b / 13, s, 2));
      let c = n < 0.45 ? P.sandD : n < 0.62 ? P.sand2 : P.sand1;
      return jitter(c, r, 7);
    });
    for (let i = 0; i < 20; i++) g.px(r() * T, r() * T, jitter(P.sandD, r, 12));
  });
}
for (let v = 0; v < 4; v++) sandTile(v);

function waterTile(v) {
  make(`t_water_${v}`, T, T, (g, r) => {
    const s = 700;
    g.rect(0, 0, T, T, (x, y) => {
      const n = seamless(x, y, T, (a, b) => fbm(a / 14, b / 14, s, 3));
      let c = n < 0.42 ? P.waterD : n < 0.58 ? P.water1 : n < 0.72 ? P.water2 : P.water3;
      return jitter(c, r, 5);
    });
    // wave glints, drift by variant
    for (let i = 0; i < 9; i++) {
      const x = ((i * 29 + v * 16) % T), y = ((i * 47 + v * 9) % T);
      const len = 4 + (i % 4) * 2;
      g.line(x, y, x + len, y, withA(P.water3, 150));
      g.line(x + 1, y + 1, x + len - 1, y + 1, withA(P.waterD, 90));
    }
  });
}
for (let v = 0; v < 4; v++) waterTile(v);

// ore overlays (transparent bg, cluster of chunks)
function oreTile(name, cBase, cDark, cLight, density) {
  make(name, T, T, (g, r) => {
    const n = 7 + density * 5;
    for (let i = 0; i < n; i++) {
      const cx = 6 + r() * (T - 12), cy = 6 + r() * (T - 12);
      const rad = 3.2 + r() * (3 + density);
      g.circle(cx, cy, rad, (x, y, d) => {
        const lit = (cx - x) * 0.5 + (cy - y) * 0.9;
        let c = d > 0.75 ? cDark : lit > 1.2 ? cLight : cBase;
        return jitter(c, r, 14);
      });
      // facet lines
      g.line(cx - rad * 0.5, cy, cx + rad * 0.3, cy - rad * 0.4, withA(cLight, 160));
      g.px(cx, cy + rad * 0.5, cDark);
    }
    g.outline(0.5);
  });
}
for (let v = 0; v < 4; v++) {
  oreTile(`ore_iron_${v}`, P.ironOre, P.ironOreD, P.ironOreL, v);
  oreTile(`ore_copper_${v}`, P.copOre, P.copOreD, P.copOreL, v);
  oreTile(`ore_coal_${v}`, P.coal, P.coalD, P.coalL, v);
  oreTile(`ore_stone_${v}`, P.stone, P.stoneD, P.stoneL, v);
}

// ============================================================
//  DECOR: trees & rocks
// ============================================================
function tree(v) {
  make(`tree_${v}`, 64, 96, (g, r) => {
    const cx = 32;
    // trunk
    g.rect(cx - 4, 58, 8, 32, (x, y) => jitter(x < cx ? P.wood1 : P.wood2, r, 10));
    g.rect(cx - 6, 84, 4, 6, jitter(P.wood1, r, 8));
    g.rect(cx + 2, 86, 5, 4, jitter(P.wood1, r, 8));
    // canopy: layered blobs
    const layers = 4 + (v % 2);
    for (let L = layers; L >= 0; L--) {
      const ly = 20 + L * 9 + (v % 3) * 2;
      const lr = 10 + L * 4 + (v % 4);
      const col = L > 2 ? P.leaf1 : L > 1 ? P.leaf2 : P.leaf3;
      for (let b = 0; b < 5; b++) {
        const bx = cx + (r() - 0.5) * lr * 1.6;
        const by = ly + (r() - 0.5) * 6;
        g.circle(bx, by, lr * (0.45 + r() * 0.3), (x, y, d) =>
          jitter(d < 0.5 ? mul(col, 1.12) : col, r, 12));
      }
    }
    // highlights
    for (let i = 0; i < 24; i++) {
      const x = cx + (r() - 0.5) * 40, y = 14 + r() * 44;
      if (g.get(x | 0, y | 0)[3] > 100) g.px(x, y, jitter(mul(P.leaf3, 1.25), r, 10));
    }
    g.outline(0.45);
    g.grain(r, 5);
  });
}
for (let v = 0; v < 6; v++) tree(v);

function rock(v) {
  make(`rock_${v}`, 64, 64, (g, r) => {
    const cx = 32, cy = 38;
    const chunks = 3 + (v % 3);
    for (let i = 0; i < chunks; i++) {
      const bx = cx + (r() - 0.5) * 26, by = cy + (r() - 0.5) * 14;
      const rad = 8 + r() * 9;
      g.ellipse(bx, by, rad, rad * 0.72, (x, y, d) => {
        const lit = (by - y) / rad;
        let c = d > 0.8 ? P.stoneD : lit > 0.25 ? P.stoneL : P.stone;
        return jitter(c, r, 13);
      });
    }
    // cracks
    for (let i = 0; i < 4; i++) {
      const x = cx + (r() - 0.5) * 28, y = cy + (r() - 0.5) * 14;
      g.line(x, y, x + (r() - 0.5) * 12, y + r() * 8, withA(P.stoneD, 200));
    }
    g.outline(0.45);
  });
}
for (let v = 0; v < 4; v++) rock(v);

// ============================================================
//  BELTS  (dir 0=N 1=E 2=S 3=W, 8 frames) — draw N, rotate
// ============================================================
function beltNorth(frame) {
  const g = new Img(T, T);
  const r = mulberry32(0xBE17 + frame);
  // dark base
  g.rect(0, 0, T, T, (x, y) => jitter(hex('#3a3d44'), r, 6));
  // side rails
  g.rect(0, 0, 7, T, (x, y) => jitter(x < 3 ? P.steelD : P.steel3, r, 8));
  g.rect(T - 7, 0, 7, T, (x, y) => jitter(x >= T - 3 ? P.steelD : P.steel3, r, 8));
  // rail bolts
  for (let y = 4; y < T; y += 12) {
    g.px(3, y, P.steel2); g.px(T - 4, y, P.steel2);
  }
  // moving tread: chevrons pointing up (movement -y), shift by frame
  const off = (frame / 8) * 16;
  for (let yy = -16; yy < T + 16; yy += 16) {
    const y0 = yy + off;
    for (let x = 8; x < T - 8; x++) {
      const t = Math.abs(x - T / 2) / (T / 2 - 8); // 0 center 1 edge
      const cy = y0 + t * 7;
      for (let dy = 0; dy < 3; dy++) g.px(x, cy + dy, jitter(hex('#575b64'), r, 6));
      g.px(x, cy - 1, withA(hex('#23252a'), 190));
    }
  }
  // yellow arrows
  for (let yy = -16; yy < T + 16; yy += 32) {
    const y0 = yy + off + 8;
    for (let d = 0; d < 6; d++) {
      for (let x = T / 2 - 1 - d; x <= T / 2 + d; x++) {
        g.px(x, y0 + d, withA(P.yellow, 210));
      }
    }
    g.px(T / 2 - 1, y0 - 1, P.yellow); g.px(T / 2, y0 - 1, P.yellow);
  }
  g.grain(r, 4);
  return g;
}
for (let f = 0; f < 8; f++) {
  const north = beltNorth(f);
  sprites[`belt_0_${f}`] = north;
  sprites[`belt_1_${f}`] = north.rotated(1);
  sprites[`belt_2_${f}`] = north.rotated(2);
  sprites[`belt_3_${f}`] = north.rotated(3);
}

// ============================================================
//  BURNER MINING DRILL (2x2 = 128px, 4 dirs x 4 frames)
// ============================================================
function drillNorth(frame) {
  const S = 128;
  const g = new Img(S, S);
  const r = mulberry32(0xD811 + frame * 7);
  // chassis
  g.rrect(8, 12, S - 16, S - 20, 10, (x, y) => {
    const n = fbm(x / 16, y / 16, 42, 2);
    return jitter(n < 0.5 ? P.steel3 : P.steel1, r, 8);
  });
  // top plate
  g.rrect(14, 18, S - 28, 34, 6, (x, y) => jitter(P.steel2, r, 7));
  // rivets
  for (const [x, y] of [[16, 20], [S - 18, 20], [16, S - 14], [S - 18, S - 14]])
    g.circle(x, y, 2.4, P.steelD);
  // burner window (fire box) bottom
  g.rrect(48, S - 34, 32, 20, 4, P.dark);
  g.rect(52, S - 30, 24, 12, (x, y) => {
    const h = fbm(x / 5 + frame, y / 4, 9, 2);
    return jitter(h > 0.5 ? hex('#e88a2a') : hex('#b34a1a'), r, 20);
  });
  // rotating drill head (center)
  const cx = S / 2, cy = 62, rad = 26;
  g.circle(cx, cy, rad + 4, (x, y, d) => jitter(d > 0.85 ? P.steelD : P.steel3, r, 8));
  const ang = frame * Math.PI / 8;
  g.circle(cx, cy, rad, (x, y, d) => {
    const a = Math.atan2(y - cy, x - cx) + ang;
    const spoke = Math.abs(((a * 3 / Math.PI % 1) + 1) % 1 - 0.5);
    let c = spoke < 0.16 ? P.steelD : d < 0.35 ? P.steel2 : P.steel1;
    return jitter(c, r, 10);
  });
  g.circle(cx, cy, 6, (x, y, d) => jitter(d < 0.6 ? P.yellow : P.yellowD, r, 8));
  // output chute pointing N (up)
  g.rect(cx - 10, 0, 20, 18, (x, y) => jitter(P.yellowD, r, 8));
  g.rect(cx - 7, 2, 14, 12, (x, y) => jitter(P.yellow, r, 10));
  for (let d = 0; d < 5; d++) for (let x = cx - 1 - d; x <= cx + d; x++) g.px(x, 4 + d, P.dark);
  // hazard stripes bottom edge
  for (let x = 12; x < S - 12; x++) {
    const on = ((x / 6) | 0) % 2 === 0;
    g.px(x, S - 8, on ? P.yellow : P.dark);
    g.px(x, S - 7, on ? P.yellowD : P.dark);
  }
  g.topLight(0.14);
  g.outline(0.5);
  g.grain(r, 4);
  return g;
}
for (let f = 0; f < 4; f++) {
  const north = drillNorth(f);
  sprites[`drill_0_${f}`] = north;
  sprites[`drill_1_${f}`] = north.rotated(1);
  sprites[`drill_2_${f}`] = north.rotated(2);
  sprites[`drill_3_${f}`] = north.rotated(3);
}

// ============================================================
//  STONE FURNACE (2x2 = 128px, off + 4 fire frames)
// ============================================================
function furnace(frameOn) {
  const S = 128;
  const name = frameOn < 0 ? 'furnace_off' : `furnace_on_${frameOn}`;
  make(name, S, S, (g, r) => {
    // stone body: dome-ish
    g.rrect(14, 22, S - 28, S - 30, 16, (x, y) => {
      const n = fbm(x / 10, y / 10, 77, 3);
      let c = n < 0.4 ? P.stoneD : n < 0.65 ? P.stone : P.stoneL;
      return jitter(c, r, 12);
    });
    g.ellipse(S / 2, 30, 44, 18, (x, y, d) => {
      const n = fbm(x / 10, y / 10, 78, 2);
      return jitter(d > 0.85 ? P.stoneD : n < 0.5 ? P.stone : P.stoneL, r, 12);
    });
    // brick seams
    for (let row = 0; row < 6; row++) {
      const y = 34 + row * 14;
      g.line(20, y, S - 20, y, withA(P.stoneD, 160));
      for (let k = 0; k < 5; k++) {
        const x = 22 + ((k * 22 + row * 11) % (S - 44));
        g.line(x, y, x, y + 14, withA(P.stoneD, 130));
      }
    }
    // chimney hole + smoke shading
    g.ellipse(S / 2, 26, 12, 6, P.dark);
    // mouth
    g.rrect(S / 2 - 20, S - 48, 40, 34, 8, P.dark);
    if (frameOn >= 0) {
      const ph = frameOn;
      g.rrect(S / 2 - 16, S - 44, 32, 26, 6, (x, y) => {
        const h = fbm(x / 6 + ph * 1.7, y / 5 - ph, 5, 2);
        let c = h > 0.62 ? hex('#ffd23e') : h > 0.45 ? hex('#f08a1e') : hex('#a83a12');
        return jitter(c, r, 18);
      });
      // glow spill
      g.ellipse(S / 2, S - 26, 26, 8, withA(hex('#f08a1e'), 60));
    } else {
      g.rrect(S / 2 - 16, S - 44, 32, 26, 6, (x, y) => jitter(hex('#141518'), r, 6));
    }
    // metal mouth frame
    for (let t = 0; t < 3; t++) {
      g.line(S / 2 - 20, S - 48 + t, S / 2 + 20, S - 48 + t, P.steelD);
    }
    g.topLight(0.16);
    g.outline(0.5);
  });
}
furnace(-1);
for (let f = 0; f < 4; f++) furnace(f);

// ============================================================
//  ASSEMBLER (2x2 = 128px, 4 frames rotating gear)
// ============================================================
function assembler(frame) {
  const S = 128;
  make(`asm_${frame}`, S, S, (g, r) => {
    g.rrect(6, 10, S - 12, S - 16, 12, (x, y) => {
      const n = fbm(x / 18, y / 18, 91, 2);
      return jitter(n < 0.5 ? hex('#5d7f9a') : hex('#6f93b0'), r, 8);
    });
    g.rrect(12, 16, S - 24, S - 28, 9, (x, y) => jitter(hex('#7fa3bf'), r, 7));
    // corner vents
    for (const [vx, vy] of [[18, 20], [S - 40, 20], [18, S - 36], [S - 40, S - 36]]) {
      g.rrect(vx, vy, 22, 14, 3, P.steelD);
      for (let i = 0; i < 3; i++) g.line(vx + 3, vy + 3 + i * 4, vx + 19, vy + 3 + i * 4, P.steel1);
    }
    // center window with rotating gear
    const cx = S / 2, cy = S / 2 + 2;
    g.circle(cx, cy, 26, P.dark);
    g.circle(cx, cy, 24, (x, y, d) => jitter(hex('#2c3138'), r, 5));
    const ang = frame * Math.PI / 8;
    // gear
    const teeth = 8;
    g.circle(cx, cy, 15, (x, y) => {
      const a = Math.atan2(y - cy, x - cx) + ang;
      const d = Math.hypot(x - cx, y - cy);
      const tooth = Math.abs((((a * teeth / (2 * Math.PI)) % 1) + 1) % 1 - 0.5) < 0.28;
      if (d > 12 && !tooth) return [0, 0, 0, 0];
      return jitter(d < 5 ? P.steelD : P.yellow, r, 10);
    });
    g.circle(cx, cy, 3.5, P.dark);
    // hazard corner stripes
    for (let x = 10; x < 34; x++) {
      const on = ((x / 5) | 0) % 2 === 0;
      g.px(x, 12, on ? P.yellow : P.dark);
    }
    g.topLight(0.14);
    g.outline(0.5);
    g.grain(r, 4);
  });
}
for (let f = 0; f < 4; f++) assembler(f);

// ============================================================
//  LAB (2x2, 4 frames pulsing ring)
// ============================================================
function lab(frame) {
  const S = 128;
  make(`lab_${frame}`, S, S, (g, r) => {
    g.rrect(8, 12, S - 16, S - 18, 14, (x, y) => {
      const n = fbm(x / 16, y / 16, 131, 2);
      return jitter(n < 0.5 ? hex('#c9cdd4') : hex('#e2e6ec'), r, 7);
    });
    g.rrect(14, 18, S - 28, S - 30, 10, (x, y) => jitter(hex('#eef1f5'), r, 5));
    // dome
    const cx = S / 2, cy = S / 2;
    g.circle(cx, cy, 34, (x, y, d) => jitter(d > 0.85 ? hex('#8b93a0') : hex('#aeb7c4'), r, 7));
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(frame * Math.PI / 4));
    g.circle(cx, cy, 26, (x, y, d) => {
      const glow = Math.max(0, 1 - Math.abs(d - 0.72) * 6);
      const base = jitter(hex('#20242c'), r, 4);
      const ring = mix(base, hex('#4ad0e8'), Math.min(1, glow * pulse));
      return ring;
    });
    g.circle(cx, cy, 7, (x, y, d) => mix(hex('#4ad0e8'), hex('#c8f4fc'), (1 - d) * pulse));
    // flask decals
    for (const [fx, fy] of [[24, S - 34], [S - 34, S - 34]]) {
      g.rect(fx + 3, fy, 4, 5, hex('#8b93a0'));
      g.circle(fx + 5, fy + 10, 6, (x, y, d) => d > 0.8 ? hex('#8b93a0') : withA(hex('#e35555'), 220));
    }
    g.topLight(0.12);
    g.outline(0.5);
  });
}
for (let f = 0; f < 4; f++) lab(f);

// ============================================================
//  CHEST (1x1)
// ============================================================
make('chest', T, T, (g, r) => {
  g.rrect(8, 14, T - 16, T - 22, 5, (x, y) => {
    const n = fbm(x / 8, y / 8, 151, 2);
    return jitter(n < 0.5 ? P.wood1 : P.wood2, r, 10);
  });
  // planks
  for (let i = 1; i < 4; i++) g.line(8, 14 + i * 10, T - 9, 14 + i * 10, withA(hex('#5d3f22'), 170));
  // lid
  g.rrect(6, 10, T - 12, 12, 4, (x, y) => jitter(mul(P.wood2, 1.1), r, 9));
  // metal bands
  g.rect(14, 10, 4, T - 18, (x, y) => jitter(P.steel3, r, 8));
  g.rect(T - 18, 10, 4, T - 18, (x, y) => jitter(P.steel3, r, 8));
  // latch
  g.rect(T / 2 - 3, 18, 6, 8, P.yellowD);
  g.px(T / 2 - 1, 21, P.dark); g.px(T / 2, 21, P.dark);
  g.topLight(0.16);
  g.outline(0.5);
});

// ============================================================
//  INSERTER (base + hand, hand rotated in code)
// ============================================================
make('ins_base', T, T, (g, r) => {
  g.circle(T / 2, T / 2, 17, (x, y, d) => jitter(d > 0.8 ? P.steelD : hex('#6b5535'), r, 9));
  g.circle(T / 2, T / 2, 10, (x, y, d) => jitter(d > 0.7 ? P.yellowD : P.yellow, r, 8));
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    g.px(T / 2 + Math.cos(a) * 13, T / 2 + Math.sin(a) * 13, P.steelD);
  }
  g.outline(0.5);
});
make('ins_hand', T, T, (g, r) => {
  // arm pointing up from center pivot at (32, 44)
  const px0 = 32, py0 = 46;
  g.line(px0, py0, 32, 16, hex('#c8a24a'), 6);
  g.line(px0, py0, 32, 16, P.yellow, 3);
  // claw
  g.line(32, 16, 25, 8, P.steel2, 3);
  g.line(32, 16, 39, 8, P.steel2, 3);
  g.circle(32, 16, 3.4, P.steelD);
  g.circle(px0, py0, 4.5, (x, y, d) => d < 0.55 ? P.steelD : P.yellowD);
  g.outline(0.45);
});

// ============================================================
//  GUN TURRET (2x2 base + 16 gun rotations)
// ============================================================
make('turret_base', 128, 128, (g, r) => {
  const S = 128, cx = S / 2, cy = S / 2;
  g.rrect(16, 16, S - 32, S - 32, 12, (x, y) => {
    const n = fbm(x / 14, y / 14, 171, 2);
    return jitter(n < 0.5 ? P.steel3 : P.steel1, r, 8);
  });
  for (const [x, y] of [[24, 24], [S - 26, 24], [24, S - 26], [S - 26, S - 26]])
    g.circle(x, y, 3, P.steelD);
  g.circle(cx, cy, 30, (x, y, d) => jitter(d > 0.85 ? P.steelD : d > 0.6 ? P.steel3 : P.steel2, r, 8));
  // hazard ring
  g.circle(cx, cy, 33, (x, y, d) => {
    if (d < 0.9) return [0, 0, 0, 0];
    const a = Math.atan2(y - cy, x - cx);
    const on = ((a * 8 / Math.PI | 0) % 2 + 2) % 2 === 0;
    return on ? withA(P.yellow, 200) : withA(P.dark, 200);
  });
  g.topLight(0.12);
  g.outline(0.5);
});
function turretGun(rot16) {
  const S = 128;
  make(`turret_gun_${rot16}`, S, S, (g, r) => {
    const cx = S / 2, cy = S / 2;
    const ang = rot16 * Math.PI / 8; // 0 = up
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // sample in local space: x right, y up(forward)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      // world->local (forward = -y screen when ang=0)
      const lx = dx * ca + dy * sa;
      const ly = -(-dx * sa + dy * ca); // ly>0 = forward
      let c = null;
      // twin barrels
      const bx = Math.abs(Math.abs(lx) - 6);
      if (ly > 10 && ly < 46 && bx < 3.4) c = ly > 40 ? P.steelD : (Math.abs(lx) - 6 < -1.6 ? P.steel2 : P.steel3);
      // muzzle
      if (ly > 42 && ly < 48 && Math.abs(Math.abs(lx) - 6) < 4.4) c = P.steelD;
      // housing
      const hx = Math.abs(lx), hy = ly;
      if (hy > -18 && hy < 14 && hx < 15 - Math.max(0, -hy - 8) * 0.5) {
        c = hx < 4 ? P.steel2 : hy < -8 ? P.steel3 : P.steel1;
      }
      // rear vent
      if (hy > -17 && hy < -9 && hx < 9) c = ((hy | 0) % 3 === 0) ? P.steelD : P.steel3;
      if (c) g.px(x, y, jitter(c, r, 8));
    }
    g.outline(0.5);
  });
}
for (let i = 0; i < 16; i++) turretGun(i);

// ============================================================
//  WALL (16 bitmask connection variants) N=1 E=2 S=4 W=8
// ============================================================
function wall(mask) {
  make(`wall_${mask}`, T, T, (g, r) => {
    const brick = (x, y) => {
      const n = fbm(x / 7, y / 7, 191 + mask, 2);
      let c = n < 0.4 ? hex('#8f9aa4') : n < 0.7 ? hex('#aab5bf') : hex('#c5cfd8');
      // brick seams
      const row = (y / 8) | 0;
      const shift = row % 2 ? 6 : 0;
      if (y % 8 === 0 || (x + shift) % 13 === 0) c = hex('#6b757e');
      return jitter(c, r, 9);
    };
    const cw = 15; // half width of wall body
    // center post
    g.rrect(T / 2 - cw, T / 2 - cw, cw * 2, cw * 2, 4, brick);
    if (mask & 1) g.rect(T / 2 - cw + 2, 0, cw * 2 - 4, T / 2, brick);
    if (mask & 4) g.rect(T / 2 - cw + 2, T / 2, cw * 2 - 4, T / 2, brick);
    if (mask & 2) g.rect(T / 2, T / 2 - cw + 2, T / 2, cw * 2 - 4, brick);
    if (mask & 8) g.rect(0, T / 2 - cw + 2, T / 2, cw * 2 - 4, brick);
    // top highlight
    g.topLight(0.18);
    g.outline(0.5);
  });
}
for (let m = 0; m < 16; m++) wall(m);

// ============================================================
//  PLAYER (4 dirs x 4 walk frames) dir 0=S(front) 1=W 2=N 3=E
// ============================================================
function player(dir, frame) {
  make(`ply_${dir}_${frame}`, T, T, (g, r) => {
    const cx = 32;
    const bob = frame % 2 === 1 ? 1 : 0;
    const legPhase = frame < 2 ? frame : frame === 2 ? 1 : 0; // 0,1,1,0 -> use sin
    const swing = [0, 3, 0, -3][frame];
    const baseY = 20 + bob;
    // legs
    const legC = hex('#4a4f58');
    if (dir === 0 || dir === 2) {
      g.rect(cx - 7, 44 + bob, 6, 14 + (swing > 0 ? 2 : 0), legC);
      g.rect(cx + 1, 44 + bob, 6, 14 + (swing < 0 ? 2 : 0), legC);
      // boots
      g.rect(cx - 7, 55 + bob + (swing > 0 ? 2 : 0), 6, 4, P.dark);
      g.rect(cx + 1, 55 + bob + (swing < 0 ? 2 : 0), 6, 4, P.dark);
    } else {
      g.rect(cx - 5 + swing, 44 + bob, 5, 15, legC);
      g.rect(cx + 1 - swing, 44 + bob, 5, 15, legC);
      g.rect(cx - 5 + swing, 56 + bob, 6, 4, P.dark);
      g.rect(cx + 1 - swing, 56 + bob, 6, 4, P.dark);
    }
    // torso (orange suit)
    g.rrect(cx - 10, baseY + 10, 20, 18, 4, (x, y) => jitter(x < cx ? P.suit : mul(P.suit, 1.1), r, 8));
    // backpack straps / harness
    g.rect(cx - 9, baseY + 12, 3, 12, P.suitD);
    g.rect(cx + 6, baseY + 12, 3, 12, P.suitD);
    if (dir === 2) { // back: show backpack
      g.rrect(cx - 7, baseY + 11, 14, 13, 3, (x, y) => jitter(hex('#6f7680'), r, 8));
      g.rect(cx - 5, baseY + 13, 10, 3, P.dark);
    }
    // arms
    const armC = P.suit;
    if (dir === 0 || dir === 2) {
      g.rect(cx - 13, baseY + 12 + (swing > 0 ? 2 : 0), 4, 12, armC);
      g.rect(cx + 9, baseY + 12 + (swing < 0 ? 2 : 0), 4, 12, armC);
      g.rect(cx - 13, baseY + 22 + (swing > 0 ? 2 : 0), 4, 3, P.skin);
      g.rect(cx + 9, baseY + 22 + (swing < 0 ? 2 : 0), 4, 3, P.skin);
    } else {
      const fx = dir === 1 ? -1 : 1;
      g.rect(cx + fx * 6 - 2, baseY + 12 + swing, 4, 12, armC);
    }
    // head + helmet
    const hy = baseY;
    g.circle(cx, hy + 2, 8.5, (x, y, d) => jitter(P.skin, r, 6));
    // helmet (yellow hard hat)
    g.ellipse(cx, hy - 2, 10, 7, (x, y, d) => jitter(d > 0.8 ? P.yellowD : P.yellow, r, 7));
    g.rect(cx - 10, hy - 1, 20, 3, (x, y) => jitter(P.yellowD, r, 6));
    if (dir === 0) { // face front
      g.px(cx - 3, hy + 3, P.dark); g.px(cx + 3, hy + 3, P.dark);
      g.rect(cx - 2, hy + 6, 4, 1, hex('#a06a48'));
    } else if (dir === 1) { g.px(cx - 4, hy + 3, P.dark); }
    else if (dir === 3) { g.px(cx + 4, hy + 3, P.dark); }
    else { g.rect(cx - 6, hy + 1, 12, 6, (x, y) => jitter(P.yellowD, r, 5)); }
    g.outline(0.45);
  });
}
for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) player(d, f);

// ============================================================
//  BITER (4 dirs x 4 frames)
// ============================================================
function biter(dir, frame) {
  make(`biter_${dir}_${frame}`, T, T, (g, r) => {
    const cx = 32, cy = 34;
    const wig = Math.sin(frame * Math.PI / 2) * 3;
    // legs (6)
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 9;
      const lw = (i + frame) % 2 === 0 ? 4 : -4;
      let ax, ay, bx1, by1, cx2, cy2;
      if (dir === 0 || dir === 2) { // vertical facing: legs to sides
        g.line(cx - 10, cy + off, cx - 17, cy + off + lw, P.biter1, 2.5);
        g.line(cx + 10, cy + off, cx + 17, cy + off - lw, P.biter1, 2.5);
      } else {
        g.line(cx + off, cy - 8, cx + off + lw, cy - 15, P.biter1, 2.5);
        g.line(cx + off, cy + 8, cx + off - lw, cy + 15, P.biter1, 2.5);
      }
    }
    // abdomen + head along facing axis
    const fx = dir === 1 ? -1 : dir === 3 ? 1 : 0;
    const fy = dir === 0 ? 1 : dir === 2 ? -1 : 0; // dir0=S front(down)
    // abdomen (rear)
    g.ellipse(cx - fx * 8 + (fy ? 0 : 0), cy - fy * 8, 12, 10, (x, y, d) =>
      jitter(d > 0.75 ? mul(P.biter1, 0.8) : d > 0.4 ? P.biter1 : P.biter2, r, 10));
    // stripes on abdomen
    for (let i = 0; i < 3; i++) {
      const sx = cx - fx * (5 + i * 5), sy = cy - fy * (5 + i * 5);
      if (fy) g.line(sx - 7, sy, sx + 7, sy, withA(mul(P.biter1, 0.65), 200), 1.5);
      else g.line(sx, sy - 7, sx, sy + 7, withA(mul(P.biter1, 0.65), 200), 1.5);
    }
    // head (front)
    const hx = cx + fx * 9 + (fy ? wig : 0), hy = cy + fy * 9 + (fx ? wig : 0);
    g.ellipse(hx, hy, 9, 8, (x, y, d) => jitter(d > 0.7 ? P.biter1 : P.biterL, r, 10));
    // mandibles
    const mo = (frame % 2) * 2;
    if (fy === 1) { g.line(hx - 5, hy + 6, hx - 8 - mo, hy + 12, P.biter1, 2); g.line(hx + 5, hy + 6, hx + 8 + mo, hy + 12, P.biter1, 2); }
    else if (fy === -1) { g.line(hx - 5, hy - 6, hx - 8 - mo, hy - 12, P.biter1, 2); g.line(hx + 5, hy - 6, hx + 8 + mo, hy - 12, P.biter1, 2); }
    else if (fx === 1) { g.line(hx + 6, hy - 5, hx + 12, hy - 8 - mo, P.biter1, 2); g.line(hx + 6, hy + 5, hx + 12, hy + 8 + mo, P.biter1, 2); }
    else { g.line(hx - 6, hy - 5, hx - 12, hy - 8 - mo, P.biter1, 2); g.line(hx - 6, hy + 5, hx - 12, hy + 8 + mo, P.biter1, 2); }
    // eyes
    const ec = hex('#f2d34a');
    if (fy === 1) { g.px(hx - 3, hy + 2, ec); g.px(hx + 3, hy + 2, ec); }
    else if (fy === -1) { }
    else { g.px(hx + fx * 4, hy - 2, ec); g.px(hx + fx * 4, hy + 2, ec); }
    g.outline(0.45);
  });
}
for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) biter(d, f);

// ============================================================
//  BITER NEST (3 pulse frames, 2x2)
// ============================================================
function nest(frame) {
  const S = 128;
  make(`nest_${frame}`, S, S, (g, r) => {
    const cx = S / 2, cy = S / 2 + 6;
    const pulse = 1 + 0.04 * Math.sin(frame * Math.PI * 2 / 3);
    // mound
    g.ellipse(cx, cy, 46 * pulse, 36 * pulse, (x, y, d) => {
      const n = fbm(x / 12, y / 12, 401, 3);
      let c = d > 0.85 ? mul(P.nest1, 0.7) : n < 0.45 ? P.nest1 : n < 0.7 ? P.nest2 : P.nestL;
      return jitter(c, r, 12);
    });
    // pores / holes
    const holes = [[0, -10, 9], [-22, 4, 6], [20, 8, 7], [-6, 16, 5], [12, -16, 5]];
    for (const [ox, oy, rad] of holes) {
      g.ellipse(cx + ox, cy + oy, rad * pulse, rad * 0.75 * pulse, (x, y, d) =>
        d > 0.75 ? mul(P.nest1, 0.55) : jitter(hex('#2c1f28'), r, 8));
    }
    // organic ridges
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.3;
      g.line(cx + Math.cos(a) * 18, cy + Math.sin(a) * 14, cx + Math.cos(a) * 40, cy + Math.sin(a) * 31,
        withA(mul(P.nest1, 0.72), 150), 2);
    }
    // creep ring on ground
    g.ellipse(cx, cy + 12, 56, 30, (x, y, d) => d > 0.82 ? withA(hex('#5d4152'), 90) : [0, 0, 0, 0]);
    g.topLight(0.14);
    g.outline(0.45);
  });
}
for (let f = 0; f < 3; f++) nest(f);

// ============================================================
//  ITEM ICONS (40x40)
// ============================================================
const I = 40;
function icon(name, painter) { make(`i_${name}`, I, I, painter); }

icon('wood', (g, r) => {
  g.rrect(6, 14, 28, 12, 5, (x, y) => jitter(y < 20 ? P.wood2 : P.wood1, r, 9));
  g.ellipse(33, 20, 4, 6, (x, y, d) => jitter(d > 0.7 ? P.wood1 : hex('#d8b57a'), r, 8));
  g.ellipse(33, 20, 2, 3, P.wood1);
  g.line(9, 18, 28, 18, withA(hex('#5d3f22'), 150));
  g.line(9, 23, 28, 23, withA(hex('#5d3f22'), 150));
  g.outline(0.45);
});
icon('stone', (g, r) => {
  g.ellipse(20, 23, 13, 9, (x, y, d) => jitter(d > 0.8 ? P.stoneD : y < 21 ? P.stoneL : P.stone, r, 12));
  g.ellipse(14, 15, 6, 5, (x, y, d) => jitter(d > 0.8 ? P.stoneD : P.stoneL, r, 10));
  g.ellipse(27, 15, 5, 4, (x, y, d) => jitter(d > 0.8 ? P.stoneD : P.stone, r, 10));
  g.outline(0.45);
});
function oreIcon(name, cb, cd, cl) {
  icon(name, (g, r) => {
    for (const [ox, oy, rad] of [[15, 24, 8], [27, 22, 7], [20, 13, 7]]) {
      g.circle(ox, oy, rad, (x, y, d) => {
        const lit = (oy - y) * 0.8 + (ox - x) * 0.4;
        return jitter(d > 0.78 ? cd : lit > 1 ? cl : cb, r, 14);
      });
    }
    g.outline(0.5);
  });
}
oreIcon('iron_ore', P.ironOre, P.ironOreD, P.ironOreL);
oreIcon('copper_ore', P.copOre, P.copOreD, P.copOreL);
oreIcon('coal', P.coal, P.coalD, P.coalL);
function plateIcon(name, base, dk) {
  icon(name, (g, r) => {
    g.rrect(7, 16, 26, 15, 3, (x, y) => jitter(y < 21 ? mul(base, 1.12) : base, r, 7));
    g.rrect(10, 9, 26, 15, 3, (x, y) => jitter(y < 14 ? mul(base, 1.18) : mul(base, 1.05), r, 7));
    g.line(12, 12, 30, 12, withA([255, 255, 255, 255], 90));
    g.outline(0.5);
  });
}
plateIcon('iron_plate', P.ironPl, P.ironPlD);
plateIcon('copper_plate', P.copper, hex('#9c5a2e'));
icon('brick', (g, r) => {
  g.rrect(6, 10, 18, 10, 2, (x, y) => jitter(hex('#b0685a'), r, 9));
  g.rrect(16, 20, 18, 10, 2, (x, y) => jitter(hex('#c07a68'), r, 9));
  g.outline(0.5);
});
icon('gear', (g, r) => {
  const cx = 20, cy = 20;
  g.circle(cx, cy, 14, (x, y) => {
    const a = Math.atan2(y - cy, x - cx);
    const d = Math.hypot(x - cx, y - cy);
    const tooth = Math.abs((((a * 8 / (2 * Math.PI)) % 1) + 1) % 1 - 0.5) < 0.27;
    if (d > 10.5 && !tooth) return [0, 0, 0, 0];
    if (d < 4.5) return [0, 0, 0, 0];
    return jitter(y < cy ? P.steel2 : P.steel1, r, 9);
  });
  g.outline(0.5);
});
icon('cable', (g, r) => {
  for (let i = 0; i < 3; i++) {
    const y = 12 + i * 8;
    g.line(6, y, 34, y + 4, P.copper, 3.4);
    g.line(6, y, 34, y + 4, P.copperL, 1.4);
  }
  g.outline(0.45);
});
icon('circuit', (g, r) => {
  g.rrect(7, 7, 26, 26, 3, (x, y) => jitter(P.circuit, r, 8));
  // traces
  for (let i = 0; i < 4; i++) {
    g.line(10, 11 + i * 6, 30, 11 + i * 6, P.copperL, 1);
  }
  g.line(15, 9, 15, 31, P.copperL, 1);
  g.line(25, 9, 25, 31, P.copperL, 1);
  g.rect(17, 15, 7, 7, P.dark);
  g.rect(18, 16, 5, 5, hex('#3a3f4a'));
  g.px(11, 11, P.yellow); g.px(29, 29, P.yellow);
  g.outline(0.5);
});
icon('science', (g, r) => {
  // red flask
  g.rect(17, 6, 6, 8, (x, y) => jitter(hex('#c8ccd4'), r, 6));
  g.circle(20, 25, 11, (x, y, d) => {
    if (y < 18) return d > 0.85 ? hex('#c8ccd4') : withA(hex('#dde2ea'), 120);
    return jitter(d > 0.85 ? hex('#8f2f20') : y > 24 ? P.red : hex('#e05a42'), r, 10);
  });
  g.rect(15, 5, 10, 3, hex('#8b93a0'));
  g.px(17, 21, [255, 255, 255, 160]); g.px(24, 27, [255, 255, 255, 120]);
  g.outline(0.5);
});
icon('ammo', (g, r) => {
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * 8;
    g.rect(x - 2, 16, 5, 14, (px, py) => jitter(P.copper, r, 8));
    g.ellipse(x + 0.5, 14, 2.5, 4, (px, py, d) => jitter(P.copperL, r, 6));
    g.rect(x - 2, 27, 5, 3, P.steel3);
  }
  g.outline(0.5);
});
// building mini icons: scaled down building sprites
function miniOf(name, src, pad = 2) {
  const s = sprites[src];
  icon(name, (g) => {
    const scale = (I - pad * 2) / Math.max(s.w, s.h);
    for (let y = 0; y < I; y++) for (let x = 0; x < I; x++) {
      const sx = Math.floor((x - pad) / scale), sy = Math.floor((y - pad) / scale);
      if (sx < 0 || sy < 0 || sx >= s.w || sy >= s.h) continue;
      const c = s.get(sx, sy);
      if (c[3] > 60) g.px(x, y, [c[0], c[1], c[2], 255]);
    }
  });
}
miniOf('belt', 'belt_0_0');
miniOf('drill', 'drill_0_0');
miniOf('furnace', 'furnace_off');
miniOf('asm', 'asm_0');
miniOf('lab', 'lab_0');
miniOf('chest', 'chest');
miniOf('turret', 'turret_base');
miniOf('wall', 'wall_5');
icon('inserter', (g, r) => {
  g.circle(20, 26, 9, (x, y, d) => jitter(d > 0.7 ? P.yellowD : P.yellow, r, 8));
  g.line(20, 26, 20, 8, hex('#c8a24a'), 4);
  g.line(20, 8, 14, 4, P.steel2, 2.5);
  g.line(20, 8, 26, 4, P.steel2, 2.5);
  g.outline(0.5);
});

// ============================================================
//  MISC FX sprites
// ============================================================
make('shadow', T, 32, (g) => {
  g.ellipse(32, 16, 24, 10, (x, y, d) => withA([0, 0, 0, 255], (1 - d) * 90));
});
make('bullet', 16, 16, (g) => {
  g.circle(8, 8, 3, (x, y, d) => d < 0.5 ? hex('#fff3c8') : withA(P.yellow, 220));
});
make('corpse', T, T, (g, r) => {
  g.ellipse(32, 34, 16, 11, (x, y, d) => jitter(d > 0.7 ? mul(P.biter1, 0.5) : mul(P.biter1, 0.7), r, 10));
  for (let i = 0; i < 3; i++) {
    const a = i * 2 + 0.5;
    g.line(32 + Math.cos(a) * 12, 34 + Math.sin(a) * 8, 32 + Math.cos(a) * 20, 34 + Math.sin(a) * 14, mul(P.biter1, 0.55), 2);
  }
  g.outline(0.4);
});

// ============================================================
//  EMIT
// ============================================================
let total = 0;
const entries = [];
const names = Object.keys(sprites);
for (const name of names) {
  const img = sprites[name];
  const png = encodePNG(img.w, img.h, img.d);
  const b64 = png.toString('base64');
  total += b64.length;
  entries.push(JSON.stringify(name) + ':"data:image/png;base64,' + b64 + '"');
}
const out = 'window.ASSETS={' + entries.join(',\n') + '};\n';
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build', 'assets.js'), out);
console.log(`sprites: ${names.length}, assets.js: ${(out.length / 1024).toFixed(1)} KB (base64 ${(total / 1024).toFixed(1)} KB)`);
