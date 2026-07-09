/* ============================================================
   클로드마트 24 — 캔버스 렌더러 (매장 씬 / 캐릭터 / 파티클)
   ============================================================ */
'use strict';

const CV = document.getElementById('game');
const CX = CV.getContext('2d');
const W = 1280, H = 720;

/* ---------- 씬 지오메트리 ---------- */
const WALL_BOTTOM = 470;
const DOOR = { x: 30, y: 200, w: 120, h: 270 };            // 자동문
const WIN  = { x: 165, y: 175, w: 260, h: 280 };           // 쇼윈도
const WH_DOOR = { x: 1060, y: 190, w: 170, h: 280 };       // 창고 셔터
const REG_Y = [540, 625, 705];                             // 계산대 깊이(발 위치)
const REG_X = 1030;                                        // 계산대 왼쪽 끝

/* 진열대 위치: A=벽면(4), B=중앙 아일랜드(4), C=앞줄 아일랜드(4)
   해금 순서: A0 A1 B0 B1 A2 B2 C0 C1 A3 B3 C2 C3 */
const SHELF_POS = (() => {
  const A = i => ({ row:'A', x: 450 + i * 142, w: 125, baseY: WALL_BOTTOM, h: 195, standY: 502 });
  const B = i => ({ row:'B', x: 205 + i * 152, w: 132, baseY: 585, h: 100, standY: 600 });
  const C = i => ({ row:'C', x: 205 + i * 152, w: 132, baseY: 695, h: 100, standY: 708 });
  return [A(0), A(1), B(0), B(1), A(2), B(2), C(0), C(1), A(3), B(3), C(2), C(3)];
})();
const SHELF_ZONES = SHELF_POS.map(p => ({ x: p.x, y: p.baseY - p.h, w: p.w, h: p.h + 10 }));
// 계산대 탭 영역 (모바일에서 누르기 쉽도록 넉넉하게)
const REG_ZONES = REG_Y.map(y => ({ x: REG_X - 30, y: y - 118, w: 285, h: 140 }));

/* ---------- 화면 흔들림 ---------- */
const SHAKE = { m: 0 };
function addShake(m){ SHAKE.m = Math.min(14, SHAKE.m + m); }

