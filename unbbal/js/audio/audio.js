/* 운빨존망겜 — UB.Audio
 * 100% procedural WebAudio: SFX for every sim event + a lookahead step-sequenced chiptune soundtrack.
 * No audio files, no dependencies. Classic script (docs/DESIGN.md §1, §6.3, §8; notes: docs/modules/audio.md).
 *
 * Signal graph (built identically for the live AudioContext and for OfflineAudioContext test renders):
 *
 *   sfx voices ──────────── sfx ─────────────────┐
 *   partner voices ─ partner(×0.35) → lowpass ───┤→ sfxVol ─┐
 *   music tracks → musicIn → mLP → duck → musicVol ─────────┤→ master → mute → comp → limiter → softclip → out
 *   per-voice / bus sends ───────→ reverb (synthesised IR) ─┘
 *
 * Every sound is a function (ctx, destination, when, opts) → endTime, so it can be rendered offline.
 */
(function (UB) {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  var DOC = typeof document !== 'undefined' ? document : null;
  var AC = W ? (W.AudioContext || W.webkitAudioContext) : null;
  var OAC = W ? (W.OfflineAudioContext || W.webkitOfflineAudioContext) : null;

  // ── Tuning constants ─────────────────────────────────────────
  var MAX_VOICES = 30;        // global SFX voice limit (low priority voices get stolen/dropped beyond this)
  var HARD_VOICES = 40;       // absolute ceiling, even for priority sounds
  var SAME_MAX = [9, 9, 3, 2]; // concurrent instances of one priority sound (prio 2 / 3); a burst of 100 summons ≠ 100 fanfares
  var NODE_SOFT = 1400, NODE_HARD = 2200;   // held audio nodes: above SOFT only prio-3 sounds start, above HARD nothing
  var LOOKAHEAD = 0.18;       // seconds of music scheduled ahead of ctx.currentTime
  var TIMER_MS = 25;          // scheduler wake-up period (timing itself is on AudioContext time)
  var REVEAL = 0.95;          // gamble: reel ticks before the result sting (UI reel should match)
  var PARTNER_GAIN = 0.35;    // partner field SFX level
  var SFX_LEVEL = 3.15, MUSIC_LEVEL = 0.4;   // bus levels at full volume (SFX trims below are relative to 3.15)
  var EMPTY = {};

  // ── Small utils ──────────────────────────────────────────────
  var seed = (0x2f6b9a1 ^ (Date.now() & 0x7fffffff)) | 0;
  function R() { // mulberry32 (client-side randomness for variation; reseeded for offline renders)
    seed = (seed + 0x6D2B79F5) | 0;
    var t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function m2f(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mx() { var m = 0, i; for (i = 0; i < arguments.length; i++) if (arguments[i] > m) m = arguments[i]; return m; }
  function noop() {}
  var PENTA = [0, 2, 4, 7, 9];

  // ── Per-context cached resources (noise, pulse waves, reverb IR) ──
  function res(c) { return c.__ubAudio || (c.__ubAudio = {}); }

  function nbuf(c, kind) {
    var r = res(c), k = 'n' + kind;
    if (r[k]) return r[k];
    var sr = c.sampleRate, len = Math.floor(sr * 2), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    var s = (0x1234567 + kind.charCodeAt(0) * 977) | 0, i, x, last = 0, b0 = 0, b1 = 0, b2 = 0, peak = 0, mean = 0;
    for (i = 0; i < len; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      x = ((s >>> 8) / 8388608) - 1;
      if (kind === 'b') { last = (last + 0.02 * x) / 1.02; x = last; }
      else if (kind === 'p') { b0 = 0.99765 * b0 + x * 0.0990460; b1 = 0.96300 * b1 + x * 0.2965164; b2 = 0.57000 * b2 + x * 1.0526913; x = b0 + b1 + b2 + x * 0.1848; }
      d[i] = x; mean += x;
    }
    mean /= len;
    var drift = kind === 'b' ? (d[len - 1] - d[0]) : 0; // make brown noise loop seamlessly
    for (i = 0; i < len; i++) { d[i] -= mean + drift * (i / len - 0.5); if (Math.abs(d[i]) > peak) peak = Math.abs(d[i]); }
    var g = 0.95 / (peak || 1);
    for (i = 0; i < len; i++) d[i] *= g;
    r[k] = b;
    return b;
  }

  function pwave(c, duty) {
    var r = res(c), k = 'pw' + duty;
    if (r[k]) return r[k];
    var n = 48, re = new Float32Array(n), im = new Float32Array(n), i;
    for (i = 1; i < n; i++) {
      re[i] = Math.sin(2 * Math.PI * i * duty) / (i * Math.PI);
      im[i] = (1 - Math.cos(2 * Math.PI * i * duty)) / (i * Math.PI);
    }
    r[k] = c.createPeriodicWave(re, im);
    return r[k];
  }

  function impulse(c) {
    var r = res(c);
    if (r.ir) return r.ir;
    var sr = c.sampleRate, len = Math.floor(sr * 1.7), b = c.createBuffer(2, len, sr), ch, i, j;
    var s = 0xbeef, pre = Math.floor(sr * 0.011), taps = [0.013, 0.019, 0.029, 0.041, 0.053, 0.071, 0.089];
    for (ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch), lp = 0;
      for (i = 0; i < len; i++) {
        s = (Math.imul(s, 1664525) + 1013904223 + ch * 7919) | 0;
        var w = ((s >>> 8) / 8388608) - 1, k = 0.62 - 0.5 * (i / len);    // brighter early, darker tail
        lp += (w - lp) * k;
        d[i] = i < pre ? 0 : lp * Math.exp(-4.2 * (i - pre) / sr);           // RT60 ≈ 1.6 s
      }
      for (j = 0; j < taps.length; j++) {                                   // early reflections
        var at = Math.floor((taps[j] + ch * 0.0023) * sr);
        if (at < len) d[at] += (0.55 - j * 0.06) * ((j + ch) % 2 ? -1 : 1);
      }
      for (i = 0; i < 64; i++) d[pre + i] *= i / 64;
    }
    r.ir = b;
    return b;
  }

  var CLIP = null;
  function clipCurve() { // input pre-scaled by 0.5 → identity below 0.7, smooth knee to a hard ceiling of 0.97
    if (CLIP) return CLIP;
    var n = 4096, cu = new Float32Array(n), i;
    for (i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1, u = Math.abs(x) * 2;
      var y = u < 0.7 ? u : 0.7 + 0.27 * Math.tanh((u - 0.7) / 0.27);
      cu[i] = x < 0 ? -y : y;
    }
    CLIP = cu;
    return cu;
  }

  function buildChain(c) {
    var C = {};
    function g(v) { var n = c.createGain(); n.gain.value = v; return n; }
    function comp(th, knee, ratio, att, rel) {
      var k = c.createDynamicsCompressor();
      k.threshold.value = th; k.knee.value = knee; k.ratio.value = ratio; k.attack.value = att; k.release.value = rel;
      return k;
    }
    C.master = g(1); C.mute = g(1);
    // Glue compressor → fast limiter → trim → soft clipper. The compressors' automatic makeup gain (+2.7 dB here)
    // is cancelled by the trim, so quiet material passes at ≈ unity and the loudest peaks settle near 0.73;
    // the waveshaper is a hard safety ceiling (|out| ≤ 0.97) that normal content never reaches.
    C.comp = comp(-10, 10, 2.5, 0.005, 0.25);
    C.lim = comp(-1.5, 0, 20, 0.001, 0.08);
    C.trim = g(0.75);
    C.pre = g(0.5);
    C.clip = c.createWaveShaper(); C.clip.curve = clipCurve(); C.clip.oversample = 'none';
    C.master.connect(C.mute); C.mute.connect(C.comp); C.comp.connect(C.lim); C.lim.connect(C.trim); C.trim.connect(C.pre);
    C.pre.connect(C.clip); C.clip.connect(c.destination);
    // reverb
    C.verb = c.createConvolver(); C.verb.buffer = impulse(c);
    C.verbRet = g(0.8); C.verb.connect(C.verbRet); C.verbRet.connect(C.master);
    // sfx bus
    C.sfxVol = g(SFX_LEVEL); C.sfxVol.connect(C.master);
    C.sfxWetVol = g(SFX_LEVEL); C.sfxWetVol.connect(C.verb);
    C.sfxAmb = g(0.07); C.sfxVol.connect(C.sfxAmb); C.sfxAmb.connect(C.verb);   // a touch of room on everything
    C.sfx = g(1); C.sfx.connect(C.sfxVol);
    C.sfx._wet = g(1); C.sfx._wet.connect(C.sfxWetVol);
    // partner field: quieter + a little muffled
    C.pLP = c.createBiquadFilter(); C.pLP.type = 'lowpass'; C.pLP.frequency.value = 2400; C.pLP.Q.value = 0.5;
    C.partner = g(PARTNER_GAIN); C.partner.connect(C.pLP); C.pLP.connect(C.sfx);
    C.partner._wet = g(PARTNER_GAIN); C.partner._wet.connect(C.sfx._wet);
    // combat sub-buses: every low-priority voice (attacks, hits, kills, aoe, coins, portal blips) of either field.
    // Big moments duck them briefly so a 신화 / 전설 / 꽝 / boss alarm cuts through a wall of combat.
    C.combat = g(1); C.combat.connect(C.sfx); C.combat._wet = g(1); C.combat._wet.connect(C.sfx._wet);
    C.pcombat = g(1); C.pcombat.connect(C.partner); C.pcombat._wet = g(1); C.pcombat._wet.connect(C.partner._wet);
    // music bus
    C.musicIn = g(1);
    C.mLP = c.createBiquadFilter(); C.mLP.type = 'lowpass'; C.mLP.frequency.value = 20000; C.mLP.Q.value = 0.5;
    C.duck = g(1); C.musicVol = g(MUSIC_LEVEL); C.mSend = g(0.12);
    C.musicIn.connect(C.mLP); C.mLP.connect(C.duck); C.duck.connect(C.musicVol);
    C.musicVol.connect(C.master); C.musicVol.connect(C.mSend); C.mSend.connect(C.verb);
    return C;
  }

  function setChainLevels(C, master, music, sfx, mute) {
    C.master.gain.value = master;
    C.musicVol.gain.value = MUSIC_LEVEL * music;
    C.sfxVol.gain.value = SFX_LEVEL * sfx;
    C.sfxWetVol.gain.value = SFX_LEVEL * sfx;
    C.mute.gain.value = mute ? 0 : 1;
  }

  // ══════════════════════════════════════════════════════════════
  //  Synthesis primitives. VC counts created nodes for the current voice; PM = pitch multiplier.
  // ══════════════════════════════════════════════════════════════
  var VC = null, PM = 1;
  function cnt(k) { if (VC) VC.n += k; }
  function G(c, v) { var g = c.createGain(); g.gain.value = v === undefined ? 1 : v; cnt(1); return g; }
  function clampF(f) { return f < 20 ? 20 : f > 20000 ? 20000 : f; }
  function BQ(c, type, f, q) {
    var b = c.createBiquadFilter(); cnt(1);
    b.type = type; b.frequency.value = clampF(f); b.Q.value = q === undefined ? 0.707 : q;
    return b;
  }
  function OSC(c, w, f) {
    var o = c.createOscillator(); cnt(1);
    if (w === 'p25') o.setPeriodicWave(pwave(c, 0.25));
    else if (w === 'p12') o.setPeriodicWave(pwave(c, 0.125));
    else o.type = w || 'sine';
    o.frequency.value = f;
    return o;
  }

  // Gain envelope: 0 → v (linear attack `a`, or exponential swell `sw`), hold `h`, exponential decay `d` to -60 dB.
  // Always starts and ends at exactly 0 → no clicks. Returns end time.
  function env(p, t, o) {
    var v = o.v === undefined ? 0.2 : o.v, d = o.d === undefined ? 0.15 : o.d, t1;
    if (v < 1e-5) v = 1e-5;
    p.setValueAtTime(0, t);
    if (o.sw) { p.linearRampToValueAtTime(v * 0.004, t + 0.004); p.exponentialRampToValueAtTime(v, t + o.sw); t1 = t + o.sw; }
    else { t1 = t + (o.a > 0.0015 ? o.a : 0.0015); p.linearRampToValueAtTime(v, t1); }
    if (o.h > 0) { t1 += o.h; p.setValueAtTime(v, t1); }
    p.exponentialRampToValueAtTime(v * 0.001, t1 + d);
    p.linearRampToValueAtTime(0, t1 + d + 0.005);
    return t1 + d + 0.005;
  }

  // Filter spec: number (static Hz) | {f, f2, t, q} (exp sweep) | {f, pts:[[dt,Hz],...], q} | {f, q, gain} (peaking)
  function FL(c, type, spec, t, end) {
    if (typeof spec === 'number') spec = { f: spec };
    var b = BQ(c, type, spec.f * PM, spec.q), p = b.frequency, i;
    if (spec.pts) {
      p.setValueAtTime(clampF(spec.f * PM), t);
      for (i = 0; i < spec.pts.length; i++) p.exponentialRampToValueAtTime(clampF(spec.pts[i][1] * PM), t + spec.pts[i][0]);
    } else if (spec.f2) {
      p.setValueAtTime(clampF(spec.f * PM), t);
      p.exponentialRampToValueAtTime(clampF(spec.f2 * PM), t + (spec.t || Math.max(0.01, end - t)));
    }
    if (spec.gain !== undefined) b.gain.value = spec.gain;
    return b;
  }
  var FKEYS = ['lp', 'hp', 'bp', 'bp2', 'pk'];
  var FTYPES = { lp: 'lowpass', hp: 'highpass', bp: 'bandpass', bp2: 'bandpass', pk: 'peaking' };
  function chain(c, o, t, end, src, g) {
    var n = src, i, k, f;
    for (i = 0; i < FKEYS.length; i++) {
      k = FKEYS[i];
      if (o[k]) { f = FL(c, FTYPES[k], o[k], t, end); n.connect(f); n = f; }
    }
    if (o.trem) { // amplitude tremolo [rate Hz, depth 0..1]
      var tg = G(c, 1 - o.trem[1] * 0.5), lfo = OSC(c, 'sine', o.trem[0]), lg = G(c, o.trem[1] * 0.5);
      lfo.connect(lg); lg.connect(tg.gain); n.connect(tg); n = tg;
      lfo.start(t); lfo.stop(end + 0.03);
    }
    n.connect(g);
  }
  function OUT(c, g, d, o) {
    g.connect(d);
    if (o.wet && d._wet) { var s = G(c, o.wet); g.connect(s); s.connect(d._wet); }
  }
  function glide(fp, f, t, end, o, mul) {
    var pts = o.fpts, i, v, tt;
    if (!pts && !o.f2) return;          // static pitch: keep the param un-automated (cheaper k-rate path)
    fp.setValueAtTime(f * mul, t);
    if (pts) {
      for (i = 0; i < pts.length; i++) {
        v = Math.max(1, pts[i][1] * PM * mul); tt = t + pts[i][0];
        if (o.lin) fp.linearRampToValueAtTime(v, tt); else fp.exponentialRampToValueAtTime(v, tt);
      }
    } else if (o.f2) {
      tt = t + (o.ft || Math.max(0.005, end - t)); v = Math.max(1, o.f2 * PM * mul);
      if (o.lin) fp.linearRampToValueAtTime(v, tt); else fp.exponentialRampToValueAtTime(v, tt);
    }
  }

  // Oscillator voice. o: w (sine|square|triangle|sawtooth|p25|p12), f, f2/ft | fpts, lin, uni/spread (unison), det,
  //   sub (sine one octave down, gain), vib [rate, cents, delay, rise], trem, lp/hp/bp/bp2/pk, env (a|sw, h, d, v), wet.
  function tone(c, d, t, o) {
    var g = G(c, 0), end = env(g.gain, t, o), n = o.uni || 1, f = o.f * PM, i, osc, lg = null;
    var mixer = (n > 1 || o.sub) ? G(c, n > 1 ? 1 / Math.sqrt(n) : 1) : null, head = mixer;
    if (o.vib) {
      var lfo = OSC(c, 'sine', o.vib[0]), vd = t + (o.vib[2] || 0);
      lg = G(c, 0);
      lg.gain.setValueAtTime(0, vd);
      lg.gain.linearRampToValueAtTime(o.vib[1], vd + (o.vib[3] || 0.2));
      lfo.connect(lg); lfo.start(t); lfo.stop(end + 0.03);
    }
    for (i = 0; i < n; i++) {
      osc = OSC(c, o.w, f);
      glide(osc.frequency, f, t, end, o, 1);
      osc.detune.value = (o.det || 0) + (n > 1 ? ((i / (n - 1)) * 2 - 1) * (o.spread || 8) : 0);
      if (lg) lg.connect(osc.detune);
      if (mixer) osc.connect(mixer); else head = osc;
      osc.start(t); osc.stop(end + 0.03);
    }
    if (o.sub) {
      var so = OSC(c, 'sine', f * 0.5), sg = G(c, o.sub);
      glide(so.frequency, f, t, end, o, 0.5);
      so.connect(sg); sg.connect(mixer);
      so.start(t); so.stop(end + 0.03);
    }
    chain(c, o, t, end, head, g);
    OUT(c, g, d, o);
    return end;
  }

  // Filtered noise burst. o: c ('w' white | 'p' pink | 'b' brown), rate, lp/hp/bp/..., env, trem, wet.
  function noise(c, d, t, o) {
    var src = c.createBufferSource(); cnt(1);
    src.buffer = nbuf(c, o.c || 'w'); src.loop = true;
    if (o.rate) src.playbackRate.value = o.rate;
    var g = G(c, 0), end = env(g.gain, t, o);
    chain(c, o, t, end, src, g);
    OUT(c, g, d, o);
    src.start(t, R() * 1.8); src.stop(end + 0.03);
    return end;
  }

  // 2-operator FM bell. o: f, ratio, idx (mod index), md (index decay time), env (a, h, d, v), lp..., wet.
  function bell(c, d, t, o) {
    var f = o.f * PM, g = G(c, 0), end = env(g.gain, t, { v: o.v, a: o.a || 0.002, h: o.h, d: o.d === undefined ? 0.6 : o.d });
    var car = OSC(c, o.w || 'sine', f), mod = OSC(c, 'sine', f * (o.ratio || 3.5)), mg = G(c, 0);
    var I = Math.max(0.5, (o.idx === undefined ? 2 : o.idx) * f);
    mg.gain.setValueAtTime(I, t);
    mg.gain.exponentialRampToValueAtTime(Math.max(0.5, I * 0.03), t + (o.md || Math.max(0.05, (end - t) * 0.5)));
    mod.connect(mg); mg.connect(car.frequency);
    if (o.det) car.detune.value = o.det;
    chain(c, o, t, end, car, g);
    OUT(c, g, d, o);
    car.start(t); mod.start(t); car.stop(end + 0.03); mod.stop(end + 0.03);
    return end;
  }

  // ── Drum kit (shared by music + SFX) ──
  var DR = {
    kick: function (c, d, t, v, k) {
      var hard = k === 'hard', soft = k === 'soft';
      return mx(
        tone(c, d, t, { w: 'sine', f: hard ? 190 : soft ? 120 : 160, f2: hard ? 42 : 48, ft: hard ? 0.1 : 0.12, a: 0.0015, d: hard ? 0.42 : soft ? 0.26 : 0.34, v: (soft ? 0.45 : 0.62) * v }),
        noise(c, d, t, { hp: hard ? 1800 : 3000, a: 0.0008, d: hard ? 0.02 : 0.01, v: (hard ? 0.32 : soft ? 0.07 : 0.2) * v }));
    },
    snare: function (c, d, t, v) {
      return mx(noise(c, d, t, { bp: { f: 1900, q: 0.6 }, a: 0.001, d: 0.17, v: 0.42 * v }),
        tone(c, d, t, { w: 'triangle', f: 240, f2: 165, ft: 0.06, a: 0.001, d: 0.08, v: 0.36 * v }));
    },
    clap: function (c, d, t, v) {
      var e = 0, i;
      for (i = 0; i < 3; i++) e = mx(e, noise(c, d, t + i * 0.011, { bp: { f: 1300, q: 1.1 }, a: 0.001, d: i === 2 ? 0.13 : 0.012, v: 0.3 * v }));
      return e;
    },
    hat: function (c, d, t, v, open) {
      return noise(c, d, t, { hp: { f: 7800, q: 1.1 }, a: 0.0008, d: open ? 0.24 : 0.035, v: (open ? 0.12 : 0.15) * v });
    },
    crash: function (c, d, t, v) {
      return mx(noise(c, d, t, { hp: 4200, a: 0.002, d: 1.5, v: 0.13 * v, wet: 0.25 }),
        noise(c, d, t, { bp: { f: 7800, q: 1.2 }, a: 0.001, d: 0.7, v: 0.08 * v }));
    },
    tom: function (c, d, t, v, f) {
      return mx(tone(c, d, t, { w: 'sine', f: f * 1.6, f2: f, ft: 0.1, a: 0.0015, d: 0.3, v: 0.5 * v }),
        noise(c, d, t, { lp: 2000, a: 0.001, d: 0.04, v: 0.08 * v }));
    },
    rim: function (c, d, t, v) {
      return mx(tone(c, d, t, { w: 'triangle', f: 1750, a: 0.001, d: 0.03, v: 0.12 * v }),
        noise(c, d, t, { bp: { f: 3200, q: 2.5 }, a: 0.0008, d: 0.022, v: 0.14 * v }));
    },
    shaker: function (c, d, t, v) { return noise(c, d, t, { bp: { f: 6500, q: 1.4 }, a: 0.012, d: 0.05, v: 0.07 * v }); }
  };

  // ── Composite helpers ──
  function brass(c, d, t, m, len, v, o) {
    o = o || EMPTY;
    var b = o.b || 1, a = o.a || 0.02;
    return tone(c, d, t, {
      w: 'sawtooth', uni: o.uni || 2, spread: o.spread || 8, f: m2f(m), a: a, h: Math.max(0.01, len - a), d: o.rel || 0.16, v: v,
      lp: { f: 380 * b, pts: [[0.05, 2600 * b], [Math.max(0.08, len), 1300 * b]], q: 1.2 },
      vib: len > 0.35 ? [5.2, 12, 0.2] : null, wet: o.wet, sub: o.sub
    });
  }
  function chime(c, d, t, ns, step, v) {
    var e = t, i, last = ns.length - 1;
    for (i = 0; i < ns.length; i++) {
      var tt = t + i * step, f = m2f(ns[i]), dec = i === last ? 0.38 : 0.12;
      e = mx(e, tone(c, d, tt, { w: 'p25', f: f, a: 0.002, d: dec, v: v, lp: { f: 6000, f2: 2500, t: dec } }));
      if (i >= last - 1) e = mx(e, bell(c, d, tt, { f: f * 2, ratio: 2, idx: 0.4, d: dec + 0.1, v: v * 0.45, wet: 0.3 }));
    }
    return e;
  }
  function sparkle(c, d, t, n, base, step, v, dir) { // pentatonic bell run (dir -1 = descending)
    var e = t, i, k, m;
    for (i = 0; i < n; i++) {
      k = dir < 0 ? n - 1 - i : i;
      m = base + PENTA[k % 5] + 12 * Math.floor(k / 5) - (dir < 0 ? 12 : 0);
      e = mx(e, bell(c, d, t + i * step, { f: m2f(m), ratio: 3.5, idx: 0.5, d: 0.32, v: v * (1 - i / (n * 1.8)), wet: 0.35 }));
    }
    return e;
  }
  function coinShower(c, d, t, n, span, v) { // n coin "tings" on 3 interleaved tick voices (≈9 nodes total)
    var e = t, k, i, lanes = Math.min(3, n), step = n > 1 ? span / (n - 1) : 0.1;
    for (k = 0; k < lanes; k++) {
      var times = [], fs = [], vs = [];
      for (i = k; i < n; i += lanes) { times.push(i * step + R() * step * 0.3); fs.push(2300 + R() * 2600); vs.push(0.6 + R() * 0.4); }
      e = mx(e, ticks(c, d, t, times, { w: 'triangle', fs: fs, vs: vs, v: v * 1.3, dur: Math.max(0.03, Math.min(0.22, lanes * step * 0.7 - 0.004)), wet: 0.25 }));
    }
    return e;
  }
  function crystal(c, d, t, v) {
    var e = mx(tone(c, d, t, { w: 'sine', f: 2637, a: 0.002, d: 0.6, v: 0.04 * v, vib: [6, 8, 0], wet: 0.4 }),
      tone(c, d, t + 0.02, { w: 'sine', f: 3951, a: 0.002, d: 0.5, v: 0.03 * v, wet: 0.4 }),
      noise(c, d, t, { hp: 8000, a: 0.005, d: 0.3, v: 0.02 * v })), i;
    return mx(e, ticks(c, d, t + 0.03, [0, 0.045, 0.09, 0.135], { w: 'sine', fs: rnds(4, 4000, 7000), dur: 0.04, v: 0.017 * v }));
  }
  function zap(c, d, t, f0, dur, v) { // jittery electric saw
    var pts = [], i, n = Math.max(3, Math.round(dur / 0.016));
    for (i = 1; i <= n; i++) pts.push([i * dur / n, f0 * (0.25 + R() * 1.1)]);
    return tone(c, d, t, { w: 'sawtooth', f: f0, fpts: pts, a: 0.001, h: dur * 0.5, d: dur * 0.5, v: v, hp: 500 });
  }
  // Many short blips on ONE oscillator + ONE noise chain (≈7 nodes for any count). times: increasing offsets (s),
  // spaced ≥ dur + 4 ms. o: w, f | fs[] (per-tick pitch), v, vs[] (per-tick level), dur, lp,
  //    nv (noise level, 0 = none), nf | nfs[] (noise band centre per tick), nq, ndur, wet.
  function ticks(c, d, t, times, o) {
    var last = t + times[times.length - 1], dur = o.dur || 0.02, nd = o.ndur || dur * 0.6, end = last + Math.max(dur, nd) + 0.01, i, ti, k, v;
    function bumps(p, len, lvl) {
      for (i = 0; i < times.length; i++) {
        ti = t + times[i]; v = Math.max(1e-4, lvl * (o.vs ? o.vs[i % o.vs.length] : 1));
        p.setValueAtTime(0, ti); p.linearRampToValueAtTime(v, ti + 0.0015);
        p.exponentialRampToValueAtTime(v * 0.001, ti + len); p.linearRampToValueAtTime(0, ti + len + 0.003);
      }
    }
    if (o.v !== 0) {
      var osc = OSC(c, o.w || 'p12', (o.fs ? o.fs[0] : o.f) * PM), g = G(c, 0), fq = osc.frequency, f0;
      if (o.fs || o.glide) {
        for (k = 0; k < times.length; k++) {
          f0 = (o.fs ? o.fs[k % o.fs.length] : o.f) * PM;
          fq.setValueAtTime(f0, t + times[k]);
          if (o.glide) fq.exponentialRampToValueAtTime(f0 * o.glide, t + times[k] + dur);
        }
      }
      bumps(g.gain, dur, o.v || 0.05);
      chain(c, { lp: o.lp }, t, end, osc, g); OUT(c, g, d, o);
      osc.start(t); osc.stop(end + 0.03);
    }
    if (o.nv) {
      var src = c.createBufferSource(), ng = G(c, 0), bp = BQ(c, 'bandpass', (o.nfs ? o.nfs[0] : o.nf || 3000) * PM, o.nq || 3); cnt(1);
      src.buffer = nbuf(c, 'w'); src.loop = true;
      if (o.nfs) for (k = 0; k < times.length; k++) bp.frequency.setValueAtTime(clampF(o.nfs[k % o.nfs.length] * PM), t + times[k]);
      bumps(ng.gain, nd, o.nv);
      src.connect(bp); bp.connect(ng); OUT(c, ng, d, o);
      src.start(t, R() * 1.8); src.stop(end + 0.03);
    }
    return end;
  }
  function rnds(n, a, b) { var r = [], i; for (i = 0; i < n; i++) r.push(a + R() * (b - a)); return r; }

  // Brass-trombone with plunger "wah". o: vib [rate, cents, rise], wobble (filter Hz), bend [cents, over], rel, wet.
  function trombone(c, d, t, m, len, v, o) {
    o = o || EMPTY;
    var f = m2f(m) * PM, g = G(c, 0), rel = o.rel || 0.1;
    var end = env(g.gain, t, { a: 0.045, v: v, h: Math.max(0.02, len - 0.045 - rel * 0.3), d: rel });
    var mix = G(c, 0.5), lp = BQ(c, 'lowpass', 300, 4.5), pk = BQ(c, 'peaking', 1100, 1.2), fp = lp.frequency, i;
    pk.gain.value = 5;
    fp.setValueAtTime(260, t);
    fp.exponentialRampToValueAtTime(1650, t + 0.075);
    fp.exponentialRampToValueAtTime(900, t + Math.max(0.12, len * 0.6));
    fp.exponentialRampToValueAtTime(420, end);
    var vg = null;
    if (o.vib) {
      var lfo = OSC(c, 'sine', o.vib[0]), wg = G(c, 0);
      vg = G(c, 0);
      vg.gain.setValueAtTime(0, t + 0.2);
      vg.gain.linearRampToValueAtTime(o.vib[1], t + Math.min(len, 0.2 + (o.vib[2] || 0.6)));
      wg.gain.setValueAtTime(0, t + 0.2);
      wg.gain.linearRampToValueAtTime(o.wobble || 360, t + Math.min(len, 0.8));
      lfo.connect(vg); lfo.connect(wg); wg.connect(fp);
      lfo.start(t); lfo.stop(end + 0.03);
    }
    var WS = [['sawtooth', -7, 1], ['sawtooth', 7, 1], ['square', 0, 0.35]];
    for (i = 0; i < 3; i++) {
      var os = OSC(c, WS[i][0], f), dt = os.detune, base = WS[i][1];
      dt.setValueAtTime(base - 55, t);
      dt.linearRampToValueAtTime(base, t + 0.07);                 // lip "scoop" into each note
      if (o.bend) { dt.setValueAtTime(base, t + Math.max(0.1, len - o.bend[1])); dt.linearRampToValueAtTime(base + o.bend[0], end); }
      if (vg) vg.connect(dt);
      if (WS[i][2] < 1) { var gi = G(c, WS[i][2]); os.connect(gi); gi.connect(mix); } else os.connect(mix);
      os.start(t); os.stop(end + 0.03);
    }
    mix.connect(lp); lp.connect(pk); pk.connect(g);
    OUT(c, g, d, o);
    return end;
  }
  function sz(E, def) { return clamp((E.r || def || 90) / 100, 0.5, 1.7); }

  // ══════════════════════════════════════════════════════════════
  //  SFX library — def(name, category, meta, fn(ctx, dest, when, opts) → endTime, variants?)
  //  meta: fam (throttle family), prio (0 frequent … 3 never dropped), gap (s), max (voices/family),
  //        pr (pitch random ±), once (dedupe window), duck [amount, hold], fx (side effect fn)
  // ══════════════════════════════════════════════════════════════
  var LIB = {}, ORDER = [];
  function def(name, cat, meta, fn, variants) {
    LIB[name] = {
      name: name, cat: cat, fn: fn, fam: meta.fam || name, prio: meta.prio === undefined ? 2 : meta.prio,
      gap: meta.gap === undefined ? 0.03 : meta.gap, max: meta.max || 4, pr: meta.pr === undefined ? 0.012 : meta.pr,
      once: meta.once || 0, duck: meta.duck || null, fx: meta.fx || null, variants: variants || null, gain: meta.g || 1
    };
    ORDER.push(name);
  }
  var A0 = { fam: 'atk', prio: 0, gap: 0.028, max: 5, pr: 0.05 };   // commons/rares/epics: constant, tiny
  var A1 = { fam: 'atk2', prio: 1, gap: 0.05, max: 4, pr: 0.04 };   // heavy hitters / legends / myths

  // ── UI ──
  def('click', 'ui', { gap: 0.02 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 1400, f2: 700, ft: 0.03, a: 0.001, d: 0.045, v: 0.11 }),
      noise(c, d, t, { hp: 4000, a: 0.0008, d: 0.008, v: 0.035 }));
  });
  def('open', 'ui', {}, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 380, f2: 920, ft: 0.1, a: 0.005, d: 0.12, v: 0.08 }),
      noise(c, d, t, { bp: { f: 700, f2: 2500, q: 0.9 }, sw: 0.08, d: 0.08, v: 0.04 }),
      bell(c, d, t + 0.06, { f: 1760, ratio: 2, idx: 0.5, d: 0.22, v: 0.028 }));
  });
  def('close', 'ui', {}, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 900, f2: 380, ft: 0.09, a: 0.003, d: 0.1, v: 0.07 }),
      noise(c, d, t, { bp: { f: 2500, f2: 700, q: 0.9 }, a: 0.004, d: 0.08, v: 0.03 }));
  });
  def('error', 'ui', { once: 0.12 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'p25', f: 196, a: 0.003, h: 0.07, d: 0.04, v: 0.1, lp: 1400 }),
      tone(c, d, t + 0.13, { w: 'p25', f: 185, a: 0.003, h: 0.09, d: 0.06, v: 0.1, lp: 1300 }));
  });
  def('toggle', 'ui', {}, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'p25', f: 1046, a: 0.001, d: 0.03, v: 0.05, lp: 4000 }),
      tone(c, d, t + 0.045, { w: 'p25', f: 1568, a: 0.001, d: 0.05, v: 0.05, lp: 4000 }));
  });
  def('select', 'ui', {}, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'triangle', f: 880, f2: 1320, ft: 0.05, a: 0.002, d: 0.07, v: 0.09 }),
      bell(c, d, t + 0.02, { f: 2637, ratio: 2, idx: 0.5, d: 0.15, v: 0.03 }));
  });
  def('drop', 'ui', {}, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 340, f2: 160, ft: 0.07, a: 0.002, d: 0.09, v: 0.12 }),
      noise(c, d, t, { lp: 1500, a: 0.001, d: 0.04, v: 0.06 }));
  });
  def('coin', 'loot', { fam: 'coin', gap: 0.06, max: 3, pr: 0.02 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'p25', f: 988, a: 0.002, h: 0.05, d: 0.02, v: 0.065, lp: 6000 }),
      tone(c, d, t + 0.06, { w: 'p25', f: 1319, a: 0.002, h: 0.05, d: 0.26, v: 0.065, lp: 6000 }));
  });
  def('countdown', 'system', { prio: 3, once: 0.15 }, function (c, d, t, E) {
    var f = m2f(81);
    return mx(tone(c, d, t, { w: 'p25', f: f, a: 0.003, h: 0.07, d: 0.16, v: E.n === 1 ? 0.11 : 0.1, lp: 5000 }),
      tone(c, d, t, { w: 'sine', f: f * 2, a: 0.003, d: 0.12, v: 0.03 }),
      noise(c, d, t, { hp: 5000, a: 0.001, d: 0.015, v: 0.03 }));
  }, [{ n: 3 }, { n: 1 }]);
  def('go', 'system', { prio: 3, once: 0.2 }, function (c, d, t) {
    var e = mx(DR.snare(c, d, t, 0.6), DR.crash(c, d, t, 0.6), DR.kick(c, d, t, 0.7),
      noise(c, d, t, { bp: { f: 1000, f2: 6000, q: 1 }, a: 0.01, d: 0.3, v: 0.07 }),
      tone(c, d, t, { w: 'sine', f: m2f(93), a: 0.003, h: 0.15, d: 0.3, v: 0.03 })), ns = [81, 85, 88], i;
    for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t, { w: 'p25', f: m2f(ns[i]), a: 0.003, h: 0.2, d: 0.35, v: 0.06, lp: 6000, wet: 0.25 }));
    return e;
  });

  // ── Attacks (fire constantly — subtle & tiny) ──
  def('atk_arrow', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 2600, f2: 5400, q: 1.4 }, a: 0.004, d: 0.07, v: 0.09 }),
      tone(c, d, t, { w: 'triangle', f: 1040, f2: 640, a: 0.0015, d: 0.04, v: 0.035 }));
  });
  def('atk_bomb', 'atk', A0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 240, f2: 150, a: 0.002, d: 0.09, v: 0.08 }),
      noise(c, d, t, { bp: { f: 900, q: 0.8 }, a: 0.002, d: 0.05, v: 0.05 }),
      noise(c, d, t + 0.01, { hp: 5000, a: 0.01, d: 0.08, v: 0.02 }));
  });
  def('atk_ice', 'atk', A0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'triangle', f: 2350, f2: 1900, a: 0.0015, d: 0.06, v: 0.045 }),
      tone(c, d, t, { w: 'sine', f: 3520, a: 0.0015, d: 0.04, v: 0.02 }),
      noise(c, d, t, { hp: 6000, a: 0.001, d: 0.03, v: 0.025 }));
  });
  def('atk_hammer', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 700, f2: 350, q: 1.2 }, a: 0.01, d: 0.07, v: 0.07 }),
      tone(c, d, t + 0.02, { w: 'sine', f: 130, f2: 80, a: 0.002, d: 0.06, v: 0.06 }));
  });
  def('atk_coin', 'atk', A0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'p12', f: 1760, a: 0.0015, d: 0.035, v: 0.035, lp: 5000 }),
      tone(c, d, t + 0.035, { w: 'p12', f: 2349, a: 0.0015, d: 0.06, v: 0.035, lp: 5000 }));
  });
  def('atk_bolt', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 2400, f2: 4800, q: 1.2 }, a: 0.002, d: 0.045, v: 0.07 }),
      tone(c, d, t, { w: 'triangle', f: 760, f2: 360, a: 0.001, d: 0.04, v: 0.05 }));
  });
  def('atk_fire', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { lp: { f: 900, f2: 3200 }, a: 0.012, d: 0.12, v: 0.08 }),
      tone(c, d, t, { w: 'sine', f: 180, f2: 260, a: 0.006, d: 0.1, v: 0.025 }));
  });
  def('atk_frostorb', 'atk', A0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 900, f2: 1500, a: 0.006, d: 0.1, v: 0.04 }),
      noise(c, d, t, { hp: 5500, a: 0.004, d: 0.06, v: 0.03 }),
      tone(c, d, t + 0.04, { w: 'triangle', f: 2637, a: 0.001, d: 0.05, v: 0.015 }));
  });
  def('atk_mace', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 550, q: 1 }, a: 0.008, d: 0.08, v: 0.08 }),
      tone(c, d, t + 0.015, { w: 'sine', f: 170, f2: 90, a: 0.002, d: 0.08, v: 0.07 }));
  });
  def('atk_card', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { hp: 4200, a: 0.001, d: 0.025, v: 0.06 }),
      tone(c, d, t, { w: 'p25', f: 1250, f2: 1850, a: 0.001, d: 0.03, v: 0.022, lp: 4000 }));
  });
  def('atk_frostnova', 'atk', A0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 1400, f2: 3200, q: 1.2 }, a: 0.01, d: 0.12, v: 0.05 }),
      tone(c, d, t, { w: 'triangle', f: 1320, f2: 1760, a: 0.004, d: 0.08, v: 0.02 }));
  });
  def('atk_lightning', 'atk', A0, function (c, d, t) {
    return mx(zap(c, d, t, 1900, 0.07, 0.035), noise(c, d, t, { hp: 3200, a: 0.001, d: 0.04, v: 0.04 }));
  });
  def('atk_poison', 'atk', A0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 280, f2: 720, a: 0.003, d: 0.06, v: 0.06, lp: 2000 }),
      tone(c, d, t + 0.045, { w: 'sine', f: 360, f2: 900, a: 0.003, d: 0.05, v: 0.045, lp: 2200 }));
  });
  def('atk_snipe', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { hp: 1600, a: 0.0008, d: 0.07, v: 0.12 }),
      tone(c, d, t, { w: 'sine', f: 190, f2: 55, a: 0.001, d: 0.11, v: 0.1 }),
      noise(c, d, t + 0.01, { lp: 900, a: 0.004, h: 0.02, d: 0.25, v: 0.035, wet: 0.3 }));
  });
  def('atk_cannon', 'atk', A1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 120, f2: 42, a: 0.0015, d: 0.2, v: 0.13 }),
      noise(c, d, t, { lp: { f: 1200, f2: 300 }, a: 0.002, d: 0.16, v: 0.09 }),
      noise(c, d, t, { hp: 3000, a: 0.001, d: 0.02, v: 0.05 }));
  });
  def('atk_windarrow', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 1800, f2: 5200, q: 2 }, a: 0.006, d: 0.1, v: 0.07 }),
      tone(c, d, t, { w: 'sine', f: 1100, f2: 1900, a: 0.004, d: 0.06, v: 0.025 }),
      noise(c, d, t + 0.03, { hp: 7000, a: 0.002, d: 0.04, v: 0.02 }));
  });
  def('atk_fireball', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { lp: { f: 700, f2: 2600 }, a: 0.015, d: 0.14, v: 0.09 }),
      tone(c, d, t, { w: 'sine', f: 210, f2: 120, a: 0.004, d: 0.12, v: 0.045 }));
  });
  def('atk_meteor', 'atk', A1, function (c, d, t) {   // the cast ("meteor called!"); aoe_meteor brings whistle + impact
    return mx(tone(c, d, t, { w: 'sine', f: 330, f2: 990, ft: 0.18, sw: 0.12, d: 0.12, v: 0.05, vib: [11, 40, 0, 0.05] }),
      noise(c, d, t, { bp: { f: 700, f2: 2600, q: 1.5 }, sw: 0.12, d: 0.12, v: 0.035 }),
      tone(c, d, t, { w: 'sine', f: 70, a: 0.03, d: 0.25, v: 0.05 }));
  });
  def('atk_icebeam', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { hp: 4500, a: 0.01, d: 0.1, v: 0.045 }),
      tone(c, d, t, { w: 'sine', f: 2600, a: 0.004, h: 0.04, d: 0.1, v: 0.02, vib: [9, 30, 0, 0.05] }),
      tone(c, d, t, { w: 'sine', f: 3100, a: 0.004, d: 0.12, v: 0.015 }));
  });
  def('atk_storm', 'atk', A1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sawtooth', f: 950, f2: 220, a: 0.001, d: 0.09, v: 0.04, hp: 300 }),
      noise(c, d, t, { bp: { f: 2000, q: 1 }, a: 0.001, d: 0.06, v: 0.05 }),
      tone(c, d, t, { w: 'sine', f: 75, a: 0.01, d: 0.16, v: 0.05 }));
  });
  def('atk_star', 'atk', A1, function (c, d, t) {
    return mx(bell(c, d, t, { f: 2093, ratio: 2, idx: 0.5, d: 0.12, v: 0.035 }),
      bell(c, d, t + 0.035, { f: 3136, ratio: 2, idx: 0.5, d: 0.14, v: 0.03 }));
  });
  def('atk_dragonfire', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { lp: { f: 400, f2: 2000 }, a: 0.02, d: 0.24, v: 0.1 }),
      tone(c, d, t, { w: 'sawtooth', f: 95, f2: 70, a: 0.01, d: 0.2, v: 0.05, lp: 600 }));
  });
  def('atk_clock', 'atk', A1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'p12', f: R() < 0.5 ? 2400 : 1800, a: 0.001, d: 0.015, v: 0.05 }),
      tone(c, d, t, { w: 'sine', f: 1200, a: 0.001, d: 0.03, v: 0.03 }),
      noise(c, d, t, { bp: { f: 4000, q: 5 }, a: 0.0008, d: 0.01, v: 0.04 }));
  });
  def('atk_zeus', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { hp: 1100, a: 0.001, d: 0.12, v: 0.1 }),
      zap(c, d, t, 2400, 0.1, 0.05),
      tone(c, d, t, { w: 'sine', f: 62, a: 0.004, d: 0.22, v: 0.09 }));
  });
  def('atk_slash', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 5000, f2: 8000, q: 4 }, a: 0.002, d: 0.05, v: 0.07 }),
      noise(c, d, t + 0.05, { bp: { f: 4500, f2: 7000, q: 4 }, a: 0.002, d: 0.05, v: 0.06 }),
      tone(c, d, t + 0.01, { w: 'sine', f: 3300, a: 0.001, d: 0.08, v: 0.015 }));
  });
  def('atk_dice', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 2500, q: 4 }, a: 0.001, d: 0.02, v: 0.07 }),
      noise(c, d, t + 0.05, { bp: { f: 3100, q: 4 }, a: 0.001, d: 0.02, v: 0.06 }),
      tone(c, d, t, { w: 'triangle', f: 950, a: 0.001, d: 0.015, v: 0.03 }));
  });
  def('atk_plague', 'atk', A1, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 800, q: 2.5 }, a: 0.02, d: 0.14, v: 0.05, trem: [30, 0.6] }),
      tone(c, d, t + 0.03, { w: 'sine', f: 380, f2: 820, a: 0.003, d: 0.05, v: 0.04 }));
  });
  def('atk_holy', 'atk', A1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 1046, a: 0.004, d: 0.14, v: 0.03 }),
      tone(c, d, t, { w: 'sine', f: 1318, a: 0.004, d: 0.14, v: 0.025 }),
      noise(c, d, t, { hp: 7000, a: 0.002, d: 0.06, v: 0.02 }),
      bell(c, d, t + 0.02, { f: 2093, ratio: 2, idx: 0.4, d: 0.2, v: 0.02 }));
  });
  def('atk_void', 'atk', A1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 320, f2: 80, a: 0.004, d: 0.18, v: 0.065 }),
      tone(c, d, t, { w: 'sawtooth', f: 160, a: 0.01, d: 0.14, v: 0.025, lp: 500 }));
  });
  def('chain', 'atk', { fam: 'chain', prio: 0, gap: 0.08, max: 2, pr: 0.05 }, function (c, d, t) {
    return mx(zap(c, d, t, 1800, 0.14, 0.04),
      noise(c, d, t, { hp: 3000, a: 0.002, h: 0.06, d: 0.06, v: 0.045, trem: [55, 0.9] }));
  });
  def('chain_big', 'atk', { fam: 'chain', prio: 1, gap: 0.12, max: 2, pr: 0.04 }, function (c, d, t) {
    return mx(zap(c, d, t, 2200, 0.18, 0.06),
      noise(c, d, t, { hp: 1500, a: 0.001, d: 0.08, v: 0.11 }),
      noise(c, d, t, { hp: 3000, a: 0.002, h: 0.08, d: 0.08, v: 0.05, trem: [60, 0.9] }),
      noise(c, d, t + 0.02, { c: 'b', lp: 400, a: 0.02, d: 0.6, v: 0.12, wet: 0.3 }));
  });

  // ── Hits ──
  var H0 = { fam: 'hit', prio: 0, gap: 0.04, max: 4, pr: 0.06 };
  def('hit', 'hit', H0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 1500, q: 1.2 }, a: 0.001, d: 0.03, v: 0.07 }),
      tone(c, d, t, { w: 'sine', f: 260, f2: 120, a: 0.001, d: 0.045, v: 0.08 }));
  });
  def('hit_magic', 'hit', H0, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 1500, f2: 900, a: 0.001, d: 0.05, v: 0.045 }),
      noise(c, d, t, { hp: 5000, a: 0.001, d: 0.025, v: 0.035 }));
  });
  def('hit_true', 'hit', H0, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 3500, q: 3 }, a: 0.001, d: 0.03, v: 0.06 }),
      tone(c, d, t, { w: 'triangle', f: 2200, f2: 1800, a: 0.001, d: 0.04, v: 0.03 }));
  });
  def('crit', 'hit', { fam: 'crit', prio: 1, gap: 0.06, max: 3, pr: 0.04 }, function (c, d, t) {
    return mx(noise(c, d, t, { hp: 2500, a: 0.001, d: 0.05, v: 0.1 }),
      tone(c, d, t, { w: 'p25', f: 1600, f2: 2400, a: 0.001, d: 0.05, v: 0.04, lp: 5000 }),
      tone(c, d, t, { w: 'sine', f: 3200, a: 0.001, d: 0.12, v: 0.03 }),
      tone(c, d, t, { w: 'sine', f: 150, f2: 70, a: 0.001, d: 0.06, v: 0.08 }));
  });

  // ── AoE impacts ──
  var AO0 = { fam: 'aoe', prio: 0, gap: 0.06, max: 3, pr: 0.05 };
  var AO1 = { fam: 'aoeBig', prio: 1, gap: 0.1, max: 3, pr: 0.03 };
  var RVAR = [{ r: 60 }, { r: 150 }];
  def('aoe_explode', 'aoe', AO0, function (c, d, t, E) {
    var s = sz(E, 70), k = 1 / Math.sqrt(s);
    return mx(tone(c, d, t, { w: 'sine', f: 130 * k, f2: 42, ft: 0.25, a: 0.0015, d: 0.3 * s, v: 0.19 }),
      noise(c, d, t, { lp: { f: 2200 * k, f2: 280, t: 0.35 * s }, a: 0.002, d: 0.35 * s, v: 0.16 }),
      noise(c, d, t, { hp: 3500, a: 0.001, d: 0.06, v: 0.06 }),
      noise(c, d, t, { c: 'b', lp: 500, a: 0.01, d: 0.4 * s, v: 0.08 }));
  }, RVAR);
  def('aoe_frostnova', 'aoe', AO0, function (c, d, t, E) {
    var s = sz(E, 100), e = mx(noise(c, d, t, { hp: { f: 3000, f2: 6500 }, a: 0.005, d: 0.3 * s, v: 0.07 }),
      tone(c, d, t, { w: 'sine', f: 220, f2: 90, a: 0.002, d: 0.15, v: 0.08 })), ns = [2093, 2637, 3136], i;
    for (i = 0; i < 3; i++) e = mx(e, bell(c, d, t + i * 0.025, { f: ns[i], ratio: 1.5, idx: 0.6, d: 0.4, v: 0.028, wet: 0.4 }));
    return e;
  }, RVAR);
  def('aoe_freeze', 'aoe', AO1, function (c, d, t) {
    var e = mx(noise(c, d, t, { bp: { f: 1100, q: 1 }, a: 0.001, d: 0.08, v: 0.1 }),
      noise(c, d, t, { hp: { f: 5000, f2: 9000 }, sw: 0.15, d: 0.3, v: 0.05, wet: 0.4 }),
      tone(c, d, t + 0.05, { w: 'sine', f: 2637, a: 0.01, h: 0.2, d: 0.5, v: 0.015, vib: [7, 25, 0.05], wet: 0.5 })), i;
    return mx(e, ticks(c, d, t + 0.02, [0, 0.04, 0.08, 0.12, 0.16, 0.2], { w: 'sine', fs: rnds(6, 3000, 5500), dur: 0.035, v: 0.025 }));
  });
  def('aoe_meteor', 'aoe', AO1, function (c, d, t, E) {
    var s = sz(E, 140), T = t + 0.2, e = mx(
      tone(c, d, t, { w: 'sine', f: 1900, f2: 380, a: 0.01, d: 0.2, v: 0.05 }),
      tone(c, d, T, { w: 'sine', f: 95, f2: 30, ft: 0.5, a: 0.0015, d: 0.6 * s, v: 0.28 }),
      noise(c, d, T, { lp: { f: 1600, f2: 180, t: 0.6 }, a: 0.002, d: 0.7 * s, v: 0.22, wet: 0.3 }),
      noise(c, d, T, { hp: 2500, a: 0.001, d: 0.1, v: 0.08 })), i;
    return mx(e, ticks(c, d, T + 0.05, [0, 0.06 + R() * 0.03, 0.14 + R() * 0.04, 0.23 + R() * 0.04, 0.32 + R() * 0.03], { v: 0, nv: 0.03, nf: 1500, nq: 2, ndur: 0.02 }));
  }, RVAR);
  def('aoe_poison', 'aoe', AO0, function (c, d, t) {
    var times = [0, 0.075, 0.15, 0.225, 0.3].map(function (x) { return x + R() * 0.008; });
    return mx(noise(c, d, t, { bp: { f: 650, q: 1.5 }, a: 0.05, d: 0.35, v: 0.04, trem: [9, 0.5] }),
      ticks(c, d, t, times, { w: 'sine', fs: rnds(5, 260, 460), glide: 2.4, dur: 0.06, v: 0.045, lp: 2500 }));   // bubbles
  });
  def('aoe_holy', 'aoe', AO1, function (c, d, t) {
    var e = mx(noise(c, d, t, { hp: 8000, a: 0.01, d: 0.4, v: 0.025 }),
      bell(c, d, t, { f: 2093, ratio: 2, idx: 0.7, d: 0.8, v: 0.03, wet: 0.5 }),
      tone(c, d, t, { w: 'sine', f: 260, f2: 130, a: 0.002, d: 0.12, v: 0.07 })), ns = [1046, 1318, 1568, 2093], i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t, { w: 'sine', f: ns[i], a: 0.02, h: 0.1, d: 0.6, v: 0.022, wet: 0.5 }));
    return e;
  });
  def('aoe_blackhole', 'aoe', AO1, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 480, f2: 40, ft: 0.7, sw: 0.6, d: 0.2, v: 0.17 }),
      noise(c, d, t, { lp: { f: 5000, f2: 90, t: 0.7 }, sw: 0.6, d: 0.15, v: 0.15 }),
      tone(c, d, t + 0.62, { w: 'sine', f: 80, f2: 30, a: 0.002, d: 0.45, v: 0.3 }));
  });
  def('aoe_dice6', 'aoe', AO1, function (c, d, t) {
    var e = mx(noise(c, d, t, { bp: { f: 2500, q: 2 }, a: 0.001, d: 0.05, v: 0.06 }),
      tone(c, d, t, { w: 'sine', f: 200, f2: 80, a: 0.001, d: 0.1, v: 0.1 }),
      coinShower(c, d, t + 0.08, 8, 0.35, 0.045)), ns = [84, 88, 91, 96], i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t + i * 0.035, { w: 'p25', f: m2f(ns[i]), a: 0.001, d: i === 3 ? 0.25 : 0.08, v: 0.045, lp: 6000 }));
    return e;
  });
  def('aoe_dragonfire', 'aoe', AO1, function (c, d, t) {
    var e = mx(noise(c, d, t, { lp: { f: 300, pts: [[0.08, 2600], [0.6, 500]] }, a: 0.03, d: 0.55, v: 0.17, wet: 0.3 }),
      tone(c, d, t, { w: 'sawtooth', uni: 2, f: 72, a: 0.03, h: 0.2, d: 0.35, v: 0.07, lp: 450, trem: [22, 0.5] }),
      noise(c, d, t, { c: 'b', lp: 600, a: 0.01, d: 0.4, v: 0.1 })), i;
    return mx(e, ticks(c, d, t + 0.03, rnds(6, 0, 0.06).map(function (x, k) { return k * 0.08 + x; }), { v: 0, nv: 0.04, nf: 4500, nq: 0.8, ndur: 0.01 }));   // crackle
  });
  def('aoe_smite', 'aoe', AO1, function (c, d, t) {
    var e = mx(bell(c, d, t, { f: 523, ratio: 3.5, idx: 2.5, d: 1.0, v: 0.08, wet: 0.4 }),
      noise(c, d, t, { hp: 2000, a: 0.001, d: 0.12, v: 0.1 }),
      tone(c, d, t, { w: 'sine', f: 110, f2: 45, a: 0.0015, d: 0.35, v: 0.22 })), ns = [1046, 1318, 1568], i;
    for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t + 0.02, { w: 'sine', f: ns[i], a: 0.01, d: 0.5, v: 0.02, wet: 0.5 }));
    return e;
  });

  // ── Kills ──
  var MONK = { slime: 'squish', mushroom: 'squish', sporeling: 'squish', bat: 'squeak', imp: 'squeak', goblin: 'pop',
    turtle: 'rock', golemite: 'rock', mimic: 'rock', ghost: 'ghost', skeleton: 'bone', goldgoblin: 'gold', luckydragon: 'gold' };
  var MONP = { slime: 1, bat: 1.3, goblin: 1.05, turtle: 0.85, ghost: 1.1, mushroom: 0.9, sporeling: 1.5, imp: 1.15,
    golemite: 0.7, skeleton: 1, goldgoblin: 1.2, mimic: 0.9, luckydragon: 0.85 };
  def('kill', 'kill', { fam: 'kill', prio: 0, gap: 0.035, max: 4, pr: 0.05 }, function (c, d, t, E) {
    var mt = E.mt || 'slime', k = MONP[mt] || 1, kind = MONK[mt] || 'pop', e, i;
    switch (kind) {
      case 'squish':
        return mx(tone(c, d, t, { w: 'sine', f: 700 * k, f2: 260 * k, ft: 0.08, a: 0.002, d: 0.09, v: 0.1, lp: 2000 }),
          tone(c, d, t + 0.03, { w: 'sine', f: 300 * k, f2: 900 * k, a: 0.002, d: 0.04, v: 0.05 }),
          noise(c, d, t, { lp: 900, a: 0.002, d: 0.05, v: 0.04 }));
      case 'rock':
        e = mx(noise(c, d, t, { lp: { f: 1200, f2: 300 }, a: 0.002, d: 0.18, v: 0.12 }),
          tone(c, d, t, { w: 'sine', f: 160 * k, f2: 60, a: 0.002, d: 0.14, v: 0.12 }));
        for (i = 0; i < 3; i++) e = mx(e, noise(c, d, t + 0.03 + i * 0.035, { bp: { f: 2000, q: 2 }, a: 0.001, d: 0.02, v: 0.03 }));
        return e;
      case 'ghost':
        return mx(tone(c, d, t, { w: 'sine', f: 900 * k, f2: 300 * k, ft: 0.25, a: 0.01, d: 0.28, v: 0.06, vib: [7, 40, 0, 0.05] }),
          noise(c, d, t, { bp: { f: 1800, f2: 600, q: 2 }, a: 0.01, d: 0.25, v: 0.04, wet: 0.3 }));
      case 'bone':
        return ticks(c, d, t, [0, 0.038, 0.076], { w: 'square', fs: [1400, 1250, 1100], dur: 0.02, v: 0.03, lp: 4000, nv: 0.05, nf: 2500, nq: 4, ndur: 0.015 });
      case 'gold':
        return mx(tone(c, d, t, { w: 'sine', f: 520, f2: 1150, a: 0.002, d: 0.06, v: 0.08 }),
          bell(c, d, t + 0.02, { f: 2637, ratio: 2, idx: 0.6, d: 0.25, v: 0.05 }),
          bell(c, d, t + 0.07, { f: 3520, ratio: 2, idx: 0.6, d: 0.3, v: 0.045 }));
      case 'squeak':
        return mx(tone(c, d, t, { w: 'sine', f: 520 * k, f2: 1150 * k, a: 0.002, d: 0.06, v: 0.09 }),
          tone(c, d, t, { w: 'p12', f: 1800 * k, f2: 2600 * k, a: 0.001, d: 0.04, v: 0.025, lp: 5000 }));
      default:
        return mx(tone(c, d, t, { w: 'sine', f: 480 * k, f2: 1150 * k, ft: 0.05, a: 0.002, d: 0.07, v: 0.1 }),
          noise(c, d, t, { bp: { f: 2200 * k, q: 1.5 }, a: 0.001, d: 0.035, v: 0.05 }));
    }
  }, [{ mt: 'slime' }, { mt: 'bat' }, { mt: 'goblin' }, { mt: 'golemite' }, { mt: 'ghost' }, { mt: 'skeleton' }, { mt: 'goldgoblin' }]);
  def('kill_boss', 'kill', { prio: 3, duck: [0.5, 1.6] }, function (c, d, t) {
    var e = mx(tone(c, d, t, { w: 'sine', f: 110, f2: 30, ft: 0.8, a: 0.002, d: 1.1, v: 0.45 }),
      noise(c, d, t, { lp: { f: 3000, f2: 200, t: 1.0 }, a: 0.003, d: 1.2, v: 0.3, wet: 0.4 }),
      noise(c, d, t, { hp: 3000, a: 0.001, d: 0.25, v: 0.1 }),
      DR.crash(c, d, t + 0.02, 0.9)), ns = [60, 64, 67, 72], i;
    for (i = 0; i < 4; i++) e = mx(e, brass(c, d, t + 0.14, ns[i], 0.55, 0.06, { wet: 0.3 }));
    e = mx(e, tone(c, d, t + 0.14, { w: 'p25', f: m2f(84), a: 0.01, h: 0.45, d: 0.4, v: 0.04, lp: 5000, vib: [5.5, 14, 0.2] }));
    return mx(e, coinShower(c, d, t + 0.25, 10, 0.7, 0.04));
  });
  def('spawn', 'kill', { fam: 'spawn', prio: 0, gap: 0.3, max: 1, pr: 0.06 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 280, f2: 560, ft: 0.08, a: 0.005, d: 0.1, v: 0.035, lp: 1600 }),
      noise(c, d, t, { bp: { f: 900, q: 2 }, a: 0.003, d: 0.06, v: 0.015 }));
  });
  def('spawn_boss', 'boss', { prio: 3, once: 0.5, duck: [0.45, 1.8] }, function (c, d, t) {
    var e = mx(tone(c, d, t, { w: 'sine', f: 65, f2: 30, ft: 1.2, a: 0.003, d: 1.4, v: 0.45 }),
      noise(c, d, t, { lp: { f: 1500, f2: 100, t: 1.0 }, a: 0.002, d: 1.0, v: 0.28, wet: 0.5 }),
      tone(c, d, t + 0.05, { w: 'sawtooth', uni: 3, spread: 30, f: 55, a: 0.15, h: 0.6, d: 0.6, v: 0.09, lp: { f: 200, pts: [[0.3, 900], [1.3, 250]], q: 2 }, trem: [14, 0.5] }),
      DR.crash(c, d, t, 0.7)), ns = [38, 45, 50], i;
    for (i = 0; i < 3; i++) e = mx(e, brass(c, d, t + 0.05, ns[i], 0.5, 0.055, { b: 0.55, rel: 0.8, wet: 0.35 }));
    return e;
  });

  // ── Summons (arpeggio rises with rarity) ──
  def('summon_0', 'summon', { prio: 2 }, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 700, f2: 3000, q: 1 }, a: 0.03, d: 0.15, v: 0.05 }), chime(c, d, t + 0.02, [76, 84], 0.07, 0.08));
  });
  def('summon_1', 'summon', { prio: 2 }, function (c, d, t) {
    return mx(noise(c, d, t, { bp: { f: 800, f2: 4000, q: 1 }, a: 0.03, d: 0.18, v: 0.05 }), chime(c, d, t + 0.02, [79, 84, 88], 0.065, 0.085),
      noise(c, d, t + 0.1, { hp: 6000, a: 0.02, d: 0.3, v: 0.025, wet: 0.3 }));
  });
  def('summon_2', 'summon', { prio: 2 }, function (c, d, t) {
    var e = mx(noise(c, d, t, { bp: { f: 600, f2: 5000, q: 1.2 }, a: 0.04, d: 0.22, v: 0.055 }), chime(c, d, t + 0.02, [72, 76, 79, 84, 88], 0.055, 0.085),
      noise(c, d, t + 0.15, { hp: 7000, sw: 0.2, d: 0.4, v: 0.03, wet: 0.4 })), ns = [84, 88, 91], i;
    for (i = 0; i < 3; i++) e = mx(e, bell(c, d, t + 0.3, { f: m2f(ns[i]), ratio: 2, idx: 0.5, d: 0.7, v: 0.04, wet: 0.4 }));
    return e;
  });
  def('summon_3', 'summon', { prio: 3, duck: [0.45, 1.4] }, function (c, d, t) {          // 전설: shiny fanfare
    var e = mx(noise(c, d, t, { bp: { f: 500, f2: 6000, t: 0.3, q: 1.2 }, sw: 0.3, d: 0.04, v: 0.09 }),
      tone(c, d, t, { w: 'sine', f: 400, f2: 1600, ft: 0.3, sw: 0.3, d: 0.04, v: 0.05 }));
    var T = t + 0.32, ch = [72, 76, 79], i;
    e = mx(e, brass(c, d, T, 67, 0.09, 0.09), brass(c, d, T + 0.12, 67, 0.09, 0.09), DR.snare(c, d, T, 0.4), DR.snare(c, d, T + 0.12, 0.5));
    for (i = 0; i < 3; i++) e = mx(e, brass(c, d, T + 0.24, ch[i], 0.8, 0.07, { wet: 0.35 }));
    e = mx(e, tone(c, d, T + 0.24, { w: 'p25', f: m2f(84), a: 0.01, h: 0.6, d: 0.3, v: 0.05, vib: [5.5, 15, 0.2], lp: 5000, wet: 0.3 }),
      DR.crash(c, d, T + 0.24, 0.9), DR.kick(c, d, T + 0.24, 0.8));
    return mx(e, sparkle(c, d, T + 0.32, 9, 96, 0.04, 0.035, -1));
  });
  def('summon_4', 'summon', { prio: 3, duck: [0.8, 3.0] }, function (c, d, t) {           // 신화: epic chord + shimmer + sub drop
    var e = mx(noise(c, d, t, { lp: { f: 300, f2: 8000, t: 0.45 }, sw: 0.45, d: 0.03, v: 0.13 }),
      tone(c, d, t, { w: 'sawtooth', uni: 3, spread: 18, f: 110, f2: 440, ft: 0.45, sw: 0.45, d: 0.03, v: 0.05, lp: { f: 500, f2: 3000, t: 0.45 } }));
    var T = t + 0.48, i;
    e = mx(e, tone(c, d, T, { w: 'sine', f: 92, f2: 28, ft: 1.5, a: 0.002, d: 1.9, v: 0.42 }),
      noise(c, d, T, { lp: { f: 2600, f2: 140, t: 1.2 }, a: 0.002, d: 1.3, v: 0.24, wet: 0.5 }),
      noise(c, d, T, { hp: 2400, a: 0.001, d: 0.15, v: 0.1 }), DR.crash(c, d, T, 1.0));
    var ab = [44, 51, 56, 60, 63, 68], cm = [48, 55, 60, 64, 67, 72, 76];
    for (i = 0; i < ab.length; i++) e = mx(e, tone(c, d, T, { w: 'sawtooth', uni: 2, spread: 10, f: m2f(ab[i]), a: 0.02, h: 0.42, d: 0.2, v: 0.03, lp: { f: 500, f2: 2600, t: 0.4 }, wet: 0.45 }));
    var T2 = T + 0.58;
    for (i = 0; i < cm.length; i++) e = mx(e, tone(c, d, T2, { w: 'sawtooth', uni: 2, spread: 12, f: m2f(cm[i]), a: 0.03, h: 0.9, d: 1.4, v: 0.03, lp: { f: 700, pts: [[0.2, 3800], [2.0, 1200]] }, wet: 0.55, vib: [5, 8, 0.4] }));
    e = mx(e, DR.kick(c, d, T2, 1, 'hard'), DR.crash(c, d, T2, 0.8));
    var up = [72, 76, 79, 84, 88, 91, 96, 100, 103, 108];
    for (i = 0; i < up.length; i++) e = mx(e, bell(c, d, T2 + 0.05 + i * 0.045, { f: m2f(up[i]), ratio: 2, idx: 0.5, d: 0.5, v: 0.03, wet: 0.5 }));
    return mx(e, sparkle(c, d, T2 + 0.6, 10, 96, 0.07, 0.022, -1));
  });
  def('lucky_double', 'summon', { prio: 3, duck: [0.3, 0.9] }, function (c, d, t) {      // 럭키 더블 jingle
    var e = tone(c, d, t, { w: 'sine', f: 700, f2: 2600, ft: 0.22, a: 0.01, d: 0.22, v: 0.045, lp: 5000 }), ns = [84, 88, 91, 88, 96], i;
    for (i = 0; i < ns.length; i++) {
      var last = i === ns.length - 1;
      e = mx(e, tone(c, d, t + 0.12 + i * 0.075, { w: 'p25', f: m2f(ns[i]), a: 0.002, h: last ? 0.15 : 0.03, d: last ? 0.35 : 0.05, v: 0.07, lp: 6000, vib: last ? [6, 18, 0.08] : null, wet: 0.25 }));
    }
    return mx(e, bell(c, d, t + 0.52, { f: 2637, ratio: 2, idx: 0.7, d: 0.4, v: 0.05, wet: 0.3 }), bell(c, d, t + 0.64, { f: 3136, ratio: 2, idx: 0.7, d: 0.5, v: 0.05, wet: 0.3 }));
  });

  // ── Board actions ──
  def('merge', 'board', { prio: 2 }, function (c, d, t, E) {
    var up = (clamp(E.r || 1, 1, 4) - 1) * 2, T = t + 0.38, n = 79 + up;
    return mx(noise(c, d, t, { bp: { f: 300, f2: 5000, t: 0.38, q: 1.6 }, sw: 0.36, d: 0.08, v: 0.11 }),
      tone(c, d, t, { w: 'sine', f: 220, f2: 880 * Math.pow(2, up / 12), ft: 0.38, sw: 0.36, d: 0.06, v: 0.05, vib: [9, 25, 0.1] }),
      tone(c, d, T, { w: 'sine', f: 600, f2: 1400, ft: 0.05, a: 0.002, d: 0.08, v: 0.12 }),
      bell(c, d, T, { f: m2f(n), ratio: 2, idx: 0.6, d: 0.55, v: 0.06, wet: 0.35 }),
      bell(c, d, T + 0.04, { f: m2f(n + 4), ratio: 2, idx: 0.6, d: 0.55, v: 0.05, wet: 0.35 }),
      bell(c, d, T + 0.08, { f: m2f(n + 7), ratio: 2, idx: 0.6, d: 0.65, v: 0.05, wet: 0.35 }));
  }, [{ r: 1 }, { r: 2 }, { r: 3 }]);
  def('myth', 'board', { prio: 3, duck: [0.85, 3.6] }, function (c, d, t) {               // 신화 강림: cinematic hit
    var e = mx(noise(c, d, t, { lp: { f: 200, f2: 9000, t: 0.7 }, sw: 0.7, d: 0.04, v: 0.15 }),
      tone(c, d, t, { w: 'sawtooth', uni: 3, spread: 20, f: 80, f2: 640, ft: 0.7, sw: 0.7, d: 0.05, v: 0.06, lp: { f: 400, f2: 5000, t: 0.7 } }),
      tone(c, d, t, { w: 'sine', f: 60, a: 0.01, h: 0.0, d: 0.12, v: 0.25 }),
      tone(c, d, t + 0.35, { w: 'sine', f: 60, a: 0.01, d: 0.12, v: 0.3 }));
    var T = t + 0.75, i;
    e = mx(e, tone(c, d, T, { w: 'sine', f: 70, f2: 26, ft: 1.8, a: 0.002, d: 2.2, v: 0.5 }),
      noise(c, d, T, { lp: { f: 4000, f2: 120, t: 1.5 }, a: 0.002, d: 1.6, v: 0.3, wet: 0.6 }),
      noise(c, d, T, { hp: 2000, a: 0.001, d: 0.2, v: 0.13 }),
      DR.crash(c, d, T, 1.2), DR.kick(c, d, T, 1, 'hard'),
      bell(c, d, T, { f: 98, ratio: 1.41, idx: 3, d: 3.2, v: 0.1, wet: 0.6 }));
    var ch = [36, 48, 55, 60, 64, 67, 72, 76, 79];
    for (i = 0; i < ch.length; i++) e = mx(e, tone(c, d, T + 0.02, { w: 'sawtooth', uni: 3, spread: 12, f: m2f(ch[i]), sw: 0.15, h: 1.4, d: 1.8, v: i === 0 ? 0.05 : 0.028, lp: { f: 600, f2: 4000, t: 0.6 }, wet: 0.6, vib: [5, 7, 0.5] }));
    e = mx(e, brass(c, d, T + 0.15, 84, 0.22, 0.06, { wet: 0.4 }), brass(c, d, T + 0.4, 91, 0.22, 0.06, { wet: 0.4 }), brass(c, d, T + 0.65, 96, 1.3, 0.065, { wet: 0.5, rel: 0.6 }));
    var arp = [84, 86, 88, 91, 93, 96, 98, 100, 103, 105, 108, 103, 100, 96, 93, 91];
    for (i = 0; i < arp.length; i++) e = mx(e, bell(c, d, T + 0.3 + i * 0.05, { f: m2f(arp[i]), ratio: 3.5, idx: 0.5, d: 0.4, v: 0.025, wet: 0.5 }));
    return e;
  });
  def('sell', 'board', { prio: 2 }, function (c, d, t, E) {                                // cha-ching
    var T = t + 0.085, e = mx(noise(c, d, t, { bp: { f: 2800, q: 0.9 }, a: 0.001, d: 0.05, v: 0.13 }),
      noise(c, d, t, { hp: 6000, a: 0.001, d: 0.08, v: 0.05 }),
      tone(c, d, t, { w: 'sine', f: 150, f2: 70, a: 0.001, d: 0.07, v: 0.09 }),
      bell(c, d, T, { f: 2637, ratio: 2.01, idx: 0.8, d: 0.7, v: 0.08, wet: 0.3 }),
      bell(c, d, T, { f: 3951, ratio: 2.01, idx: 0.5, d: 0.6, v: 0.045 }),
      bell(c, d, T + 0.07, { f: 3520, ratio: 2, idx: 0.5, d: 0.5, v: 0.04 }),
      coinShower(c, d, T + 0.03, 5, 0.25, 0.025));
    if (E.stones > 0) e = mx(e, crystal(c, d, T + 0.12, 0.8));
    return e;
  }, [{ coins: 8 }, { stones: 2 }]);
  def('move', 'board', { prio: 2 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 520, f2: 900, a: 0.003, d: 0.06, v: 0.08 }),
      tone(c, d, t + 0.06, { w: 'sine', f: 900, f2: 600, a: 0.003, d: 0.07, v: 0.06 }));
  });
  def('gift', 'board', { prio: 2 }, function (c, d, t) {
    var e = noise(c, d, t, { bp: { f: 1000, f2: 6000, q: 1.2 }, sw: 0.3, d: 0.1, v: 0.06 }), ns = [79, 84, 88, 91], i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t + i * 0.05, { w: 'p25', f: m2f(ns[i]), a: 0.002, d: 0.12, v: 0.055, lp: 5000 }));
    return mx(e, bell(c, d, t + 0.25, { f: m2f(96), ratio: 2, idx: 0.5, d: 0.4, v: 0.035, wet: 0.35 }));
  });
  def('gift_recv', 'board', { prio: 2 }, function (c, d, t) {
    var e = tone(c, d, t, { w: 'sine', f: 400, f2: 1000, a: 0.003, d: 0.06, v: 0.08 }), ns = [84, 88, 91, 96], i;
    for (i = 0; i < 4; i++) e = mx(e, bell(c, d, t + 0.05 + i * 0.06, { f: m2f(ns[i]), ratio: 2, idx: 0.6, d: i === 3 ? 0.6 : 0.25, v: 0.05, wet: 0.35 }));
    return e;
  });

  // ── Gamble: reel → fanfare / SAD TROMBONE ──
  def('gamble_reel', 'gamble', { prio: 3 }, function (c, d, t) {
    var tt = 0, iv = 0.032, times = [];
    while (tt < REVEAL - 0.08) { times.push(tt); tt += iv; iv *= 1.11; }   // decelerating slot-reel clicks
    return mx(tone(c, d, t, { w: 'triangle', f: 300, f2: 640, ft: REVEAL, sw: REVEAL - 0.1, d: 0.06, v: 0.025 }),
      ticks(c, d, t, times, { w: 'p12', fs: [1500, 1250], dur: 0.022, v: 0.055, lp: 5000, nv: 0.045, nf: 4200, nq: 3, ndur: 0.012 }));
  });
  def('gamble_win_epic', 'gamble', { prio: 3, duck: [0.3, 1.0] }, function (c, d, t) {
    var e = mx(brass(c, d, t, 72, 0.08, 0.07), brass(c, d, t + 0.1, 79, 0.5, 0.07, { wet: 0.3 }),
      tone(c, d, t + 0.1, { w: 'p25', f: m2f(88), a: 0.004, h: 0.3, d: 0.3, v: 0.05, lp: 6000, wet: 0.3 }),
      DR.snare(c, d, t + 0.1, 0.4));
    return mx(e, sparkle(c, d, t + 0.18, 6, 84, 0.04, 0.035, 1));
  });
  def('gamble_win_legend', 'gamble', { prio: 3, duck: [0.45, 1.5] }, function (c, d, t) {
    var e = mx(brass(c, d, t, 67, 0.08, 0.08), brass(c, d, t + 0.1, 67, 0.08, 0.08), DR.snare(c, d, t, 0.4), DR.snare(c, d, t + 0.1, 0.5)), ch = [72, 76, 79], i;
    for (i = 0; i < 3; i++) e = mx(e, brass(c, d, t + 0.2, ch[i], 0.7, 0.065, { wet: 0.35 }));
    e = mx(e, tone(c, d, t + 0.2, { w: 'p25', f: m2f(84), a: 0.01, h: 0.5, d: 0.3, v: 0.05, lp: 5000, vib: [5.5, 14, 0.2] }),
      DR.crash(c, d, t + 0.2, 0.8), DR.kick(c, d, t + 0.2, 0.7));
    return mx(e, coinShower(c, d, t + 0.25, 8, 0.6, 0.04));
  });
  def('gamble_win_myth', 'gamble', { prio: 3, duck: [0.65, 2.5] }, function (c, d, t) {    // JACKPOT
    var e = t, i, up = [72, 76, 79, 84, 88, 91, 96];
    for (i = 0; i < 16; i++) e = mx(e, bell(c, d, t + i * 0.045, { f: i & 1 ? 3136 : 2637, ratio: 2.01, idx: 0.9, d: 0.12, v: 0.045 }));
    for (i = 0; i < up.length; i++) e = mx(e, tone(c, d, t + 0.05 + i * 0.05, { w: 'p25', f: m2f(up[i]), a: 0.002, d: 0.1, v: 0.05, lp: 6000 }));
    var T = t + 0.45, ch = [72, 76, 79, 84];
    for (i = 0; i < 4; i++) e = mx(e, brass(c, d, T, ch[i], 1.0, 0.06, { wet: 0.4 }));
    e = mx(e, tone(c, d, T, { w: 'p25', f: m2f(96), a: 0.01, h: 0.8, d: 0.4, v: 0.045, lp: 6000, vib: [6, 16, 0.2], wet: 0.35 }),
      DR.crash(c, d, T, 1), DR.kick(c, d, T, 0.9, 'hard'));
    return mx(e, coinShower(c, d, T + 0.05, 20, 1.3, 0.04));
  });
  def('gamble_fail', 'gamble', { prio: 3, once: 0.25, duck: [0.55, 2.4] }, function (c, d, t) {   // 꽝 — wah-wah-wah-waaah
    var e = mx(tone(c, d, t, { w: 'triangle', f: 520, f2: 380, a: 0.001, d: 0.06, v: 0.1 }),
      noise(c, d, t, { bp: { f: 1200, q: 3 }, a: 0.001, d: 0.03, v: 0.07 }));
    var T = t + 0.1, ns = [58, 57, 56], i;
    for (i = 0; i < 3; i++) e = mx(e, trombone(c, d, T + i * 0.43, ns[i], 0.36, 0.2, { wet: 0.2 }));
    return mx(e, trombone(c, d, T + 1.29, 55, 1.45, 0.21, { vib: [5.4, 42, 0.5], wobble: 360, bend: [-90, 0.45], rel: 0.22, wet: 0.25 }));
  });

  // ── Upgrades ──
  def('upgrade', 'upgrade', { prio: 2 }, function (c, d, t, E) {
    var lv = Math.min(12, E.lvl | 0), b = 72 + Math.min(7, lv >> 1), ns = [0, 4, 7, 12, 16], e = t, i;
    for (i = 0; i < ns.length; i++) e = mx(e, tone(c, d, t + i * 0.04, { w: 'p25', f: m2f(b + ns[i]), a: 0.002, d: i === 4 ? 0.3 : 0.09, v: 0.065, lp: 5000 }));
    return mx(e, tone(c, d, t, { w: 'sine', f: 400, f2: 1600, ft: 0.22, a: 0.01, d: 0.24, v: 0.045 }),
      bell(c, d, t + 0.18, { f: m2f(b + 24), ratio: 2, idx: 0.5, d: 0.45, v: 0.035, wet: 0.35 }),
      noise(c, d, t + 0.05, { hp: 6000, sw: 0.15, d: 0.2, v: 0.025 }));
  }, [{ k: 'basic', lvl: 1 }, { k: 'legend', lvl: 10 }]);
  def('upgrade_luck', 'upgrade', { prio: 2 }, function (c, d, t, E) {
    var lv = Math.min(6, E.lvl | 0), b = 76 + lv, ns = [0, 4, 7, 12, 16, 19], e = t, i;
    for (i = 0; i < ns.length; i++) e = mx(e, bell(c, d, t + i * 0.045, { f: m2f(b + ns[i]), ratio: 2, idx: 0.6, d: i === 5 ? 0.6 : 0.2, v: 0.05, wet: 0.35 }));
    return mx(e, crystal(c, d, t + 0.2, 1), noise(c, d, t, { bp: { f: 2000, f2: 8000, q: 1 }, sw: 0.25, d: 0.15, v: 0.03 }));
  }, [{ k: 'luck', lvl: 1 }, { k: 'luck', lvl: 6 }]);

  // ── Waves & boss ──
  def('wave', 'wave', { prio: 3, once: 0.3 }, function (c, d, t) {
    return mx(DR.kick(c, d, t, 0.9), DR.tom(c, d, t, 0.7, 110), DR.snare(c, d, t + 0.11, 0.5), DR.crash(c, d, t + 0.11, 0.45),
      tone(c, d, t + 0.11, { w: 'p25', f: m2f(79), a: 0.004, h: 0.05, d: 0.08, v: 0.045, lp: 4000 }),
      tone(c, d, t + 0.2, { w: 'p25', f: m2f(84), a: 0.004, h: 0.12, d: 0.2, v: 0.05, lp: 4000, wet: 0.25 }));
  });
  def('wave_boss', 'wave', { prio: 3, once: 0.5, duck: [0.4, 1.0] }, function (c, d, t) {
    var e = t, k, i, T, ch = [[38, 45, 50, 53], [34, 41, 46, 50]];
    for (k = 0; k < 2; k++) {
      T = t + k * 0.34;
      e = mx(e, tone(c, d, T, { w: 'sine', f: 95, f2: 34, ft: 0.3, a: 0.0015, d: 0.7, v: 0.42 }),
        noise(c, d, T, { lp: 420, a: 0.002, d: 0.35, v: 0.2 }), noise(c, d, T, { hp: 2000, a: 0.001, d: 0.04, v: 0.08 }));
      for (i = 0; i < 4; i++) e = mx(e, brass(c, d, T, ch[k][i], k ? 0.7 : 0.26, 0.05, { b: 0.6, wet: 0.35 }));
    }
    return mx(e, DR.crash(c, d, t + 0.34, 0.7));
  });
  def('boss_warn', 'boss', { prio: 3, once: 1, duck: [0.5, 2.4] }, function (c, d, t) {   // siren "WOOP WOOP WOOP"
    var e = mx(brass(c, d, t, 38, 0.5, 0.09, { b: 0.5, wet: 0.3 }), brass(c, d, t, 45, 0.5, 0.07, { b: 0.5 })), i, T;
    for (i = 0; i < 3; i++) {
      T = t + 0.1 + i * 0.72;
      e = mx(e, tone(c, d, T, { w: 'sawtooth', uni: 2, spread: 14, f: 340, fpts: [[0.5, 880], [0.62, 420]], a: 0.03, h: 0.45, d: 0.14, v: 0.07, lp: 2600 }),
        tone(c, d, T, { w: 'p25', f: 680, fpts: [[0.5, 1760], [0.62, 840]], a: 0.03, h: 0.45, d: 0.14, v: 0.025, lp: 4000 }),
        tone(c, d, T, { w: 'sine', f: 55, a: 0.02, h: 0.3, d: 0.3, v: 0.18 }));
    }
    return e;
  });
  def('boss_split', 'boss', { prio: 2 }, function (c, d, t) {
    var e = mx(noise(c, d, t, { lp: { f: 2500, f2: 300, t: 0.2 }, a: 0.002, d: 0.22, v: 0.16 }),
      tone(c, d, t, { w: 'sine', f: 380, f2: 120, ft: 0.25, a: 0.002, d: 0.25, v: 0.14, vib: [18, 80, 0, 0.03] })), i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t + 0.08 + i * 0.06 + R() * 0.03, { w: 'sine', f: 600 + R() * 200, f2: 300, a: 0.002, d: 0.05, v: 0.05 }));
    return e;
  });
  def('boss_regen', 'boss', { prio: 2 }, function (c, d, t) {
    var e = mx(noise(c, d, t, { hp: 5000, sw: 0.3, d: 0.4, v: 0.03, wet: 0.4 }), tone(c, d, t, { w: 'sine', f: 300, f2: 600, sw: 0.4, d: 0.3, v: 0.03 })), ns = [57, 60, 64], i;
    for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t, { w: 'triangle', f: m2f(ns[i]), sw: 0.3, h: 0.3, d: 0.5, v: 0.04, vib: [6, 20, 0.1], wet: 0.5 }));
    return e;
  });
  def('boss_summon', 'boss', { prio: 2 }, function (c, d, t) {
    var e = mx(bell(c, d, t, { f: 110, ratio: 1.41, idx: 3, d: 1.6, v: 0.11, wet: 0.5 }),
      noise(c, d, t, { lp: 800, sw: 0.4, d: 0.4, v: 0.08 })), ns = [45, 52, 57, 60], i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t + 0.05, { w: 'sawtooth', uni: 2, spread: 12, f: m2f(ns[i]), sw: 0.3, h: 0.3, d: 0.6, v: 0.035, lp: 900, wet: 0.5 }));
    return e;
  });
  def('boss_enrage', 'boss', { prio: 3, duck: [0.35, 1.0] }, function (c, d, t) {          // roar
    return mx(tone(c, d, t, { w: 'sawtooth', uni: 3, spread: 25, f: 95, f2: 70, ft: 0.9, a: 0.04, h: 0.5, d: 0.4, v: 0.12, lp: { f: 300, pts: [[0.15, 1400], [0.9, 500]], q: 3 }, trem: [28, 0.6] }),
      noise(c, d, t, { bp: { f: 600, q: 1.5 }, a: 0.05, h: 0.4, d: 0.4, v: 0.12, trem: [28, 0.6] }),
      tone(c, d, t, { w: 'sine', f: 90, f2: 40, a: 0.002, d: 0.4, v: 0.25 }));
  });
  def('boss_dice', 'boss', { prio: 2 }, function (c, d, t) {
    var i, ns = [50, 53, 56], e = ticks(c, d, t, [0, 0.075, 0.14, 0.215], { w: 'triangle', fs: rnds(4, 500, 700), dur: 0.02, v: 0.03, nv: 0.08, nfs: rnds(4, 1500, 2300), nq: 4, ndur: 0.025 });
    for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t + 0.32, { w: 'p25', f: m2f(ns[i]), a: 0.004, h: 0.1, d: 0.4, v: 0.045, lp: 1200, wet: 0.3 }));
    return e;
  });
  def('boss_shield', 'boss', { prio: 2 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 200, f2: 900, ft: 0.25, a: 0.004, d: 0.35, v: 0.08 }),
      bell(c, d, t + 0.05, { f: 660, ratio: 2.76, idx: 1.5, d: 0.8, v: 0.08, wet: 0.4 }),
      noise(c, d, t, { hp: 6000, sw: 0.15, d: 0.3, v: 0.03 }));
  });

  def('boss_focus', 'boss', { prio: 3, once: 1, duck: [0.45, 1.5] }, function (c, d, t) {   // 보스 집중: lock-on + impact
    var e = mx(noise(c, d, t, { bp: { f: 420, pts: [[0.46, 3400]], q: 2.5 }, sw: 0.44, d: 0.05, v: 0.07 }),            // riser
      tone(c, d, t, { w: 'sawtooth', uni: 2, spread: 12, f: 170, fpts: [[0.46, 880]], sw: 0.44, d: 0.05, v: 0.035, lp: 2600 })), i, T;
    for (i = 0; i < 3; i++) {                                                                                         // targeting beeps
      T = t + 0.1 + i * 0.12;
      e = mx(e, tone(c, d, T, { w: 'p25', f: m2f(81 + i * 3), a: 0.002, h: 0.035, d: 0.05, v: 0.05, lp: 5200 }));
    }
    T = t + 0.48;                                                                                                     // impact
    e = mx(e, DR.kick(c, d, T, 1), tone(c, d, T, { w: 'sine', f: 110, f2: 36, ft: 0.4, a: 0.0015, d: 0.65, v: 0.36 }),
      noise(c, d, T, { lp: 650, a: 0.002, d: 0.32, v: 0.15 }), DR.crash(c, d, T, 0.55));
    var ch = [38, 45, 50, 53];
    for (i = 0; i < 4; i++) e = mx(e, brass(c, d, T, ch[i], 0.42, 0.05, { b: 0.75, wet: 0.35 }));
    return mx(e, bell(c, d, T + 0.4, { f: m2f(86), ratio: 3.01, idx: 0.8, d: 0.7, v: 0.04, wet: 0.45 }));                // high ping tail
  });

  // ── Myth actives ──
  def('skill_timestop', 'skill', { prio: 3, duck: [0.3, 1.6], fx: function (t) { muffleFor(900, 1.5, t + 0.62); } }, function (c, d, t) {
    var e = t, i, T = t + 0.62;
    e = ticks(c, d, t, [0, 0.14, 0.28], { w: 'p12', fs: [2000, 1500], dur: 0.03, v: 0.08, lp: 6000, nv: 0.05, nf: 3000, nq: 4, ndur: 0.015 });   // tick-tock-tick
    e = mx(e, noise(c, d, t + 0.05, { bp: { f: 6000, f2: 500, t: 0.57, q: 0.8 }, sw: 0.55, d: 0.03, v: 0.14 }),
      bell(c, d, T, { f: 130.8, ratio: 1.41, idx: 2.5, d: 2.0, v: 0.16, wet: 0.6 }),
      tone(c, d, T, { w: 'sine', f: 65, a: 0.003, d: 1.2, v: 0.22 }),
      tone(c, d, T, { w: 'sawtooth', uni: 2, f: m2f(72), f2: m2f(48), ft: 0.5, a: 0.005, d: 0.55, v: 0.04, lp: { f: 2500, f2: 300 } }),
      tone(c, d, T + 0.1, { w: 'sine', f: 2093, a: 0.05, h: 0.6, d: 0.8, v: 0.02, vib: [4, 15, 0.1], wet: 0.5 }),
      tone(c, d, T + 0.1, { w: 'sine', f: 3136, a: 0.05, h: 0.5, d: 0.8, v: 0.014, vib: [4.5, 15, 0.1], wet: 0.5 }));
    return e;
  });
  def('skill_blackhole', 'skill', { prio: 3, duck: [0.35, 1.4] }, function (c, d, t) {
    var T = t + 1.0;
    return mx(tone(c, d, t, { w: 'sine', f: 520, f2: 38, ft: 1.0, sw: 0.9, d: 0.12, v: 0.2 }),
      tone(c, d, t, { w: 'sawtooth', uni: 3, spread: 30, f: 260, f2: 30, ft: 1.0, sw: 0.9, d: 0.1, v: 0.05, lp: { f: 2000, f2: 120, t: 1.0 } }),
      noise(c, d, t, { lp: { f: 6000, f2: 80, t: 1.0 }, sw: 0.85, d: 0.15, v: 0.18 }),
      tone(c, d, t, { w: 'sine', f: 42, a: 0.3, h: 0.7, d: 0.6, v: 0.22 }),
      tone(c, d, T, { w: 'sine', f: 90, f2: 30, a: 0.002, d: 0.6, v: 0.36 }),
      noise(c, d, T, { lp: 300, a: 0.002, d: 0.4, v: 0.14, wet: 0.4 }));
  });
  def('skill_dice', 'skill', { fam: 'dice', prio: 1, gap: 0.2, max: 2, pr: 0.03 }, function (c, d, t, E) {
    var v = clamp(E.v | 0 || 1, 1, 6), T = t + 0.3;
    var e = ticks(c, d, t, [0, 0.07, 0.13, 0.2, 0.24], { w: 'triangle', fs: rnds(5, 900, 1300), dur: 0.015, v: 0.03, nv: 0.075, nfs: rnds(5, 2600, 4100), nq: 4, ndur: 0.02 });
    if (v === 1) return mx(e, tone(c, d, T, { w: 'triangle', f: 300, f2: 200, a: 0.002, d: 0.12, v: 0.07 }));
    e = mx(e, tone(c, d, T, { w: 'p25', f: m2f(72 + [0, 0, 2, 4, 7, 9, 12][v]), a: 0.002, d: v === 6 ? 0.25 : 0.1, v: 0.06, lp: 6000 }));
    if (v === 6) e = mx(e, bell(c, d, T + 0.06, { f: m2f(96), ratio: 2, idx: 0.6, d: 0.35, v: 0.04, wet: 0.3 }));
    return e;
  }, [{ v: 1 }, { v: 3 }, { v: 6 }]);

  // ── Loot ──
  def('stone', 'loot', { prio: 2, gap: 0.05 }, function (c, d, t) {
    return mx(crystal(c, d, t, 1), bell(c, d, t, { f: 2093, ratio: 2.76, idx: 0.4, d: 0.5, v: 0.04, wet: 0.3 }));
  });
  def('hunt_spawn', 'hunt', { prio: 3 }, function (c, d, t) {                              // hunting horn call
    return mx(brass(c, d, t, 60, 0.18, 0.08, { wet: 0.4 }), brass(c, d, t + 0.2, 67, 0.18, 0.08, { wet: 0.4 }),
      brass(c, d, t + 0.42, 72, 0.55, 0.085, { wet: 0.45 }), DR.tom(c, d, t, 0.4, 110), DR.tom(c, d, t + 0.2, 0.4, 147));
  });
  def('hunt_win', 'hunt', { prio: 3, duck: [0.3, 1.0] }, function (c, d, t) {
    var e = t, ns = [72, 76, 79, 84, 88, 91], i;
    for (i = 0; i < ns.length; i++) e = mx(e, tone(c, d, t + i * 0.07, { w: 'p25', f: m2f(ns[i]), a: 0.002, h: i === 5 ? 0.25 : 0.02, d: i === 5 ? 0.35 : 0.06, v: 0.065, lp: 6000, wet: 0.25 }));
    return mx(e, bell(c, d, t + 0.35, { f: m2f(96), ratio: 2, idx: 0.6, d: 0.6, v: 0.04, wet: 0.4 }), coinShower(c, d, t + 0.4, 6, 0.4, 0.035), DR.snare(c, d, t + 0.35, 0.35));
  });
  def('hunt_fail', 'hunt', { prio: 3 }, function (c, d, t) {                               // "womp womp"
    return mx(trombone(c, d, t, 55, 0.25, 0.16, { bend: [-50, 0.12], rel: 0.08 }),
      trombone(c, d, t + 0.32, 54, 0.55, 0.17, { bend: [-160, 0.4], rel: 0.15, wet: 0.2 }));
  });
  def('box_spawn', 'loot', { prio: 3 }, function (c, d, t) {
    var e = tone(c, d, t, { w: 'sine', f: 400, f2: 1000, a: 0.003, d: 0.06, v: 0.08 }), ns = [84, 86, 88, 91, 93, 96], i;
    for (i = 0; i < ns.length; i++) e = mx(e, bell(c, d, t + 0.04 + i * 0.035, { f: m2f(ns[i]), ratio: 3.5, idx: 0.7, d: 0.25, v: 0.04, wet: 0.4 }));
    return mx(e, tone(c, d, t + 0.3, { w: 'sine', f: 3136, a: 0.003, d: 0.3, v: 0.02, vib: [8, 30, 0] }));
  });
  def('box_open', 'loot', { prio: 3 }, function (c, d, t, E) {
    var k = (E.reward && E.reward.k) || 'coins', T = t + 0.08, e = mx(noise(c, d, t, { bp: { f: 1200, q: 1 }, a: 0.001, d: 0.04, v: 0.1 }),
      tone(c, d, t, { w: 'sine', f: 180, f2: 90, a: 0.002, d: 0.08, v: 0.12 })), i, ns;
    if (k === 'stones') return mx(e, crystal(c, d, T, 1.2), bell(c, d, T, { f: 2093, ratio: 2.76, idx: 0.4, d: 0.5, v: 0.045, wet: 0.3 }));
    if (k === 'summon') { ns = [84, 88, 91, 96]; for (i = 0; i < 4; i++) e = mx(e, bell(c, d, T + i * 0.05, { f: m2f(ns[i]), ratio: 2, idx: 0.6, d: 0.35, v: 0.05, wet: 0.35 })); return e; }
    for (i = 0; i < 5; i++) e = mx(e, tone(c, d, T + i * 0.05, { w: 'p25', f: m2f(83 + i * 2), a: 0.002, d: 0.1, v: 0.045, lp: 6000 }));
    return mx(e, coinShower(c, d, T + 0.1, 8, 0.4, 0.04));
  }, [{ reward: { k: 'coins', v: 50 } }, { reward: { k: 'stones', v: 1 } }, { reward: { k: 'summon', v: 1 } }]);
  def('box_trap', 'loot', { prio: 3 }, function (c, d, t) {                                // comedic trap
    var e = tone(c, d, t, { w: 'triangle', f: 160, f2: 360, ft: 0.08, a: 0.003, h: 0.1, d: 0.4, v: 0.14, vib: [11, 260, 0.06, 0.05] }), ns = [74, 71, 67], i;
    for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t + 0.35 + i * 0.12, { w: 'square', f: m2f(ns[i]), f2: m2f(ns[i]) * 0.85, a: 0.003, d: 0.08, v: 0.05, bp: { f: 1200, q: 1.2 } }));
    return mx(e, tone(c, d, t + 0.75, { w: 'sawtooth', f: 110, f2: 70, a: 0.01, d: 0.35, v: 0.09, lp: 500 }));
  });
  def('box_expire', 'loot', { prio: 2 }, function (c, d, t) {
    return mx(noise(c, d, t, { lp: { f: 2000, f2: 300 }, a: 0.01, d: 0.3, v: 0.07 }),
      tone(c, d, t, { w: 'sine', f: 700, f2: 250, a: 0.003, d: 0.2, v: 0.04 }));
  });

  // ── Social / system ──
  def('emote', 'social', { prio: 2, gap: 0.05 }, function (c, d, t, E) {
    var e = t, i, k = (E.e | 0) % 6;
    function chirp(tt, m1, m2, dur, v, w) {
      return tone(c, d, tt, { w: w || 'p25', f: m2f(m1), f2: m2f(m2), a: 0.004, h: dur * 0.4, d: dur * 0.6, v: v, lp: 4500, bp: { f: 1500, q: 0.8 } });
    }
    switch (k) {
      case 0: for (i = 0; i < 3; i++) e = mx(e, chirp(t + i * 0.095, 81 + i * 2, 86 + i * 2, 0.07, 0.08)); break;                 // ㅋㅋㅋ
      case 1: for (i = 0; i < 4; i++) e = mx(e, chirp(t + i * 0.1, i & 1 ? 83 : 88, i & 1 ? 83 : 88, 0.08, 0.07, 'square')); break; // 살려줘!
      case 2: e = mx(chirp(t, 79, 79, 0.06, 0.07), chirp(t + 0.07, 84, 84, 0.06, 0.07), bell(c, d, t + 0.14, { f: m2f(91), ratio: 2, idx: 0.6, d: 0.4, v: 0.05, wet: 0.3 })); break; // 나이스!
      case 3: e = mx(tone(c, d, t, { w: 'triangle', f: m2f(76), f2: m2f(72), a: 0.01, h: 0.1, d: 0.15, v: 0.09, vib: [7, 30, 0.05] }),
        tone(c, d, t + 0.28, { w: 'triangle', f: m2f(72), f2: m2f(67), a: 0.01, h: 0.15, d: 0.25, v: 0.09, vib: [7, 40, 0.05] })); break; // 운빨ㅠㅠ
      case 4: e = mx(chirp(t, 72, 72, 0.09, 0.07, 'square'), chirp(t + 0.15, 67, 67, 0.12, 0.07, 'square')); break;               // GG
      default: for (i = 0; i < 3; i++) e = mx(e, tone(c, d, t + i * 0.08, { w: 'triangle', f: m2f([76, 79, 84][i]), a: 0.004, d: i === 2 ? 0.3 : 0.12, v: 0.09 }));
        e = mx(e, bell(c, d, t + 0.16, { f: m2f(96), ratio: 2, idx: 0.5, d: 0.35, v: 0.03, wet: 0.3 }));                         // 고마워!
    }
    return e;
  }, [{ e: 0 }, { e: 1 }, { e: 2 }, { e: 3 }, { e: 4 }, { e: 5 }]);
  def('speed', 'system', { prio: 3, once: 0.08 }, function (c, d, t, E) {
    var v = clamp((E.v | 0) || 1, 1, 3), up = v > 1, i;
    var e = noise(c, d, t, { bp: { f: up ? 600 : 3000, f2: up ? 1500 + v * 1300 : 700, t: 0.2, q: 1.5 }, sw: 0.16, d: 0.07, v: 0.07 });
    for (i = 0; i < v; i++) e = mx(e, tone(c, d, t + 0.1 + i * 0.06, { w: 'p25', f: m2f((up ? 79 : 74) + i * 5), a: 0.002, d: 0.08, v: 0.06, lp: 5000 }));
    return e;
  }, [{ v: 1 }, { v: 2 }, { v: 3 }]);
  def('pause', 'system', { prio: 3, once: 0.1 }, function (c, d, t) {                     // tape-stop
    return mx(tone(c, d, t, { w: 'sawtooth', uni: 2, f: m2f(72), f2: m2f(36), ft: 0.35, a: 0.004, d: 0.4, v: 0.06, lp: { f: 2500, f2: 300 } }),
      tone(c, d, t, { w: 'p25', f: m2f(79), f2: m2f(55), ft: 0.3, a: 0.004, d: 0.35, v: 0.035, lp: 3000 }),
      noise(c, d, t, { hp: 3000, a: 0.001, d: 0.015, v: 0.05 }));
  });
  def('unpause', 'system', { prio: 3, once: 0.1 }, function (c, d, t) {                   // tape-start
    return mx(tone(c, d, t, { w: 'sawtooth', uni: 2, f: m2f(36), f2: m2f(72), ft: 0.25, sw: 0.22, d: 0.06, v: 0.05, lp: { f: 300, f2: 2500, t: 0.25 } }),
      tone(c, d, t + 0.26, { w: 'p25', f: m2f(84), a: 0.002, d: 0.12, v: 0.05, lp: 5000 }));
  });
  def('warn', 'system', { prio: 3, once: 0.4, duck: [0.2, 1.0] }, function (c, d, t, E) {   // heartbeat alarm
    var urgent = (E.n | 0) >= 90, e = t, b, i, T, hi = urgent ? 88 : 84, n = urgent ? 4 : 2;
    for (b = 0; b < (urgent ? 2 : 1); b++) {
      T = t + b * 0.55;
      e = mx(e, tone(c, d, T, { w: 'sine', f: 75, f2: 45, ft: 0.12, a: 0.003, d: 0.17, v: 0.32 }),
        tone(c, d, T + 0.17, { w: 'sine', f: 64, f2: 40, ft: 0.12, a: 0.003, d: 0.2, v: 0.26 }));
    }
    for (i = 0; i < n; i++) e = mx(e, tone(c, d, t + 0.02 + i * (urgent ? 0.14 : 0.22), { w: 'p25', f: m2f(i & 1 ? hi - 5 : hi), a: 0.004, h: 0.07, d: 0.06, v: 0.045, lp: 3200 }));
    return e;
  }, [{ n: 70 }, { n: 90 }]);
  def('end_win', 'system', { prio: 3, once: 1 }, function (c, d, t) {
    return mx(tone(c, d, t, { w: 'sine', f: 110, f2: 40, a: 0.002, d: 0.6, v: 0.42 }), DR.crash(c, d, t, 1),
      noise(c, d, t, { bp: { f: 400, f2: 8000, q: 1 }, sw: 0.4, d: 0.2, v: 0.07 }),
      sparkle(c, d, t + 0.1, 12, 84, 0.03, 0.03, 1));
  });
  def('end_lose', 'system', { prio: 3, once: 1 }, function (c, d, t) {
    var e = mx(tone(c, d, t, { w: 'sine', f: 80, f2: 30, a: 0.002, d: 1.0, v: 0.45 }), noise(c, d, t, { lp: 300, a: 0.002, d: 0.8, v: 0.18 }),
      noise(c, d, t, { bp: { f: 3000, f2: 200, q: 1 }, a: 0.01, d: 1.0, v: 0.05 })), ns = [44, 50, 53, 56], i;
    for (i = 0; i < 4; i++) e = mx(e, tone(c, d, t, { w: 'sawtooth', uni: 2, f: m2f(ns[i]), a: 0.01, h: 0.2, d: 1.2, v: 0.045, lp: { f: 1500, f2: 300, t: 1.2 }, wet: 0.4 }));
    return e;
  });

  // Per-sound level trims, calibrated by offline loudness measurement (max 20 ms RMS after the master chain)
  // against per-sound targets; see docs/modules/audio.md → "Level calibration". The SFX bus adds a common ×3.5.
  var GAIN = {
    click: 2.65, open: 1.8, close: 2.15, error: 0.7, toggle: 2.3, select: 2.95, drop: 1.85, coin: 0.95, countdown: 1.05,
    go: 0.7, atk_arrow: 3.4, atk_bomb: 1.2, atk_ice: 2.95, atk_hammer: 1.4, atk_coin: 4.3, atk_bolt: 3.35, atk_fire: 2.75,
    atk_frostorb: 1.85, atk_mace: 1.1, atk_card: 4.1, atk_frostnova: 3.8, atk_lightning: 1.25, atk_poison: 1.05,
    atk_snipe: 1.25, atk_cannon: 0.9, atk_windarrow: 3.4, atk_fireball: 1.5, atk_meteor: 0.7, atk_icebeam: 1.35,
    atk_storm: 1.2, atk_star: 1.4, atk_dragonfire: 1.4, atk_clock: 4.3, atk_zeus: 0.95, atk_slash: 4.05, atk_dice: 4.3,
    atk_plague: 1.45, atk_holy: 1.65, atk_void: 1.15, chain: 0.75, chain_big: 0.75, hit: 1.55, hit_magic: 2.4,
    hit_true: 4.3, crit: 1.75, aoe_explode: 0.65, aoe_frostnova: 1.05, aoe_freeze: 1.1, aoe_meteor: 0.35, aoe_poison: 0.95,
    aoe_holy: 0.95, aoe_blackhole: 0.3, aoe_dice6: 1.3, aoe_dragonfire: 0.95, aoe_smite: 0.9, kill: 1.3, kill_boss: 0.7,
    spawn: 1.65, spawn_boss: 0.55, summon_0: 1, summon_1: 0.95, summon_2: 1.3, summon_3: 0.45, summon_4: 0.45,
    lucky_double: 1.6, merge: 1.15, myth: 0.4, sell: 1.05, move: 1.4, gift: 2, gift_recv: 1.4, gamble_reel: 1.8,
    gamble_win_epic: 1.15, gamble_win_legend: 0.4, gamble_win_myth: 0.45, gamble_fail: 0.55, upgrade: 1.6,
    upgrade_luck: 1.15, wave: 0.55, wave_boss: 0.4, boss_warn: 0.55, boss_split: 1.85, boss_regen: 0.95, boss_summon: 1.05,
    boss_enrage: 1.05, boss_dice: 1, boss_shield: 1.1, skill_timestop: 0.55, skill_blackhole: 0.35, skill_dice: 0.8,
    stone: 1.6, hunt_spawn: 0.55, hunt_win: 1.3, hunt_fail: 0.65, box_spawn: 1.85, box_open: 1.5, box_trap: 1,
    box_expire: 3.1, emote: 1.1, speed: 2.15, pause: 3.1, unpause: 2.45, warn: 0.6, end_win: 0.9, end_lose: 0.65,
    boss_focus: 0.45
  };
  (function () { for (var k in GAIN) if (LIB[k]) LIB[k].gain = GAIN[k]; })();
  // Combat duck per big moment: [depth 0..1, hold s] applied to the combat sub-buses (own moments only).
  var CDUCK = {
    summon_3: [0.7, 1.1], summon_4: [0.75, 2.2], myth: [0.8, 2.8], lucky_double: [0.45, 0.8],
    gamble_win_legend: [0.65, 1.3], gamble_win_myth: [0.75, 2.2], gamble_fail: [0.68, 2.1],
    boss_warn: [0.62, 2.3], spawn_boss: [0.6, 1.5], kill_boss: [0.6, 1.4], boss_focus: [0.7, 1.2], wave_boss: [0.45, 0.9],
    skill_timestop: [0.4, 1.4], hunt_win: [0.3, 0.8]
  };
  (function () { for (var k in CDUCK) if (LIB[k]) LIB[k].cduck = CDUCK[k]; })();

  // ══════════════════════════════════════════════════════════════
  //  Music — lookahead step sequencer (16th-note grid on AudioContext time)
  // ══════════════════════════════════════════════════════════════
  var QUAL = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], sus4: [0, 5, 7], add9: [0, 4, 7, 14], dim: [0, 3, 6] };
  var ARP = {
    up: [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6],
    down: [6, 5, 4, 3, 5, 4, 3, 2, 4, 3, 2, 1, 3, 2, 1, 0],
    bounce: [0, 2, 4, 2, 1, 3, 5, 3, 2, 4, 6, 4, 3, 5, 4, 2],
    bell: [3, 4, 5, 4, 3, 5, 6, 5]
  };

  var INS = {
    bass: function (c, d, t, n, len, v, w) {
      var f = m2f(n), g = G(c, 0), end = env(g.gain, t, { v: v, a: 0.004, h: Math.max(0.02, len - 0.04), d: 0.09 });
      var o1 = OSC(c, w || 'sawtooth', f), o2 = OSC(c, 'sine', f), g2 = G(c, 0.7), lp = BQ(c, 'lowpass', 2200, 3), tri = w === 'triangle';
      lp.frequency.setValueAtTime(tri ? 1600 : 2400, t);
      lp.frequency.exponentialRampToValueAtTime(tri ? 900 : 480, t + 0.16);
      o1.connect(lp); lp.connect(g); o2.connect(g2); g2.connect(g); g.connect(d);
      o1.start(t); o2.start(t); o1.stop(end + 0.03); o2.stop(end + 0.03);
      return end;
    },
    lead: function (c, d, t, n, len, v, kind) {
      var f = m2f(n), h = Math.max(0.01, len - 0.03), vib = len > 0.3 ? [5.6, 16, 0.18] : null;
      switch (kind) {
        case 'tri':
          return mx(tone(c, d, t, { w: 'triangle', f: f, a: 0.006, h: h, d: 0.1, v: v * 1.5, vib: vib }),
            tone(c, d, t, { w: 'p12', f: f * 2, a: 0.004, h: h * 0.5, d: 0.08, v: v * 0.16, lp: 4000 }));
        case 'saw':
          return tone(c, d, t, { w: 'sawtooth', uni: 2, spread: 8, f: f, a: 0.008, h: h, d: 0.1, v: v * 0.8, vib: vib, lp: { f: 3600, f2: 1800, t: 0.3, q: 1.5 } });
        case 'brass':
          return mx(brass(c, d, t, n, len, v * 0.8), tone(c, d, t, { w: 'p25', f: f * 2, a: 0.006, h: h, d: 0.1, v: v * 0.25, lp: 5000, vib: vib }));
        case 'bell':
          return bell(c, d, t, { f: f, ratio: 2, idx: 1.4, d: Math.max(0.5, len * 1.4), v: v * 1.1 });
        default: // 'sq': two detuned 25% pulses (one node chain, one LFO)
          return tone(c, d, t, { w: 'p25', uni: 2, spread: 6, f: f, a: 0.006, h: h, d: 0.1, v: v * 1.15, vib: vib, lp: 4200 });
      }
    },
    pluck: function (c, d, t, n, v, w, dec, lp) {
      dec = dec || 0.18;
      return tone(c, d, t, { w: w || 'p25', f: m2f(n), a: 0.002, d: dec, v: v, lp: { f: lp || 3000, f2: 700, t: dec } });
    },
    ep: function (c, d, t, n, v) { // soft FM e-piano (1:1 ratio, fast index decay = tine bark then mellow body)
      return bell(c, d, t, { f: m2f(n), ratio: 1, idx: 1.1, md: 0.12, d: 0.9, v: v * 1.2 });
    },
    pad: function (c, d, t, notes, len, v, bright) {
      var g = G(c, 0), end = env(g.gain, t, { v: v, a: Math.min(0.25, len * 0.2), h: Math.max(0.05, len - 0.3), d: 0.35 }), lp = BQ(c, 'lowpass', bright || 1200, 0.8), i, k, o;
      lp.connect(g); g.connect(d);
      for (i = 0; i < notes.length; i++) {
        for (k = -1; k <= 1; k += 2) {
          o = OSC(c, 'sawtooth', m2f(notes[i])); o.detune.value = k * 9;
          o.connect(lp); o.start(t); o.stop(end + 0.03);
        }
      }
      return end;
    },
    arp: function (c, d, t, n, v, w) { return tone(c, d, t, { w: w || 'p12', f: m2f(n), a: 0.002, d: 0.11, v: v, lp: 3500 }); },
    mbox: function (c, d, t, n, v) { return bell(c, d, t, { f: m2f(n), ratio: 4, idx: 0.9, md: 0.08, d: 0.65, v: v }); },
    alarm: function (c, d, t, n, v) { return tone(c, d, t, { w: 'p25', f: m2f(n), a: 0.003, h: 0.05, d: 0.06, v: v, lp: 3000 }); }
  };

  // Chord progressions: [root semitones from tonic, quality]
  var CH_A = [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [7, 'M']];
  var CH_B = [[9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [2, 'm'], [7, 'M']];
  var CH_D = [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M'], [0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']];
  var CH_C = [[5, 'M7'], [7, 'M'], [4, 'm'], [9, 'm7'], [2, 'm7'], [7, 'sus4'], [0, 'M'], [0, 'add9']];
  var CH_BRK = [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']];
  // Melodies: one string per bar, tokens "semitone:sixteenths", '-' = rest. Each bar sums to 16.
  var MEL_A = ['4:2 7:2 12:3 11:1 12:2 7:2 4:4', '2:2 7:2 11:3 9:1 7:4 -:4', '9:2 12:2 16:3 14:1 12:2 9:2 7:4', '5:2 9:2 12:4 9:2 7:2 5:2 4:2',
    '4:2 7:2 12:3 11:1 12:2 14:2 16:4', '14:2 11:2 7:2 11:2 14:4 12:2 11:2', '9:3 12:1 9:2 5:2 7:3 9:1 7:2 4:2', '2:4 7:2 11:2 14:6 -:2'];
  var MEL_A2 = MEL_A.slice(0, 6).concat(['9:2 12:2 14:2 12:2 9:2 7:2 5:2 4:2', '2:2 4:2 7:2 11:2 12:6 -:2']);
  var MEL_B = ['16:4 14:2 12:2 14:4 12:2 9:2', '12:6 9:2 12:2 14:2 12:4', '16:2 19:2 16:2 14:2 12:4 7:4', '14:8 11:4 7:4',
    '16:4 14:2 12:2 14:2 16:2 19:4', '21:4 19:2 17:2 16:4 12:4', '14:2 17:2 21:2 17:2 14:2 12:2 9:2 5:2', '7:4 11:4 14:4 17:2 19:2'];
  var MEL_D = ['12:2 12:2 11:2 12:2 -:2 7:2 9:2 12:2', '16:3 14:3 12:2 9:4 -:4', '9:2 9:2 7:2 9:2 -:2 12:2 14:2 16:2', '17:3 16:3 14:2 11:4 7:4',
    '12:2 12:2 11:2 12:2 -:2 16:2 19:2 16:2', '21:3 19:3 16:2 12:4 -:4', '17:2 16:2 14:2 12:2 14:2 16:2 17:2 19:2', '19:6 17:2 14:4 11:2 7:2'];
  var MEL_C = ['12:8 9:8', '11:8 14:8', '16:8 11:8', '12:12 -:4', '14:4 12:4 9:4 5:4', '7:4 11:4 14:4 17:4', '16:16', '-:16'];
  var CH_BA = [[0, 'm'], [8, 'M'], [10, 'M'], [0, 'm'], [5, 'm'], [8, 'M'], [7, 'M'], [7, '7']];
  var CH_BB = [[0, 'm'], [10, 'M'], [8, 'M'], [7, 'M'], [0, 'm'], [10, 'M'], [8, 'M'], [7, '7']];
  var BMEL_A = ['12:2 10:1 12:1 15:2 12:2 10:2 7:2 8:2 7:2', '5:2 3:2 5:2 7:2 10:4 8:2 7:2', '10:2 12:2 14:2 15:2 14:2 12:2 10:2 7:2', '12:6 -:2 7:2 10:2 12:4',
    '17:2 15:2 14:2 12:2 10:2 12:2 14:2 15:2', '20:4 17:2 15:2 12:4 8:4', '19:3 17:1 14:2 11:2 7:4 11:2 14:2', '7:4 11:4 14:4 19:4'];
  var BMEL_B = ['24:4 22:2 20:2 19:4 15:4', '22:4 19:2 17:2 14:4 12:4', '20:4 17:2 15:2 12:4 8:4', '19:2 23:2 26:4 24:2 23:2 19:4',
    '12:2 15:2 19:2 24:2 22:2 19:2 15:2 12:2', '10:2 14:2 17:2 22:2 19:2 17:2 14:2 10:2', '8:2 12:2 15:2 20:2 19:2 15:2 12:2 8:2', '7:2 11:2 14:2 19:2 23:4 19:4'];
  var CH_MA = [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, '7'], [0, 'M7'], [9, 'm7'], [2, 'm7'], [7, '7']];
  var CH_MB = [[5, 'M7'], [7, '7'], [4, 'm7'], [9, 'm7'], [2, 'm7'], [7, '7'], [0, 'M7'], [0, 'M7']];
  var MMEL_A = ['12:3 16:1 19:4 16:2 14:2 12:4', '14:3 12:1 9:4 -:4 4:4', '5:2 9:2 12:2 14:2 12:4 9:4', '11:4 14:4 7:8',
    '12:3 16:1 19:4 21:2 19:2 16:4', '19:3 16:1 14:4 12:4 9:4', '14:2 12:2 9:2 12:2 14:4 17:4', '16:8 -:8'];
  var MMEL_B = ['16:4 12:2 9:2 12:8', '14:4 11:2 7:2 11:4 14:4', '16:4 14:2 11:2 7:4 4:4', '9:6 12:2 16:4 19:4',
    '17:4 14:2 12:2 9:4 5:4', '7:2 11:2 14:2 17:2 19:4 17:4', '16:12 -:4', '-:16'];

  function layersGame(x) { return { h16: smooth(0.2, 0.45, x), ar: smooth(0.35, 0.65, x), pc: smooth(0.6, 0.9, x) }; }
  function layersBoss(x) { return { h16: 0, ar: smooth(0.15, 0.55, x), pc: smooth(0.4, 0.8, x) }; }
  function layersNone() { return { h16: 0, ar: 0, pc: 0 }; }

  var SONGS = {
    menu: {
      bpm: 100, swing: 0.16, key: 65, bassKey: 41, bassW: 'triangle', lead: ['tri', 'tri', 'bell'], leadV: 0.11, echo: 0.28, echoFb: 0.32,
      kick: 'soft', snare: 'rim', arpIns: 'mbox', arpV: 0.05, gain: 0.85, layers: layersNone,
      form: function (c) { return c === 0 ? [['intro', 4], ['A', 8], ['B', 8], ['A', 8], ['B2', 8]] : [['A', 8], ['B', 8], ['brk', 4], ['A', 8], ['B2', 8]]; },
      drums: {
        A: { k: 'X.......x.......', s: '....x.......x...', h: 'o.o.o.o.o.o.o.o.' },
        B: { k: 'X.....x.x.......', s: '....x.......x..o', h: 'o.oxo.oxo.oxo.ox' },
        brk: { k: 'X...............', s: '', h: 'o...o...o...o...' }
      },
      fills: [{ k: '........', s: '....x.xx', h: '', t: '' }, { k: 'x.......', s: '......x.', h: '', t: '..x.x...' }],
      bass: { A: 'R.....5.R...O...', B: 'R.....R.5...O.5.', brk: 'R...............' },
      chords: { ep: { pat: 'x.......x.......', ep: true, v: 0.045 }, pad: { pad: true, v: 0.022, bright: 900 } },
      sec: {
        intro: { ch: CH_MA.slice(0, 4), cs: 'pad', arp: 'bell', arpAlways: true, arpRate: 8, vol: 2.6 },
        A: { ch: CH_MA, mel: MMEL_A, dr: 'A', bs: 'A', cs: 'ep', arp: 'bell', arpAlways: true, arpRate: 8, fill: true },
        B: { ch: CH_MB, mel: MMEL_B, dr: 'B', bs: 'B', cs: 'ep', arp: 'bell', arpAlways: true, arpRate: 8, fill: true },
        B2: { ch: CH_MB, mel: MMEL_B, dr: 'B', bs: 'B', cs: 'pad', arp: 'bell', arpAlways: true, arpRate: 8, fill: true, oct: 12, lead: 'bell' },
        brk: { ch: CH_MA.slice(0, 4), dr: 'brk', bs: 'brk', cs: 'pad', arp: 'bell', arpAlways: true, arpRate: 8 }
      }
    },
    game: {
      bpm: 132, swing: 0.06, key: 67, bassKey: 43, bassW: 'sawtooth', lead: ['sq', 'tri', 'saw'], leadV: 0.13, echo: 0.22, echoFb: 0.3,
      cycTr: [0, 2, -2, 1], gain: 1, layers: layersGame,
      form: function (c) {
        var f = [['A', 8], ['A2', 8], ['B', 8], ['D', 8], ['C', 8], ['D', 8, 2], ['brk', 4]];
        return c === 0 ? [['intro', 4]].concat(f) : f;
      },
      drums: {
        intro: { k: 'X...X...X...X...', s: '', h: '..x...x...x...x.' },
        A: { k: 'X.....X.X.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
        A2: { k: 'X.....X.X.....x.', s: '....X.......X...', h: 'x.x.x.x.x.x.x.xx' },
        B: { k: 'X.....X...X.....', s: '....X.......X..o', h: 'x.x.x.x.x.x.x.x.' },
        D: { k: 'X...X...X...X...', s: '....X.......X...', h: 'x.X.x.X.x.X.x.X.', c: '....X.......X...', o: '..x...x...x...x.' },
        C: { k: 'X.........X.....', s: '........X.......', h: '....x.......x...' },
        brk: { k: 'X..x..x...X.....', s: '....X.......X...', h: 'xxx.xxx.xxx.xxx.' }
      },
      fills: [
        { k: 'X.......', s: 'x.x.xxXX', h: '', t: '' },
        { k: 'X.....X.', s: '....x.X.', h: '', t: 'X.X.X...' },
        { k: 'X.X.....', s: 'xxxxXXXX', h: '', t: '' },
        { k: 'X.......', s: '......X.', h: '', t: 'XxXxXx..' }
      ],
      bass: { intro: 'R.......R.......', A: 'R_R_O_R_R_R_O_R_', A2: 'R_RRO_R_R_RRO_5_', B: 'R...R_O_R...5_O_', D: 'R_ORR_ORR_ORR_O5', C: 'R.......5.......', brk: 'R__R__R_O_R_O_5_' },
      chords: {
        skank: { pat: '..x...x...x...x.', w: 'p25', v: 0.05, dec: 0.12, lp: 2600 },
        push: { pat: 'x..x..x...x..x..', w: 'p25', v: 0.05, dec: 0.16, lp: 3000 },
        stab: { pat: 'x.......x.......', w: 'triangle', v: 0.07, dec: 0.4, lp: 3000 },
        pad: { pad: true, v: 0.03, bright: 1400 }
      },
      sec: {
        intro: { ch: CH_BRK, dr: 'intro', bs: 'intro', cs: 'stab', arp: 'up', arpAlways: true, riser: true, fill: true },
        A: { ch: CH_A, mel: MEL_A, dr: 'A', bs: 'A', cs: 'skank', arp: 'up', fill: true, crash: true },
        A2: { ch: CH_A, mel: MEL_A2, dr: 'A2', bs: 'A2', cs: 'skank', arp: 'bounce', fill: true },
        B: { ch: CH_B, mel: MEL_B, dr: 'B', bs: 'B', cs: 'push', arp: 'down', fill: true, crash: true },
        D: { ch: CH_D, mel: MEL_D, dr: 'D', bs: 'D', cs: 'skank', arp: 'up', fill: true, crash: true },
        C: { ch: CH_C, mel: MEL_C, dr: 'C', bs: 'C', cs: 'pad', arp: 'bounce', arpAlways: true, lead: 'bell', riser: true, crash: true },
        brk: { ch: CH_BRK, dr: 'brk', bs: 'brk', cs: 'stab', arp: 'up', arpAlways: true, fill: true }
      }
    },
    boss: {
      bpm: 152, swing: 0, key: 62, bassKey: 38, bassW: 'sawtooth', lead: ['saw', 'sq'], leadV: 0.12, echo: 0.18, echoFb: 0.25,
      cycTr: [0, 1, 0, -1], kick: 'hard', gain: 1, layers: layersBoss,
      form: function (c) { return c === 0 ? [['intro', 2], ['A', 8], ['B', 8], ['brk', 4], ['A', 8], ['B', 8]] : [['brk', 4], ['A', 8], ['B', 8]]; },
      drums: {
        intro: { k: 'X...X...X...X...', s: '', h: 'x.x.x.x.x.x.x.x.' },
        A: { k: 'X...X...X...X.x.', s: '....X.......X...', h: 'xxXxxxXxxxXxxxXx' },
        B: { k: 'X.x.X...X.x.X..x', s: '....X..o....X.o.', h: 'xxXxxxXxxxXxxxXx', c: '....X.......X...' },
        brk: { k: 'X.......X.......', s: 'x.x.x.x.x.x.x.x.', h: 'X...X...X...X...' }
      },
      fills: [{ k: 'X.......', s: 'xxxxXXXX', h: '', t: '' }, { k: 'X...X...', s: '..x.XXXX', h: '', t: 'X.X.....' }],
      bass: { intro: 'RORORORORORORORO', A: 'RORORORORORORORO', B: 'R_R_ORR_R_R_O5O_', brk: 'R.......R.......' },
      chords: { pump: { pat: 'x..x..x.x..x..x.', w: 'sawtooth', v: 0.035, dec: 0.14, lp: 1800 }, dark: { pad: true, v: 0.025, bright: 900 } },
      sec: {
        intro: { ch: [[0, 'm'], [0, 'm']], dr: 'intro', bs: 'intro', cs: 'dark', alarm: true, crash: true },
        A: { ch: CH_BA, mel: BMEL_A, dr: 'A', bs: 'A', cs: 'pump', arp: 'up', fill: true, crash: true, alarm: true },
        B: { ch: CH_BB, mel: BMEL_B, dr: 'B', bs: 'B', cs: 'pump', arp: 'bounce', fill: true, crash: true, alarm: true },
        brk: { ch: [[0, 'm'], [0, 'm'], [8, 'M'], [7, 'M']], dr: 'brk', bs: 'brk', cs: 'dark', alarm: true, riser: true, fill: true, arp: 'up', arpAlways: true }
      }
    },
    victory: {
      bpm: 126, swing: 0, key: 72, bassKey: 36, bassW: 'sawtooth', lead: ['brass'], leadV: 0.15, echo: 0.2, echoFb: 0.25, kick: 'hard', gain: 1, layers: layersNone,
      arpIns: 'mbox', arpV: 0.045,
      form: function (c) { return c === 0 ? [['sting', 3], ['out', 4]] : [['out', 4]]; },
      drums: {
        v0: { k: 'X.......X.......', s: '........x.x.xxXX' },
        v1: { k: 'X...X...X...X...', s: '....X.......X.xx' },
        v2: { k: 'X...............', s: '', t: '........xxxxXXX.' },
        out: { k: '', s: '', h: 'o...o...o...o...' }
      },
      fills: [],
      bass: { v0: 'R.......R.......', v1: 'R...R...5...5...', v2: 'R...............', out: 'R.......5.......' },
      chords: { pad: { pad: true, v: 0.03, bright: 2200 }, soft: { pad: true, v: 0.02, bright: 900 } },
      sec: {
        sting: { ch: [[0, 'M'], [7, '7'], [0, 'M']], mel: ['-5:1 -5:1 -5:2 0:6 4:2 7:4', '11:2 12:2 14:4 17:2 14:2 19:4', '24:12 -:4'],
          dr: ['v0', 'v1', 'v2'], bs: ['v0', 'v1', 'v2'], cs: 'pad', crash: [1, 2], gliss: [2] },
        out: { ch: [[0, 'M'], [5, 'M'], [9, 'm'], [7, 'M']], dr: 'out', bs: 'out', bassW: 'triangle', cs: 'soft', arp: 'bell', arpAlways: true, arpRate: 8, vol: 0.6 }
      }
    },
    defeat: {
      bpm: 72, swing: 0, key: 69, bassKey: 45, bassW: 'triangle', lead: ['saw'], leadV: 0.13, echo: 0.25, echoFb: 0.3, gain: 1, layers: layersNone,
      arpIns: 'mbox', arpV: 0.04,
      form: function (c) { return c === 0 ? [['sting', 3], ['out', 4]] : [['out', 4]]; },
      drums: {
        d0: { k: '', s: '', t: 'X...............' },
        d1: { k: '', s: '', t: '............xxXX' },
        d2: { k: 'X...............', s: '', t: 'X...............' },
        out: { k: '', s: '', h: '' }
      },
      fills: [],
      bass: { d0: 'R...............', d1: 'R.......R.......', d2: 'R...............', out: 'R...............' },
      chords: { pad: { pad: true, v: 0.03, bright: 1100 }, soft: { pad: true, v: 0.018, bright: 800 } },
      sec: {
        sting: { ch: [[0, 'm'], [7, '7'], [0, 'm']], mel: ['7:4 6:4 5:4 3:4', '2:6 -1:2 -5:8', '0:16'], dr: ['d0', 'd1', 'd2'], bs: ['d0', 'd1', 'd2'], cs: 'pad', crash: [2], vol: 0.8 },
        out: { ch: [[0, 'm'], [8, 'M'], [3, 'M'], [7, 'M']], dr: 'out', bs: 'out', cs: 'soft', arp: 'bell', arpAlways: true, arpRate: 8, vol: 0.55 }
      }
    }
  };

  function parseBar(str) {
    var ev = new Array(16), s = 0, toks = String(str).trim().split(/\s+/), i, p, l;
    for (i = 0; i < toks.length && s < 16; i++) {
      p = toks[i].split(':'); l = +p[1] || 1;
      if (p[0] !== '-') ev[s] = [+p[0], l];
      s += l;
    }
    ev.sum = s;
    return ev;
  }
  (function prepSongs() {
    var k, s, song;
    for (k in SONGS) {
      song = SONGS[k]; song.id = k;
      for (s in song.sec) if (song.sec[s].mel) song.sec[s]._m = song.sec[s].mel.map(parseBar);
    }
  })();
  function pick(x, b) { return Array.isArray(x) ? x[b % x.length] : x; }
  function velOf(str, s) {
    var ch = str ? str.charAt(s) : '';
    return ch === 'X' ? 1 : ch === 'x' ? 0.72 : ch === 'o' ? 0.42 : 0;
  }
  function voicing(key, root, q) {
    var out = [], i, n, lo = key - 7;
    for (i = 0; i < q.length; i++) { n = key + root + q[i]; while (n >= lo + 12) n -= 12; while (n < lo) n += 12; out.push(n); }
    return out.sort(function (a, b) { return a - b; });
  }
  function arpTones(key, root, q) {
    var b = key + root, out = [], i;
    while (b >= key) b -= 12;
    while (b < key - 12) b += 12;
    for (i = 0; i < 7; i++) out.push(b + q[i % 3] + 12 * Math.floor(i / 3));
    return out;
  }
  var TOMS = [220, 196, 175, 147, 131, 117, 110, 98];

  function Track(c, out, name, t0, opts) {
    var song = SONGS[name], L = {}, i, ln = ['dr', 'bs', 'ch', 'ld', 'ar', 'pc', 'h16', 'fx'];
    this.c = c; this.name = name; this.song = song; this.sd = 60 / song.bpm / 4;
    this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(out);
    for (i = 0; i < ln.length; i++) { L[ln[i]] = c.createGain(); L[ln[i]].connect(this.bus); }
    this.L = L;
    // lead echo (dotted 8th) + a little on the arp
    var dl = c.createDelay(1.5), fb = c.createGain(), lp = c.createBiquadFilter(), snd = c.createGain(), as = c.createGain();
    dl.delayTime.value = Math.min(1.4, this.sd * 3); fb.gain.value = song.echoFb || 0.3;
    lp.type = 'lowpass'; lp.frequency.value = 2400; snd.gain.value = song.echo || 0.22; as.gain.value = 0.1;
    L.ld.connect(snd); L.ar.connect(as); snd.connect(dl); as.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.bus);
    this.extra = [dl, fb, lp, snd, as];
    this.next = t0; this.st = 0; this.cyc = opts.cycle || 0; this.form = null; this.si = -1; this.sb = 0; this.secLen = 0;
    this.sec = null; this.secName = ''; this.tr = 0; this.leadKind = 'sq'; this.stopAt = 0;
    this.lay = { h16: 0, ar: 0, pc: 0 };
    this.setIntensity(opts.intensity || 0, t0, true);
  }
  Track.prototype.setIntensity = function (x, now, instant) {
    var lay = (this.song.layers || layersNone)(x), k, p;
    for (k in lay) {
      this.lay[k] = lay[k];
      p = this.L[k].gain;
      if (instant) p.value = lay[k];
      else { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.setTargetAtTime(lay[k], now, 0.7); }
    }
  };
  Track.prototype.bar = function () {
    if (this.form && this.sb + 1 < this.secLen) { this.sb++; return; }
    this.sb = 0; this.si++;
    if (!this.form || this.si >= this.form.length) {
      if (this.form) this.cyc++;
      this.form = this.song.form(this.cyc); this.si = 0;
    }
    var f = this.form[this.si], song = this.song, ct = song.cycTr;
    this.secName = f[0]; this.sec = song.sec[f[0]]; this.secLen = f[1];
    this.tr = (ct ? ct[this.cyc % ct.length] : 0) + (f[2] || 0);
    this.leadKind = this.sec.lead || (song.lead ? song.lead[this.cyc % song.lead.length] : 'sq');
  };
  // advance one 16th; play=false just keeps musical position (used to resync after timer stalls)
  Track.prototype.step = function (t, play) {
    var s = this.st & 15, e = t;
    if (s === 0) this.bar();
    this.st++;
    if (play) e = this.play(s, t);
    return e;
  };
  Track.prototype.play = function (s, t) {
    var c = this.c, song = this.song, sec = this.sec, L = this.L, sd = this.sd, e = t;
    if (!sec) return t;
    var tt = (s & 1) ? t + song.swing * sd : t, b = this.sb, v = sec.vol || 1;
    var key = song.key + this.tr, chd = sec.ch[b % sec.ch.length], root = chd[0], q = QUAL[chd[1]] || QUAL.M;
    var last = b === this.secLen - 1, i;
    // drums
    var drk = pick(sec.dr, b);
    if (drk) {
      var P = song.drums[drk], F = (sec.fill && last && s >= 8 && song.fills.length) ? song.fills[(this.cyc + this.si) % song.fills.length] : null, fs = s - 8;
      var kv = F ? velOf(F.k, fs) : velOf(P.k, s), sv = F ? velOf(F.s, fs) : velOf(P.s, s), hv = F ? velOf(F.h, fs) : velOf(P.h, s);
      var tv = F ? velOf(F.t, fs) : velOf(P.t, s);
      if (kv) e = note(e, DR.kick(c, L.dr, tt, kv * v, song.kick));
      if (sv) e = note(e, (song.snare === 'rim' ? DR.rim : DR.snare)(c, L.dr, tt, sv * v));
      if (hv) e = note(e, DR.hat(c, L.dr, tt, hv * v, false));
      if (tv) e = note(e, DR.tom(c, L.dr, tt, tv * v, TOMS[F ? fs & 7 : (s >> 1) & 7]));
      if (!F) {
        var cv = velOf(P.c, s), ov = velOf(P.o, s);
        if (cv) e = note(e, DR.clap(c, L.dr, tt, cv * v));
        if (ov) e = note(e, DR.hat(c, L.dr, tt, ov * v, true));
        if (this.lay.h16 > 0.02 && !lowPower && (s & 1) && !hv) e = note(e, DR.hat(c, L.h16, tt, (s & 2 ? 1.1 : 0.8) * v, false));
        if (this.lay.pc > 0.02 && !lowPower) {   // danger layer: open hats, shaker, pickup kick, staccato root ostinato
          if ((s & 3) === 2 && !ov) e = note(e, DR.hat(c, L.pc, tt, 1.3 * v, true));
          if (s & 1) e = note(e, DR.shaker(c, L.pc, tt, 2 * v));
          if (s === 14 && !kv) e = note(e, DR.kick(c, L.pc, tt, 0.6 * v, song.kick));
          if (!(s & 1)) e = note(e, INS.pluck(c, L.pc, tt, key + root + (root > 6 ? 0 : 12) + ((s & 6) === 4 ? 7 : 0), 0.06 * v, 'p25', 0.08, 2800));
        }
      }
    }
    var crash = sec.crash === true ? (b === 0 && s === 0) : (Array.isArray(sec.crash) && s === 0 && sec.crash.indexOf(b) >= 0);
    if (crash) e = note(e, DR.crash(c, L.dr, tt, 0.75 * v));
    // bass
    var bsk = pick(sec.bs, b);
    if (bsk) {
      var bp = song.bass[bsk], bc = bp.charAt(s);
      if (bc && bc !== '.' && bc !== '_') {
        var len = 1; while (s + len < 16 && bp.charAt(s + len) === '.') len++;
        var bn = song.bassKey + this.tr + root; if (root > 6) bn -= 12;
        bn += bc === 'O' ? 12 : bc === '5' ? 7 : bc === '3' ? q[1] : bc === '7' ? 10 : 0;
        e = note(e, INS.bass(c, L.bs, tt, bn, len * sd, (bc === 'O' ? 0.19 : 0.22) * v, sec.bassW || song.bassW));
      }
    }
    // chords
    var csk = pick(sec.cs, b);
    if (csk) {
      var cs = song.chords[csk], vc;
      if (cs.pad) { if (s === 0) e = note(e, INS.pad(c, L.ch, tt, voicing(key, root, q), 16 * sd, cs.v * v, cs.bright)); }
      else if (cs.pat.charAt(s) === 'x') {
        vc = voicing(key, root, q);
        for (i = 0; i < vc.length; i++) e = note(e, cs.ep ? INS.ep(c, L.ch, tt, vc[i], cs.v * v) : INS.pluck(c, L.ch, tt, vc[i], cs.v * v, cs.w, cs.dec, cs.lp));
      }
    }
    // arp
    if (sec.arp && (sec.arpAlways || (this.lay.ar > 0.02 && !lowPower)) && (sec.arpRate !== 8 || !(s & 1))) {
      var pat = ARP[sec.arp], at = arpTones(key, root, q), idx = pat[(sec.arpRate === 8 ? s >> 1 : s) % pat.length];
      var dest = sec.arpAlways ? L.ch : L.ar, av = (song.arpV || 0.07) * v;
      e = note(e, song.arpIns === 'mbox' ? INS.mbox(c, dest, tt, at[idx], av) : INS.arp(c, dest, tt, at[idx], av, 'p12'));
    }
    // lead
    if (sec._m) {
      var ev = sec._m[b % sec._m.length][s];
      if (ev) e = note(e, INS.lead(c, L.ld, tt, key + (sec.oct || 0) + ev[0], ev[1] * sd * 0.94, (song.leadV || 0.13) * v, this.leadKind));
    }
    // boss alarm stabs
    if (sec.alarm && (b & 1) && (s === 12 || s === 14 || (this.lay.pc > 0.5 && (s === 4 || s === 6)))) {
      e = note(e, INS.alarm(c, L.fx, tt, key + 24 + (s === 14 || s === 6 ? 6 : 0), 0.045 * v));
    }
    // riser into the next section / glissando sparkle
    if (sec.riser && last && s === 0) e = note(e, noise(c, L.fx, tt, { bp: { f: 400, f2: 6000, t: 16 * sd, q: 1.2 }, sw: 16 * sd * 0.95, d: 0.04, v: 0.06 }));
    if (sec.gliss && s === 0 && sec.gliss.indexOf(b) >= 0) e = note(e, sparkle(c, L.fx, tt + sd * 2, 12, key + 12, 0.035, 0.035, 1));
    return e;
  };
  // per-note node accounting for live stats (each instrument call's nodes live until that note ends)
  function note(e, end) {
    if (VC) {
      var k = VC.n - VC.m;
      if (k > 0) { musicLive.push({ end: end, n: k }); musicNodes += k; }
      VC.m = VC.n;
    }
    return end > e ? end : e;
  }
  Track.prototype.run = function (until, live) {
    while (this.next < until) {
      if (live) VC = { n: 0, m: 0 };
      this.step(this.next, true);
      VC = null;
      this.next += this.sd;
    }
  };
  Track.prototype.resync = function (now) { while (this.next < now + 0.02) { this.step(this.next, false); this.next += this.sd; } };
  Track.prototype.fadeIn = function (t, d) {
    var p = this.bus.gain, g = this.song.gain || 1;
    p.setValueAtTime(0, t);
    if (d <= 0.02) p.setValueAtTime(g, t); else p.linearRampToValueAtTime(g, t + d);
  };
  Track.prototype.stop = function (now, d) {
    var p = this.bus.gain;
    p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.linearRampToValueAtTime(0, now + d);
    this.stopAt = now + d;
  };
  Track.prototype.dispose = function () {
    try {
      this.bus.disconnect();
      for (var k in this.L) this.L[k].disconnect();
      for (var i = 0; i < this.extra.length; i++) this.extra[i].disconnect();
    } catch (e) { /* already disconnected */ }
  };

  // ══════════════════════════════════════════════════════════════
  //  Engine: live context, voices, throttling, routing
  // ══════════════════════════════════════════════════════════════
  var ctx = null, CH = null, timer = null, primed = false, visSusp = false;
  var lowPower = false, quality = 'auto', drift = { w: 0, c: 0, bad: 0, ratio: 1 };
  var PERF = W && W.performance && W.performance.now ? W.performance : null;
  var vol = { master: 0.9, music: 0.7, sfx: 0.9 }, muted = false, paused = false;
  var live = [], liveNodes = 0, musicLive = [], musicNodes = 0;
  var lastFam = {}, lastName = {}, rates = {}, marks = {};
  var stats = { played: 0, dropped: 0, stolen: 0, delayed: 0, deduped: 0, peakVoices: 0, peakNodes: 0, partner: 0 };
  var tracks = [], curMusic = null, wantMusic = null, gameCycle = 0;
  var intensity = 0, appliedI = -1, appliedT = -9, manualInt = false, mons = [0, 0], bossWave = false;
  var duckSt = { lvl: 1, until: 0 }, duckC = { lvl: 1, until: 0 }, EMIT = null, OFFLINE = false, NO_CDUCK = false;
  var exactMine = null;                // main's exact monster count of my field (setField), else event counting

  function now() { return ctx ? ctx.currentTime : 0; }
  function curve(x) { x = clamp(+x || 0, 0, 1); return x * x; }
  function rampP(p, v, instant) {
    if (instant || !ctx) { p.value = v; return; }
    var n = ctx.currentTime;
    p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.setTargetAtTime(v, n, 0.04);
  }
  function applyVolumes(instant) {
    if (!CH) return;
    rampP(CH.master.gain, curve(vol.master), instant);
    rampP(CH.musicVol.gain, MUSIC_LEVEL * curve(vol.music), instant);
    rampP(CH.sfxVol.gain, SFX_LEVEL * curve(vol.sfx), instant);
    rampP(CH.sfxWetVol.gain, SFX_LEVEL * curve(vol.sfx), instant);
    rampP(CH.mute.gain, muted ? 0 : 1, instant);
  }

  function activeCount(t) { var n = 0, i; for (i = 0; i < live.length; i++) if (live[i].end > t) n++; return n; }
  function activeNodes(list, t) { var n = 0, i; for (i = 0; i < list.length; i++) if (list[i].end > t) n += list[i].n; return n; }
  function famCount(fk, t) { var n = 0, i; for (i = 0; i < live.length; i++) if (live[i].fam === fk && live[i].end > t && live[i].prio >= 0) n++; return n; }
  function nameCount(nk, t) { var n = 0, i; for (i = 0; i < live.length; i++) if (live[i].nk === nk && live[i].end > t + 0.05 && live[i].prio >= 0) n++; return n; }
  function victim(prio, t) {
    var best = null, i, v, lim = prio >= 2 ? 1 : prio - 1;
    for (i = 0; i < live.length; i++) {
      v = live[i];
      if (v.end <= t + 0.03 || v.prio > lim || v.prio < 0) continue;
      if (!best || v.prio < best.prio || (v.prio === best.prio && v.t < best.t)) best = v;
    }
    return best;
  }
  function steal(v, t) {
    var a = [v.g.gain, v.w.gain], i;
    for (i = 0; i < 2; i++) { a[i].cancelScheduledValues(t); a[i].setValueAtTime(a[i].value, t); a[i].linearRampToValueAtTime(0, t + 0.02); }
    v.end = t + 0.025; v.prio = -1; stats.stolen++;
  }
  function reap(t) {
    var i, v;
    for (i = live.length - 1; i >= 0; i--) {
      v = live[i];
      if (v.end + 0.06 < t) {
        try { v.g.disconnect(); v.w.disconnect(); if (v.pn) v.pn.disconnect(); } catch (e) { /* noop */ }
        liveNodes -= v.n; live.splice(i, 1);
      }
    }
    for (i = musicLive.length - 1; i >= 0; i--) if (musicLive[i].end + 0.06 < t) { musicNodes -= musicLive[i].n; musicLive.splice(i, 1); }
  }

  function voice(name, E, delay, partner, prioOv, vm, pan, pm) {
    var S = LIB[name];
    if (!S || !ctx || !CH || muted || (ctx.state !== 'running' && !OFFLINE)) return false;
    var n0 = ctx.currentTime, t = n0 + 0.006 + (delay || 0), prio = prioOv === undefined ? S.prio : prioOv;
    var fk = partner ? S.fam + '@' : S.fam, nk = partner ? name + '@' : name, lf, ln;
    if (prio < 2) {
      lf = lastFam[fk];
      if (lf !== undefined && t - lf < (partner ? S.gap * 2 : S.gap)) { stats.dropped++; return false; }
      if (famCount(fk, n0) >= (partner ? Math.max(1, S.max >> 1) : S.max)) { stats.dropped++; return false; }
    } else {
      ln = lastName[nk];
      if (ln !== undefined) {
        if (S.once && Math.abs(t - ln) < S.once) { stats.deduped++; return false; }
        if (t - ln < 0.04 && t - ln > -0.5) { t = ln + 0.05; stats.delayed++; }
      }
      if (nameCount(nk, n0) >= SAME_MAX[prio > 3 ? 3 : prio]) { stats.deduped++; return false; }
    }
    if (liveNodes > NODE_SOFT) {                         // node budget (bursts of heavy sounds would stall the audio thread)
      reap(n0);
      if (liveNodes > NODE_HARD || (liveNodes > NODE_SOFT && prio < 3)) { stats.dropped++; return false; }
    }
    var act = activeCount(n0), cap = lowPower ? 18 : MAX_VOICES;
    if (act >= cap) {
      reap(n0);
      var vic = victim(prio, n0);
      if (vic) steal(vic, n0);
      else if (prio < 2 || act >= HARD_VOICES) { stats.dropped++; return false; }
    }
    var out = prio < 2 ? (partner ? CH.pcombat : CH.combat) : (partner ? CH.partner : CH.sfx), vg = ctx.createGain(), vw = ctx.createGain(), pnode = null, gv = vm === undefined ? 1 : vm;
    gv *= S.gain;
    vg.gain.value = gv; vw.gain.value = gv;
    if (pan && ctx.createStereoPanner) { pnode = ctx.createStereoPanner(); pnode.pan.value = clamp(pan, -1, 1); vg.connect(pnode); pnode.connect(out); }
    else vg.connect(out);
    vw.connect(out._wet); vg._wet = vw;
    VC = { n: pnode ? 3 : 2 }; PM = (1 + (R() * 2 - 1) * S.pr) * (pm || 1);
    var end;
    try { end = S.fn(ctx, vg, t, E || EMPTY); } catch (err) { end = t; UB.reportError(err, 'audio.sfx:' + name); }
    var n = VC.n; VC = null; PM = 1;
    if (!(end > t)) end = t + 0.05;
    live.push({ name: name, nk: nk, fam: fk, prio: prio, t: t, end: end, g: vg, w: vw, pn: pnode, n: n });
    liveNodes += n; lastFam[fk] = t; lastName[nk] = t; stats.played++; if (partner) stats.partner++;
    if (act + 1 > stats.peakVoices) stats.peakVoices = act + 1;
    if (S.duck && !partner) duck(S.duck[0], S.duck[1], t);
    if (S.cduck && !partner && !NO_CDUCK) duckCombat(S.cduck[0], S.cduck[1], t);
    if (S.fx && !partner) { try { S.fx(t, end); } catch (err2) { UB.reportError(err2, 'audio.fx:' + name); } }
    return true;
  }

  // Gain ducking on a set of params with merge semantics: overlapping ducks keep the deepest level and the latest end.
  function duckOn(ps, st, amount, hold, t, att, rel) {
    var n = ctx.currentTime, lvl = 1 - amount, end = t + hold, cur = st.lvl, merge = st.until > t, i, p;
    if (merge) { lvl = Math.min(lvl, cur); end = Math.max(end, st.until); }
    for (i = 0; i < ps.length; i++) {
      p = ps[i];
      if (merge) {
        p.cancelScheduledValues(n); p.setValueAtTime(p.value, n);
        p.setTargetAtTime(cur, n, att);
        if (lvl < cur) p.setTargetAtTime(lvl, Math.max(n, t - 0.02), att);
      } else p.setTargetAtTime(lvl, Math.max(n, t - 0.02), att);
      p.setTargetAtTime(1, end, rel);
    }
    st.lvl = lvl; st.until = end;
  }
  function duck(amount, hold, t) {                     // music under big moments
    if (!CH) return;
    duckOn([CH.duck.gain], duckSt, amount, hold, t, 0.035, 0.35);
  }
  function duckCombat(amount, hold, t) {               // combat noise of both fields under my big moments
    if (!CH || !CH.combat) return;
    duckOn([CH.combat.gain, CH.combat._wet.gain, CH.pcombat.gain, CH.pcombat._wet.gain], duckC, amount, hold, t, 0.02, 0.28);
  }
  function muffleFor(fq, hold, t) {
    if (paused || !CH || !ctx) return;
    var f = CH.mLP.frequency, n = ctx.currentTime, s = Math.max(n, t);
    f.cancelScheduledValues(n); f.setValueAtTime(f.value, n);
    f.setTargetAtTime(fq, s, 0.05); f.setTargetAtTime(20000, s + hold, 0.25);
  }
  function setPaused(p) {
    paused = !!p;
    if (!CH || !ctx) return;
    var f = CH.mLP.frequency, n = ctx.currentTime;
    f.cancelScheduledValues(n); f.setValueAtTime(f.value, n);
    f.setTargetAtTime(paused ? 700 : 20000, n, paused ? 0.05 : 0.15);
  }

  // ── Event routing ──
  var MAGIC = { frost: 1, luckycat: 1, pyro: 1, witch: 1, blizzard: 1, thunder: 1, toad: 1, meteor: 1, icequeen: 1, stormlord: 1,
    fortune: 1, dragon: 1, chrono: 1, zeus: 1, casinoking: 1, plague: 1, voidmage: 1 };
  function dmgType(u) {
    var D = UB.Data && UB.Data.UNITS && UB.Data.UNITS[u];
    if (D && D.dmg) return D.dmg;
    return u === 'assassin' ? 'true' : MAGIC[u] ? 'magic' : 'phys';
  }
  function rateMul(key, k) { // density-aware gain: busy families get quieter instead of louder
    var n = now(), r = rates[key] || (rates[key] = { v: 0, t: n });
    r.v = r.v * Math.exp(-Math.max(0, n - r.t) / 0.6) + 1; r.t = n;
    return 1 / Math.sqrt(1 + r.v / k);
  }
  function mark(k) { marks[k] = now(); }
  function recent(k, w) { var t = marks[k]; return t !== undefined && now() - t < w; }
  function fire(name, E, delay, partner, prioOv, vm, pan, pm) {
    if (EMIT) { EMIT.push({ name: name, delay: delay || 0, partner: !!partner, prio: prioOv === undefined ? (LIB[name] ? LIB[name].prio : -1) : prioOv, vol: vm === undefined ? 1 : vm }); return true; }
    return voice(name, E, delay, partner, prioOv, vm, pan, pm);
  }

  function route(ev, me) {
    var p = ev.p, partner = p !== undefined && p !== null && p !== me, pan = 0, n, r, k;
    if (typeof ev.x === 'number' && isFinite(ev.x)) pan = clamp((ev.x / 760 - 0.5) * 0.6, -0.3, 0.3);
    switch (ev.t) {
      case 'atk':
        n = 'atk_' + ev.fx;
        if (!LIB[n]) n = dmgType(ev.u) === 'magic' ? 'atk_frostorb' : 'atk_arrow';
        return fire(n, ev, 0, partner, undefined, rateMul(partner ? 'atk@' : 'atk', 12), pan);
      case 'chain':
        return fire(ev.u === 'zeus' || ev.u === 'stormlord' ? 'chain_big' : 'chain', ev, 0, partner, undefined, rateMul('chain', 6), 0);
      case 'hit':
        if (ev.cr) return fire('crit', ev, 0, partner, undefined, rateMul('crit', 8), pan);
        k = dmgType(ev.u);
        return fire(k === 'magic' ? 'hit_magic' : k === 'true' ? 'hit_true' : 'hit', ev, 0, partner, undefined, rateMul(partner ? 'hit@' : 'hit', 10), pan);
      case 'aoe':
        if (ev.fx === 'blackhole' && recent('bh' + p, 0.6)) return false; // the skill sound already covers it
        n = 'aoe_' + ev.fx;
        if (!LIB[n]) n = 'aoe_explode';
        return fire(n, ev, 0, partner, undefined, n === 'aoe_explode' ? rateMul('boom', 8) : 1, pan);
      case 'kill':
        if (ev.boss) return fire('kill_boss', ev, 0, partner, partner ? 2 : undefined, partner ? 1.6 : 1, 0);
        return fire('kill', ev, 0, partner, undefined, rateMul(partner ? 'kill@' : 'kill', 14), pan);
      case 'spawn':
        if (ev.boss) return partner ? false : fire('spawn_boss', ev, 0, false);
        if (ev.hunt >= 0 || partner) return false; // hunts announce themselves; partner portal noise is clutter
        return fire('spawn', ev, 0, false, undefined, 1, -0.25);
      case 'summon':
        r = clamp(ev.r | 0, 0, 4);
        fire('summon_' + r, ev, 0, partner, partner && r < 3 ? 1 : undefined, partner && r >= 3 ? 1.5 : 1, 0);
        if (ev.dbl) fire('lucky_double', ev, r >= 3 ? 1.1 : 0.32, partner, undefined, partner ? 1.4 : 1, 0);
        return true;
      case 'merge': return fire('merge', ev, 0, partner);
      case 'myth': return fire('myth', ev, 0, partner, undefined, partner ? 1.5 : 1, 0);
      case 'sell': return fire('sell', ev, 0, partner);
      case 'move': return partner ? false : fire('move', ev, 0, false);
      case 'gift':
        fire('gift', ev, 0, partner);
        if (partner && ev.to === me) fire('gift_recv', ev, 0.35, false);
        return true;
      case 'gamble':
        k = ev.tier === 'myth' || ev.tier === 'legend' ? ev.tier : 'epic';
        fire('gamble_reel', ev, 0, partner);
        return fire(ev.ok ? 'gamble_win_' + k : 'gamble_fail', ev, REVEAL, partner, undefined, partner ? 1.4 : 1, 0);
      case 'upgrade': return fire(ev.k === 'luck' ? 'upgrade_luck' : 'upgrade', ev, 0, partner);
      case 'wave': return fire(ev.boss ? 'wave_boss' : 'wave', ev, 0, false);
      case 'bossWarn': return fire('boss_warn', ev, 0, false);
      case 'bossFocus': return fire('boss_focus', ev, 0, false);
      case 'ready': return fire(ev.n > 0 ? 'countdown' : 'go', ev, 0, false);
      case 'skill':
        n = 'skill_' + ev.k;
        if (!LIB[n]) return false;
        if (ev.k === 'blackhole') mark('bh' + p);
        return fire(n, ev, 0, partner, undefined, partner && ev.k !== 'dice' ? 1.3 : 1, ev.k === 'dice' ? pan : 0);
      case 'bossSkill':
        n = 'boss_' + ev.k;
        return LIB[n] ? fire(n, ev, 0, partner, undefined, partner ? 1.2 : 1, 0) : false;
      case 'coin': return fire('coin', ev, 0, partner, 0, rateMul('coin', 6), pan);
      case 'stone': return fire('stone', ev, 0, partner, undefined, 1, pan);
      case 'hunt':
        n = 'hunt_' + ev.st;
        return LIB[n] ? fire(n, ev, 0, partner, undefined, partner ? 1.3 : 1, 0) : false;
      case 'box':
        if (ev.st === 'spawn') return partner ? false : fire('box_spawn', ev, 0, false, undefined, 1, pan);
        if (ev.st === 'open') return fire(ev.reward && ev.reward.k === 'trap' ? 'box_trap' : 'box_open', ev, 0, partner, undefined, 1, pan);
        if (ev.st === 'expire') return partner ? false : fire('box_expire', ev, 0, false);
        return false;
      case 'emote': // communication: partner emotes stay clearly audible, pitched down a tone
        return fire('emote', ev, 0, false, undefined, partner ? 0.75 : 1, partner ? 0.15 : -0.15, partner ? 0.89 : 1);
      case 'speed': return fire('speed', ev, 0, false);
      case 'pause': return fire(ev.v ? 'pause' : 'unpause', ev, 0, false);
      case 'warn': return fire('warn', ev, 0, partner, partner ? 2 : undefined, partner ? 1.6 : 1, 0);
      case 'end': return ev.reason === 'quit' ? false : fire(ev.win ? 'end_win' : 'end_lose', ev, 0, false);   // 나가기: no stinger
      case 'err': return partner ? false : fire('error', ev, 0, false);
    }
    return false;
  }

  // Automatic music/intensity follow-up from sim events (disable with UB.Audio.autoMusic = false)
  function autoState(ev, me) {
    var api = UB.Audio, w = wantMusic;
    switch (ev.t) {
      case 'ready':
        if (ev.n >= 3) { mons[0] = mons[1] = 0; bossWave = false; exactMine = null; if (paused) setPaused(false); }
        if (api.autoMusic && w !== 'game' && w !== 'boss') music('game');
        break;
      case 'wave':
        bossWave = !!ev.boss;
        if (api.autoMusic) { if (ev.boss) music('boss'); else if (w !== 'game') music('game'); }
        break;
      case 'end':
        if (paused) setPaused(false);
        if (api.autoMusic && ev.reason !== 'quit') music(ev.win ? 'victory' : 'defeat');   // 나가기 → the menu takes over
        break;
      case 'spawn': if (ev.p === 0 || ev.p === 1) mons[ev.p]++; break;
      case 'kill': if (ev.p === 0 || ev.p === 1) mons[ev.p] = Math.max(0, mons[ev.p] - 1); break;
      case 'hunt': if (ev.st === 'fail' && (ev.p === 0 || ev.p === 1)) mons[ev.p] = Math.max(0, mons[ev.p] - 1); break;
      case 'pause': setPaused(!!ev.v); break;
    }
    if (!manualInt) autoIntensity(me);
  }
  // Danger layers follow MY field (exact count from main when available, else spawn/kill counting) + boss waves.
  function autoIntensity(me) {
    var n = exactMine !== null ? exactMine : mons[me === 1 ? 1 : 0];
    applyIntensity(clamp((n - 25) / 60, 0, 1) * 0.85 + (bossWave ? 0.25 : 0));
  }

  function applyIntensity(x) {
    x = clamp(+x || 0, 0, 1);
    intensity = x;
    if (!ctx) return;
    var n = ctx.currentTime, i;
    if (Math.abs(x - appliedI) < 0.03 && n - appliedT < 1) return;
    appliedI = x; appliedT = n;
    for (i = 0; i < tracks.length; i++) if (!tracks[i].stopAt) tracks[i].setIntensity(x, n);
  }

  // ── Music control ──
  function fades(from, to) {
    if (to === 'victory' || to === 'defeat') return [0.4, 0.02];
    if (to === 'boss') return [0.6, 0.4];
    if (from === 'boss') return [1.6, 2.0];
    if (!to) return [1.0, 0];
    return [1.0, 1.2];
  }
  function music(name) {
    if (name !== null && name !== undefined && !SONGS[name]) name = null;
    wantMusic = name || null;
    if (paused && (wantMusic === 'menu' || !wantMusic)) setPaused(false);   // leaving a paused game: no muffled menu
    if (!ctx || !CH) return;
    if (wantMusic === curMusic) return;
    var n = ctx.currentTime, from = curMusic, to = wantMusic, f = fades(from, to), i;
    for (i = 0; i < tracks.length; i++) if (!tracks[i].stopAt) tracks[i].stop(n, f[0]);
    curMusic = to;
    if (to) {
      var cyc = 0;
      if (to === 'game') { gameCycle = from === 'boss' ? gameCycle + 1 : 0; cyc = gameCycle; }
      var st = n + (to === 'victory' || to === 'defeat' ? 0.3 : 0.05);
      var tr = new Track(ctx, CH.musicIn, to, st, { intensity: intensity, cycle: cyc });
      tr.fadeIn(st, f[1]);
      tracks.push(tr);
      appliedI = intensity;
    }
  }

  // Adaptive quality: if the audio clock falls behind wall-clock time (render thread overloaded on a slow device),
  // shed optional music layers and tighten the SFX voice cap.
  function watchDrift(n) {
    if (!PERF) return;
    var w = PERF.now() / 1000;
    if (!drift.w) { drift.w = w; drift.c = n; return; }
    if (w - drift.w < 2) return;
    var r = (n - drift.c) / (w - drift.w);
    drift.ratio = r; drift.w = w; drift.c = n;
    if (r > 0.3 && r < 0.93) drift.bad++; else if (r >= 0.97) drift.bad = Math.max(0, drift.bad - 1);
    if (quality === 'auto' && drift.bad >= 2 && !lowPower) {
      lowPower = true;
      if (typeof console !== 'undefined' && console.info) console.info('[UB.Audio] audio clock x' + r.toFixed(2) + ' of real time → low-power mode');
    }
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') { drift.w = 0; return; }
    var n = ctx.currentTime, i, tr;
    watchDrift(n);
    if (live.length || musicLive.length) {
      var an = activeNodes(live, n) + activeNodes(musicLive, n);
      if (an > stats.peakNodes) stats.peakNodes = an;
      reap(n);
    }
    for (i = tracks.length - 1; i >= 0; i--) {
      tr = tracks[i];
      if (tr.stopAt && n > tr.stopAt + 0.25) { tr.dispose(); tracks.splice(i, 1); continue; }
      if (tr.next < n - 0.08) tr.resync(n);
      try { tr.run(tr.stopAt ? Math.min(n + LOOKAHEAD, tr.stopAt) : n + LOOKAHEAD, true); }
      catch (e) { VC = null; UB.reportError(e, 'audio.music'); tr.next = n + LOOKAHEAD; }
    }
  }

  function hiddenNow() { return !!(DOC && DOC.hidden); }
  function unlock() {
    if (!AC) return false;
    try {
      if (!ctx) {
        try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e1) { ctx = new AC(); }
        CH = buildChain(ctx);
        applyVolumes(true);
        if (paused) setPaused(true);
        timer = setInterval(tick, TIMER_MS);
      }
      if (ctx.state !== 'running' && !hiddenNow()) {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(noop);
        visSusp = false;
      }
      if (!primed || ctx.state !== 'running') { // iOS/Safari: start a silent buffer inside the gesture
        var b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource();
        s.buffer = b; s.connect(ctx.destination); s.start(0);
        primed = true;
      }
      if (wantMusic !== curMusic) music(wantMusic);
      return ctx.state === 'running';
    } catch (e) {
      UB.reportError(e, 'audio.unlock');
      return false;
    }
  }

  if (DOC && W && AC) {
    var gest = function () { if (!ctx || ctx.state !== 'running') unlock(); };
    ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'].forEach(function (t) {
      DOC.addEventListener(t, gest, { capture: true, passive: true });
    });
    var onHide = function () {
      if (ctx && ctx.state === 'running') { visSusp = true; var p = ctx.suspend(); if (p && p.catch) p.catch(noop); }
    };
    var onShow = function () {
      if (ctx && visSusp) { visSusp = false; var p = ctx.resume(); if (p && p.catch) p.catch(noop); }
    };
    DOC.addEventListener('visibilitychange', function () { if (DOC.hidden) onHide(); else onShow(); });
    W.addEventListener('pagehide', onHide);
    W.addEventListener('pageshow', function () { if (!DOC.hidden) onShow(); });
  }

  // ══════════════════════════════════════════════════════════════
  //  Public API
  // ══════════════════════════════════════════════════════════════
  function statsSnapshot() {
    var n = now();
    return {
      state: ctx ? ctx.state : 'none', time: n, voices: activeCount(n), liveVoices: live.length,
      sfxNodes: activeNodes(live, n), musicNodes: activeNodes(musicLive, n), heldNodes: liveNodes + musicNodes,
      nodes: activeNodes(live, n) + activeNodes(musicLive, n), tracks: tracks.length, music: curMusic, intensity: intensity, muted: muted,
      quality: quality, lowPower: lowPower, clockRatio: drift.ratio,
      played: stats.played, dropped: stats.dropped, stolen: stats.stolen, delayed: stats.delayed, deduped: stats.deduped,
      peakVoices: stats.peakVoices, peakNodes: stats.peakNodes, partnerPlayed: stats.partner, combatDuck: CH && CH.combat ? +CH.combat.gain.value.toFixed(3) : 1,
      musicDuck: CH ? +CH.duck.gain.value.toFixed(3) : 1, paused: paused
    };
  }

  function analyze(r) {
    var a = r.data, b = r.right || a, sr = r.sampleRate, len = a.length, i, x, y, m, peak = 0, nan = 0, first = -1, last = -1, th = 0.001, sum = 0, hot = 0;
    for (i = 0; i < len; i++) {
      x = a[i]; y = b[i];
      if (x !== x || y !== y || x === Infinity || x === -Infinity || y === Infinity || y === -Infinity) { nan++; continue; }
      m = Math.max(Math.abs(x), Math.abs(y));
      if (m > peak) peak = m;
      if (m > 0.7) hot++;
      if (m > th) { if (first < 0) first = i; last = i; }
    }
    var win = Math.floor(sr * 0.02), maxWin = 0, ws = 0, wn = 0, secRms = [], sec = 0, secN = 0;
    if (first >= 0) {
      for (i = first; i <= last; i++) {
        x = a[i] || 0; y = b[i] || 0; m = x * x + y * y; sum += m; ws += m; wn++;
        if (wn === win || i === last) { if (ws / (2 * win) > maxWin) maxWin = ws / (2 * win); ws = 0; wn = 0; }
      }
      for (i = 0; i < len; i++) { x = a[i] || 0; y = b[i] || 0; sec += x * x + y * y; secN++; if (secN === sr) { secRms.push(Math.sqrt(sec / (2 * sr))); sec = 0; secN = 0; } }
    }
    var startAbs = first >= 0 ? Math.max(Math.abs(a[first]), Math.abs(b[first])) : 0, tail = 0;
    for (i = Math.max(0, len - Math.floor(sr * 0.01)); i < len; i++) tail = Math.max(tail, Math.abs(a[i] || 0), Math.abs(b[i] || 0));
    var dc = 0; for (i = 0; i < len; i++) dc += (a[i] || 0); dc /= (len || 1);
    return {
      peak: peak, nan: nan, rms: first >= 0 ? Math.sqrt(sum / (2 * (last - first + 1))) : 0, loud: Math.sqrt(maxWin),
      start: first >= 0 ? first / sr : -1, end: last >= 0 ? last / sr : -1, len: first >= 0 ? (last - first) / sr : 0,
      startAbs: startAbs, tail: tail, hot: hot / (len || 1), dc: dc, secRms: secRms, seconds: len / sr
    };
  }

  function probeDest(c) { var g = c.createGain(); g._wet = c.createGain(); return g; }

  UB.Audio = {
    REVEAL: REVEAL,
    autoMusic: true,
    unlock: unlock,
    isReady: function () { return !!(ctx && ctx.state === 'running'); },
    onEvent: function (ev, myIdx) {
      if (!ev || typeof ev.t !== 'string') return;
      var me = (myIdx === undefined || myIdx === null) ? 0 : myIdx;
      try { autoState(ev, me); } catch (e) { UB.reportError(e, 'audio.auto'); }
      if (!ctx || muted || ctx.state !== 'running') return;
      try { route(ev, me); } catch (e2) { VC = null; PM = 1; UB.reportError(e2, 'audio.onEvent:' + ev.t); }
    },
    play: function (name, opts) {
      if (!LIB[name]) return false;
      try { return voice(name, opts || EMPTY, 0, false, undefined, 1, 0); } catch (e) { VC = null; PM = 1; UB.reportError(e, 'audio.play'); return false; }
    },
    music: function (name) { try { music(name); } catch (e) { UB.reportError(e, 'audio.music'); } },
    currentMusic: function () { return wantMusic; },
    setVolumes: function (o) {
      if (!o) return;
      ['master', 'music', 'sfx'].forEach(function (k) { if (typeof o[k] === 'number' && isFinite(o[k])) vol[k] = clamp(o[k], 0, 1); });
      applyVolumes(false);
    },
    getVolumes: function () { return { master: vol.master, music: vol.music, sfx: vol.sfx }; },
    setMuted: function (b) { muted = !!b; applyVolumes(false); },
    isMuted: function () { return muted; },
    setIntensity: function (x) { manualInt = true; applyIntensity(x); },
    /** Exact monster count of MY field (per frame from main): the automatic danger layers follow it. */
    setField: function (n, me) {
      if (typeof n !== 'number' || !isFinite(n)) { exactMine = null; return; }
      exactMine = Math.max(0, n);
      if (!manualInt) autoIntensity(me);
    },
    setQuality: function (q) { // 'auto' (default, adaptive) | 'high' | 'low' — e.g. tie to UB.Render.settings.quality
      quality = q === 'low' || q === 'high' ? q : 'auto';
      lowPower = quality === 'low';
      drift.bad = 0;
    },
    stats: statsSnapshot,
    list: function () { return ORDER.slice(); },
    _test: {
      list: function () { return ORDER.slice(); },
      songs: function () { return Object.keys(SONGS); },
      cases: function () {
        var out = [];
        ORDER.forEach(function (n) {
          var S = LIB[n];
          (S.variants || [null]).forEach(function (v) { out.push({ name: n, cat: S.cat, opts: v || {}, label: n + (v ? ' ' + JSON.stringify(v) : '') }); });
        });
        return out;
      },
      info: function (n) { var S = LIB[n]; return S ? { name: S.name, cat: S.cat, fam: S.fam, prio: S.prio, gap: S.gap, max: S.max, pr: S.pr, once: S.once, duck: S.duck } : null; },
      renderSfx: function (name, opts) {
        opts = opts || {};
        if (!OAC) return Promise.reject(new Error('OfflineAudioContext unavailable'));
        var S = LIB[name];
        if (!S) return Promise.reject(new Error('unknown sfx: ' + name));
        var sr = opts.sampleRate || 44100, saveSeed = seed, probe = new OAC(1, 128, sr), end;
        try {
          seed = 1234; VC = null; PM = opts.pm || 1;
          end = S.fn(probe, probeDest(probe), 0.02, opts);
          var secs = opts.seconds || Math.min(12, end + 2.2);
          var oc = new OAC(2, Math.ceil(sr * secs), sr), chn = buildChain(oc);
          setChainLevels(chn, 1, 1, 1, false);
          var out = opts.partner ? chn.partner : chn.sfx, vg = oc.createGain(), vw = oc.createGain();
          vg.gain.value = vw.gain.value = opts.rawGain ? 1 : S.gain;
          vg.connect(out); vw.connect(out._wet); vg._wet = vw;
          seed = 1234; VC = { n: 0 }; PM = opts.pm || 1;
          end = S.fn(oc, vg, 0.02, opts);
          var nodes = VC.n;
          VC = null; PM = 1; seed = saveSeed;
          return oc.startRendering().then(function (buf) {
            return { name: name, data: buf.getChannelData(0), right: buf.numberOfChannels > 1 ? buf.getChannelData(1) : null, sampleRate: sr, seconds: secs, end: end, nodes: nodes };
          });
        } catch (e) { VC = null; PM = 1; seed = saveSeed; return Promise.reject(e); }
      },
      renderMusic: function (name, seconds, opts) {
        opts = opts || {};
        if (!OAC) return Promise.reject(new Error('OfflineAudioContext unavailable'));
        if (!SONGS[name]) return Promise.reject(new Error('unknown music: ' + name));
        var sr = opts.sampleRate || 44100, secs = seconds || 20, oc = new OAC(2, Math.ceil(sr * secs), sr), chn = buildChain(oc);
        setChainLevels(chn, 1, 1, 1, false);
        var saveSeed = seed; seed = 777;
        var tr = new Track(oc, chn.musicIn, name, 0.05, { intensity: opts.intensity || 0, cycle: opts.cycle || 0 }), st = Date.now();
        tr.bus.gain.value = tr.song.gain || 1;
        try {
          for (var sk = 0; sk < (opts.skip || 0) * 16; sk++) tr.step(0, false);  // jump ahead N bars (silent)
          if (oc.suspend && !opts.upfront) {
            // Schedule progressively exactly like the live lookahead scheduler (keeps node counts realistic).
            var CHUNK = 0.25, sched = function (at) { var sv = seed; seed = saveSeed2; tr.run(Math.min(secs, at + CHUNK + LOOKAHEAD), false); saveSeed2 = seed; seed = sv; };
            var saveSeed2 = 777;
            sched(0);
            for (var k = CHUNK; k < secs - 0.01; k += CHUNK) {
              (function (at) { oc.suspend(at).then(function () { sched(at); oc.resume(); }); })(k);
            }
          } else tr.run(secs, false);
        } finally { seed = saveSeed; }
        var schedMs = Date.now() - st;
        return oc.startRendering().then(function (buf) {
          return { name: name, data: buf.getChannelData(0), right: buf.getChannelData(1), sampleRate: sr, seconds: secs, cycle: tr.cyc, section: tr.secName, schedMs: schedMs };
        });
      },
      /** Offline render of the LIVE voice engine (routing, throttles, priorities, buses, music + combat ducking).
       *  spec: { seconds, me (0), noCombatDuck, events: [{at, ev} | {at, name, opts?, vol?} | {at, duckOnly: name}] }
       *  — {at, ev} goes through onEvent routing; duckOnly triggers a sound's ducks without playing it. */
      renderMix: function (spec) {
        spec = spec || {};
        if (!OAC) return Promise.reject(new Error('OfflineAudioContext unavailable'));
        var sr = spec.sampleRate || 44100, secs = spec.seconds || 4, oc = new OAC(2, Math.ceil(sr * secs), sr), chn = buildChain(oc);
        setChainLevels(chn, 1, 1, 1, false);
        var evs = (spec.events || []).slice().sort(function (a, b) { return a.at - b.at; }), idx = 0, CHUNK = 0.02, me = spec.me || 0;
        var off = { ctx: oc, CH: chn, live: [], liveNodes: 0, lastFam: {}, lastName: {}, rates: {}, marks: {}, duckSt: { lvl: 1, until: 0 },
                    duckC: { lvl: 1, until: 0 }, seed: 4321, OFFLINE: true, NO_CDUCK: !!spec.noCombatDuck, EMIT: null, muted: false };
        function swap() { // exchange the engine globals with the offline engine's (only inside synchronous scheduling)
          var t;
          t = ctx; ctx = off.ctx; off.ctx = t; t = CH; CH = off.CH; off.CH = t; t = live; live = off.live; off.live = t;
          t = liveNodes; liveNodes = off.liveNodes; off.liveNodes = t; t = lastFam; lastFam = off.lastFam; off.lastFam = t;
          t = lastName; lastName = off.lastName; off.lastName = t; t = rates; rates = off.rates; off.rates = t; t = marks; marks = off.marks; off.marks = t;
          t = duckSt; duckSt = off.duckSt; off.duckSt = t; t = duckC; duckC = off.duckC; off.duckC = t; t = seed; seed = off.seed; off.seed = t;
          t = OFFLINE; OFFLINE = off.OFFLINE; off.OFFLINE = t; t = NO_CDUCK; NO_CDUCK = off.NO_CDUCK; off.NO_CDUCK = t;
          t = EMIT; EMIT = off.EMIT; off.EMIT = t; t = muted; muted = off.muted; off.muted = t;
        }
        function sched(upTo) {
          swap();
          try {
            while (idx < evs.length && evs[idx].at < upTo) {
              var e = evs[idx++], dl = Math.max(0, e.at - oc.currentTime);
              if (e.ev) route(e.ev, me);                         // (quantised to the 20 ms scheduling chunk)
              else if (e.duckOnly) { var S = LIB[e.duckOnly], tt = oc.currentTime + dl; if (S && S.duck) duck(S.duck[0], S.duck[1], tt); if (S && S.cduck && !NO_CDUCK) duckCombat(S.cduck[0], S.cduck[1], tt); }
              else if (e.name) voice(e.name, e.opts || EMPTY, dl, !!e.partner, undefined, e.vol === undefined ? 1 : e.vol, e.pan || 0);
            }
          } finally { VC = null; PM = 1; swap(); }
        }
        try {
          sched(CHUNK);
          for (var k = CHUNK; k < secs - 0.01; k += CHUNK) (function (at) { oc.suspend(at).then(function () { sched(at + CHUNK); oc.resume(); }); })(k);
        } catch (e) { return Promise.reject(e); }
        return oc.startRendering().then(function (buf) {
          return { data: buf.getChannelData(0), right: buf.getChannelData(1), sampleRate: sr, seconds: secs };
        });
      },
      analyze: analyze,
      validateSongs: function () {
        var bad = [], k, s, i, so;
        for (k in SONGS) {
          so = SONGS[k];
          for (s in so.sec) {
            var sec = so.sec[s];
            if (sec._m) for (i = 0; i < sec._m.length; i++) if (sec._m[i].sum !== 16) bad.push(k + '.' + s + '[' + i + ']=' + sec._m[i].sum);
            [].concat(sec.dr || []).forEach(function (d) { if (!so.drums[d]) bad.push(k + '.' + s + ' drum ' + d); });
            [].concat(sec.bs || []).forEach(function (d) { if (!so.bass[d] || so.bass[d].length !== 16) bad.push(k + '.' + s + ' bass ' + d); });
            [].concat(sec.cs || []).forEach(function (d) { if (!so.chords[d]) bad.push(k + '.' + s + ' chords ' + d); });
            sec.ch.forEach(function (ch) { if (!QUAL[ch[1]]) bad.push(k + '.' + s + ' qual ' + ch[1]); });
          }
        }
        return bad;
      },
      route: function (ev, me) { EMIT = []; try { route(ev, me === undefined ? 0 : me); return EMIT; } finally { EMIT = null; } },
      stats: statsSnapshot,
      resetStats: function () { for (var k in stats) stats[k] = 0; },
      breakdown: function () { // live sfx voices grouped by sound: {name: [voices, nodes]}
        var o = {}, n = now(), i, v;
        for (i = 0; i < live.length; i++) { v = live[i]; if (v.end <= n) continue; var r = o[v.name] || (o[v.name] = [0, 0]); r[0]++; r[1] += v.n; }
        return o;
      },
      resetThrottle: function () { lastFam = {}; lastName = {}; rates = {}; marks = {}; },
      tracks: function () { return tracks.map(function (t) { return { name: t.name, stopping: !!t.stopAt, sec: t.secName, bar: t.sb, cyc: t.cyc, key: t.tr }; }); },
      ctx: function () { return ctx; },
      tap: function () {
        if (!CH || !ctx) return null;
        if (!CH.tap) { CH.tap = ctx.createAnalyser(); CH.tap.fftSize = 2048; CH.clip.connect(CH.tap); }
        return CH.tap;
      },
      synth: { tone: tone, noise: noise, bell: bell, DR: DR, INS: INS, buildChain: buildChain },
      stopAllSfx: function () { var n = now(); for (var i = 0; i < live.length; i++) if (live[i].prio >= 0) steal(live[i], n); }
    }
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));
