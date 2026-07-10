'use strict';
/* ⚔️ 마을 전쟁 : Village War — 핵심 게임 로직 */

// ===== 상수 =====
const W = 960, H = 600;
const COLS = 4, ROWS = 3, PLOTN = COLS * ROWS;
const LANE_Y = 292;            // 전장 지면 기준선
const HQX = { p: 60, e: 900 }; // 성 위치
const HQ_HP = 1500;
const HQ_RADIUS = 30;
const START_MONEY = 300;
const BASE_POP = 10;
const BASE_INCOME = 2;         // 성 기본 수입 (완전 파산 방지)
const QUEUE_MAX = 6;
const SELL_RATE = 0.5;
const BOUNTY_RATE = 0.3;

const BUILDINGS = {
  house:    { name: '집',         icon: '🏠', cost: 150,  income: 1,  upkeep: 0, pop: 5,
              desc: '인구 상한 +5, 초당 +1' },
  farm:     { name: '농장',       icon: '🌾', cost: 100,  income: 3,  upkeep: 0,
              desc: '초당 +3' },
  market:   { name: '시장',       icon: '🏪', cost: 280,  income: 8,  upkeep: 0,
              desc: '초당 +8' },
  mine:     { name: '금광',       icon: '⛏️', cost: 650,  income: 18, upkeep: 0,
              desc: '초당 +18' },
  bank:     { name: '은행',       icon: '🏦', cost: 1500, income: 42, upkeep: 0,
              desc: '초당 +42' },
  barracks: { name: '병영',       icon: '⚔️', cost: 200,  income: 0,  upkeep: 1, military: true, trains: 'soldier',
              desc: '🪖 병사 생산 해금' },
  archery:  { name: '궁술훈련소', icon: '🎯', cost: 350,  income: 0,  upkeep: 2, military: true, trains: 'archer',
              desc: '🏹 궁수 생산 해금' },
  factory:  { name: '로봇공장',   icon: '🏭', cost: 900,  income: 0,  upkeep: 5, military: true, trains: 'robot',
              desc: '🤖 로봇 생산 해금' },
  tower:    { name: '방어탑',     icon: '🗼', cost: 320,  income: 0,  upkeep: 2, military: true,
              tower: { range: 250, dmg: 14, rate: 0.8 },
              desc: '사거리 내 적을 자동 공격' },
  lab:      { name: '연구소',     icon: '🔬', cost: 750,  income: 0,  upkeep: 3, military: true, buff: 0.2,
              desc: '새 유닛 공격/체력 +20% (중첩)' },
};

const UNITS = {
  soldier: { name: '병사', icon: '🪖', cost: 50,  pop: 1, hp: 100, dmg: 11, range: 26,
             rate: 0.9, speed: 46, time: 2,   need: 'barracks', key: '1' },
  archer:  { name: '궁수', icon: '🏹', cost: 85,  pop: 1, hp: 60,  dmg: 13, range: 150,
             rate: 1.1, speed: 42, time: 3,   need: 'archery',  key: '2', proj: true },
  robot:   { name: '로봇', icon: '🤖', cost: 320, pop: 3, hp: 520, dmg: 34, range: 30,
             rate: 1.4, speed: 28, time: 6.5, need: 'factory',  key: '3' },
};

// ===== 전역 상태 =====
let game = null;      // 진행 중인 게임
let MYSIM = 'p';      // 내 시뮬레이션 사이드 ('p' 호스트/AI전, 'e' 게스트)
let mirror = false;   // 게스트는 좌우 반전 렌더링
let uidc = 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ===== 게임 생성 =====
function newSide() {
  return {
    money: START_MONEY,
    plots: new Array(PLOTN).fill(null), // {b:'farm', cd:0}
    hq: HQ_HP,
    queue: [],                          // [{u:'soldier', t:남은시간, total}]
    disabled: false,
    stat: { kills: 0, trained: 0 },
  };
}

function newGame(mode, opts = {}) {
  uidc = 1;
  game = {
    mode,                 // 'ai' | 'host' | 'guest'
    over: null,           // {winner:'p'|'e'}
    time: 0,
    speed: 1,
    aiMul: opts.aiMul || 1,
    sides: { p: newSide(), e: newSide() },
    units: [],            // {id, side, type, x, y, hp, maxHp, cd, dmgMul, tx?}
    projs: [],            // {x, y, side, dmg, tid, thq}
    particles: [],
    floaters: [],
    bubbles: { p: null, e: null }, // {e:'😀', t:시간}
    shake: 0,
    snapT: 0,
  };
  MYSIM = mode === 'guest' ? 'e' : 'p';
  mirror = mode === 'guest';
}

function opSide(s) { return s === 'p' ? 'e' : 'p'; }

