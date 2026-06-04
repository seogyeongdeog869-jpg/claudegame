/* ============================================================================
 * 심연 · ABYSS — audio.js
 * A fully procedural sound engine built on the Web Audio API. No sample files:
 * every sound is synthesised from oscillators and noise buffers. A low ambient
 * drone tracks the dive depth, with one-shot SFX for sonar, collecting, hull
 * hits, creatures, UI, etc.  Degrades silently if Web Audio is unavailable.
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.ready = false;
      this.muted = false;
      this.master = null;
      this.sfxBus = null;
      this.droneGain = null;
      this.drone = null;
      this.noiseBuf = null;
      this.thrustGain = null;
      this.depth01 = 0;
      this._lastWarn = 0;
    }

    init() {
      if (this.ready) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());

      const master = (this.master = ctx.createGain());
      master.gain.value = 0;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 24;
      comp.ratio.value = 8;
      comp.attack.value = 0.003;
      comp.release.value = 0.25;

      master.connect(comp);
      comp.connect(ctx.destination);

      // shared buses
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.sfxBus.connect(master);

      // a little reverb to give the ocean some space
      const verb = ctx.createConvolver();
      verb.buffer = this._impulse(2.6, 2.4);
      const verbGain = ctx.createGain();
      verbGain.gain.value = 0.22;
      verb.connect(verbGain).connect(master);
      this.verbSend = verbGain;
      this.sfxBus.connect(verb);

      this.noiseBuf = this._noise(2.5);

      this._startDrone();
      this._startThrust();

      master.gain.setTargetAtTime(this.muted ? 0 : 0.85, ctx.currentTime, 0.8);
      this.ready = true;
    }

    resume() { if (this.ctx && this.ctx.state === "suspended") this.ctx.resume(); }

    setMuted(m) {
      this.muted = m;
      if (this.master && this.ctx)
        this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.15);
    }

    /* -------------------------------------------------------- buffers */
    _noise(seconds) {
      const ctx = this.ctx;
      const len = (ctx.sampleRate * seconds) | 0;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02; // brownish noise, softer than white
        d[i] = last * 3.2;
      }
      return buf;
    }
    _impulse(seconds, decay) {
      const ctx = this.ctx;
      const len = (ctx.sampleRate * seconds) | 0;
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < len; i++)
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
      return buf;
    }

    /* -------------------------------------------------------- ambient drone */
    _startDrone() {
      const ctx = this.ctx;
      const g = (this.droneGain = ctx.createGain());
      g.gain.value = 0.0;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 320;
      lp.Q.value = 0.6;
      g.connect(lp).connect(this.master);

      const mk = (freq, type, detune, gain) => {
        const o = ctx.createOscillator();
        o.type = type; o.frequency.value = freq; o.detune.value = detune;
        const og = ctx.createGain(); og.gain.value = gain;
        o.connect(og).connect(g); o.start();
        return o;
      };
      const o1 = mk(55, "sine", 0, 0.6);
      const o2 = mk(55, "triangle", -8, 0.25);
      const o3 = mk(82.5, "sine", 6, 0.18);

      // slow swell
      const lfo = ctx.createOscillator();
      lfo.type = "sine"; lfo.frequency.value = 0.07;
      const lfoG = ctx.createGain(); lfoG.gain.value = 0.05;
      lfo.connect(lfoG).connect(g.gain); lfo.start();

      // moving water-hiss bed
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 480; bp.Q.value = 0.7;
      const hg = ctx.createGain(); hg.gain.value = 0.0;
      src.connect(bp).connect(hg).connect(this.master);
      src.start();

      this.drone = { o1, o2, o3, lp, bp, hiss: hg, base: g };
      g.gain.setTargetAtTime(0.16, ctx.currentTime, 2.0);
    }

    /* continuous thruster wash, gain driven by setThrust() */
    _startThrust() {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf; src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass"; bp.frequency.value = 220; bp.Q.value = 0.8;
      const g = (this.thrustGain = ctx.createGain());
      g.gain.value = 0.0;
      src.connect(bp).connect(g).connect(this.master);
      src.start();
      this._thrustBp = bp;
    }
    setThrust(amount) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this.thrustGain.gain.setTargetAtTime(0.12 * SD.M.clamp01(amount), t, 0.05);
      this._thrustBp.frequency.setTargetAtTime(180 + 260 * amount, t, 0.08);
    }

    // depth01 in [0,1] darkens & lowers the drone as you descend
    setDepth(d01) {
      this.depth01 = d01;
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this.drone.lp.frequency.setTargetAtTime(360 - 230 * d01, t, 1.5);
      this.drone.o1.frequency.setTargetAtTime(55 - 14 * d01, t, 1.5);
      this.drone.hiss.gain.setTargetAtTime(0.015 + 0.03 * d01, t, 1.5);
      this.drone.bp.frequency.setTargetAtTime(520 - 260 * d01, t, 1.5);
    }

    /* -------------------------------------------------------- tiny helpers */
    _tone(freq, type, t0, dur, peak, opts) {
      const ctx = this.ctx;
      opts = opts || {};
      const o = ctx.createOscillator();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(1, opts.to), t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + (opts.atk || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      let node = o;
      if (opts.filter) {
        const f = ctx.createBiquadFilter();
        f.type = opts.filter; f.frequency.value = opts.cutoff || 1200; f.Q.value = opts.q || 1;
        node.connect(f); node = f;
      }
      node.connect(g).connect(this.sfxBus);
      o.start(t0); o.stop(t0 + dur + 0.05);
      return o;
    }
    _noiseBurst(t0, dur, peak, cutoff, type) {
      const ctx = this.ctx;
      const s = ctx.createBufferSource();
      s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type || "bandpass"; f.frequency.value = cutoff || 800; f.Q.value = 1.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f).connect(g).connect(this.sfxBus);
      s.start(t0); s.stop(t0 + dur + 0.05);
      return { src: s, filter: f, gain: g };
    }

    /* -------------------------------------------------------------- SFX API */
    ping() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._tone(1320, "sine", t, 0.5, 0.28, { to: 760, atk: 0.005 });
      this._tone(1980, "sine", t + 0.02, 0.4, 0.12, { to: 1180 });
    }
    collect(tier) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      const base = 660 + (tier || 0) * 120;
      this._tone(base, "triangle", t, 0.16, 0.2, { atk: 0.004 });
      this._tone(base * 1.5, "triangle", t + 0.06, 0.18, 0.16, { atk: 0.004 });
      if (tier >= 2) this._tone(base * 2, "sine", t + 0.12, 0.22, 0.14);
    }
    air() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._noiseBurst(t, 0.5, 0.16, 900, "highpass");
      this._tone(520, "sine", t, 0.4, 0.12, { to: 880, atk: 0.05 });
    }
    hit(power) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      power = SD.M.clamp01(power || 0.5);
      this._tone(120, "sine", t, 0.28, 0.4 * power + 0.1, { to: 48 });
      this._noiseBurst(t, 0.18 + 0.1 * power, 0.18 * power + 0.05, 260, "lowpass");
    }
    creature(big) {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      if (big) {
        this._tone(70, "sawtooth", t, 1.1, 0.32, { to: 40, atk: 0.08, filter: "lowpass", cutoff: 340 });
        this._tone(104, "sawtooth", t + 0.05, 0.9, 0.18, { to: 60, filter: "lowpass", cutoff: 420 });
      } else {
        this._tone(200, "sawtooth", t, 0.4, 0.2, { to: 90, filter: "lowpass", cutoff: 700 });
      }
    }
    surface() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      [523, 659, 784, 1047].forEach((f, i) =>
        this._tone(f, "triangle", t + i * 0.11, 0.5, 0.18, { atk: 0.01 }));
      this._noiseBurst(t, 1.2, 0.1, 1400, "highpass");
    }
    dive() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._tone(420, "sine", t, 0.9, 0.16, { to: 90, atk: 0.02 });
      this._noiseBurst(t, 0.9, 0.1, 500, "lowpass");
    }
    warn() {
      // low-oxygen alarm, rate-limited by caller
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._tone(880, "square", t, 0.12, 0.12, { atk: 0.002 });
    }
    crackle() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._noiseBurst(t, 0.12, 0.14, 2600, "highpass");
    }
    click() { if (this.ready) this._tone(660, "square", this.ctx.currentTime, 0.05, 0.07, { atk: 0.002 }); }
    hover() { if (this.ready) this._tone(880, "sine", this.ctx.currentTime, 0.04, 0.03, { atk: 0.002 }); }
    deny() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._tone(200, "square", t, 0.12, 0.1, { to: 140 });
    }
    buy() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      this._tone(700, "triangle", t, 0.1, 0.16);
      this._tone(1050, "triangle", t + 0.07, 0.16, 0.14);
      this._tone(1400, "sine", t + 0.14, 0.2, 0.1);
    }
    gameover() {
      if (!this.ready) return;
      const t = this.ctx.currentTime;
      [392, 330, 262, 196].forEach((f, i) =>
        this._tone(f, "triangle", t + i * 0.18, 0.6, 0.18, { atk: 0.02 }));
      this._tone(70, "sine", t, 1.6, 0.2, { to: 40 });
    }
  }

  SD.audio = new AudioEngine();
})();