/* ---------- 파티클 / 이펙트 ---------- */
const FX = {
  list: [],
  push(p){ if (this.list.length < 400) this.list.push(p); },
  coin(x, y){
    for (let i = 0; i < 5; i++){
      this.push({ t:'coin', x, y, vx: rand(-70, 70), vy: rand(-190, -90), g: 380, life: rand(.55, .85), age: 0, r: rand(4, 6) });
    }
  },
  text(x, y, str, color = '#ffd54a', size = 17){
    this.push({ t:'text', x: x + rand(-8, 8), y, vy: -52, life: 1.0, age: 0, str, color, size });
  },
  emoji(x, y, char, size = 22){
    this.push({ t:'emoji', x, y, vy: -40, life: 1.1, age: 0, str: char, size });
  },
  burst(x, y, color = '#3ddc97', n = 14){
    for (let i = 0; i < n; i++){
      const a = rand(0, Math.PI * 2), sp = rand(60, 230);
      this.push({ t:'spark', x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, g: 150, life: rand(.4, .8), age: 0, color, r: rand(1.5, 3.5) });
    }
  },
  confetti(x, y, n = 40){
    const cols = ['#ff5b6a','#ffd54a','#3ddc97','#5aa7ff','#b58cff','#ff9d5c'];
    for (let i = 0; i < n; i++){
      const a = rand(-Math.PI, 0), sp = rand(120, 380);
      this.push({ t:'conf', x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 60, g: 420, life: rand(1.0, 1.9), age: 0,
                  color: pick(cols), w: rand(4, 8), h: rand(3, 6), rot: rand(0, 6), vr: rand(-9, 9) });
    }
  },
  box(x0, y0, x1, y1){
    this.push({ t:'box', x: x0, y: y0, x0, y0, x1, y1, life: .85, age: 0 });
  },
  update(dt){
    for (let i = this.list.length - 1; i >= 0; i--){
      const p = this.list[i];
      p.age += dt;
      if (p.age >= p.life){ this.list.splice(i, 1); continue; }
      if (p.t === 'box'){
        const k = p.age / p.life;
        p.x = lerp(p.x0, p.x1, k);
        p.y = lerp(p.y0, p.y1, k) - Math.sin(k * Math.PI) * 90;
        continue;
      }
      if (p.vx !== undefined) p.x += p.vx * dt;
      if (p.vy !== undefined) p.y += p.vy * dt;
      if (p.g) p.vy += p.g * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
  },
  draw(){
    for (const p of this.list){
      const k = 1 - p.age / p.life;
      CX.globalAlpha = Math.min(1, k * 1.6);
      if (p.t === 'coin'){
        CX.fillStyle = '#ffd54a';
        CX.beginPath(); CX.arc(p.x, p.y, p.r, 0, 7); CX.fill();
        CX.fillStyle = '#b8860b';
        CX.font = `bold ${p.r * 1.3}px sans-serif`;
        CX.textAlign = 'center'; CX.textBaseline = 'middle';
        CX.fillText('₩', p.x, p.y + 0.5);
      } else if (p.t === 'text'){
        CX.font = `900 ${p.size}px Pretendard, sans-serif`;
        CX.textAlign = 'center'; CX.textBaseline = 'middle';
        CX.lineWidth = 4; CX.strokeStyle = 'rgba(20,14,0,.75)';
        CX.strokeText(p.str, p.x, p.y);
        CX.fillStyle = p.color;
        CX.fillText(p.str, p.x, p.y);
      } else if (p.t === 'emoji'){
        CX.font = `${p.size}px sans-serif`;
        CX.textAlign = 'center'; CX.textBaseline = 'middle';
        CX.fillText(p.str, p.x, p.y);
      } else if (p.t === 'spark'){
        CX.fillStyle = p.color;
        CX.beginPath(); CX.arc(p.x, p.y, p.r * k + 0.5, 0, 7); CX.fill();
      } else if (p.t === 'conf'){
        CX.save();
        CX.translate(p.x, p.y); CX.rotate(p.rot);
        CX.fillStyle = p.color;
        CX.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        CX.restore();
      } else if (p.t === 'box'){
        CX.save();
        CX.translate(p.x, p.y);
        CX.fillStyle = '#c89b62'; CX.fillRect(-13, -11, 26, 22);
        CX.fillStyle = '#a97c45'; CX.fillRect(-13, -3, 26, 4);
        CX.strokeStyle = '#8a6236'; CX.lineWidth = 1.5; CX.strokeRect(-13, -11, 26, 22);
        CX.restore();
      }
    }
    CX.globalAlpha = 1;
  },
};

/* ---------- 하늘 / 낮밤 ---------- */
const SKY_KEYS = [
  [0, [11, 16, 38]], [5, [26, 35, 64]], [6.5, [242, 166, 94]], [9, [142, 203, 255]],
  [13, [159, 215, 255]], [16.5, [142, 203, 255]], [18, [247, 178, 103]],
  [19.5, [91, 74, 138]], [21, [20, 26, 56]], [24, [11, 16, 38]],
];
function skyColor(hour){
  for (let i = 0; i < SKY_KEYS.length - 1; i++){
    const [h0, c0] = SKY_KEYS[i], [h1, c1] = SKY_KEYS[i + 1];
    if (hour >= h0 && hour <= h1){
      const t = (hour - h0) / (h1 - h0 || 1);
      return `rgb(${Math.round(lerp(c0[0], c1[0], t))},${Math.round(lerp(c0[1], c1[1], t))},${Math.round(lerp(c0[2], c1[2], t))})`;
    }
  }
  return 'rgb(11,16,38)';
}
function darkness(hour){
  if (hour >= 7 && hour <= 17) return 0;
  if (hour > 17 && hour < 21) return (hour - 17) / 4;
  if (hour >= 21 || hour <= 5) return 1;
  return 1 - (hour - 5) / 2;
}
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 173.3) % W, y: ((i * 97.7) % 60) + 8, r: (i % 3) * 0.5 + 0.6,
}));
const BUILDINGS = [
  { x: -20, w: 90, h: 150, c: '#2a3350' }, { x: 80, w: 70, h: 110, c: '#232b45' },
  { x: 160, w: 110, h: 180, c: '#2e3856' }, { x: 280, w: 80, h: 130, c: '#26304b' },
  { x: 370, w: 100, h: 160, c: '#2a3350' },
];

/* ---------- 바깥 풍경 (문/창문 유리 안) ---------- */
function drawOutside(hour){
  // 하늘
  CX.fillStyle = skyColor(hour);
  CX.fillRect(0, 0, 460, WALL_BOTTOM);
  const dk = darkness(hour);
  if (dk > 0.35){
    CX.fillStyle = `rgba(255,255,230,${(dk - 0.35) * 1.2})`;
    for (const s of STARS){
      if (s.x < 460) CX.fillRect(s.x, s.y + 120, s.r, s.r);
    }
    // 달
    CX.globalAlpha = (dk - 0.35) * 1.4;
    CX.fillStyle = '#f4f0d8';
    CX.beginPath(); CX.arc(360, 215, 16, 0, 7); CX.fill();
    CX.fillStyle = skyColor(hour);
    CX.beginPath(); CX.arc(367, 210, 13, 0, 7); CX.fill();
    CX.globalAlpha = 1;
  } else if (hour > 6 && hour < 18){
    // 해
    CX.fillStyle = 'rgba(255,235,150,.9)';
    CX.beginPath(); CX.arc(150 + hour * 14, 230, 15, 0, 7); CX.fill();
  }
  // 건물 실루엣
  for (const b of BUILDINGS){
    CX.fillStyle = b.c;
    CX.fillRect(b.x, 425 - b.h, b.w, b.h);
    if (dk > 0.4){
      CX.fillStyle = `rgba(255,214,120,${(dk - 0.4) * 0.9})`;
      for (let wx = b.x + 8; wx < b.x + b.w - 8; wx += 18)
        for (let wy = 435 - b.h; wy < 415; wy += 22)
          if (((wx * 7 + wy * 13) % 5) < 2) CX.fillRect(wx, wy, 7, 9);
    }
  }
  // 인도
  CX.fillStyle = '#6f7688';
  CX.fillRect(0, 425, 460, 45);
  CX.fillStyle = '#7d8497';
  CX.fillRect(0, 425, 460, 5);
  // 배송 트럭
  const tr = typeof SIM !== 'undefined' && SIM.truck;
  if (tr){
    let tx = tr.x;
    CX.save();
    CX.translate(tx, 372);
    // 컨테이너
    CX.fillStyle = '#eef1f5'; CX.fillRect(-10, -10, 150, 62);
    CX.fillStyle = '#3ddc97'; CX.fillRect(-10, 30, 150, 10);
    CX.fillStyle = '#1f9b66';
    CX.font = '900 17px Pretendard, sans-serif'; CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText('CLAUDE 물류', 65, 14);
    // 운전석
    CX.fillStyle = '#59c1ff'; CX.fillRect(140, 6, 34, 46);
    CX.fillStyle = '#c9ecff'; CX.fillRect(146, 12, 22, 16);
    // 바퀴
    CX.fillStyle = '#222';
    CX.beginPath(); CX.arc(18, 55, 11, 0, 7); CX.arc(108, 55, 11, 0, 7); CX.arc(152, 55, 11, 0, 7); CX.fill();
    CX.fillStyle = '#888';
    CX.beginPath(); CX.arc(18, 55, 4.5, 0, 7); CX.arc(108, 55, 4.5, 0, 7); CX.arc(152, 55, 4.5, 0, 7); CX.fill();
    CX.restore();
  }
}