// ===== 파생값 =====
function incomeOf(sd) {
  const s = game.sides[sd];
  let inc = BASE_INCOME;
  for (const t of s.plots) if (t) inc += BUILDINGS[t.b].income;
  if (game.mode === 'ai' && sd === 'e') inc *= game.aiMul;
  return inc;
}
function upkeepOf(sd) {
  const s = game.sides[sd];
  let up = 0;
  for (const t of s.plots) if (t) up += BUILDINGS[t.b].upkeep;
  return up;
}
function popCap(sd) {
  const s = game.sides[sd];
  let cap = BASE_POP;
  for (const t of s.plots) if (t && BUILDINGS[t.b].pop) cap += BUILDINGS[t.b].pop;
  return cap;
}
function popUsed(sd) {
  let n = 0;
  for (const u of game.units) if (u.side === sd) n += UNITS[u.type].pop;
  for (const q of game.sides[sd].queue) n += UNITS[q.u].pop;
  return n;
}
function labMul(sd) {
  let n = 0;
  for (const t of game.sides[sd].plots) if (t && t.b === 'lab') n++;
  return 1 + 0.2 * n;
}
function hasBuilding(sd, b) {
  return game.sides[sd].plots.some(t => t && t.b === b);
}
function countBuilding(sd, b) {
  return game.sides[sd].plots.reduce((n, t) => n + (t && t.b === b ? 1 : 0), 0);
}

// ===== 부지 좌표 (시뮬레이션 좌표계: p는 왼쪽, e는 오른쪽) =====
function simPlotRect(sd, i) {
  const col = i % COLS, row = (i / COLS) | 0;
  const w = 104, h = 78, gx = 6, gy = 6;
  const y = 330 + row * (h + gy);
  const x = sd === 'p'
    ? 26 + col * (w + gx)
    : W - 26 - w - col * (w + gx);
  return { x, y, w, h };
}

// ===== 행동 (호스트/AI전에서만 직접 호출, 게스트는 명령 전송) =====
function tryBuild(sd, i, b) {
  const s = game.sides[sd], def = BUILDINGS[b];
  if (!def || i < 0 || i >= PLOTN || s.plots[i] || s.money < def.cost) return false;
  s.money -= def.cost;
  s.plots[i] = { b, cd: 0 };
  const r = simPlotRect(sd, i);
  puff(r.x + r.w / 2, r.y + r.h / 2, '#ffe9a3');
  if (sd === MYSIM) SND.play('build');
  return true;
}

function trySell(sd, i) {
  const s = game.sides[sd], t = s.plots[i];
  if (!t) return false;
  s.money += Math.floor(BUILDINGS[t.b].cost * SELL_RATE);
  s.plots[i] = null;
  const r = simPlotRect(sd, i);
  puff(r.x + r.w / 2, r.y + r.h / 2, '#c9c9c9');
  if (sd === MYSIM) SND.play('sell');
  return true;
}

function tryTrain(sd, u) {
  const s = game.sides[sd], def = UNITS[u];
  if (!def || !hasBuilding(sd, def.need)) return false;
  if (s.disabled || s.queue.length >= QUEUE_MAX || s.money < def.cost) return false;
  if (popUsed(sd) + def.pop > popCap(sd)) return false;
  s.money -= def.cost;
  s.queue.push({ u, t: def.time, total: def.time });
  if (sd === MYSIM) SND.play('train');
  return true;
}

function spawnUnit(sd, type) {
  const def = UNITS[type], mul = labMul(sd);
  const dir = sd === 'p' ? 1 : -1;
  game.units.push({
    id: uidc++, side: sd, type,
    x: HQX[sd] + dir * (34 + Math.random() * 10),
    y: LANE_Y - Math.random() * 26,
    hp: Math.round(def.hp * mul), maxHp: Math.round(def.hp * mul),
    dmg: Math.round(def.dmg * mul),
    cd: 0, blocked: false,
  });
  game.sides[sd].stat.trained++;
  puff(HQX[sd] + dir * 40, LANE_Y - 14, '#bfe3ff');
  if (sd === MYSIM) SND.play('spawn');
}

// ===== 시뮬레이션 =====
function simTick(dt) {
  game.time += dt;
  tickEconomy(dt);
  tickQueue(dt);
  tickUnits(dt);
  tickTowers(dt);
  tickProjs(dt);
  checkOver();
}

function tickEconomy(dt) {
  for (const sd of ['p', 'e']) {
    const s = game.sides[sd];
    const inc = incomeOf(sd), up = upkeepOf(sd);
    if (s.disabled) {
      s.money += inc * dt; // 시설 중지 상태: 유지비 안 나감, 수입만 누적
      if (s.money >= up * 2 + 50) {
        s.disabled = false;
        if (sd === MYSIM) floater(HQX[sd], LANE_Y - 90, '✅ 시설 재가동!', '#7dff9a');
      }
    } else {
      s.money += (inc - up) * dt;
      if (s.money <= 0 && inc < up) {
        s.money = 0;
        s.disabled = true;
        floater(HQX[sd], LANE_Y - 90, '⚡ 자금 부족!', '#ffd23e');
        if (sd === MYSIM) SND.play('powerdown');
      }
    }
  }
}

function tickQueue(dt) {
  for (const sd of ['p', 'e']) {
    const s = game.sides[sd];
    if (s.disabled || !s.queue.length) continue;
    const q = s.queue[0];
    q.t -= dt;
    if (q.t <= 0) {
      s.queue.shift();
      spawnUnit(sd, q.u);
    }
  }
}

