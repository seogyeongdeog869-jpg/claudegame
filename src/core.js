/* ============================================================================
 * 심연 · ABYSS — core.js
 * Foundation layer: namespace, math, seeded RNG, value-noise, colour helpers,
 * an input manager (keyboard + mouse + touch) and a tiny localStorage wrapper.
 * Everything hangs off the global `SD` namespace so the rest of the game can
 * be loaded as plain <script> tags (works straight off the file system).
 * ========================================================================== */
(function () {
  "use strict";
  const SD = (window.SD = window.SD || {});

  /* ---------------------------------------------------------------- consts */
  SD.PX_PER_M = 3.4;            // world pixels that make up one metre of depth
  SD.SAVE_KEY = "abyss_save_v2";
  SD.VERSION = "1.0";

  /* ------------------------------------------------------------------ math */
  const M = (SD.M = {
    TAU: Math.PI * 2,
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    inv(a, b, v) { return b === a ? 0 : (v - a) / (b - a); },
    map(v, a, b, c, d) { return c + (d - c) * ((v - a) / (b - a)); },
    mapc(v, a, b, c, d) { return c + (d - c) * M.clamp01((v - a) / (b - a)); },
    smooth(t) { return t * t * (3 - 2 * t); },
    smoother(t) { return t * t * t * (t * (t * 6 - 15) + 10); },
    easeOut(t) { return 1 - (1 - t) * (1 - t); },
    easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
    easeIn(t) { return t * t; },
    easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); },
    dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; },
    ang(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); },
    lerpAngle(a, b, t) {
      let d = ((b - a + Math.PI) % M.TAU) - Math.PI;
      if (d < -Math.PI) d += M.TAU;
      return a + d * t;
    },
    wrapAngle(a) { a %= M.TAU; if (a < -Math.PI) a += M.TAU; else if (a > Math.PI) a -= M.TAU; return a; },
    sign(v) { return v < 0 ? -1 : v > 0 ? 1 : 0; },
    rad(d) { return (d * Math.PI) / 180; },
    approach(v, target, step) { return v < target ? Math.min(v + step, target) : Math.max(v - step, target); },
  });

  /* ------------------------------------------------------- RNG (mulberry32) */
  SD.makeRNG = function (seed) {
    let a = (seed >>> 0) || 1;
    const r = function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = (lo, hi) => lo + (hi - lo) * r();
    r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
    r.pick = (arr) => arr[(r() * arr.length) | 0];
    r.chance = (p) => r() < p;
    r.sign = () => (r() < 0.5 ? -1 : 1);
    r.gauss = () => {
      // Box-Muller, clamped — handy for organic scatter
      let u = 0, v = 0;
      while (u === 0) u = r();
      while (v === 0) v = r();
      return M.clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(M.TAU * v), -3, 3) / 3;
    };
    return r;
  };
  SD.rand = SD.makeRNG((Math.random() * 1e9) >>> 0); // global, non-deterministic

  /* ----------------------------------------------- value noise + fbm (seeded) */
  SD.makeNoise = function (seed) {
    const rng = SD.makeRNG(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = (rng() * (i + 1)) | 0;
      const t = p[i]; p[i] = p[j]; p[j] = t;
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const fade = M.smoother;
    const v1 = (ix) => perm[ix & 255] / 255;
    const v2 = (ix, iy) => perm[(ix + perm[iy & 255]) & 255] / 255;

    const N = {
      n1(x) {
        const ix = Math.floor(x), fx = x - ix;
        return (M.lerp(v1(ix), v1(ix + 1), fade(fx))) * 2 - 1;
      },
      n2(x, y) {
        const ix = Math.floor(x), iy = Math.floor(y);
        const fx = x - ix, fy = y - iy;
        const u = fade(fx), w = fade(fy);
        const a = M.lerp(v2(ix, iy), v2(ix + 1, iy), u);
        const b = M.lerp(v2(ix, iy + 1), v2(ix + 1, iy + 1), u);
        return M.lerp(a, b, w) * 2 - 1;
      },
      fbm1(x, oct, lac, gain) {
        oct = oct || 4; lac = lac || 2; gain = gain || 0.5;
        let amp = 0.5, freq = 1, sum = 0, norm = 0;
        for (let i = 0; i < oct; i++) { sum += amp * N.n1(x * freq); norm += amp; amp *= gain; freq *= lac; }
        return sum / norm;
      },
      fbm2(x, y, oct, lac, gain) {
        oct = oct || 4; lac = lac || 2; gain = gain || 0.5;
        let amp = 0.5, freq = 1, sum = 0, norm = 0;
        for (let i = 0; i < oct; i++) { sum += amp * N.n2(x * freq, y * freq); norm += amp; amp *= gain; freq *= lac; }
        return sum / norm;
      },
    };
    return N;
  };

  /* ----------------------------------------------------------------- colour */
  SD.C = {
    lerp(c1, c2, t) {
      return [
        M.lerp(c1[0], c2[0], t),
        M.lerp(c1[1], c2[1], t),
        M.lerp(c1[2], c2[2], t),
      ];
    },
    str(c, a) {
      return a == null
        ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
        : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
    },
    rgba(r, g, b, a) { return `rgba(${r | 0},${g | 0},${b | 0},${a})`; },
    // interpolate across an array of [stop, [r,g,b]] entries
    ramp(stops, t) {
      t = M.clamp01(t);
      for (let i = 0; i < stops.length - 1; i++) {
        const a = stops[i], b = stops[i + 1];
        if (t >= a[0] && t <= b[0]) {
          const k = (t - a[0]) / (b[0] - a[0] || 1);
          return SD.C.lerp(a[1], b[1], k);
        }
      }
      return (t <= stops[0][0] ? stops[0] : stops[stops.length - 1])[1].slice();
    },
  };

  /* ------------------------------------------------------------------ input */
  SD.Input = class {
    constructor(canvas) {
      this.canvas = canvas;
      this.keys = Object.create(null);
      this.pressed = Object.create(null); // edge-triggered: true only the frame a key goes down
      this.mouse = { x: 0, y: 0, down: false, downEdge: false };
      this.clicks = [];

      const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
      addEventListener("keydown", (e) => {
        const k = norm(e);
        if (!this.keys[k]) this.pressed[k] = true;
        this.keys[k] = true;
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      });
      addEventListener("keyup", (e) => { this.keys[norm(e)] = false; });
      addEventListener("blur", () => { this.keys = Object.create(null); });

      const rect = () => canvas.getBoundingClientRect();
      const setM = (cx, cy) => { const r = rect(); this.mouse.x = cx - r.left; this.mouse.y = cy - r.top; };
      canvas.addEventListener("mousemove", (e) => setM(e.clientX, e.clientY));
      canvas.addEventListener("mousedown", (e) => {
        setM(e.clientX, e.clientY);
        this.mouse.down = true; this.mouse.downEdge = true;
        this.clicks.push({ x: this.mouse.x, y: this.mouse.y });
      });
      addEventListener("mouseup", () => { this.mouse.down = false; });

      const touch = (e, push) => {
        const t = e.touches[0] || e.changedTouches[0];
        if (!t) return;
        setM(t.clientX, t.clientY);
        if (push) { this.mouse.down = true; this.mouse.downEdge = true; this.clicks.push({ x: this.mouse.x, y: this.mouse.y }); }
        e.preventDefault();
      };
      canvas.addEventListener("touchstart", (e) => touch(e, true), { passive: false });
      canvas.addEventListener("touchmove", (e) => touch(e, false), { passive: false });
      canvas.addEventListener("touchend", () => { this.mouse.down = false; }, { passive: false });
    }
    down(...ks) { for (const k of ks) if (this.keys[k]) return true; return false; }
    hit(...ks) { for (const k of ks) if (this.pressed[k]) return true; return false; }
    anyKey() { for (const k in this.pressed) if (this.pressed[k]) return true; return false; }
    takeClick() { return this.clicks.length ? this.clicks.shift() : null; }
    endFrame() {
      this.pressed = Object.create(null);
      this.clicks.length = 0;
      this.mouse.downEdge = false;
    }
  };

  /* ---------------------------------------------------------------- storage */
  SD.store = {
    load() { try { return JSON.parse(localStorage.getItem(SD.SAVE_KEY)) || null; } catch (e) { return null; } },
    save(d) { try { localStorage.setItem(SD.SAVE_KEY, JSON.stringify(d)); } catch (e) { /* private mode */ } },
    clear() { try { localStorage.removeItem(SD.SAVE_KEY); } catch (e) {} },
  };

  /* ------------------------------------------------------------- formatting */
  SD.fmt = {
    int(n) { return Math.round(n).toLocaleString("en-US"); },
    depth(m) { return Math.max(0, Math.round(m)).toLocaleString("en-US"); },
    time(s) {
      s = Math.max(0, Math.floor(s));
      const m = (s / 60) | 0;
      return m + ":" + String(s % 60).padStart(2, "0");
    },
  };
})();