/* ---------- 매장 구조 ---------- */
function drawStructure(hour){
  const dk = darkness(hour);

  // 뒷벽
  CX.fillStyle = '#f2ecdf';
  CX.fillRect(0, 130, W, WALL_BOTTOM - 130);
  CX.fillStyle = '#e6ddcb';
  CX.fillRect(0, WALL_BOTTOM - 14, W, 14); // 걸레받이

  // ---- 자동문 (유리 사이로 바깥 보임) ----
  const open = typeof SIM !== 'undefined' ? SIM.doorOpen : 0;
  CX.save();
  CX.beginPath(); CX.rect(DOOR.x, DOOR.y, DOOR.w, DOOR.h); CX.clip();
  drawOutside(hour);
  // 슬라이딩 유리 2장
  const half = DOOR.w / 2, slide = open * (half - 6);
  for (const [gx, dir] of [[DOOR.x, -1], [DOOR.x + half, 1]]){
    const ox = gx + dir * slide * (dir < 0 ? 1 : 1) * (dir < 0 ? -0 : 0); // 패널 원위치 기준
    const px = dir < 0 ? DOOR.x - slide : DOOR.x + half + slide;
    CX.fillStyle = 'rgba(180,220,255,.22)';
    CX.fillRect(px, DOOR.y, half, DOOR.h);
    CX.strokeStyle = '#39445f'; CX.lineWidth = 4;
    CX.strokeRect(px + 2, DOOR.y + 2, half - 4, DOOR.h - 4);
    CX.fillStyle = 'rgba(255,255,255,.25)';
    CX.fillRect(px + 8, DOOR.y + 10, 9, DOOR.h - 40);
  }
  CX.restore();
  CX.strokeStyle = '#2e3852'; CX.lineWidth = 6;
  CX.strokeRect(DOOR.x - 3, DOOR.y - 3, DOOR.w + 6, DOOR.h + 6);

  // ---- 쇼윈도 ----
  CX.save();
  CX.beginPath(); CX.rect(WIN.x, WIN.y, WIN.w, WIN.h); CX.clip();
  drawOutside(hour);
  CX.fillStyle = 'rgba(180,220,255,.14)';
  CX.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  CX.fillStyle = 'rgba(255,255,255,.18)';
  CX.beginPath();
  CX.moveTo(WIN.x + 30, WIN.y); CX.lineTo(WIN.x + 90, WIN.y);
  CX.lineTo(WIN.x + 20, WIN.y + WIN.h); CX.lineTo(WIN.x - 40, WIN.y + WIN.h);
  CX.fill();
  CX.restore();
  CX.strokeStyle = '#2e3852'; CX.lineWidth = 6;
  CX.strokeRect(WIN.x - 3, WIN.y - 3, WIN.w + 6, WIN.h + 6);
  CX.beginPath();
  CX.moveTo(WIN.x + WIN.w / 2, WIN.y); CX.lineTo(WIN.x + WIN.w / 2, WIN.y + WIN.h);
  CX.lineWidth = 4; CX.stroke();

  // ---- 벽 포스터 ----
  const posters = [
    { x: 500, txt: '1+1', c: '#ff5b6a' },
    { x: 700, txt: 'NEW', c: '#5aa7ff' },
    { x: 900, txt: 'SALE', c: '#f4a825' },
  ];
  for (const p of posters){
    CX.save();
    CX.translate(p.x, 196);
    CX.rotate(-0.02 + (p.x % 3) * 0.02);
    CX.fillStyle = '#fff'; CX.fillRect(-34, -26, 68, 52);
    CX.strokeStyle = '#d9d2c2'; CX.lineWidth = 2; CX.strokeRect(-34, -26, 68, 52);
    CX.fillStyle = p.c;
    CX.font = '900 20px Pretendard, sans-serif';
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(p.txt, 0, -2);
    CX.fillStyle = '#c9c2b2';
    CX.fillRect(-26, 12, 52, 4); CX.fillRect(-26, 19, 36, 3);
    CX.restore();
  }

  // ---- 창고 셔터 ----
  CX.fillStyle = '#9aa2b5';
  CX.fillRect(WH_DOOR.x, WH_DOOR.y, WH_DOOR.w, WH_DOOR.h);
  CX.strokeStyle = '#7d8497'; CX.lineWidth = 2;
  for (let ly = WH_DOOR.y + 14; ly < WH_DOOR.y + WH_DOOR.h; ly += 18){
    CX.beginPath(); CX.moveTo(WH_DOOR.x, ly); CX.lineTo(WH_DOOR.x + WH_DOOR.w, ly); CX.stroke();
  }
  CX.strokeStyle = '#2e3852'; CX.lineWidth = 6;
  CX.strokeRect(WH_DOOR.x - 3, WH_DOOR.y - 3, WH_DOOR.w + 6, WH_DOOR.h + 6);
  CX.fillStyle = '#39445f';
  CX.fillRect(WH_DOOR.x + WH_DOOR.w / 2 - 44, WH_DOOR.y + 12, 88, 30);
  CX.fillStyle = '#ffd54a';
  CX.font = '900 17px Pretendard, sans-serif';
  CX.textAlign = 'center'; CX.textBaseline = 'middle';
  CX.fillText('📦 창고', WH_DOOR.x + WH_DOOR.w / 2, WH_DOOR.y + 28);

  // ---- 창고 앞 재고 박스 더미 ----
  if (typeof S !== 'undefined' && S){
    const fill = whUsed() / Math.max(1, whCap());
    const nBox = Math.min(12, Math.ceil(fill * 12));
    for (let i = 0; i < nBox; i++){
      const bx = WH_DOOR.x + 8 + (i % 6) * 27;
      const by = WALL_BOTTOM - 16 - Math.floor(i / 6) * 24;
      CX.fillStyle = '#c89b62'; CX.fillRect(bx, by, 24, 20);
      CX.fillStyle = '#a97c45'; CX.fillRect(bx, by + 8, 24, 3.5);
      CX.strokeStyle = '#8a6236'; CX.lineWidth = 1; CX.strokeRect(bx, by, 24, 20);
    }
  }

  // ---- 지붕 어닝 + 간판 ----
  CX.fillStyle = '#1d2438';
  CX.fillRect(0, 70, W, 60);
  // 어닝 스트라이프
  for (let sx = 0; sx < W; sx += 64){
    CX.fillStyle = (sx / 64) % 2 === 0 ? '#3ddc97' : '#eef1f5';
    CX.beginPath();
    CX.moveTo(sx, 108); CX.lineTo(sx + 64, 108);
    CX.lineTo(sx + 56, 132); CX.lineTo(sx + 8, 132);
    CX.fill();
  }
  // 간판
  CX.save();
  if (dk > 0.3){ CX.shadowColor = 'rgba(61,220,151,.9)'; CX.shadowBlur = 26; }
  CX.fillStyle = '#101828';
  CX.fillRect(W / 2 - 240, 66, 480, 46);
  CX.restore();
  CX.strokeStyle = '#3ddc97'; CX.lineWidth = 2;
  CX.strokeRect(W / 2 - 240, 66, 480, 46);
  CX.font = '900 30px Pretendard, sans-serif';
  CX.textAlign = 'center'; CX.textBaseline = 'middle';
  CX.fillStyle = dk > 0.3 ? '#7dffc8' : '#3ddc97';
  CX.fillText('CLAUDE MART', W / 2 - 34, 90);
  CX.fillStyle = '#ffd54a';
  CX.beginPath(); CX.arc(W / 2 + 168, 89, 20, 0, 7); CX.fill();
  CX.fillStyle = '#3a2c00';
  CX.font = '900 19px Pretendard, sans-serif';
  CX.fillText('24', W / 2 + 168, 90);

  // ---- 가게 등급 배너 ----
  if (typeof S !== 'undefined' && S){
    const gLv = S.storeLv || 1;
    const gName = storeGradeName(gLv);
    const label = `⭐ ${gName} · 등급 ${gLv}`;
    CX.font = '800 13px Pretendard, sans-serif';
    const pw = CX.measureText(label).width + 26;
    CX.fillStyle = 'rgba(20,26,44,.92)';
    CX.beginPath(); CX.roundRect(W / 2 - pw / 2, 116, pw, 20, 10); CX.fill();
    CX.strokeStyle = 'rgba(255,213,74,.7)'; CX.lineWidth = 1.5;
    CX.beginPath(); CX.roundRect(W / 2 - pw / 2, 116, pw, 20, 10); CX.stroke();
    CX.fillStyle = '#ffd54a';
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(label, W / 2, 127);
  }

  // ---- 형광등 ----
  for (let i = 0; i < 4; i++){
    const lx = 200 + i * 280;
    CX.fillStyle = '#39445f';
    CX.fillRect(lx - 2, 130, 4, 14);
    CX.fillStyle = dk > 0.15 ? '#fff8dd' : '#e8e4d4';
    CX.fillRect(lx - 55, 144, 110, 9);
    if (dk > 0.15){
      const g = CX.createRadialGradient(lx, 150, 6, lx, 150, 120);
      g.addColorStop(0, `rgba(255,246,200,${0.3 * dk})`);
      g.addColorStop(1, 'rgba(255,246,200,0)');
      CX.fillStyle = g;
      CX.fillRect(lx - 120, 130, 240, 240);
    }
  }
}

