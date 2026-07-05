/* =====================================================================
   ETHERGARD — core engine
   Canvas, game loop, input, camera, assets, audio, particles, math.
   All modules share the global scope (plain scripts, ordered load).
   ===================================================================== */
"use strict";

const VIEW_W = 1280, VIEW_H = 720;   // internal render resolution
const TILE = 48;                      // world tile size in px

/* ------------------------------------------------------------------ */
/* math / util                                                        */
/* ------------------------------------------------------------------ */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const dist2 = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; return dx*dx+dy*dy; };
const angleTo = (x1, y1, x2, y2) => Math.atan2(y2 - y1, x2 - x1);
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const chance = p => Math.random() < p;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const TAU = Math.PI * 2;
const nowMs = () => performance.now();

function approach(cur, target, step) {
  if (cur < target) return Math.min(cur + step, target);
  if (cur > target) return Math.max(cur - step, target);
  return target;
}

function rgba(r, g, b, a) { return `rgba(${r|0},${g|0},${b|0},${a})`; }

/* seeded RNG (mulberry32) for reproducible decoration */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* rounded rectangle path */
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* input                                                              */
/* ------------------------------------------------------------------ */
const Input = {
  down: {}, pressed: {}, released: {},
  mouse: { x: 0, y: 0, down: false, pressed: false, right: false, rpressed: false },
  _init() {
    addEventListener('keydown', e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!this.down[k]) this.pressed[k] = true;
      this.down[k] = true;
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key))
        e.preventDefault();
      Audio.resume();
    });
    addEventListener('keyup', e => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.down[k] = false; this.released[k] = true;
    });
    const cv = document.getElementById('game');
    const toWorld = e => {
      const r = cv.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) / r.width * VIEW_W;
      this.mouse.y = (e.clientY - r.top) / r.height * VIEW_H;
    };
    addEventListener('mousemove', toWorld);
    addEventListener('mousedown', e => { toWorld(e);
      if (e.button === 2) { if (!this.mouse.right) this.mouse.rpressed = true; this.mouse.right = true; }
      else { if (!this.mouse.down) this.mouse.pressed = true; this.mouse.down = true; }
      Audio.resume(); });
    addEventListener('mouseup', e => { if (e.button === 2) this.mouse.right = false; else this.mouse.down = false; });
    addEventListener('contextmenu', e => { e.preventDefault(); });
    addEventListener('blur', () => { this.down = {}; this.mouse.down = false; this.mouse.right = false; });
  },
  /* edge helpers */
  press(...keys) { return keys.some(k => this.pressed[k]); },
  hold(...keys) { return keys.some(k => this.down[k]); },
  clear() { this.pressed = {}; this.released = {}; this.mouse.pressed = false; this.mouse.rpressed = false; },
};

/* ------------------------------------------------------------------ */
/* assets                                                             */
/* ------------------------------------------------------------------ */
const Assets = {
  img: {},
  async loadImages(map) {
    const jobs = Object.entries(map).map(([k, src]) => new Promise(res => {
      const im = new Image();
      im.onload = () => { this.img[k] = im; res(); };
      im.onerror = () => { console.warn('img fail', src); res(); };
      im.src = src;
    }));
    await Promise.all(jobs);
  },
};

/* ------------------------------------------------------------------ */
/* audio — WebAudio SFX buffers + streamed music                      */
/* ------------------------------------------------------------------ */
const Audio = {
  ctx: null, buffers: {}, masterGain: null, sfxGain: null, musicGain: null,
  music: null, musicName: null, musicEl: {}, muted: false,
  sfxVol: 0.7, musicVol: 0.5,
  _init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain(); this.masterGain.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.sfxVol; this.sfxGain.connect(this.masterGain);
    } catch (e) { console.warn('no audio', e); }
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  async loadSfx(names, base) {
    if (!this.ctx) return;
    await Promise.all(names.map(async n => {
      try {
        const r = await fetch(`${base}${n}.wav`);
        const ab = await r.arrayBuffer();
        this.buffers[n] = await this.ctx.decodeAudioData(ab);
      } catch (e) { /* ignore */ }
    }));
  },
  play(name, vol = 1, rate = 1) {
    if (!this.ctx || this.muted || !this.buffers[name]) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[name];
    src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(g); g.connect(this.sfxGain);
    src.start();
  },
  /* streamed looping music via <audio> elements + crossfade */
  playMusic(name, base) {
    if (this.musicName === name) return;
    const prev = this.music;
    let el = this.musicEl[name];
    if (!el) {
      el = new window.Audio(`${base}${name}.wav`);
      el.loop = true; this.musicEl[name] = el;
    }
    el.volume = 0;
    el.currentTime = 0;
    const p = el.play();
    if (p) p.catch(() => {});
    this.music = el; this.musicName = name;
    // crossfade
    const target = this.muted ? 0 : this.musicVol;
    let t = 0;
    const fade = setInterval(() => {
      t += 0.05;
      if (el) el.volume = clamp(t * target / 0.6, 0, target);
      if (prev && prev !== el) prev.volume = clamp((0.6 - t) * this.musicVol / 0.6, 0, this.musicVol);
      if (t >= 0.6) { clearInterval(fade); if (prev && prev !== el) prev.pause(); }
    }, 50);
  },
  stopMusic() {
    if (this.music) this.music.pause();
    this.music = null; this.musicName = null;
  },
  setMuted(m) {
    this.muted = m;
    if (this.music) this.music.volume = m ? 0 : this.musicVol;
  },
};

