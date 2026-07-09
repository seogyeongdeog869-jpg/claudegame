// ================= CORE: constants, utils, rng, audio =================
'use strict';
const TILE = 64;            // sprite pixel resolution per tile
const MAPW = 320, MAPH = 320;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W
const DIRNAME = ['북', '동', '남', '서'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
const tkey = (x, y) => y * MAPW + x;
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : '' + Math.floor(n);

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
function fbm(x, y, s, oct) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < (oct || 3); i++) { sum += amp * vnoise(x * f, y * f, s + i * 77); amp *= 0.5; f *= 2; }
  return sum;
}

// ---------------- DOM helper ----------------
function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

// ---------------- sprites ----------------
const SPR = {};
function loadSprites() {
  const names = Object.keys(window.ASSETS);
  let done = 0;
  return new Promise(resolve => {
    for (const n of names) {
      const img = new Image();
      img.onload = img.onerror = () => { if (++done === names.length) resolve(); };
      img.src = window.ASSETS[n];
      SPR[n] = img;
    }
  });
}

// ---------------- audio (tiny synth, SFX only — no music) ----------------
const Sound = {
  ctx: null, enabled: true,
  ac() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.enabled = false; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, vol, slide) {
    if (!this.enabled) return;
    const ctx = this.ac(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  },
  noise(dur, vol, low) {
    if (!this.enabled) return;
    const ctx = this.ac(); if (!ctx) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = vol || 0.1;
    if (low) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low;
      src.connect(f); f.connect(g);
    } else src.connect(g);
    g.connect(ctx.destination); src.start();
  },
  sfx(name) {
    if (!this.enabled) return;
    switch (name) {
      case 'click': this.tone(660, 0.05, 'square', 0.05); break;
      case 'place': this.noise(0.08, 0.12, 900); this.tone(140, 0.09, 'square', 0.09, -60); break;
      case 'mine': this.noise(0.06, 0.08, 1400); break;
      case 'chop': this.noise(0.09, 0.1, 700); this.tone(190, 0.05, 'triangle', 0.06); break;
      case 'craft': this.tone(520, 0.07, 'triangle', 0.07, 180); break;
      case 'shoot': this.tone(950, 0.06, 'square', 0.05, -500); this.noise(0.04, 0.05, 3000); break;
      case 'hit': this.noise(0.05, 0.09, 500); break;
      case 'boom': this.noise(0.4, 0.22, 350); this.tone(70, 0.35, 'sawtooth', 0.12, -30); break;
      case 'die': this.tone(300, 0.3, 'sawtooth', 0.1, -220); break;
      case 'research': this.tone(440, 0.12, 'sine', 0.1, 220); this.tone(660, 0.25, 'sine', 0.08, 220); break;
      case 'alert': this.tone(880, 0.15, 'square', 0.07, -200); break;
      case 'error': this.tone(160, 0.12, 'square', 0.06); break;
      case 'open': this.tone(420, 0.06, 'triangle', 0.05, 120); break;
      case 'pick': this.tone(760, 0.04, 'triangle', 0.05); break;
    }
  }
};

// ---------------- global game state ----------------
const G = {
  screen: 'title',      // title | play | dead | win
  seed: 1, time: 0, tick: 0,
  terrain: null,        // Uint8: 0 grass 1 dirt 2 sand 3 water
  tvar: null,           // Uint8 visual variant
  oreType: null,        // Uint8: 0 none 1 iron 2 copper 3 coal 4 stone
  oreAmt: null,         // Uint16
  oreDelta: {},         // idx -> current amt (differs from generated)
  ents: [],             // all entities
  grid: new Map(),      // tile key -> entity occupying
  biters: [], bullets: [], particles: [], floaties: [],
  player: null,
  cam: { x: 160, y: 160, zoom: 48 },
  cursor: null,         // held item stack {id,n}
  hotbarSel: -1,
  mods: { beltSpeed: 1, mineSpeed: 1, dmg: 1, insSpeed: 1, maxhp: 100, labSpeed: 1 },
  research: { done: {}, current: null, progress: 0 },
  enemies: true,
  evolution: 0,
  waveTimer: 240, waveNum: 0,
  buildingsBuilt: 0,
  stats: { mined: 0, crafted: 0, kills: 0, deaths: 0 },
  alerts: [],
  msg: null, msgT: 0,
  won: false,
  dirtyChunks: new Set(),
  entSeq: 1,
};

function toast(text, warn) {
  G.msg = text; G.msgT = 3;
  const elMsg = document.getElementById('toast');
  if (elMsg) {
    elMsg.textContent = text;
    elMsg.className = warn ? 'warn show' : 'show';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => elMsg.className = '', 2600);
  }
}
