/* ============================================================
   클로드마트 24 — 사운드 엔진 (Web Audio 합성, 외부 파일 없음)
   ============================================================ */
'use strict';

const SND = (() => {
  let ctx = null, master = null;

  function ensure(){
    try{
      if (!ctx){
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.42;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }catch(e){ return false; }
  }
  function on(){ return ctx && typeof S !== 'undefined' && S && S.sound; }

  /* 단일 톤 */
  function tone({ f = 440, f2 = null, type = 'square', d = 0.1, v = 0.25, at = 0 }){
    if (!on()) return;
    try{
      const t0 = ctx.currentTime + at;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      if (f2 !== null) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + d);
      g.gain.setValueAtTime(v, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + d + 0.02);
    }catch(e){}
  }

  /* 노이즈 버스트 */
  function noise({ d = 0.08, v = 0.2, fc = 3000, at = 0 }){
    if (!on()) return;
    try{
      const t0 = ctx.currentTime + at;
      const len = Math.max(1, Math.floor(ctx.sampleRate * d));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = fc;
      const g = ctx.createGain(); g.gain.value = v;
      src.connect(fl); fl.connect(g); g.connect(master);
      src.start(t0);
    }catch(e){}
  }

  return {
    ensure,
    /* 바코드 스캔: 콤보에 따라 음이 높아짐 */
    scan(combo = 0){
      const f = 620 * Math.pow(2, Math.min(combo, 24) / 24);
      tone({ f, type:'square', d:0.06, v:0.18 });
      noise({ d:0.025, v:0.05, fc:6000 });
    },
    /* 계산 완료: 짤랑! */
    cash(){
      tone({ f:660, type:'triangle', d:0.09, v:0.3 });
      tone({ f:990, type:'triangle', d:0.14, v:0.3, at:0.07 });
      noise({ d:0.1, v:0.1, fc:8000, at:0.05 });
    },
    /* 문 차임: 딩동 */
    door(){
      tone({ f:1318, type:'sine', d:0.18, v:0.14 });
      tone({ f:1046, type:'sine', d:0.28, v:0.14, at:0.14 });
    },
    pop(){  tone({ f:520, f2:1040, type:'sine', d:0.12, v:0.3 }); },
    coin(){ tone({ f:1200, type:'sine', d:0.05, v:0.12 }); tone({ f:1600, type:'sine', d:0.08, v:0.1, at:0.04 }); },
    error(){ tone({ f:150, type:'sawtooth', d:0.16, v:0.22 }); tone({ f:110, type:'sawtooth', d:0.2, v:0.18, at:0.1 }); },
    thud(){ noise({ d:0.09, v:0.3, fc:500 }); tone({ f:110, f2:60, type:'sine', d:0.1, v:0.3 }); },
    click(){ tone({ f:900, type:'sine', d:0.03, v:0.1 }); },
    truck(){
      tone({ f:170, type:'sawtooth', d:0.22, v:0.2 });
      tone({ f:170, type:'sawtooth', d:0.3, v:0.22, at:0.3 });
      noise({ d:0.5, v:0.05, fc:900 });
    },
    /* 레벨업 팡파레 */
    level(){
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => tone({ f, type:'triangle', d:0.22, v:0.28, at:i*0.09 }));
      noise({ d:0.4, v:0.07, fc:9000, at:0.3 });
    },
    quest(){
      tone({ f:784, type:'triangle', d:0.14, v:0.26 });
      tone({ f:1046, type:'triangle', d:0.22, v:0.26, at:0.1 });
    },
    golden(){
      [880, 1108, 1318, 1760].forEach((f, i) => tone({ f, type:'sine', d:0.18, v:0.2, at:i*0.06 }));
    },
    hire(){
      tone({ f:440, type:'triangle', d:0.12, v:0.25 });
      tone({ f:554, type:'triangle', d:0.12, v:0.25, at:0.1 });
      tone({ f:659, type:'triangle', d:0.2, v:0.25, at:0.2 });
    },
    fever(){
      [523,659,784,1046,1318].forEach((f,i)=>tone({ f, type:'square', d:0.15, v:0.16, at:i*0.05 }));
    },
  };
})();