/* ---------- 바닥 ---------- */
function drawFloor(){
  const g = CX.createLinearGradient(0, WALL_BOTTOM, 0, H);
  g.addColorStop(0, '#ded3c2');
  g.addColorStop(1, '#c9bca7');
  CX.fillStyle = g;
  CX.fillRect(0, WALL_BOTTOM, W, H - WALL_BOTTOM);
  CX.strokeStyle = 'rgba(120,100,80,.16)';
  CX.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 106){
    CX.beginPath(); CX.moveTo(x, WALL_BOTTOM); CX.lineTo(x, H); CX.stroke();
  }
  for (let y = WALL_BOTTOM; y <= H; y += 62){
    CX.beginPath(); CX.moveTo(0, y); CX.lineTo(W, y); CX.stroke();
  }
  // 입구 매트
  CX.fillStyle = 'rgba(61,110,90,.35)';
  CX.fillRect(DOOR.x - 6, WALL_BOTTOM + 6, DOOR.w + 12, 44);
}

/* ---------- 진열대 ---------- */
function shelfFillColor(ratio){
  if (ratio <= 0) return '#ff5b6a';
  if (ratio < 0.34) return '#ff9d5c';
  return '#3ddc97';
}
function drawShelfUnit(i){
  const pos = SHELF_POS[i];
  const sh = S.shelves[i];
  const cap = shelfCap();
  const P = sh && sh.pid ? prodById(sh.pid) : null;
  const x = pos.x, w = pos.w, bY = pos.baseY, h = pos.h;
  const tall = pos.row === 'A';
  const top = bY - h;

  // 그림자 (아일랜드)
  if (!tall){
    CX.fillStyle = 'rgba(60,40,20,.2)';
    CX.beginPath(); CX.ellipse(x + w / 2, bY + 4, w / 2 + 6, 9, 0, 0, 7); CX.fill();
  }
  // 프레임
  CX.fillStyle = tall ? '#e8f0f2' : '#eef1f5';
  CX.fillRect(x, top, w, h);
  CX.fillStyle = '#c8d2da';
  CX.fillRect(x, top, 6, h); CX.fillRect(x + w - 6, top, 6, h);
  CX.fillStyle = '#39445f';
  CX.fillRect(x, bY - 8, w, 8); // 하단 킥
  // 상단 사인
  CX.fillStyle = P ? '#2e3852' : '#8b93a8';
  CX.fillRect(x, top, w, 26);
  CX.font = '16px sans-serif';
  CX.textAlign = 'center'; CX.textBaseline = 'middle';
  if (P){
    CX.fillText(P.emoji, x + 18, top + 14);
    CX.fillStyle = '#eef1f8';
    CX.font = '700 12px Pretendard, sans-serif';
    CX.fillText(P.name.length > 6 ? P.name.slice(0, 6) : P.name, x + w / 2 + 8, top + 14);
  } else {
    CX.fillStyle = '#f2f4f8';
    CX.font = '700 12px Pretendard, sans-serif';
    CX.fillText('빈 진열대', x + w / 2, top + 14);
  }

  // 선반 보드 + 상품
  const boards = tall ? 3 : 2;
  const boardGap = (h - 34) / boards;
  const slotsPerBoard = 7;
  const totalSlots = boards * slotsPerBoard;
  const showN = P ? Math.ceil(totalSlots * clamp(sh.stock / cap, 0, 1)) : 0;
  let drawn = 0;
  for (let b = 0; b < boards; b++){
    const boardY = top + 30 + (b + 1) * boardGap;
    CX.fillStyle = '#b9c3cd';
    CX.fillRect(x + 5, boardY, w - 10, 5);
    if (!P) continue;
    for (let sIdx = 0; sIdx < slotsPerBoard && drawn < showN; sIdx++, drawn++){
      const ix = x + 10 + sIdx * ((w - 22) / slotsPerBoard);
      const iw = (w - 22) / slotsPerBoard - 3;
      const ih = Math.min(boardGap - 8, 20);
      CX.fillStyle = P.color;
      CX.fillRect(ix, boardY - ih, iw, ih);
      CX.fillStyle = 'rgba(0,0,0,.18)';
      CX.fillRect(ix, boardY - ih + ih * 0.62, iw, ih * 0.38);
      CX.fillStyle = 'rgba(255,255,255,.35)';
      CX.fillRect(ix + 1, boardY - ih + 1, iw - 2, 2.5);
    }
  }

  // 재고 라벨
  if (P){
    const ratio = sh.stock / cap;
    CX.fillStyle = 'rgba(16,20,34,.85)';
    const lw = 46;
    CX.fillRect(x + w - lw - 4, bY - 26, lw, 17);
    CX.fillStyle = shelfFillColor(ratio);
    CX.font = '800 11px Pretendard, sans-serif';
    CX.textAlign = 'center';
    CX.fillText(`${sh.stock}/${cap}`, x + w - lw / 2 - 4, bY - 17);
    if (sh.stock === 0){
      // 품절 표시 (깜빡임)
      if (Math.floor(performance.now() / 400) % 2 === 0){
        CX.fillStyle = '#ff5b6a';
        CX.font = '900 15px Pretendard, sans-serif';
        CX.fillText('품절!', x + w / 2, top + h / 2 + 4);
      }
    }
  } else {
    // 비어있음 힌트
    CX.fillStyle = 'rgba(60,70,100,.5)';
    CX.font = '900 26px Pretendard, sans-serif';
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText('+', x + w / 2, top + h / 2 + 12);
  }
}

