'use strict';
/* =========================================================
   LAST DAYS 2 - core: 유틸 / 노이즈 / 캔버스 / 스프라이트 / 사운드
   ========================================================= */
const TS = 16, CH = 32, BS = 24;          // 타일 크기, 청크 크기(타일), 블록(도시 구획) 크기
const ARTIFACT_URL = 'https://claude.ai/artifact/UCLbyhQyQWqM5BhqMZLAbP';
// 공개 웹 주소 (GitHub Pages). 파일을 직접 열어 호스트해도 QR/링크는 이 주소로 만들어져 휴대폰에서 바로 열림
const GAME_URL = 'https://seogyeongdeog869-jpg.github.io/lastdays/';

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mod = (a, n) => ((a % n) + n) % n;
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash(x,y,s){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,982451653);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const fbm = (x,y,s) => vnoise(x,y,s)*0.6 + vnoise(x*2,y*2,s+7)*0.3 + vnoise(x*4,y*4,s+13)*0.1;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);

// ---------- 캔버스 ----------
const cv = $('game');
const ctx = cv.getContext('2d');
let VW = 384, VH = 216, SCALE = 3;
const lcv = document.createElement('canvas'), lctx = lcv.getContext('2d');
const vcv = document.createElement('canvas'), vctx = vcv.getContext('2d');
function resize(){
  const w = innerWidth, h = innerHeight;
  SCALE = Math.max(1, Math.round(Math.min(w, h) / 210));
  VW = Math.ceil(w / SCALE); VH = Math.ceil(h / SCALE);
  cv.width = VW; cv.height = VH;
  cv.style.width = VW * SCALE + 'px'; cv.style.height = VH * SCALE + 'px';
  lcv.width = VW; lcv.height = VH; vcv.width = VW; vcv.height = VH;
  const g = vctx.createRadialGradient(VW/2, VH/2, Math.min(VW,VH)*0.35, VW/2, VH/2, Math.max(VW,VH)*0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  vctx.clearRect(0,0,VW,VH); vctx.fillStyle = g; vctx.fillRect(0,0,VW,VH);
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();

// ---------- 스프라이트 ----------
function mkSprite(rows, pal){
  const h = rows.length, w = rows[0].length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const ch = rows[y][x]; if (ch === '.' || !pal[ch]) continue;
    g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1);
  }
  return c;
}
const whitePal = p => { const o = {}; for (const k in p) o[k] = '#fff'; return o; };
const darkPal = p => { const o = {}; for (const k in p){ const n = parseInt(p[k].slice(1),16);
  o[k] = `rgb(${((n>>16)&255)*.45|0},${((n>>8)&255)*.4|0},${(n&255)*.4|0})`; } return o; };