function tickUnits(dt) {
  // 아군 겹침 방지: 앞 유닛과 26px 이내면 정지
  const ps = game.units.filter(u => u.side === 'p').sort((a, b) => b.x - a.x);
  let last = Infinity;
  for (const u of ps) { u.blocked = (last - u.x) < 26; last = u.x; }
  const es = game.units.filter(u => u.side === 'e').sort((a, b) => a.x - b.x);
  last = -Infinity;
  for (const u of es) { u.blocked = (u.x - last) < 26; last = u.x; }

  for (const u of game.units) {
    const def = UNITS[u.type];
    const dir = u.side === 'p' ? 1 : -1;
    const foe = opSide(u.side);
    u.cd = Math.max(0, u.cd - dt);

    // 가장 가까운 전방의 적
    let tgt = null, best = Infinity;
    for (const v of game.units) {
      if (v.side !== foe) continue;
      if ((v.x - u.x) * dir < -20) continue; // 등 뒤는 무시
      const d = Math.abs(v.x - u.x);
      if (d < best) { best = d; tgt = v; }
    }
    const hqDist = Math.abs(HQX[foe] - u.x) - HQ_RADIUS;

    if (tgt && best <= def.range) {
      if (u.cd <= 0) { u.cd = def.rate; attack(u, tgt, false); }
    } else if (hqDist <= def.range) {
      if (u.cd <= 0) { u.cd = def.rate; attack(u, null, true); }
    } else if (!u.blocked) {
      u.x += dir * def.speed * dt;
    }
  }

  // 사망 처리
  for (let i = game.units.length - 1; i >= 0; i--) {
    const u = game.units[i];
    if (u.hp > 0) continue;
    const killer = opSide(u.side);
    const bounty = Math.floor(UNITS[u.type].cost * BOUNTY_RATE);
    game.sides[killer].money += bounty;
    game.sides[killer].stat.kills++;
    boom(u.x, u.y - 10);
    if (killer === MYSIM) floater(u.x, u.y - 30, `+${bounty}💰`, '#ffd76a');
    SND.play('death');
    game.units.splice(i, 1);
  }
}

function attack(u, tgt, isHq) {
  const def = UNITS[u.type];
  const foe = opSide(u.side);
  if (def.proj) {
    game.projs.push({
      x: u.x, y: u.y - 14, side: u.side, dmg: u.dmg,
      tid: tgt ? tgt.id : 0, thq: isHq,
      tx: isHq ? HQX[foe] : tgt.x, ty: isHq ? LANE_Y - 24 : tgt.y - 10,
    });
    SND.play('shot');
  } else if (isHq) {
    damageHQ(foe, u.dmg);
    spark(HQX[foe] - (u.side === 'p' ? 1 : -1) * 24, LANE_Y - 30);
  } else {
    tgt.hp -= u.dmg;
    spark(tgt.x, tgt.y - 12);
    dmgText(tgt.x, tgt.y - 26, u.dmg);
    SND.play('hit');
  }
}

function tickTowers(dt) {
  for (const sd of ['p', 'e']) {
    const s = game.sides[sd];
    if (s.disabled) continue;
    const foe = opSide(sd);
    for (let i = 0; i < PLOTN; i++) {
      const t = s.plots[i];
      if (!t || t.b !== 'tower') continue;
      t.cd = Math.max(0, (t.cd || 0) - dt);
      if (t.cd > 0) continue;
      const r = simPlotRect(sd, i);
      const cx = r.x + r.w / 2, cy = r.y + 14;
      const tw = BUILDINGS.tower.tower;
      // 수평 사거리 내 가장 앞선 적
      let tgt = null, best = Infinity;
      for (const v of game.units) {
        if (v.side !== foe) continue;
        const d = Math.abs(v.x - cx);
        if (d <= tw.range && d < best) { best = d; tgt = v; }
      }
      if (tgt) {
        t.cd = tw.rate;
        game.projs.push({
          x: cx, y: cy, side: sd, dmg: tw.dmg,
          tid: tgt.id, thq: false, tx: tgt.x, ty: tgt.y - 10,
        });
        SND.play('shot');
      }
    }
  }
}

function tickProjs(dt) {
  const SPD = 340;
  for (let i = game.projs.length - 1; i >= 0; i--) {
    const p = game.projs[i];
    // 목표가 살아있으면 추적 좌표 갱신
    if (!p.thq && p.tid) {
      const t = game.units.find(u => u.id === p.tid);
      if (t) { p.tx = t.x; p.ty = t.y - 10; }
    }
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 10) {
      if (p.thq) {
        damageHQ(opSide(p.side), p.dmg);
      } else {
        const t = game.units.find(u => u.id === p.tid);
        if (t) {
          t.hp -= p.dmg;
          spark(t.x, t.y - 12);
          dmgText(t.x, t.y - 26, p.dmg);
          SND.play('hit');
        }
      }
      game.projs.splice(i, 1);
      continue;
    }
    p.x += dx / d * SPD * dt;
    p.y += dy / d * SPD * dt;
  }
}