/* ---------- 계산대 ---------- */
function drawRegister(r){
  const y = REG_Y[r];
  const active = typeof SIM !== 'undefined' && SIM.regs[r];
  // 그림자
  CX.fillStyle = 'rgba(60,40,20,.22)';
  CX.beginPath(); CX.ellipse(REG_X + 105, y + 3, 118, 10, 0, 0, 7); CX.fill();

  // 캐셔(자동화 직원)가 있으면 계산대 뒤에 서 있음
  if (typeof S !== 'undefined' && S && r < S.staff.cashier.n){
    drawPerson({
      x: REG_X + 150, y: y - 30, ph: performance.now() / 300,
      moving: false, look: { skin:'#f2c29b', hair:'#3d3d55', hairStyle:3, shirt:'#3ddc97', pants:'#39445f' },
      isStaff: true,
    });
  }

  // 카운터
  const g = CX.createLinearGradient(0, y - 62, 0, y);
  g.addColorStop(0, '#eef1f5'); g.addColorStop(1, '#c8d2da');
  CX.fillStyle = g;
  CX.fillRect(REG_X, y - 58, 210, 52);
  CX.fillStyle = '#3ddc97';
  CX.fillRect(REG_X, y - 34, 210, 7);
  CX.fillStyle = '#39445f';
  CX.fillRect(REG_X, y - 6, 210, 6);
  CX.fillStyle = '#dde4ea';
  CX.fillRect(REG_X, y - 62, 210, 8); // 상판

  // 포스기
  const flash = active && SIM.regFlash[r] > 0;
  CX.fillStyle = '#2e3852';
  CX.fillRect(REG_X + 150, y - 96, 46, 36);
  CX.fillStyle = flash ? '#dfffe9' : '#59f0a8';
  CX.fillRect(REG_X + 154, y - 92, 38, 22);
  CX.fillStyle = '#2e3852';
  CX.fillRect(REG_X + 166, y - 60, 14, 4);
  // 스캐너
  CX.fillStyle = '#4a5570';
  CX.fillRect(REG_X + 58, y - 70, 26, 10);
  if (flash){
    CX.strokeStyle = 'rgba(255,80,80,.9)'; CX.lineWidth = 2;
    CX.beginPath(); CX.moveTo(REG_X + 71, y - 70); CX.lineTo(REG_X + 71, y - 92); CX.stroke();
  }
  // 계산 중인 손님 물건
  if (active && active.current){
    const items = active.current.items;
    let n = 0;
    for (const it of items) n += it.qty - it.scanned;
    for (let i = 0; i < Math.min(n, 6); i++){
      const P = prodById(items.find(x => x.scanned < x.qty).pid);
      CX.fillStyle = P ? P.color : '#ccc';
      CX.fillRect(REG_X + 12 + i * 15, y - 76, 13, 14);
      CX.strokeStyle = 'rgba(0,0,0,.25)'; CX.lineWidth = 1;
      CX.strokeRect(REG_X + 12 + i * 15, y - 76, 13, 14);
    }
    // 남은 개수 말풍선
    CX.fillStyle = 'rgba(16,20,34,.88)';
    CX.beginPath(); CX.roundRect(REG_X + 4, y - 130, 56, 26, 8); CX.fill();
    CX.fillStyle = '#ffd54a';
    CX.font = '900 14px Pretendard, sans-serif';
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(`🧾 ${n}`, REG_X + 32, y - 117);
  }
  // 계산대 번호
  CX.fillStyle = '#8b93a8';
  CX.font = '800 11px Pretendard, sans-serif';
  CX.textAlign = 'center';
  CX.fillText(`계산대 ${r + 1}`, REG_X + 40, y - 44);
}