const PLAYER_ROWS = [
"...kkkkk...",
"..kjjjjjk..",
".kbjjjjjjk.",
".kbbjhhjjsk",
".kbbhhhhjk.",
".kbbhhhhjk.",
".kbbhhhhjk.",
".kbbjhhjjsk",
".kbjjjjjjk.",
"..kjjjjjk..",
"...kkkkk..."];
const JACKETS = ['#5d6b3a', '#3a5a7a', '#7a3a3a', '#6a5a2a', '#4a3a6a', '#2a6a5a', '#7a5a7a', '#5a5a5a'];
const ZOMBIE_ROWS = [
"...kkkkk.....",
"..kcccccksgg.",
".kcccccccks..",
".kcccggcck...",
".kccggggck...",
".kccggggrk...",
".kccggggck...",
".kcccggcck...",
".kcrcccccks..",
"..kcccccksgg.",
"...kkkkk....."];
const ZPAL = {
  walker:  {k:'#14180e', c:'#4a3f4f', g:'#7d9a5a', s:'#6f8a4e', r:'#6a1a14'},
  runner:  {k:'#1a0e0c', c:'#6a2f2a', g:'#a3b37a', s:'#93a36a', r:'#8a1a14'},
  tank:    {k:'#0c1014', c:'#2e3b4a', g:'#5f7a45', s:'#4f6a3a', r:'#5a1010'},
  bloater: {k:'#1a1a0a', c:'#6a7a2a', g:'#9aaa4a', s:'#8a9a3a', r:'#c0c040'},
  soldier: {k:'#0e100a', c:'#3a4a2a', g:'#6a8a50', s:'#5a7a40', r:'#2a2a1a'},
};
const SPR = {};
function buildSprites(){
  JACKETS.forEach((j, i) => {
    const pal = {k:'#14110d', j, b:'#6b4a2b', h:'#3b2a1c', s:'#d9a77c'};
    SPR['p' + i] = mkSprite(PLAYER_ROWS, pal);
    if (i === 0) SPR.playerW = mkSprite(PLAYER_ROWS, whitePal(pal));
  });
  for (const t in ZPAL){
    SPR['z_'+t] = mkSprite(ZOMBIE_ROWS, ZPAL[t]);
    SPR['zw_'+t] = mkSprite(ZOMBIE_ROWS, whitePal(ZPAL[t]));
    SPR['zd_'+t] = mkSprite(ZOMBIE_ROWS, darkPal(ZPAL[t]));
  }
  // 무기 (오른쪽을 향함)
  SPR.w0 = mkSprite(["nhhbbbbbbn","..hbbbbbbb","....n...n."], {h:'#2a2a2a', b:'#a0763f', n:'#9a9a9a'});
  SPR.w1 = mkSprite(["hhhsssssss","hh.sssssss","......sss."], {h:'#3a2a1a', s:'#b8bcc0'});
  SPR.w2 = mkSprite(["kkkkk",".kk.."], {k:'#202020'});
  SPR.w3 = mkSprite(["wwwkkkkkkk","ww...k...."], {w:'#6b4423', k:'#262626'});
  SPR.w4 = mkSprite(["..kkkkkkk","kkkkk.k..","k...k...."], {k:'#1c1c1c'});
  SPR.w5 = mkSprite(["...kkkkkkkk","wwwkk.k....","ww........."], {w:'#5a3a1d', k:'#1e1e1e'});
  SPR.w6 = mkSprite(["rr.kkkkkkkk","rrkkk.k..oo","rr.......oo"], {r:'#b03020', k:'#2a2a2a', o:'#c06020'});
  const I = (rows, pal) => mkSprite(rows, Object.assign({k:'#15120e'}, pal));
  SPR.i_fuel = I(["...kk...","..krrk..",".krrrrk.","krrYrrrk","krYYYrrk","krrYrrrk","krrrrrrk",".kkkkkk."], {r:'#b03020', Y:'#f0c040'});
  SPR.i_food = I(["..kkkk..",".kRRRRk.",".kRwwRk.",".kRwwRk.",".kRRRRk.",".kssssk.",".kRRRRk.","..kkkk.."], {R:'#b0402e', w:'#e0d0a0', s:'#9a9a9a'});
  SPR.i_water = I(["...kk...","...cc...","..kbbk..",".kbBbbk.",".kbBbbk.",".kbbbbk.",".kbbbbk.","..kkkk.."], {b:'#4a8ac0', B:'#9fd0f0', c:'#dddddd'});
  SPR.i_medkit = I(["..kkkk..",".kwwwwk.","kwwrrwwk","kwrrrrwk","kwrrrrwk","kwwrrwwk","kwwwwwwk",".kkkkkk."], {w:'#e8e8e0', r:'#c02a2a'});
  SPR.i_bandage = I(["........","..kkkk..",".kwwwwk.","kwwggwwk","kwwggwwk",".kwwwwk.","..kkkk..","........"], {w:'#f0eadc', g:'#b0a890'});
  SPR.i_bullet = I(["........",".yy.yy..",".yy.yy..","kkkkkkkk","kggggggk","kgyyyygk","kggggggk","kkkkkkkk"], {g:'#4f5a2a', y:'#d9b24a'});
  SPR.i_shell = I(["........",".rr.rr.r",".rr.rr.r",".rr.rr.r",".rr.rr.r",".yy.yy.y",".yy.yy.y","........"], {r:'#b02a20', y:'#d9b24a'});
  SPR.i_rifle = I(["..y..y..","..y..y..",".yyyyyy.","kkkkkkkk","kbbbbbbk","kbyyyybk","kbbbbbbk","kkkkkkkk"], {b:'#2a3a4a', y:'#e0c060'});
  SPR.i_wood = I(["........","kkkkkkkk","kwwwwwwk","kkkkkkkk","kwwwwwwk","kkkkkkkk","kwwwwwwk","kkkkkkkk"], {w:'#9a6b3a'});
  SPR.i_stone = I(["........","...kkk..","..kgggk.",".kgGggk.","kgGgggdk","kggggddk",".kkkkkk.","........"], {g:'#8a8680', G:'#b0aca4', d:'#5a5650'});
  SPR.i_scrap = I(["..k..k..",".kssssk.","ksskkssk",".skddks.",".skddks.","ksskkssk",".kssssk.","..k..k.."], {s:'#8a8a8a', d:'#4a4a4a'});
  SPR.i_cloth = I(["........",".kkkkkk.","kcccdcck","kcdccdck","kccdcccc","kcccccdk",".kkkkk..","........"], {c:'#b9a47a', d:'#8d7a55'});
  SPR.i_parts = I(["........","kkkkkkkk","kggggggk","kgyggygk","kggrrggk","kgyggygk","kkkkkkkk","..y..y.."], {g:'#2a6a3a', y:'#d9b24a', r:'#c03a2a'});
  SPR.i_seed = I(["........","..kkkk..",".kbbbbk.","kbyybybk","kbbybbbk","kbybbyk.",".kkkkk..","........"], {b:'#c8a870', y:'#6a4a20'});
  SPR.i_armor1 = I([".kk..kk.","kbbkkbbk","kbbbbbbk","kbbbbbbk","kbbbbbbk","kbbbbbbk",".kbbbbk.","..kkkk.."], {b:'#7a5a3a'});
  SPR.i_armor2 = I([".kk..kk.","kggkkggk","kgggsggk","kggsggg.","kgsgggsk","kgggsggk",".kggggk.","..kkkk.."], {g:'#4a4a5a', s:'#8a8a9a'});
  SPR.i_armor3 = I([".kk..kk.","kookkook","kooooook","kowwwwok","kowwwwok","kooooook",".koooook","..kkkk.."], {o:'#4a5a2a', w:'#2a2a1a'});
  SPR.i_bag = I(["..kkkk..",".kbbbbk.","kbbbbbbk","kbyyyybk","kbbbbbbk","kbbbbbbk","kbbbbbbk",".kkkkkk."], {b:'#5a4a2a', y:'#c0a050'});
  for (let i = 0; i < 7; i++) SPR['i_w' + i] = SPR['w' + i];
  const CR = ["kkkkkkkkkkkk","kwwwwwwwwwwk","kwdwwwwwwdwk","kwwdwwwwdwwk","kwwwdwwdwwwk","kwwwwddwwwwk","kwwwwddwwwwk","kwwwdwwdwwwk","kwwdwwwwdwwk","kwdwwwwwwdwk","kwwwwwwwwwwk","kkkkkkkkkkkk"];
  const CO = ["kkkkkkkkkkkk","kwwwwwwwwwwk","kwkkkkkkkkwk","kwkxxxxxxkwk","kwkxxxxxxkwk","kwkxxxxxxkwk","kwkxxxxxxkwk","kwkxxxxxxkwk","kwkxxxxxxkwk","kwkkkkkkkkwk","kwwwwwwwwwwk","kkkkkkkkkkkk"];
  SPR.crate = mkSprite(CR, {k:'#2a1a0c', w:'#8b5e34', d:'#5e3d1f'});
  SPR.crateO = mkSprite(CO, {k:'#2a1a0c', w:'#6b4a2a', x:'#120c06'});
  SPR.supply = mkSprite(CR, {k:'#10181c', w:'#4f6a7a', d:'#d8b44a'});
  SPR.supplyO = mkSprite(CO, {k:'#10181c', w:'#3a4e5a', x:'#0a0e10'});
  SPR.mil = mkSprite(CR, {k:'#0e120a', w:'#4a5a2a', d:'#2a3418'});
  SPR.milO = mkSprite(CO, {k:'#0e120a', w:'#3a4a22', x:'#080a06'});
  SPR.med = mkSprite(CR, {k:'#2a2a2a', w:'#e0e0d8', d:'#c02a2a'});
  SPR.medO = mkSprite(CO, {k:'#2a2a2a', w:'#b0b0a8', x:'#101010'});
  // 나무 캐노피
  SPR.trees = []; SPR.dead = [];
  for (let v = 0; v < 4; v++){
    const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d');
    const r = 6 + (v & 1), ox = 8 + (v === 2 ? -1 : v === 3 ? 1 : 0), oy = 8 + (v === 1 ? -1 : 0), R = mulberry32(v * 77 + 3);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++){
      const dx = x - ox, dy = y - oy, d = Math.sqrt(dx*dx + dy*dy) + (R() - 0.5) * 1.2;
      if (d <= r){
        let col = '#304a1a'; if (d < r - 2) col = '#3d5a20';
        if (dx + dy < -3 && d < r - 1 && R() < 0.5) col = '#557a2e'; if (R() < 0.08) col = '#26391a';
        g.fillStyle = col; g.fillRect(x, y, 1, 1);
      } else if (Math.hypot(x - ox - 2, y - oy - 2) <= r){ g.fillStyle = 'rgba(10,16,6,0.45)'; g.fillRect(x, y, 1, 1); }
    }
    SPR.trees.push(c);
    // 고사목
    const d2 = document.createElement('canvas'); d2.width = 16; d2.height = 16; const g2 = d2.getContext('2d');
    g2.strokeStyle = '#3a2e22'; g2.lineWidth = 1; const R2 = mulberry32(v * 31 + 9);
    g2.fillStyle = 'rgba(0,0,0,.3)'; g2.fillRect(7, 8, 4, 3);
    for (let k = 0; k < 5; k++){ const a = R2() * Math.PI * 2, l = 3 + R2() * 4; g2.beginPath(); g2.moveTo(8, 8); g2.lineTo(8 + Math.cos(a) * l, 8 + Math.sin(a) * l); g2.stroke(); }
    g2.fillStyle = '#4a3a2a'; g2.fillRect(7, 7, 3, 3);
    SPR.dead.push(d2);
  }
}