function damageHQ(sd, dmg) {
  const s = game.sides[sd];
  s.hq = Math.max(0, s.hq - dmg);
  game.shake = Math.min(10, game.shake + 2.5);
  SND.play('hqhit');
}

function checkOver() {
  if (game.over) return;
  let winner = null;
  if (game.sides.p.hq <= 0) winner = 'e';
  else if (game.sides.e.hq <= 0) winner = 'p';
  if (winner) gameOver(winner);
}

function gameOver(winner) {
  if (game.over) return;
  game.over = { winner };
  boom(HQX[opSide(winner)], LANE_Y - 40);
  boom(HQX[opSide(winner)], LANE_Y - 60);
  SND.play(winner === MYSIM ? 'win' : 'lose');
  if (game.mode === 'host') NET.send({ t: 'over', winner, stats: collectStats(), time: game.time });
  showGameOver(winner, collectStats(), game.time);
}

function collectStats() {
  return {
    p: { ...game.sides.p.stat },
    e: { ...game.sides.e.stat },
  };
}

// ===== 이펙트 =====
function puff(x, y, color) {
  for (let i = 0; i < 8; i++) {
    game.particles.push({
      x, y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.7) * 90,
      life: 0.5 + Math.random() * 0.3, max: 0.8, r: 3 + Math.random() * 3, color,
    });
  }
}
function spark(x, y) {
  for (let i = 0; i < 4; i++) {
    game.particles.push({
      x, y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140,
      life: 0.25, max: 0.25, r: 2, color: '#fff1a8',
    });
  }
}
function boom(x, y) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 140;
    game.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      life: 0.6 + Math.random() * 0.4, max: 1, r: 2 + Math.random() * 4,
      color: ['#ff9a3e', '#ffd23e', '#ff5d5d', '#ccc'][i % 4],
    });
  }
}
function floater(x, y, text, color, life = 1.4, rise = 26) {
  game.floaters.push({ x, y, text, color, life, rise });
}
function dmgText(x, y, n) {
  if (game.floaters.length > 24) return;
  game.floaters.push({ x, y, text: String(n), color: '#ffb3b3', life: 0.7, small: true });
}

function tickCosmetics(dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    if (p.life <= 0) { game.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt;
  }
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    const f = game.floaters[i];
    f.life -= dt; f.y -= (f.rise === undefined ? 26 : f.rise) * dt;
    if (f.life <= 0) game.floaters.splice(i, 1);
  }
  for (const sd of ['p', 'e']) {
    const b = game.bubbles[sd];
    if (b) { b.t -= dt; if (b.t <= 0) game.bubbles[sd] = null; }
  }
  game.shake = Math.max(0, game.shake - dt * 14);
}

function showEmote(sd, e) {
  game.bubbles[sd] = { e, t: 2.5 };
  SND.play('emote');
}

// ===== 렌더링 =====
// 게스트는 좌우 반전(자기 진영이 항상 왼쪽)
function PX(x) { return mirror ? W - x : x; }
function RX(x, w) { return mirror ? W - x - w : x; }

let hoverPlot = -1; // 내 진영 부지 인덱스
let cloudT = 0;

function render(dt) {
  cloudT += dt;
  ctx.save();
  if (game && game.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }

  // 하늘
  const sky = ctx.createLinearGradient(0, 0, 0, 310);
  sky.addColorStop(0, '#6db3e8');
  sky.addColorStop(1, '#bfe3f7');
  ctx.fillStyle = sky;
  ctx.fillRect(-12, -12, W + 24, 322);

  // 해 & 구름
  ctx.font = '38px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('☀️', W / 2, 46);
  ctx.globalAlpha = 0.9;
  ctx.font = '30px serif';
  ctx.fillText('☁️', ((cloudT * 12) % (W + 120)) - 60, 70);
  ctx.fillText('☁️', ((cloudT * 8 + 400) % (W + 120)) - 60, 110);
  ctx.globalAlpha = 1;

  // 언덕
  ctx.fillStyle = '#9fd08a';
  ctx.beginPath();
  ctx.ellipse(W * 0.25, 320, 320, 90, 0, Math.PI, 0);
  ctx.ellipse(W * 0.78, 325, 300, 70, 0, Math.PI, 0);
  ctx.fill();

  // 전장 지면
  ctx.fillStyle = '#8bc474';
  ctx.fillRect(-12, 250, W + 24, 62);
  ctx.fillStyle = '#c9a26a';
  ctx.fillRect(-12, LANE_Y + 6, W + 24, 14);

  // 마을 잔디
  ctx.fillStyle = '#79b465';
  ctx.fillRect(-12, 312, W + 24, H - 312 + 12);

  if (!game) { ctx.restore(); return; }

  drawPlots('p');
  drawPlots('e');
  drawHQ('p');
  drawHQ('e');
  drawUnits();
  drawProjs();
  drawParticles();
  drawFloaters();
  drawBubbles();

  ctx.restore();
}

