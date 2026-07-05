// Music playback (streamed WAV, crossfaded) + procedural WebAudio SFX.
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.enabled = true;
    this.masterVol = 0.9;
    this.combat = 0;      // 0 = explore, 1 = combat
  }

  async init(onProgress) {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.masterVol;
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.85;
    this.sfxBus.connect(this.master);

    // noise buffer for SFX
    const n = this.ctx.sampleRate * 1.0;
    this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;

    // music elements (streamed, looped)
    this.mainEl = new Audio('./assets/audio/theme_main.wav');
    this.combatEl = new Audio('./assets/audio/theme_combat.wav');
    for (const el of [this.mainEl, this.combatEl]) { el.loop = true; el.preload = 'auto'; el.volume = 0; }

    this.mainGain = this.ctx.createGain(); this.mainGain.gain.value = 0.0;
    this.combatGain = this.ctx.createGain(); this.combatGain.gain.value = 0.0;
    try {
      this.mainSrc = this.ctx.createMediaElementSource(this.mainEl);
      this.combatSrc = this.ctx.createMediaElementSource(this.combatEl);
      this.mainSrc.connect(this.mainGain).connect(this.musicBus);
      this.combatSrc.connect(this.combatGain).connect(this.musicBus);
      this._routed = true;
    } catch (e) { this._routed = false; }  // fall back to element volume

    // wait until both can play a bit (non-fatal)
    await Promise.race([
      Promise.all([this._canPlay(this.mainEl), this._canPlay(this.combatEl)]),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
    if (onProgress) onProgress(1);
    this.ready = true;
  }

  _canPlay(el) {
    return new Promise((res) => {
      if (el.readyState >= 3) return res();
      el.addEventListener('canplaythrough', res, { once: true });
      el.addEventListener('loadeddata', res, { once: true });
    });
  }

  startMusic() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.mainEl.currentTime = 0; this.combatEl.currentTime = 0;
    this.mainEl.play().catch(() => {});
    this.combatEl.play().catch(() => {});
    if (!this._routed) { this.mainEl.volume = 0.55; this.combatEl.volume = 0; }
  }
  stopMusic() {
    if (this.mainEl) { this.mainEl.pause(); this.combatEl.pause(); }
  }
  pauseMusic(p) {
    if (!this.mainEl) return;
    if (p) { this.mainEl.pause(); this.combatEl.pause(); }
    else { this.mainEl.play().catch(()=>{}); this.combatEl.play().catch(()=>{}); }
  }

  setCombat(v) { this.combat = v; }

  update(dt) {
    if (!this.ready) return;
    // crossfade explore <-> combat
    const c = this.combat;
    if (this._routed) {
      const t = this.ctx.currentTime;
      this.mainGain.gain.setTargetAtTime(0.6 * (1 - c) + 0.12, t, 0.4);
      this.combatGain.gain.setTargetAtTime(0.62 * c, t, 0.4);
    } else {
      this.mainEl.volume = Math.max(0, 0.55 * (1 - c) + 0.1);
      this.combatEl.volume = Math.max(0, 0.55 * c);
    }
  }

  // ---- SFX ---------------------------------------------------------------
  _env(node, t0, peak, a, d, sustain = 0, s = 0, r = 0) {
    const g = node.gain;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + a);
    g.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.0008), t0 + a + d + r);
  }
  _noise(t0, dur, cut, q, peak, type = 'lowpass') {
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = cut; f.Q.value = q;
    const g = this.ctx.createGain();
    src.connect(f).connect(g).connect(this.sfxBus);
    this._env(g, t0, peak, 0.005, dur, 0, 0, dur * 0.6);
    src.start(t0); src.stop(t0 + dur + 0.1);
    return { f, g };
  }
  _tone(t0, f0, f1, dur, type, peak, glideT) {
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + (glideT || dur));
    const g = this.ctx.createGain();
    o.connect(g).connect(this.sfxBus);
    this._env(g, t0, peak, 0.004, dur);
    o.start(t0); o.stop(t0 + dur + 0.1);
    return { o, g };
  }

  laser() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 1400, 380, 0.14, 'sawtooth', 0.16);
    this._tone(t, 700, 200, 0.14, 'square', 0.08);
    this._noise(t, 0.05, 3000, 1, 0.05, 'highpass');
  }
  enemyLaser() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 500, 160, 0.16, 'square', 0.07);
  }
  missile() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._noise(t, 0.5, 900, 2, 0.14);
    this._tone(t, 220, 90, 0.5, 'sawtooth', 0.06);
  }
  explosion(scale = 1) {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._noise(t, 0.6 * scale, 1600, 0.8, 0.35 * scale);
    this._tone(t, 120, 40, 0.5 * scale, 'sine', 0.4 * scale);
    this._noise(t + 0.02, 0.3, 400, 1, 0.2);
  }
  hit() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 1800, 900, 0.05, 'square', 0.05);
    this._noise(t, 0.04, 5000, 1, 0.04, 'highpass');
  }
  hurt() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 160, 60, 0.3, 'sawtooth', 0.2);
    this._noise(t, 0.25, 800, 1, 0.16);
  }
  boost(on) {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._noise(t, 0.4, on ? 1200 : 600, 3, 0.1, 'bandpass');
    this._tone(t, on ? 200 : 400, on ? 600 : 150, 0.35, 'sawtooth', 0.05);
  }
  ring() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 880, 880, 0.4, 'sine', 0.14);
    this._tone(t + 0.02, 1320, 1320, 0.5, 'sine', 0.09);
    this._tone(t + 0.04, 1760, 1760, 0.55, 'triangle', 0.05);
  }
  orb() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 620, 1240, 0.16, 'triangle', 0.12);
  }
  ui() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 660, 990, 0.1, 'square', 0.06);
  }
  waveStart() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    this._tone(t, 330, 330, 0.5, 'sawtooth', 0.1);
    this._tone(t, 495, 495, 0.5, 'sawtooth', 0.08);
    this._tone(t + 0.12, 660, 660, 0.5, 'sawtooth', 0.08);
  }
  victory() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    [523, 659, 784, 1047].forEach((f, i) => this._tone(t + i * 0.14, f, f, 0.5, 'triangle', 0.14));
  }
  defeat() {
    if (!this.ready) return; const t = this.ctx.currentTime;
    [440, 349, 262, 196].forEach((f, i) => this._tone(t + i * 0.18, f, f, 0.6, 'sawtooth', 0.12));
  }
}