/* ------------------------------------------------------------------ */
/* camera                                                             */
/* ------------------------------------------------------------------ */
const Camera = {
  x: 0, y: 0, shakeAmt: 0, shakeT: 0, ox: 0, oy: 0,
  follow(tx, ty, mapW, mapH, snap = false) {
    const gx = tx - VIEW_W / 2, gy = ty - VIEW_H / 2;
    const s = snap ? 1 : 0.12;
    this.x = lerp(this.x, gx, s);
    this.y = lerp(this.y, gy, s);
    this.x = clamp(this.x, 0, Math.max(0, mapW - VIEW_W));
    this.y = clamp(this.y, 0, Math.max(0, mapH - VIEW_H));
  },
  shake(amt) { this.shakeAmt = Math.max(this.shakeAmt, amt); this.shakeT = 0.35; },
  update(dt) {
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeAmt * (this.shakeT / 0.35);
      this.ox = rand(-a, a); this.oy = rand(-a, a);
      if (this.shakeT <= 0) { this.shakeAmt = 0; this.ox = this.oy = 0; }
    } else { this.ox = this.oy = 0; }
  },
  get vx() { return this.x + this.ox; },
  get vy() { return this.y + this.oy; },
};

/* ------------------------------------------------------------------ */
/* particles                                                          */
/* ------------------------------------------------------------------ */
const Particles = {
  list: [],
  spawn(o) {
    this.list.push(Object.assign({
      x: 0, y: 0, vx: 0, vy: 0, life: 0.5, t: 0, size: 4,
      color: '#fff', grav: 0, shrink: true, glow: false, drag: 0.9, rot: 0, vr: 0,
      shape: 'rect',
    }, o));
  },
  burst(x, y, n, opt) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(opt.spMin || 40, opt.spMax || 160);
      this.spawn(Object.assign({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(opt.lifeMin || 0.3, opt.lifeMax || 0.7),
        size: rand(opt.sizeMin || 2, opt.sizeMax || 6),
        color: Array.isArray(opt.color) ? pick(opt.color) : (opt.color || '#fff'),
        grav: opt.grav || 0, glow: opt.glow || false, shape: opt.shape || 'rect',
        vr: rand(-8, 8),
      }, opt.extra || {}));
    }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      if (p.t >= p.life) { this.list.splice(i, 1); continue; }
      p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
  },
  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.t / p.life;
      const s = p.shrink ? p.size * k : p.size;
      ctx.globalAlpha = clamp(k * 1.2, 0, 1);
      if (p.glow) { ctx.globalCompositeOperation = 'lighter'; }
      ctx.fillStyle = p.color;
      const sx = p.x - Camera.vx, sy = p.y - Camera.vy;
      if (p.shape === 'circle') {
        ctx.beginPath(); ctx.arc(sx, sy, s, 0, TAU); ctx.fill();
      } else if (p.shape === 'spark') {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.rot);
        ctx.fillRect(-s * 2, -s * 0.3, s * 4, s * 0.6); ctx.restore();
      } else {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.rot);
        ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  },
  clear() { this.list.length = 0; },
};

/* floating combat text */
const FloatText = {
  list: [],
  add(x, y, text, color = '#fff', size = 22, crit = false) {
    this.list.push({ x: x + rand(-6, 6), y, text, color, size, t: 0,
      life: crit ? 1.0 : 0.8, vy: crit ? -70 : -55, crit });
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const f = this.list[i]; f.t += dt; f.y += f.vy * dt; f.vy *= 0.92;
      if (f.t >= f.life) this.list.splice(i, 1);
    }
  },
  draw(ctx) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of this.list) {
      const k = 1 - f.t / f.life;
      ctx.globalAlpha = clamp(k * 1.5, 0, 1);
      const sz = f.crit ? f.size * (1 + (1 - k) * 0.4) : f.size;
      ctx.font = `900 ${sz}px 'Segoe UI', sans-serif`;
      const sx = f.x - Camera.vx, sy = f.y - Camera.vy;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(f.text, sx, sy); ctx.fillStyle = f.color;
      ctx.fillText(f.text, sx, sy);
    }
    ctx.globalAlpha = 1;
  },
  clear() { this.list.length = 0; },
};

/* ------------------------------------------------------------------ */
/* global time-scale for hitstop                                      */
/* ------------------------------------------------------------------ */
const Time = { scale: 1, freezeT: 0,
  freeze(dur) { this.freezeT = Math.max(this.freezeT, dur); },
  update(realDt) {
    if (this.freezeT > 0) { this.freezeT -= realDt; this.scale = 0.0; }
    else this.scale = 1;
  }
};
