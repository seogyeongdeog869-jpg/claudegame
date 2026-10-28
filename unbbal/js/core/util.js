/* 운빨존망겜 — core/util.js
 * Seeded RNG + small math helpers. DOM-free, Node-runnable.
 *
 * RNG model: the WHOLE generator state is one 32-bit integer stored on a plain object
 * (`game.rng`, `botMemory.rng`, …). Every helper takes that holder object as its first argument,
 * advances `holder.rng` in place and returns the value. Snapshots/serialisation are therefore trivial
 * (JSON.stringify(game) captures the RNG) and two holders never share a stream by accident.
 * Algorithm: mulberry32 (fast, good statistical quality for games, 2^32 period per seed). */
(function (UB) {
  'use strict';

  var INV32 = 1 / 4294967296;

  // Normalise any seed-ish value into a signed 32-bit int that is never 0.
  function seed(v) {
    var s;
    if (typeof v === 'string') s = hashStr(v);
    else if (typeof v === 'number' && isFinite(v)) s = (Math.floor(v) ^ 0x9e3779b9) | 0;
    else s = 0x2545f491;
    // scramble so neighbouring seeds (1,2,3…) produce unrelated streams
    s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) | 0;
    s = Math.imul(s ^ (s >>> 16), 0x45d9f3b) | 0;
    s = (s ^ (s >>> 16)) | 0;
    return s === 0 ? 0x6d2b79f5 : s;
  }

  // FNV-1a 32-bit string hash
  function hashStr(str) {
    var h = 0x811c9dc5;
    str = String(str);
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h | 0;
  }

  // Next float in [0,1). Advances o.rng.
  function rand(o) {
    var t = (o.rng = (o.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) * INV32;
  }

  // Integer in [lo, hi] (inclusive).
  function int(o, lo, hi) {
    if (hi < lo) { var tmp = lo; lo = hi; hi = tmp; }
    return lo + Math.floor(rand(o) * (hi - lo + 1));
  }

  function chance(o, p) { return rand(o) < p; }

  function pick(o, arr) {
    if (!arr || !arr.length) return undefined;
    return arr[Math.floor(rand(o) * arr.length)];
  }

  // weights: array of non-negative numbers → chosen index (or -1 if all weights are 0).
  function weighted(o, weights) {
    var total = 0, i;
    for (i = 0; i < weights.length; i++) if (weights[i] > 0) total += weights[i];
    if (total <= 0) return -1;
    var r = rand(o) * total;
    for (i = 0; i < weights.length; i++) {
      if (weights[i] > 0) {
        r -= weights[i];
        if (r < 0) return i;
      }
    }
    for (i = weights.length - 1; i >= 0; i--) if (weights[i] > 0) return i;
    return -1;
  }

  // items: array; weightOf(item, i) → weight. Returns the chosen item (undefined if none).
  function weightedPick(o, items, weightOf) {
    var total = 0, i, w;
    for (i = 0; i < items.length; i++) { w = weightOf(items[i], i); if (w > 0) total += w; }
    if (total <= 0) return undefined;
    var r = rand(o) * total, last;
    for (i = 0; i < items.length; i++) {
      w = weightOf(items[i], i);
      if (w > 0) { last = items[i]; r -= w; if (r < 0) return items[i]; }
    }
    return last;
  }

  // In-place Fisher–Yates; returns arr.
  function shuffle(o, arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rand(o) * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function isInt(v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v; }
  function has(obj, key) {
    return obj != null && typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
  }
  // Holder object for code that wants its own stream: var r = UB.Util.makeRng(123); UB.Util.rand(r)
  function makeRng(s) { return { rng: seed(s) }; }

  // "1.2만", "3.4억" style compact Korean number formatting (UI helper; pure).
  function fmt(n) {
    n = Math.round(n || 0);
    var a = Math.abs(n);
    if (a < 10000) return String(n);
    if (a < 100000000) return (Math.round(n / 1000) / 10) + '만';
    return (Math.round(n / 10000000) / 10) + '억';
  }

  UB.Util = {
    seed: seed, hashStr: hashStr, makeRng: makeRng,
    rand: rand, int: int, chance: chance, pick: pick, weighted: weighted, weightedPick: weightedPick,
    shuffle: shuffle, clamp: clamp, lerp: lerp, dist2: dist2, isInt: isInt, has: has, fmt: fmt
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));
