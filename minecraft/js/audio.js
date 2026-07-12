'use strict';
// 모든 효과음은 WebAudio로 합성 (외부 파일 없음)
const Sound = (() => {
  let ctx = null, master = null, noiseBuf = null;
  function ensure(){
    if (!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function noise(){
    if (!noiseBuf){
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3 | 0, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  const MAT_FREQ = { stone: 640, dirt: 330, grass: 420, wood: 520, sand: 270, glass: 1400, leaf: 760, snow: 360, water: 480 };
  function thud(mat, dur, gain, pitchMul){
    if (!CFG.sound || !ensure()) return;
    const src = ctx.createBufferSource();
    src.buffer = noise();
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = (MAT_FREQ[mat] || 500) * pitchMul;
    f.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    src.stop(ctx.currentTime + dur + 0.02);
  }
  function ping(freq, dur, gain){ // 유리 등 높은 소리
    if (!CFG.sound || !ensure()) return;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, ctx.currentTime + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(master);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  }
  return {
    unlock(){ ensure(); },
    dig(mat){
      thud(mat, 0.16, 0.9, 0.8 + Math.random() * 0.3);
      if (mat === 'glass') ping(1900 + Math.random() * 400, 0.2, 0.25);
    },
    place(mat){ thud(mat, 0.11, 0.7, 1.15 + Math.random() * 0.3); },
    step(mat){ thud(mat, 0.07, 0.22, 1.35 + Math.random() * 0.4); },
    crack(mat){ thud(mat, 0.06, 0.3, 1.5 + Math.random() * 0.5); },
    splash(){ thud('water', 0.35, 0.5, 0.9); thud('water', 0.5, 0.25, 1.6); },
    hurt(){ thud('dirt', 0.2, 1.0, 0.45); ping(220, 0.15, 0.3); },
    pop(){ ping(680 + Math.random() * 250, 0.09, 0.3); },
    eat(){ thud('grass', 0.1, 0.6, 0.5); setTimeout(() => thud('grass', 0.1, 0.55, 0.42), 130); },
    click(){ ping(760, 0.05, 0.2); },
    toolBreak(){ ping(1500, 0.3, 0.4); thud('stone', 0.15, 0.6, 1.8); },
    fizz(){ thud('sand', 0.5, 0.6, 2.2); },
    explode(){
      thud('dirt', 0.9, 1.6, 0.28);
      thud('stone', 0.5, 1.2, 0.5);
      ping(90, 0.6, 0.5);
    },
    chat(){ ping(1050, 0.06, 0.15); },
    mob(freq){ ping(freq * (0.9 + Math.random() * 0.25), 0.22, 0.3); thud('dirt', 0.1, 0.3, freq / 400); },
  };
})();