function drawPlots(sd) {
  const s = game.sides[sd];
  const isMine = sd === MYSIM;
  for (let i = 0; i < PLOTN; i++) {
    const r = simPlotRect(sd, i);
    const x = RX(r.x, r.w), y = r.y;
    const t = s.plots[i];
    const hov = isMine && hoverPlot === i;

    // 타일
    ctx.fillStyle = t ? 'rgba(90, 62, 40, 0.35)' : 'rgba(255,255,255,0.10)';
    roundRect(x, y, r.w, r.h, 10);
    ctx.fill();
    if (hov) {
      ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5;
    } else {
      ctx.strokeStyle = isMine ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1.5;
      if (!t) ctx.setLineDash([5, 4]);
    }
    roundRect(x, y, r.w, r.h, 10);
    ctx.stroke();
    ctx.setLineDash([]);

    if (t) {
      const def = BUILDINGS[t.b];
      ctx.font = '34px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000'; // 컬러 이모지는 fillStyle의 알파를 물려받으므로 불투명으로
      ctx.fillText(def.icon, x + r.w / 2, y + r.h / 2 - 8);
      ctx.font = 'bold 11px sans-serif';
      if (def.income > 0) {
        ctx.fillStyle = '#1c5c2b';
        ctx.fillText(`+${def.income}/초`, x + r.w / 2, y + r.h - 12);
      } else if (def.upkeep > 0) {
        ctx.fillStyle = '#8c2020';
        ctx.fillText(`-${def.upkeep}/초`, x + r.w / 2, y + r.h - 12);
      }
      // 자금 부족으로 정지된 군사시설
      if (s.disabled && def.military) {
        ctx.globalAlpha = 0.85;
        ctx.font = '20px serif';
        ctx.fillText('⚡', x + r.w - 16, y + 16);
        ctx.globalAlpha = 1;
      }
      // 방어탑 사거리 표시 (호버 시)
      if (hov && t.b === 'tower') {
        const cx = r.x + r.w / 2, rg = BUILDINGS.tower.tower.range;
        const bx = RX(cx - rg, rg * 2);
        ctx.fillStyle = 'rgba(255, 226, 122, 0.18)';
        ctx.fillRect(bx, 250, rg * 2, 56);
        ctx.strokeStyle = 'rgba(255, 226, 122, 0.6)';
        ctx.strokeRect(bx, 250, rg * 2, 56);
      }
    } else if (hov) {
      ctx.font = 'bold 26px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('+', x + r.w / 2, y + r.h / 2);
    }
  }
}

function drawHQ(sd) {
  const s = game.sides[sd];
  const x = PX(HQX[sd]);
  ctx.font = '56px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#000';
  ctx.fillText('🏰', x, LANE_Y + 8);

  // 이름표
  const isMine = sd === MYSIM;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = isMine ? '#2563d8' : '#d32626';
  ctx.fillText(isMine ? '우리 성' : '적의 성', x, LANE_Y - 78);

  // HP 바
  const bw = 92, bh = 10, bx = x - bw / 2, by = LANE_Y - 72;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(bx, by, bw, bh, 5); ctx.fill();
  const ratio = Math.max(0, s.hq / HQ_HP);
  ctx.fillStyle = ratio > 0.5 ? '#4ddb6a' : ratio > 0.25 ? '#ffd23e' : '#ff5d5d';
  if (ratio > 0) { roundRect(bx + 1, by + 1, (bw - 2) * ratio, bh - 2, 4); ctx.fill(); }
  ctx.font = 'bold 10px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${Math.ceil(s.hq)}`, x, by + bh + 11);
}

