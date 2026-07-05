/*
 * AETHER WING — procedural music generator
 * ------------------------------------------------------------
 * Synthesizes real, layered game music (pads, bass, arpeggios,
 * leads, drums, reverb, side-chain pumping) and writes 16-bit
 * stereo WAV files. No external dependencies — pure Node + DSP.
 *
 * Run:  node tools/gen_audio.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SR = 44100;
const OUT = path.join(__dirname, '..', 'assets', 'audio');
fs.mkdirSync(OUT, { recursive: true });

// ---------- helpers ----------------------------------------------------------
const TAU = Math.PI * 2;
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// note-name -> midi (e.g. "A3", "C#4", "Eb2")
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function nm(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  let v = NOTE_IDX[m[1]];
  if (m[2] === '#') v++;
  if (m[2] === 'b') v--;
  return v + (parseInt(m[3], 10) + 1) * 12;
}

// ---------- oscillators ------------------------------------------------------
function oscSine(ph) { return Math.sin(ph); }
function oscSaw(ph) { const t = (ph / TAU) % 1; return 2 * t - 1; }
function oscSquare(ph) { return Math.sin(ph) >= 0 ? 1 : -1; }
function oscTri(ph) { const t = (ph / TAU) % 1; return 4 * Math.abs(t - 0.5) - 1; }

// one-pole lowpass state helper
function makeLP() { let z = 0; return (x, a) => (z += a * (x - z)); }

// ---------- envelope ---------------------------------------------------------
function adsr(t, dur, a, d, s, r) {
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < dur - r) return s;
  if (t < dur) return s * (1 - (t - (dur - r)) / r);
  return 0;
}

// ---------- master buffers ---------------------------------------------------
function newBuf(n) { return { L: new Float32Array(n), R: new Float32Array(n) }; }

// Add a synth note into a stereo float buffer.
function addNote(buf, opt) {
  const {
    start, dur, freq, type = 'saw', gain = 0.2, pan = 0,
    a = 0.005, d = 0.1, s = 0.7, r = 0.1,
    detune = 0, voices = 1, cutoff = 1, cutEnv = 0, glideFrom = 0,
    vib = 0, vibRate = 5,
  } = opt;
  const s0 = Math.floor(start * SR);
  const len = Math.floor(dur * SR);
  const total = len + Math.floor(r * SR) + 400;
  const panL = Math.cos((pan + 1) * Math.PI / 4);
  const panR = Math.sin((pan + 1) * Math.PI / 4);
  const osc = type === 'sine' ? oscSine : type === 'square' ? oscSquare
    : type === 'tri' ? oscTri : oscSaw;
  const nV = Math.max(1, voices | 0);
  const phases = new Float32Array(nV);
  for (let v = 0; v < nV; v++) phases[v] = Math.random() * TAU;
  const lp = makeLP();
  for (let i = 0; i < total; i++) {
    const idx = s0 + i;
    if (idx < 0) continue;
    if (idx >= buf.L.length) break;
    const t = i / SR;
    const env = adsr(t, dur, a, d, s, r);
    if (env <= 0 && t > dur) break;
    let f = freq;
    if (glideFrom > 0) {
      const g = Math.min(1, t / 0.06);
      f = glideFrom * (1 - g) + freq * g;
    }
    if (vib > 0) f *= 1 + vib * Math.sin(TAU * vibRate * t);
    let sig = 0;
    for (let v = 0; v < nV; v++) {
      const dt = nV > 1 ? (v - (nV - 1) / 2) * detune : 0;
      const fv = f * (1 + dt);
      phases[v] += TAU * fv / SR;
      if (phases[v] > TAU) phases[v] -= TAU;
      sig += osc(phases[v]);
    }
    sig /= nV;
    // filter with envelope opening
    const co = clamp(cutoff + cutEnv * env, 0.02, 1);
    sig = lp(sig, co);
    const val = sig * env * gain;
    buf.L[idx] += val * panL;
    buf.R[idx] += val * panR;
  }
}

// ---------- drums ------------------------------------------------------------
function addKick(buf, start, gain = 0.9) {
  const s0 = Math.floor(start * SR);
  const len = Math.floor(0.32 * SR);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= buf.L.length) continue;
    const t = i / SR;
    const f = 120 * Math.exp(-t * 22) + 42;
    ph += TAU * f / SR;
    const env = Math.exp(-t * 7);
    const click = i < 60 ? (Math.random() * 2 - 1) * 0.4 * (1 - i / 60) : 0;
    const v = (Math.sin(ph) + click) * env * gain;
    buf.L[idx] += v; buf.R[idx] += v;
  }
}
function addSnare(buf, start, gain = 0.5) {
  const s0 = Math.floor(start * SR);
  const len = Math.floor(0.22 * SR);
  const lp = makeLP();
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= buf.L.length) continue;
    const t = i / SR;
    const env = Math.exp(-t * 18);
    let n = (Math.random() * 2 - 1);
    n = lp(n, 0.55);
    ph += TAU * 190 / SR;
    const body = Math.sin(ph) * Math.exp(-t * 30) * 0.6;
    const v = (n * 0.8 + body) * env * gain;
    buf.L[idx] += v; buf.R[idx] += v;
  }
}
function addHat(buf, start, gain = 0.22, open = false) {
  const s0 = Math.floor(start * SR);
  const len = Math.floor((open ? 0.16 : 0.05) * SR);
  let hp = 0;
  for (let i = 0; i < len; i++) {
    const idx = s0 + i; if (idx < 0 || idx >= buf.L.length) continue;
    const t = i / SR;
    const env = Math.exp(-t * (open ? 20 : 60));
    let n = (Math.random() * 2 - 1);
    n = n - hp; hp = (Math.random() * 2 - 1) * 0.0 + n * 0; // cheap highpass-ish
    const v = (Math.random() * 2 - 1) * env * gain;
    buf.L[idx] += v * 0.9; buf.R[idx] += v;
  }
}

// ---------- reverb (Schroeder: 4 combs + 2 allpass, stereo) -----------------
function reverb(buf, mix = 0.25, decay = 0.8) {
  const combTimes = [1116, 1188, 1277, 1356];
  const apTimes = [556, 441];
  function chan(x) {
    const out = new Float32Array(x.length);
    const combs = combTimes.map((dl) => ({ buf: new Float32Array(dl), i: 0, dl }));
    for (let n = 0; n < x.length; n++) {
      let acc = 0;
      for (const c of combs) {
        const y = c.buf[c.i];
        acc += y;
        c.buf[c.i] = x[n] + y * decay;
        c.i = (c.i + 1) % c.dl;
      }
      out[n] = acc / combs.length;
    }
    for (const dl of apTimes) {
      const ap = new Float32Array(dl); let i = 0; const g = 0.5;
      for (let n = 0; n < out.length; n++) {
        const bufv = ap[i];
        const y = -g * out[n] + bufv;
        ap[i] = out[n] + g * y;
        i = (i + 1) % dl;
        out[n] = y;
      }
    }
    return out;
  }
  const rl = chan(buf.L), rr = chan(buf.R);
  for (let n = 0; n < buf.L.length; n++) {
    buf.L[n] = buf.L[n] * (1 - mix) + rr[n] * mix; // cross for width
    buf.R[n] = buf.R[n] * (1 - mix) + rl[n] * mix;
  }
}

// ---------- master: soft-clip + normalize ------------------------------------
function master(buf, targetPeak = 0.92) {
  let peak = 0;
  for (let n = 0; n < buf.L.length; n++) {
    peak = Math.max(peak, Math.abs(buf.L[n]), Math.abs(buf.R[n]));
  }
  const g = peak > 0 ? Math.min(1.3, targetPeak / peak) : 1;
  const sc = (x) => { const y = x * g; return Math.tanh(y * 1.05) * 0.97; };
  for (let n = 0; n < buf.L.length; n++) {
    buf.L[n] = sc(buf.L[n]);
    buf.R[n] = sc(buf.R[n]);
  }
}

// ---------- WAV writer -------------------------------------------------------
function writeWav(file, buf) {
  const n = buf.L.length;
  const data = Buffer.alloc(44 + n * 4);
  data.write('RIFF', 0); data.writeUInt32LE(36 + n * 4, 4); data.write('WAVE', 8);
  data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20);
  data.writeUInt16LE(2, 22); data.writeUInt32LE(SR, 24);
  data.writeUInt32LE(SR * 4, 28); data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(n * 4, 40);
  let o = 44;
  for (let i = 0; i < n; i++) {
    let l = clamp(buf.L[i], -1, 1) * 32767;
    let r = clamp(buf.R[i], -1, 1) * 32767;
    data.writeInt16LE(l | 0, o); o += 2;
    data.writeInt16LE(r | 0, o); o += 2;
  }
  fs.writeFileSync(file, data);
  return data.length;
}

// ============================================================================
//  COMPOSITION
// ============================================================================
// Chord = array of midi notes (root position voicing).
function chord(names) { return names.map(nm); }

// Build a track given a spec. Returns { music, drums } buffers.
function composeTrack(spec) {
  const { bpm, bars, progression, seedLead, intensity } = spec;
  const beat = 60 / bpm;
  const sec = bars * 4 * beat;
  const N = Math.ceil(sec * SR) + SR; // + tail
  const music = newBuf(N);
  const drums = newBuf(N);

  const kickTimes = [];
  const barLen = 4 * beat;

  for (let b = 0; b < bars; b++) {
    const t0 = b * barLen;
    const ch = progression[b % progression.length];
    const root = ch[0];

    // --- PAD (supersaw stack) ---
    for (const note of ch) {
      addNote(music, {
        start: t0, dur: barLen * 0.98, freq: midi(note), type: 'saw',
        gain: 0.055 * intensity, pan: (Math.random() - 0.5) * 0.6,
        a: 0.4, d: 0.5, s: 0.85, r: 0.5, voices: 5, detune: 0.006,
        cutoff: 0.18, cutEnv: 0.22,
      });
    }
    // soft high sine sheen
    addNote(music, {
      start: t0, dur: barLen, freq: midi(ch[ch.length - 1] + 12), type: 'sine',
      gain: 0.03, a: 0.6, d: 0.4, s: 0.6, r: 0.6, pan: 0.2,
    });

    // --- BASS (sub + saw), root, 8th-note pulse ---
    for (let e = 0; e < 8; e++) {
      const bt = t0 + e * beat * 0.5;
      const bn = root - 12 + (e % 8 === 6 ? 3 : 0);
      addNote(music, {
        start: bt, dur: beat * 0.46, freq: midi(bn), type: 'saw',
        gain: 0.16, a: 0.004, d: 0.08, s: 0.65, r: 0.06,
        cutoff: 0.10, cutEnv: 0.25,
      });
      addNote(music, {
        start: bt, dur: beat * 0.46, freq: midi(bn), type: 'sine',
        gain: 0.14, a: 0.004, d: 0.1, s: 0.7, r: 0.06,
      });
    }

    // --- ARP (16th plucks over chord tones) ---
    const arpPool = [ch[0], ch[1 % ch.length] + 0, ch[2 % ch.length], ch[0] + 12, ch[1 % ch.length] + 12];
    for (let s = 0; s < 16; s++) {
      const at = t0 + s * beat * 0.25;
      const note = arpPool[(s + b) % arpPool.length] + 12;
      addNote(music, {
        start: at, dur: beat * 0.24, freq: midi(note), type: 'square',
        gain: 0.045 * intensity, pan: ((s % 2) * 2 - 1) * 0.5,
        a: 0.002, d: 0.06, s: 0.2, r: 0.05, cutoff: 0.5, cutEnv: 0.3,
      });
    }

    // --- LEAD melody (on later bars) ---
    if (b >= 4) {
      const scaleDeg = seedLead[(b) % seedLead.length];
      let lt = t0;
      for (let k = 0; k < scaleDeg.length; k++) {
        const [deg, dbeats] = scaleDeg[k];
        if (deg !== null) {
          addNote(music, {
            start: lt, dur: dbeats * beat * 0.95, freq: midi(root + 12 + deg),
            type: 'saw', gain: 0.075 * intensity, pan: 0.05,
            a: 0.01, d: 0.15, s: 0.7, r: 0.2, voices: 2, detune: 0.004,
            cutoff: 0.55, cutEnv: 0.25, vib: 0.006, vibRate: 5.5,
          });
        }
        lt += dbeats * beat;
      }
    }

    // --- DRUMS ---
    const drumsIn = b >= 2;
    if (drumsIn) {
      // four-on-the-floor kick
      for (let k = 0; k < 4; k++) {
        const kt = t0 + k * beat;
        addKick(drums, kt, 0.95);
        kickTimes.push(kt);
      }
      // snare on 2 & 4
      addSnare(drums, t0 + beat, 0.42);
      addSnare(drums, t0 + 3 * beat, 0.42);
      // hats 8th, open on off-beats occasionally
      for (let h = 0; h < 8; h++) {
        const ht = t0 + h * beat * 0.5;
        addHat(drums, ht, h % 2 ? 0.16 : 0.1, h % 4 === 3);
      }
      // extra ghost kick before downbeat every other bar
      if (b % 2 === 1) addKick(drums, t0 + barLen - beat * 0.5, 0.5);
    }
  }

  // side-chain pump on the tonal bus from kick times
  const pump = new Float32Array(N).fill(1);
  const dipLen = Math.floor(beat * 0.55 * SR);
  for (const kt of kickTimes) {
    const s0 = Math.floor(kt * SR);
    for (let i = 0; i < dipLen; i++) {
      const idx = s0 + i; if (idx >= N) break;
      const x = i / dipLen;
      const g = 0.35 + 0.65 * x * x; // dip to 0.35 then recover
      pump[idx] = Math.min(pump[idx], g);
    }
  }
  for (let n = 0; n < N; n++) { music.L[n] *= pump[n]; music.R[n] *= pump[n]; }

  reverb(music, 0.26, 0.82);

  // sum
  const out = newBuf(N);
  for (let n = 0; n < N; n++) {
    out.L[n] = music.L[n] + drums.L[n] * 0.9;
    out.R[n] = music.R[n] + drums.R[n] * 0.9;
  }
  master(out, 0.93);
  return out;
}

// ---- Track specs ------------------------------------------------------------
// Main theme: "Aether Ascension" — Am progression, cinematic synthwave.
const mainProg = [
  chord(['A2', 'A3', 'C4', 'E4']),   // Am
  chord(['F2', 'F3', 'A3', 'C4']),   // F
  chord(['C3', 'C4', 'E4', 'G4']),   // C
  chord(['G2', 'G3', 'B3', 'D4']),   // G
];
// lead melody phrases as [scaleDegreeSemitoneFromRoot, durationInBeats]
const mainLead = [
  [[0, 1], [3, 1], [7, 1], [3, 1]],
  [[5, 1.5], [3, 0.5], [0, 2]],
  [[7, 1], [10, 1], [12, 2]],
  [[10, 0.5], [7, 0.5], [5, 1], [3, 2]],
];

// Combat theme: "Afterburner" — faster, darker, driving.
const combatProg = [
  chord(['D2', 'D3', 'F3', 'A3']),   // Dm
  chord(['D2', 'D3', 'F3', 'A3']),
  chord(['Bb1', 'Bb2', 'D3', 'F3']), // Bb
  chord(['C2', 'C3', 'E3', 'G3']),   // C
];
const combatLead = [
  [[0, 0.5], [3, 0.5], [5, 0.5], [7, 0.5], [10, 1], [7, 1]],
  [[12, 0.5], [10, 0.5], [7, 1], [5, 2]],
  [[3, 0.5], [5, 0.5], [7, 0.5], [10, 0.5], [12, 2]],
  [[7, 1], [5, 1], [3, 1], [0, 1]],
];

console.log('Rendering main theme (Aether Ascension)...');
let t = Date.now();
const main = composeTrack({ bpm: 118, bars: 74, progression: mainProg, seedLead: mainLead, intensity: 1.0 });
let bytes = writeWav(path.join(OUT, 'theme_main.wav'), main);
console.log(`  -> theme_main.wav  ${(bytes / 1048576).toFixed(1)} MiB  (${((Date.now() - t) / 1000).toFixed(1)}s)`);

console.log('Rendering combat theme (Afterburner)...');
t = Date.now();
const combat = composeTrack({ bpm: 140, bars: 58, progression: combatProg, seedLead: combatLead, intensity: 1.15 });
bytes = writeWav(path.join(OUT, 'theme_combat.wav'), combat);
console.log(`  -> theme_combat.wav ${(bytes / 1048576).toFixed(1)} MiB  (${((Date.now() - t) / 1000).toFixed(1)}s)`);

console.log('Done.');