/* ---------- 사람 ---------- */
function drawPerson(c){
  const { x, y } = c;
  const ph = c.ph || 0;
  const bob = c.moving ? Math.sin(ph * 11) * 1.6 : 0;
  const swing = c.moving ? Math.sin(ph * 11) * 4.5 : 0;
  const L = c.look;

  // 그림자
  CX.fillStyle = 'rgba(40,25,10,.25)';
  CX.beginPath(); CX.ellipse(x, y + 2, 15, 5, 0, 0, 7); CX.fill();

  // 골든 손님 오라
  if (c.golden){
    CX.save();
    CX.globalAlpha = 0.5 + Math.sin(performance.now() / 130) * 0.25;
    const g = CX.createRadialGradient(x, y - 28, 4, x, y - 28, 36);
    g.addColorStop(0, 'rgba(255,213,74,.8)');
    g.addColorStop(1, 'rgba(255,213,74,0)');
    CX.fillStyle = g;
    CX.fillRect(x - 38, y - 66, 76, 76);
    CX.restore();
  }

  // 다리
  CX.fillStyle = L.pants;
  CX.fillRect(x - 8, y - 16 + Math.min(0, swing), 6, 16 - Math.min(0, swing));
  CX.fillRect(x + 2, y - 16 + Math.min(0, -swing), 6, 16 - Math.min(0, -swing));

  // 몸통
  CX.fillStyle = c.golden ? '#ffd54a' : L.shirt;
  CX.beginPath();
  CX.roundRect(x - 12, y - 40 + bob, 24, 26, 7);
  CX.fill();
  if (c.isStaff){ // 직원 조끼 스트라이프
    CX.fillStyle = '#eef1f5';
    CX.fillRect(x - 12, y - 28 + bob, 24, 4);
  }

  // 장바구니
  if (c.hasItems){
    CX.fillStyle = '#b0703b';
    CX.fillRect(x + 11, y - 26 + bob, 15, 11);
    CX.strokeStyle = '#8a5426'; CX.lineWidth = 1.5;
    CX.strokeRect(x + 11, y - 26 + bob, 15, 11);
    CX.beginPath(); CX.arc(x + 18.5, y - 26 + bob, 6, Math.PI, 0); CX.stroke();
    if (c.itemColor){
      CX.fillStyle = c.itemColor;
      CX.fillRect(x + 13.5, y - 31 + bob, 10, 6);
    }
  }

  // 머리
  const hy = y - 49 + bob;
  CX.fillStyle = L.skin;
  CX.beginPath(); CX.arc(x, hy, 10.5, 0, 7); CX.fill();
  // 머리카락
  CX.fillStyle = L.hair;
  if (L.hairStyle === 0){          // 짧은 머리
    CX.beginPath(); CX.arc(x, hy - 2.5, 10.5, Math.PI, 0); CX.fill();
  } else if (L.hairStyle === 1){   // 단발
    CX.beginPath(); CX.arc(x, hy - 1.5, 11, Math.PI * 0.95, Math.PI * 0.05, false); CX.fill();
    CX.fillRect(x - 11, hy - 2, 4.5, 10); CX.fillRect(x + 6.5, hy - 2, 4.5, 10);
  } else if (L.hairStyle === 2){   // 긴 머리
    CX.beginPath(); CX.arc(x, hy - 2, 11, Math.PI, 0); CX.fill();
    CX.fillRect(x - 11.5, hy - 3, 5, 16); CX.fillRect(x + 6.5, hy - 3, 5, 16);
  } else {                          // 모자
    CX.beginPath(); CX.arc(x, hy - 3, 10.5, Math.PI, 0); CX.fill();
    CX.fillRect(x - 12.5, hy - 4.5, 25, 4);
  }
  // 눈
  CX.fillStyle = '#26232a';
  CX.fillRect(x - 5, hy + 0.5, 2.6, 3);
  CX.fillRect(x + 2.4, hy + 0.5, 2.6, 3);

  // 이모트 말풍선
  if (c.emote && c.emote.t > 0){
    const ey = y - 78 + Math.sin(performance.now() / 200) * 2;
    CX.fillStyle = 'rgba(255,255,255,.95)';
    CX.beginPath();
    CX.roundRect(x + 8, ey - 14, 30, 27, 9);
    CX.moveTo(x + 12, ey + 10); CX.lineTo(x + 6, ey + 18); CX.lineTo(x + 20, ey + 12);
    CX.fill();
    CX.font = '16px sans-serif';
    CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText(c.emote.icon, x + 23, ey);
  }

  // 인내심 게이지 (줄 서는 중)
  if (c.state === 'queue' && c.waitT > 3){
    const k = 1 - clamp(c.waitT / c.patience, 0, 1);
    CX.fillStyle = 'rgba(16,20,34,.75)';
    CX.fillRect(x - 15, y - 72, 30, 5);
    CX.fillStyle = k > 0.5 ? '#3ddc97' : (k > 0.25 ? '#ffd54a' : '#ff5b6a');
    CX.fillRect(x - 15, y - 72, 30 * k, 5);
  }
}