// ---------- 오디오 (WebAudio 합성) ----------
let AC = null, master = null, noiseBuf = null, muted = false;
function initAudio(){
  if (AC){ if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.45; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e){ AC = null; }
}
function nz(dur, f, vol, type, fEnd, delay){
  if (!AC || muted) return;
  const t = AC.currentTime + (delay || 0), s = AC.createBufferSource(); s.buffer = noiseBuf;
  const fl = AC.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f, t);
  if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
function tn(f, fEnd, dur, vol, type, delay){
  if (!AC || muted) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(); o.type = type || 'square';
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
const SFX = {
  w2(v){ nz(0.16, 2600, 0.5*v, 'lowpass', 300); tn(170, 50, 0.08, 0.22*v); },
  w3(v){ nz(0.32, 1800, 0.8*v, 'lowpass', 140); tn(90, 35, 0.16, 0.38*v); },
  w4(v){ nz(0.08, 2800, 0.32*v, 'lowpass', 500); tn(220, 90, 0.04, 0.14*v); },
  w5(v){ nz(0.1, 3200, 0.38*v, 'lowpass', 400); tn(210, 70, 0.05, 0.18*v); },
  w6(v){ nz(0.18, 900, 0.3*v, 'lowpass', 300); },
  turret(v){ nz(0.07, 3600, 0.25*v, 'highpass', 900); },
  swing(){ nz(0.12, 700, 0.25, 'bandpass', 2200); },
  hit(){ nz(0.08, 600, 0.45); tn(130, 60, 0.07, 0.2); },
  zhit(){ nz(0.06, 900, 0.22); },
  zdie(){ tn(150, 40, 0.45, 0.13, 'sawtooth'); nz(0.22, 500, 0.3); },
  boom(){ nz(0.6, 900, 0.9, 'lowpass', 60); tn(60, 25, 0.5, 0.4, 'sine'); },
  groan(){ tn(80 + Math.random() * 50, 55, 0.7, 0.06, 'sawtooth'); },
  hurt(){ tn(320, 110, 0.2, 0.22); nz(0.1, 1200, 0.3); },
  empty(){ tn(1300, 1200, 0.03, 0.12); },
  reload(){ tn(500, 420, 0.05, 0.1); tn(760, 640, 0.05, 0.1, 'square', 0.25); },
  pickup(){ tn(620, 980, 0.08, 0.09, 'triangle'); },
  open(){ nz(0.25, 420, 0.35); },
  build(){ nz(0.1, 300, 0.45); tn(100, 80, 0.1, 0.2); tn(110, 80, 0.08, 0.18, 'square', 0.15); },
  eat(){ nz(0.15, 800, 0.2, 'bandpass'); nz(0.15, 700, 0.2, 'bandpass', 0, 0.2); },
  drink(){ tn(380, 720, 0.18, 0.1, 'sine'); tn(400, 760, 0.18, 0.1, 'sine', 0.2); },
  night(){ tn(110, 55, 1.8, 0.18, 'sawtooth'); tn(82, 41, 1.8, 0.14, 'sawtooth'); },
  day(){ tn(440, 660, 0.4, 0.1, 'triangle'); tn(660, 880, 0.4, 0.08, 'triangle', 0.3); },
  chop(){ nz(0.08, 500, 0.4, 'bandpass'); tn(180, 120, 0.05, 0.2); },
  mine(){ nz(0.06, 2400, 0.35, 'bandpass'); tn(900, 700, 0.04, 0.12, 'triangle'); },
  barr(){ nz(0.1, 350, 0.3); },
  heal(){ tn(500, 900, 0.25, 0.1, 'triangle'); },
  level(){ [523, 659, 784, 1046].forEach((f, i) => tn(f, f, 0.18, 0.12, 'triangle', i * 0.1)); },
  join(){ tn(660, 990, 0.15, 0.1, 'triangle'); tn(990, 1320, 0.15, 0.1, 'triangle', 0.12); },
};
function sfx(n, vol){ try { SFX[n] && SFX[n](vol == null ? 1 : vol); } catch (e){} }
// 거리 기반 볼륨
function sfxAt(n, x, y){ if (!G.me) return; const d = dist(x, y, G.me.x, G.me.y); if (d > 520) return; sfx(n, Math.max(0.12, 1 - d / 520)); }