function drawUnits() {
  for (const u of game.units) {
    const def = UNITS[u.type];
    const x = PX(u.x);
    ctx.font = `${u.type === 'robot' ? 34 : 26}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#000';
    ctx.fillText(def.icon, x, u.y);
    // HP 바
    const ratio = Math.max(0, u.hp / u.maxHp);
    if (ratio < 1) {
      const bw = 26, bh = 4;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - bw / 2, u.y - (u.type === 'robot' ? 42 : 34), bw, bh);
      ctx.fillStyle = u.side === MYSIM ? '#4ddb6a' : '#ff5d5d';
      ctx.fillRect(x - bw / 2, u.y - (u.type === 'robot' ? 42 : 34), bw * ratio, bh);
    }
    // 진영 표시 점
    ctx.fillStyle = u.side === MYSIM ? '#2563d8' : '#d32626';
    ctx.beginPath();
    ctx.arc(x, u.y + 5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProjs() {
  for (const p of game.projs) {
    const x = PX(p.x);
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 122, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, p.y);
    const dx = (p.tx - p.x), dy = (p.ty - p.y), d = Math.hypot(dx, dy) || 1;
    ctx.lineTo(x - PXd(dx / d) * 10, p.y - dy / d * 10);
    ctx.stroke();
  }
}
function PXd(dx) { return mirror ? -dx : dx; } // 방향 벡터 반전

function drawParticles() {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(PX(p.x), p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters() {
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.font = f.small ? 'bold 12px sans-serif' : 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(f.text, PX(f.x) + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, PX(f.x), f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBubbles() {
  for (const sd of ['p', 'e']) {
    const b = game.bubbles[sd];
    if (!b) continue;
    const x = PX(HQX[sd]), y = LANE_Y - 118;
    ctx.globalAlpha = Math.min(1, b.t * 2);
    ctx.fillStyle = '#fff';
    roundRect(x - 24, y - 22, 48, 40, 12); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 17); ctx.lineTo(x + 6, y + 17); ctx.lineTo(x, y + 27);
    ctx.fill();
    ctx.font = '24px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.e, x, y - 1);
    ctx.globalAlpha = 1;
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ===== 입력 =====
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  const cx = (ev.clientX - r.left) * (W / r.width);
  const cy = (ev.clientY - r.top) * (H / r.height);
  return { x: mirror ? W - cx : cx, y: cy }; // 시뮬레이션 좌표로 변환
}

function plotAt(x, y) {
  for (let i = 0; i < PLOTN; i++) {
    const r = simPlotRect(MYSIM, i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

canvas.addEventListener('mousemove', ev => {
  if (!game || game.over) { hoverPlot = -1; return; }
  const p = canvasPos(ev);
  hoverPlot = plotAt(p.x, p.y);
  canvas.style.cursor = hoverPlot >= 0 ? 'pointer' : 'default';
});
canvas.addEventListener('mouseleave', () => { hoverPlot = -1; });

canvas.addEventListener('click', ev => {
  if (!game || game.over) return;
  SND.init();
  const p = canvasPos(ev);
  const i = plotAt(p.x, p.y);
  if (i >= 0) openBuildMenu(i);
});

document.addEventListener('keydown', ev => {
  if (!game || game.over) return;
  if (ev.key === '1') actTrain('soldier');
  if (ev.key === '2') actTrain('archer');
  if (ev.key === '3') actTrain('robot');
  if (ev.key === 'Escape') closeBuildMenu();
});

// ===== 행동 래퍼 (게스트는 호스트로 명령 전송) =====
function actBuild(i, b) {
  if (game.mode === 'guest') { NET.send({ t: 'cmd', a: 'build', i, b }); SND.play('build'); }
  else tryBuild(MYSIM, i, b);
}
function actSell(i) {
  if (game.mode === 'guest') { NET.send({ t: 'cmd', a: 'sell', i }); SND.play('sell'); }
  else trySell(MYSIM, i);
}
function actTrain(u) {
  if (game.mode === 'guest') {
    // 화면 표시용 간단 체크 후 전송 (최종 판정은 호스트)
    const s = game.sides[MYSIM], def = UNITS[u];
    if (!def || !hasBuilding(MYSIM, def.need) || s.disabled || s.money < def.cost) return;
    NET.send({ t: 'cmd', a: 'train', u });
    SND.play('train');
  } else {
    tryTrain(MYSIM, u);
  }
}

// ===== 건설 메뉴 UI =====
const $ = id => document.getElementById(id);
let buildTarget = -1;

function openBuildMenu(i) {
  buildTarget = i;
  const s = game.sides[MYSIM];
  const t = s.plots[i];
  const cards = $('buildCards'), sellBox = $('sellBox');

  if (t) {
    // 건물 정보 + 판매
    const def = BUILDINGS[t.b];
    $('buildTitle').textContent = `${def.icon} ${def.name}`;
    cards.innerHTML = '';
    cards.classList.add('hidden');
    sellBox.classList.remove('hidden');
    const lines = [def.desc];
    if (def.upkeep > 0) lines.push(`유지비 <span style="color:#ff9a9a">-${def.upkeep}/초</span>`);
    $('sellInfo').innerHTML = lines.join('<br>');
    $('btnSell').textContent = `판매 (+${Math.floor(def.cost * SELL_RATE)}💰)`;
  } else {
    $('buildTitle').textContent = '🏗️ 건설';
    sellBox.classList.add('hidden');
    cards.classList.remove('hidden');
    cards.innerHTML = '';
    for (const [key, def] of Object.entries(BUILDINGS)) {
      const afford = s.money >= def.cost;
      const el = document.createElement('div');
      el.className = 'bcard' + (afford ? '' : ' off');
      el.innerHTML =
        `<div class="ic">${def.icon}</div>` +
        `<div class="nm">${def.name}</div>` +
        `<div class="cost">💰 ${def.cost}</div>` +
        `<div class="desc">${def.desc}` +
        (def.upkeep > 0 ? `<br><span class="upk">유지비 -${def.upkeep}/초</span>` : '') +
        `</div>`;
      if (afford) {
        el.addEventListener('click', () => { actBuild(buildTarget, key); closeBuildMenu(); });
      }
      cards.appendChild(el);
    }
  }
  $('buildMenu').classList.remove('hidden');
}

function closeBuildMenu() { $('buildMenu').classList.add('hidden'); buildTarget = -1; }

// ===== HUD =====
let unitBtnEls = {};

function buildUnitBar() {
  const bar = $('unitBtns');
  bar.innerHTML = '';
  unitBtnEls = {};
  for (const [key, def] of Object.entries(UNITS)) {
    const b = document.createElement('button');
    b.className = 'unitbtn';
    b.innerHTML =
      `<span class="ic">${def.icon}</span>` +
      `<span>${def.name}</span>` +
      `<span class="cost">💰${def.cost} · 👥${def.pop}</span>` +
      `<span class="key">[${def.key}] ${def.time}초</span>`;
    b.addEventListener('click', () => { SND.init(); actTrain(key); });
    bar.appendChild(b);
    unitBtnEls[key] = b;
  }
}

function updateHUD() {
  if (!game) return;
  const s = game.sides[MYSIM];
  const inc = incomeOf(MYSIM), up = upkeepOf(MYSIM);
  let net = inc - up;
  // 게스트는 스냅샷의 순수입 사용
  if (game.mode === 'guest' && game.netView) net = game.netView;
  $('hudMoney').textContent = `💰 ${Math.floor(s.money).toLocaleString()}`;
  const incEl = $('hudIncome');
  incEl.textContent = `(${net >= 0 ? '+' : ''}${Math.round(net * 10) / 10}/초)`;
  incEl.classList.toggle('neg', net < 0);
  $('hudPop').textContent = `👥 ${popUsed(MYSIM)}/${popCap(MYSIM)}`;
  $('hudWarn').classList.toggle('hidden', !s.disabled);

  // 유닛 버튼 상태
  for (const [key, def] of Object.entries(UNITS)) {
    const el = unitBtnEls[key];
    if (!el) continue;
    const ok = hasBuilding(MYSIM, def.need) && !s.disabled &&
      s.money >= def.cost && s.queue.length < QUEUE_MAX &&
      popUsed(MYSIM) + def.pop <= popCap(MYSIM);
    el.disabled = !ok || !!game.over;
    el.title = !hasBuilding(MYSIM, def.need)
      ? `${BUILDINGS[def.need].icon} ${BUILDINGS[def.need].name}이(가) 필요합니다`
      : s.disabled ? '자금 부족 — 시설 가동 중지' : '';
  }

  // 생산 대기열
  const qb = $('queueBar');
  qb.innerHTML = '';
  for (const q of s.queue) {
    const el = document.createElement('div');
    el.className = 'qitem';
    const pct = Math.max(0, Math.min(100, (1 - q.t / q.total) * 100));
    el.innerHTML = `${UNITS[q.u].icon}<div class="prog" style="width:${pct}%"></div>`;
    qb.appendChild(el);
  }
}

// ===== 게임 종료 UI =====
function showGameOver(winner, stats, time) {
  const win = winner === MYSIM;
  $('overTitle').textContent = win ? '🏆 승리!' : '💀 패배...';
  const my = stats[MYSIM], op = stats[opSide(MYSIM)];
  const m = Math.floor(time / 60), sec = Math.floor(time % 60);
  $('overStats').innerHTML =
    `⏱️ 게임 시간: <b>${m}분 ${sec}초</b><br>` +
    `⚔️ 처치: <b>${my.kills}</b> vs ${op.kills}<br>` +
    `🪖 생산한 유닛: <b>${my.trained}</b> vs ${op.trained}`;
  const note = $('overNote');
  if (game.mode === 'guest') {
    $('btnAgain').classList.add('hidden');
    note.textContent = '호스트가 「한판 더」를 누르면 다시 시작됩니다.';
    note.classList.remove('hidden');
  } else {
    $('btnAgain').classList.remove('hidden');
    note.classList.add('hidden');
  }
  $('gameover').classList.remove('hidden');
}

// ===== 게임 시작/종료 흐름 =====
let lastDiff = 'normal';

function startAI(diff) {
  lastDiff = diff;
  const cfg = AI.CONFIG[diff];
  newGame('ai', { aiMul: cfg.mul });
  AI.reset(diff);
  enterGame();
}

function enterGame() {
  $('menu').classList.add('hidden');
  $('lobby').classList.add('hidden');
  $('gameover').classList.add('hidden');
  closeBuildMenu();
  buildUnitBar();
  $('btnSpeed').classList.toggle('hidden', game.mode !== 'ai');
  $('btnSpeed').textContent = '⏩ 1x';
  game.speed = 1;
  // 시작 안내 (게스트는 좌우 반전되므로 시뮬레이션 좌표 기준으로 계산)
  const gx = MYSIM === 'p' ? 240 : W - 240;
  const hx = MYSIM === 'p' ? HQX.e - 110 : HQX.p + 110;
  floater(gx, 400, '🖱️ 빈 땅을 클릭해 건물을 지으세요!', '#ffffff', 5, 4);
  floater(hx, LANE_Y - 100, '🎯 이 성을 부수면 승리! →', '#ffe27a', 5, 4);
}

function toMenu() {
  if (NET.role) NET.leave();
  game = null;
  $('gameover').classList.add('hidden');
  $('lobby').classList.add('hidden');
  closeBuildMenu();
  $('menu').classList.remove('hidden');
}

// ===== 사운드 =====
const SND = {
  ctx: null,
  on: localStorage.getItem('vw_snd') !== '0',
  init() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { /* 사운드 미지원 */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type = 'square', vol = 0.05, slide = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  },
  play(name) {
    switch (name) {
      case 'build': this.tone(440, 0.12, 'square', 0.05, 220); break;
      case 'sell': this.tone(380, 0.15, 'square', 0.04, -180); break;
      case 'train': this.tone(660, 0.08, 'triangle', 0.05); break;
      case 'spawn': this.tone(520, 0.1, 'triangle', 0.05, 140); break;
      case 'shot': this.tone(880, 0.05, 'triangle', 0.025, 200); break;
      case 'hit': this.tone(210, 0.05, 'square', 0.03); break;
      case 'death': this.tone(160, 0.25, 'sawtooth', 0.04, -100); break;
      case 'hqhit': this.tone(95, 0.2, 'sawtooth', 0.06, -40); break;
      case 'powerdown': this.tone(300, 0.4, 'sawtooth', 0.05, -220); break;
      case 'emote': this.tone(700, 0.07, 'sine', 0.05, 150); break;
      case 'win':
        this.tone(523, 0.14, 'square', 0.05);
        setTimeout(() => this.tone(659, 0.14, 'square', 0.05), 140);
        setTimeout(() => this.tone(784, 0.3, 'square', 0.06), 280);
        break;
      case 'lose':
        this.tone(330, 0.2, 'sawtooth', 0.05);
        setTimeout(() => this.tone(262, 0.2, 'sawtooth', 0.05), 200);
        setTimeout(() => this.tone(196, 0.4, 'sawtooth', 0.05), 400);
        break;
    }
  },
};

// ===== 메인 루프 =====
let lastT = 0;

function frame(t) {
  const raw = Math.min(0.05, (t - lastT) / 1000 || 0);
  lastT = t;

  if (game) {
    const dt = raw * (game.mode === 'ai' ? game.speed : 1);
    if (!game.over) {
      if (game.mode === 'guest') {
        NET.lerp(raw);
      } else {
        simTick(dt);
        if (game.mode === 'ai' && !game.over) AI.tick(dt);
        if (game.mode === 'host') NET.hostTick(raw);
      }
    }
    tickCosmetics(raw);
    updateHUD();
  }
  render(raw);
  requestAnimationFrame(frame);
}

// ===== 초기화 =====
function boot() {
  // 메뉴 배선
  document.querySelectorAll('#menu [data-diff]').forEach(b => {
    b.addEventListener('click', () => { SND.init(); startAI(b.dataset.diff); });
  });
  $('btnHelp').addEventListener('click', () => $('help').classList.remove('hidden'));
  $('btnHelp2').addEventListener('click', () => $('help').classList.remove('hidden'));
  $('btnHelpClose').addEventListener('click', () => $('help').classList.add('hidden'));
  $('btnBuildClose').addEventListener('click', closeBuildMenu);
  $('btnSell').addEventListener('click', () => {
    if (buildTarget >= 0) actSell(buildTarget);
    closeBuildMenu();
  });

  $('btnSurrender').addEventListener('click', () => {
    if (!game || game.over) { toMenu(); return; }
    if (!confirm('정말 항복하시겠어요?')) return;
    if (game.mode === 'guest') NET.send({ t: 'cmd', a: 'surrender' });
    else gameOver(opSide(MYSIM));
  });

  $('btnAgain').addEventListener('click', () => {
    SND.init();
    if (!game) return;
    if (game.mode === 'ai') startAI(lastDiff);
    else if (game.mode === 'host') NET.restart();
  });
  $('btnToMenu').addEventListener('click', toMenu);

  $('btnSpeed').addEventListener('click', () => {
    if (!game || game.mode !== 'ai') return;
    game.speed = game.speed === 1 ? 2 : 1;
    $('btnSpeed').textContent = `⏩ ${game.speed}x`;
  });

  const sndBtn = $('btnSound');
  sndBtn.textContent = SND.on ? '🔊' : '🔇';
  sndBtn.addEventListener('click', () => {
    SND.on = !SND.on;
    localStorage.setItem('vw_snd', SND.on ? '1' : '0');
    sndBtn.textContent = SND.on ? '🔊' : '🔇';
    SND.init();
  });

  // 감정표현
  document.querySelectorAll('.emote').forEach(b => {
    b.addEventListener('click', () => {
      if (!game) return;
      SND.init();
      const e = b.dataset.e;
      showEmote(MYSIM, e);
      if (game.mode === 'host' || game.mode === 'guest') NET.send({ t: 'emote', e });
    });
  });

  // 멀티플레이 로비
  $('btnHost').addEventListener('click', () => { SND.init(); NET.host(); });
  $('btnJoin').addEventListener('click', () => {
    SND.init();
    $('menu').classList.add('hidden');
    $('lobby').classList.remove('hidden');
    $('lobbyHost').classList.add('hidden');
    $('lobbyJoin').classList.remove('hidden');
    $('joinStatus').textContent = '';
    $('joinInput').value = '';
    $('joinInput').focus();
  });
  $('btnJoinGo').addEventListener('click', () => NET.join($('joinInput').value.trim().toUpperCase()));
  $('joinInput').addEventListener('keydown', ev => {
    if (ev.key === 'Enter') NET.join($('joinInput').value.trim().toUpperCase());
  });
  $('btnLobbyBack').addEventListener('click', () => {
    NET.leave();
    $('lobby').classList.add('hidden');
    $('menu').classList.remove('hidden');
  });

  buildUnitBar();
  requestAnimationFrame(frame);
}