/* ---------- 진열 알바 (카트) ---------- */
function drawStocker(st){
  drawPerson({
    x: st.x, y: st.y, ph: st.ph, moving: st.moving,
    look: { skin:'#e0a97e', hair:'#4a3626', hairStyle:0, shirt:'#5aa7ff', pants:'#39445f' },
    isStaff: true,
  });
  // 카트
  CX.fillStyle = '#8b93a8';
  CX.fillRect(st.x + 14, st.y - 22, 30, 16);
  CX.strokeStyle = '#5d6478'; CX.lineWidth = 2;
  CX.strokeRect(st.x + 14, st.y - 22, 30, 16);
  CX.fillStyle = '#c89b62';
  CX.fillRect(st.x + 17, st.y - 30, 11, 9);
  CX.fillRect(st.x + 30, st.y - 28, 11, 7);
  CX.fillStyle = '#333';
  CX.beginPath(); CX.arc(st.x + 20, st.y - 2, 3.5, 0, 7); CX.arc(st.x + 38, st.y - 2, 3.5, 0, 7); CX.fill();
}

/* ---------- 발주 매니저 데스크 ---------- */
function drawManagerDesk(){
  const x = 95, y = 688;
  CX.fillStyle = 'rgba(60,40,20,.2)';
  CX.beginPath(); CX.ellipse(x + 10, y + 3, 66, 8, 0, 0, 7); CX.fill();
  drawPerson({
    x: x - 20, y: y - 12, ph: performance.now() / 400, moving: false,
    look: { skin:'#f2c29b', hair:'#26232a', hairStyle:0, shirt:'#b58cff', pants:'#26232a' },
    isStaff: true,
  });
  CX.fillStyle = '#8a6236';
  CX.fillRect(x - 40, y - 30, 100, 26);
  CX.fillStyle = '#a97c45';
  CX.fillRect(x - 40, y - 30, 100, 5);
  // 노트북
  CX.fillStyle = '#2e3852';
  CX.fillRect(x - 12, y - 46, 30, 18);
  CX.fillStyle = Math.floor(performance.now() / 600) % 2 ? '#59f0a8' : '#3fd1ff';
  CX.fillRect(x - 9, y - 43, 24, 12);
}

/* ---------- 홍보 알바 (매장 앞 전단지) ---------- */
function drawPromoter(){
  const x = 178, y = 500;
  const wave = Math.sin(SIM.promoter.ph * 6) * 0.35;
  drawPerson({
    x, y, ph: SIM.promoter.ph, moving: false,
    look: { skin:'#f2c29b', hair:'#5a3d2a', hairStyle:3, shirt:'#ffa63c', pants:'#39445f' },
    isStaff: true,
  });
  // 흔드는 팻말
  CX.save();
  CX.translate(x + 15, y - 34);
  CX.rotate(wave);
  CX.fillStyle = '#6b4a2f'; CX.fillRect(-1.5, 0, 3, 22);
  CX.fillStyle = '#fff'; CX.fillRect(-15, -18, 30, 20);
  CX.strokeStyle = '#e05666'; CX.lineWidth = 2; CX.strokeRect(-15, -18, 30, 20);
  CX.fillStyle = '#e05666'; CX.font = '900 12px Pretendard, sans-serif';
  CX.textAlign = 'center'; CX.textBaseline = 'middle';
  CX.fillText('SALE', 0, -8);
  CX.restore();
  if (SIM.promoter.emote > 0){
    CX.font = '20px sans-serif'; CX.textAlign = 'center'; CX.textBaseline = 'middle';
    CX.fillText('📣', x - 16, y - 52 + Math.sin(performance.now()/160)*2);
  }
}

/* ---------- 메인 드로우 ---------- */
function draw(dt){
  const hour = S.time / 60;
  CX.save();
  if (SHAKE.m > 0.2){
    CX.translate(rand(-SHAKE.m, SHAKE.m), rand(-SHAKE.m, SHAKE.m));
    SHAKE.m *= Math.pow(0.0001, dt); // 빠른 감쇠
  } else SHAKE.m = 0;

  // 배경(캔버스 밖 하늘)
  CX.fillStyle = skyColor(hour);
  CX.fillRect(-20, -20, W + 40, 90 + 20);

  drawStructure(hour);
  drawFloor();

  // 벽면 진열대 (row A)
  const nShelf = maxShelves();
  for (let i = 0; i < nShelf; i++){
    if (SHELF_POS[i].row === 'A') drawShelfUnit(i);
  }

  // 깊이 정렬 엔티티: 아일랜드 진열대 / 계산대 / 손님 / 직원
  const ents = [];
  for (let i = 0; i < nShelf; i++){
    if (SHELF_POS[i].row !== 'A') ents.push({ y: SHELF_POS[i].baseY, fn: () => drawShelfUnit(i) });
  }
  for (let r = 0; r < regCount(); r++){
    ents.push({ y: REG_Y[r], fn: () => drawRegister(r) });
  }
  if (typeof SIM !== 'undefined'){
    for (const c of SIM.customers) ents.push({ y: c.y, fn: () => drawPerson(c) });
    if (SIM.stocker.active) ents.push({ y: SIM.stocker.y, fn: () => drawStocker(SIM.stocker) });
    if (S.staff.manager.n > 0) ents.push({ y: 692, fn: drawManagerDesk });
    if (S.staff.promoter && S.staff.promoter.n > 0) ents.push({ y: 500, fn: drawPromoter });
  }
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.fn();

  // 밤 어둡기 + 실내광
  const dk = darkness(hour);
  if (dk > 0){
    CX.fillStyle = `rgba(10,14,42,${dk * 0.22})`;
    CX.fillRect(0, 0, W, H);
  }

  // 파티클
  FX.update(dt);
  FX.draw();

  // 비네트
  const vg = CX.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.28)');
  CX.fillStyle = vg;
  CX.fillRect(0, 0, W, H);

  CX.restore();
}

/* ---------- 좌표 변환 / 히트 테스트 ---------- */
function canvasPos(e){
  const r = CV.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (W / r.width),
    y: (e.clientY - r.top) * (H / r.height),
  };
}
function pickShelf(x, y){
  const n = maxShelves();
  // 앞줄부터 (겹칠 때 앞의 것 우선)
  const idxs = [...Array(n).keys()].sort((a, b) => SHELF_POS[b].baseY - SHELF_POS[a].baseY);
  for (const i of idxs){
    const z = SHELF_ZONES[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return i;
  }
  return -1;
}
function pickRegister(x, y){
  for (let r = regCount() - 1; r >= 0; r--){
    const z = REG_ZONES[r];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return r;
  }
  return -1;
}
