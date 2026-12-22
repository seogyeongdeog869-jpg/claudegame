'use strict';
/* =========================================================
   game: 플레이어 / 성장 / 직업 / 무기 / 좀비 / 기지 건설 / 루팅 / 저장
   권한 모델: solo·host = 월드 시뮬레이션 권한, guest = 자기 캐릭터만 시뮬레이션하고 나머지는 요청
   ========================================================= */
const DAY_LEN = 360;
const SPAWN_PX = {x: 1 * TS + 8, y: 12 * TS + 8};

// ---------- 정의 ----------
const W = [
  {name:'야구배트', melee:1, rate:0.42, dmg:30, range:22},
  {name:'마체테', melee:1, rate:0.34, dmg:44, range:24},
  {name:'권총', rate:0.26, dmg:22, mag:12, reload:1.1, spread:0.045, ammo:'bullet', pellets:1, noise:230, shake:2, kb:70, speed:440},
  {name:'산탄총', rate:0.85, dmg:14, mag:6, reload:1.7, spread:0.26, ammo:'shell', pellets:7, noise:300, shake:5, kb:120, speed:390},
  {name:'기관단총', rate:0.075, dmg:15, mag:32, reload:1.6, spread:0.1, ammo:'bullet', pellets:1, noise:240, shake:1.5, kb:40, speed:460},
  {name:'돌격소총', rate:0.11, dmg:30, mag:30, reload:1.9, spread:0.05, ammo:'rifle', pellets:1, noise:280, shake:2.5, kb:60, speed:560},
  {name:'화염방사기', flame:1, rate:0.05, dmg:6, mag:60, reload:2.4, spread:0.2, ammo:'fuel', noise:160, shake:0.6},
];
const NW = W.length;
const ZDEF = {
  walker:  {hp:60,  spd:30, r:5,   dmg:9,  scale:1,    xp:10},
  runner:  {hp:40,  spd:64, r:4.5, dmg:6,  scale:0.9,  xp:12},
  tank:    {hp:300, spd:22, r:7,   dmg:22, scale:1.5,  xp:45},
  bloater: {hp:70,  spd:24, r:6,   dmg:0,  scale:1.2,  xp:18},
  soldier: {hp:140, spd:34, r:5,   dmg:14, scale:1.05, xp:25},
};
const ZTYPES = Object.keys(ZDEF);
const JOBS = {
  soldier:  {name:'군인', desc:'총기 피해 +20%. 권총 탄약 60발과 방검복으로 시작', start:{bullet:60}, armor:1, mods:{gun:0.2}},
  medic:    {name:'의사', desc:'치료량 +60%, 최대 체력 +20. 구급상자 2개·붕대 3개로 시작', start:{medkit:2, bandage:3}, mods:{heal:0.6, hp:20}},
  engineer: {name:'기술자', desc:'건축 비용 -30%, 구조물 체력 +30%. 포탑을 레벨 제한 없이 건설', start:{scrap:12, parts:4, wood:10}, mods:{buildCost:0.3, structHp:0.3, turretAny:1}},
  survivor: {name:'생존전문가', desc:'근접 피해 +30%, 허기·갈증 소모 -30%. 마체테로 시작', start:{food:3, water:3}, wpn:1, mods:{melee:0.3, drain:0.3}},
  scout:    {name:'정찰병', desc:'이동속도 +15%, 수색 속도 2배, 추가 전리품 +20%', start:{food:2, seed:2}, mods:{speed:0.15, search:1, loot:0.2}},
};
const SKILLS = [
  ['hp', '체력단련', '최대 체력 +15'],
  ['stam', '지구력', '최대 기력 +20, 이동속도 +3%'],
  ['gun', '사격술', '총기 피해 +10%, 재장전 -8%'],
  ['melee', '근접전', '근접 피해 +15%, 공격속도 +5%'],
  ['scav', '수색', '수색 속도 +25%, 추가 전리품 +10%'],
  ['surv', '생존', '허기·갈증 소모 -10%, 자연 회복 +'],
  ['build', '건축', '구조물 체력 +20%, 포탑 피해 +15%'],
];
const ST = {
  wood:    {n:'나무 벽', tile:S_WOOD, hp:220, cost:{wood:4}, lv:1},
  door:    {n:'나무 문', tile:S_DOOR, hp:200, cost:{wood:5}, lv:1, d:'사람만 통과'},
  stone:   {n:'돌 벽', tile:S_STONE, hp:520, cost:{stone:5}, lv:2},
  metal:   {n:'강철 벽', tile:S_METAL, hp:1000, cost:{scrap:6, parts:1}, lv:4},
  bench:   {n:'제작대', tile:S_OBJ, hp:300, cost:{wood:8, scrap:4}, lv:1, d:'무기·탄약·방어구 제작, 강화'},
  chest:   {n:'보관함', tile:S_OBJ, hp:250, cost:{wood:6}, lv:1, d:'아이템 보관'},
  bed:     {n:'침대', tile:S_FLAT, hp:150, cost:{wood:5, cloth:4}, lv:1, d:'부활 지점, 밤에 잠자기'},
  fire:    {n:'모닥불', tile:S_FLAT, hp:100, cost:{wood:4, stone:2}, lv:1, d:'빛 + 체력 회복'},
  farm:    {n:'텃밭', tile:S_FLAT, hp:80, cost:{wood:3, seed:1}, lv:2, d:'통조림 대신 작물 재배'},
  rain:    {n:'빗물 수집기', tile:S_OBJ, hp:150, cost:{wood:4, scrap:3}, lv:2, d:'물 생산'},
  spike:   {n:'가시 함정', tile:S_FLAT, hp:150, cost:{wood:3, scrap:2}, lv:3, d:'밟은 좀비에게 피해'},
  lamp:    {n:'조명등', tile:S_OBJ, hp:120, cost:{scrap:4, parts:2}, lv:3, d:'밤에 넓게 밝힘'},
  ammo:    {n:'탄약 제조기', tile:S_OBJ, hp:280, cost:{scrap:10, parts:3}, lv:6, d:'고철을 넣으면 탄약 자동 생산 [E]'},
  turret:  {n:'기관총 포탑', tile:S_OBJ, hp:350, cost:{scrap:12, parts:4}, lv:5, d:'권총탄 장전 [E]', tur:1},
  fturret: {n:'화염 포탑', tile:S_OBJ, hp:400, cost:{scrap:16, parts:6}, lv:8, d:'연료 장전 [E]', tur:1},
};
const BUILD_ORDER = ['wood', 'door', 'stone', 'metal', 'bench', 'chest', 'bed', 'fire', 'farm', 'rain', 'spike', 'lamp', 'ammo', 'turret', 'fturret'];
const RECIPES = [
  {n:'붕대', cost:{cloth:2}, give:{bandage:1}},
  {n:'권총탄 ×10', cost:{scrap:3}, give:{bullet:10}},
  {n:'구급상자', cost:{cloth:3, parts:1}, give:{medkit:1}, bench:1},
  {n:'산탄 ×6', cost:{scrap:3, cloth:1}, give:{shell:6}, bench:1},
  {n:'소총탄 ×15', cost:{scrap:4, parts:1}, give:{rifle:15}, bench:1, lv:3},
  {n:'연료 ×30', cost:{scrap:3, wood:3}, give:{fuel:30}, bench:1, lv:4},
  {n:'부품 ×1 (고철 분해)', cost:{scrap:5}, give:{parts:1}, bench:1},
  {n:'부품 ×5 (고철 분해)', cost:{scrap:22}, give:{parts:5}, bench:1},
  {n:'마체테', cost:{scrap:6, wood:2}, weapon:1, bench:1, lv:2},
  {n:'산탄총', cost:{wood:6, scrap:12, parts:3}, weapon:3, bench:1, lv:3},
  {n:'기관단총', cost:{scrap:16, parts:6}, weapon:4, bench:1, lv:5},
  {n:'돌격소총', cost:{scrap:20, parts:8}, weapon:5, bench:1, lv:6},
  {n:'화염방사기', cost:{scrap:26, parts:12, fuel:10}, weapon:6, bench:1, lv:8},
  {n:'가죽 조끼 (피해 -12%)', cost:{cloth:6}, armor:1, bench:1},
  {n:'방검복 (피해 -25%)', cost:{cloth:4, scrap:10}, armor:2, bench:1, lv:4},
  {n:'방탄복 (피해 -40%)', cost:{cloth:6, scrap:14, parts:5}, armor:3, bench:1, lv:7},
];
const ARMOR = [0, 0.12, 0.25, 0.4], ARMOR_NAME = ['없음', '가죽 조끼', '방검복', '방탄복'];
const INV_KEYS = ['food', 'water', 'bandage', 'medkit', 'bullet', 'shell', 'rifle', 'fuel', 'wood', 'stone', 'scrap', 'cloth', 'parts', 'seed'];
const INAME = {food:'통조림', water:'물병', medkit:'구급상자', bandage:'붕대', bullet:'권총탄', shell:'산탄', rifle:'소총탄', fuel:'연료', wood:'나무', stone:'돌',
  scrap:'고철', cloth:'천', parts:'부품', seed:'씨앗', bag:'유품 가방', armor1:'가죽 조끼', armor2:'방검복', armor3:'방탄복',
  w0:'야구배트', w1:'마체테', w2:'권총', w3:'산탄총', w4:'기관단총', w5:'돌격소총', w6:'화염방사기'};
const costTxt = c => Object.entries(c).map(([k, v]) => INAME[k] + ' ' + v).join(', ');

// ---------- 플레이어 ----------
function newPlayer(id, name, job, jacket){
  const J = JOBS[job] || JOBS.survivor;
  const p = {id, name, job, jacket: jacket || 0, x: SPAWN_PX.x, y: SPAWN_PX.y, r: 5, ang: 0, hp: 100, hunger: 100, thirst: 100, stam: 100, weapon: 2,
    wh: [true, false, true, false, false, false, false], wm: [0, 0, 12, 0, 0, 0, 0], wl: [0, 0, 0, 0, 0, 0, 0], armor: J.armor || 0,
    inv: {}, lvl: 1, xp: 0, sp: 0, sk: {hp:0, stam:0, gun:0, melee:0, scav:0, surv:0, build:0}, kills: 0, spawn: null,
    fireT: 0, reloadT: 0, swing: 0, invT: 0, useT: 0, step: 0, moving: false, search: null, exhausted: false, warm: false, dead: false, deadT: 0};
  for (const k of INV_KEYS) p.inv[k] = 0;
  Object.assign(p.inv, {food: 1, water: 1, bandage: 1, wood: 3, bullet: 12}, J.start);
  if (J.start && J.start.bullet) p.inv.bullet = J.start.bullet;
  if (J.wpn != null){ p.wh[J.wpn] = true; p.weapon = J.wpn; }
  p.hp = maxHp(p);
  return p;
}
const jm = (p, k) => ((JOBS[p.job] || {}).mods || {})[k] || 0;
const maxHp = p => 100 + 15 * p.sk.hp + jm(p, 'hp');
const maxStam = p => 100 + 20 * p.sk.stam;
const speedMul = p => 1 + 0.03 * p.sk.stam + jm(p, 'speed');
const gunMul = p => (1 + 0.1 * p.sk.gun) * (1 + jm(p, 'gun'));
const reloadMul = p => 1 - 0.08 * p.sk.gun;
const meleeMul = p => (1 + 0.15 * p.sk.melee) * (1 + jm(p, 'melee'));
const searchMul = p => (1 + 0.25 * p.sk.scav) * (1 + jm(p, 'search'));
const lootBonus = p => 0.1 * p.sk.scav + jm(p, 'loot');
const drainMul = p => (1 - 0.1 * p.sk.surv) * (1 - jm(p, 'drain'));
const structHpMul = p => (1 + 0.2 * p.sk.build) * (1 + jm(p, 'structHp'));
const buildCost = (p, c) => { const m = 1 - jm(p, 'buildCost'), o = {}; for (const k in c) o[k] = Math.max(1, Math.round(c[k] * m)); return o; };
const healMul = p => 1 + jm(p, 'heal');
const xpNeed = l => Math.floor(50 + 40 * (l - 1) + 8 * (l - 1) ** 2);
function wStat(p, i){
  const w = W[i], l = p.wl[i] || 0;
  return {dmg: w.dmg * (1 + 0.15 * l) * (w.melee ? meleeMul(p) : gunMul(p)), mag: w.mag ? Math.ceil(w.mag * (1 + 0.15 * l)) : 0,
    rate: w.rate * (1 - 0.04 * l) * (w.melee ? 1 - 0.05 * p.sk.melee : 1), reload: (w.reload || 0) * reloadMul(p)};
}
function buildLv(p, k){ const d = ST[k]; if (d.tur && jm(p, 'turretAny')) return 1; return d.lv; }
function hasCost(p, c){ for (const k in c) if ((p.inv[k] || 0) < c[k]) return false; return true; }
function payCost(p, c){ for (const k in c) p.inv[k] -= c[k]; }

function gainXp(n){
  const p = G.me; if (!p || n <= 0) return;
  p.xp += Math.round(n);
  while (p.xp >= xpNeed(p.lvl) && p.lvl < 50){
    p.xp -= xpNeed(p.lvl); p.lvl++; p.sp++;
    p.hp = Math.min(maxHp(p), p.hp + 30);
    sfx('level'); banner('레벨 업! Lv ' + p.lvl, '#7ad0ff'); log('레벨 ' + p.lvl + ' 달성 — 스킬 포인트 +1 [K]', '#7ad0ff');
    const unlock = BUILD_ORDER.filter(k => buildLv(p, k) === p.lvl).map(k => ST[k].n).concat(RECIPES.filter(r => r.lv === p.lvl).map(r => r.n));
    if (unlock.length) log('해금: ' + unlock.join(', '), '#ffd860');
  }
}
function addSkill(k){
  const p = G.me; if (!p || p.sp <= 0 || p.sk[k] >= 5) return;
  p.sk[k]++; p.sp--; if (k === 'hp') p.hp += 15; sfx('pickup'); updatePanels();
}

// ---------- 공통 ----------
const auth = () => G.role !== 'guest';
const newId = () => (G.role === 'host' ? 'h' : 's') + (G.nextId++);
function alivePlayers(){ const a = []; for (const p of G.players.values()) if (!p.dead) a.push(p); return a; }
function nearestPlayer(x, y){ let best = null, bd = 1e9; for (const p of G.players.values()){ if (p.dead) continue; const d = dist(x, y, p.x, p.y); if (d < bd){ bd = d; best = p; } } return [best, bd]; }
function zLevelAt(x, y){ return clamp(1 + Math.floor(Math.hypot(x, y) / TS / 130) + Math.floor((G.day - 1) / 3), 1, 25); }

// ---------- 충돌 이동 ----------
function moveX(e, dx, z){
  if (!dx) return -1; e.x += dx; const r = e.r;
  const y0 = Math.floor((e.y - r) / TS), y1 = Math.floor((e.y + r - 0.001) / TS), tx = Math.floor((dx > 0 ? e.x + r : e.x - r) / TS);
  for (let ty = y0; ty <= y1; ty++) if (solidAt(tx, ty, z)){ e.x = dx > 0 ? tx * TS - r - 0.001 : (tx + 1) * TS + r + 0.001; return tileKey(tx, ty); }
  return -1;
}
function moveY(e, dy, z){
  if (!dy) return -1; e.y += dy; const r = e.r;
  const x0 = Math.floor((e.x - r) / TS), x1 = Math.floor((e.x + r - 0.001) / TS), ty = Math.floor((dy > 0 ? e.y + r : e.y - r) / TS);
  for (let tx = x0; tx <= x1; tx++) if (solidAt(tx, ty, z)){ e.y = dy > 0 ? ty * TS - r - 0.001 : (ty + 1) * TS + r + 0.001; return tileKey(tx, ty); }
  return -1;
}
function moveEnt(e, dx, dy, z){
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)); let hit = -1;
  for (let s = 0; s < steps; s++){ const a = moveX(e, dx / steps, z), b = moveY(e, dy / steps, z); if (a >= 0) hit = a; else if (b >= 0) hit = b; }
  return hit;
}

// ---------- 플로우필드 (가중치 다익스트라: 벽은 비싸게 = 부수고 지나감) ----------
const FW = 96, flow = new Int32Array(FW * FW).fill(-1), fcost = new Uint8Array(FW * FW);
let fox = 0, foy = 0, flowReady = false;
function tileCost(t){
  if (t === S_WOOD || t === S_DOOR || t === S_OBJ) return 6;
  if (t === S_STONE) return 12; if (t === S_METAL) return 22;
  return SOLID[t] ? 0 : 1;
}
function computeFlow(){
  const c = G.me; fox = Math.floor(c.x / TS) - FW / 2; foy = Math.floor(c.y / TS) - FW / 2;
  for (let y = 0; y < FW; y++) for (let x = 0; x < FW; x++) fcost[y * FW + x] = tileCost(getTile(fox + x, foy + y));
  flow.fill(-1); const bk = [[]];
  for (const p of alivePlayers()){
    const x = Math.floor(p.x / TS) - fox, y = Math.floor(p.y / TS) - foy;
    if (x >= 0 && y >= 0 && x < FW && y < FW){ flow[y * FW + x] = 0; bk[0].push(y * FW + x); }
  }
  for (let d = 0; d < bk.length; d++){
    const b = bk[d]; if (!b) continue;
    for (const i of b){
      if (flow[i] !== d) continue;
      const x = i % FW, y = (i / FW) | 0;
      for (let k = 0; k < 4; k++){
        const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= FW || ny >= FW) continue;
        const ni = ny * FW + nx, cst = fcost[ni]; if (!cst) continue;
        const nd = d + cst; if (flow[ni] === -1 || nd < flow[ni]){ flow[ni] = nd; (bk[nd] || (bk[nd] = [])).push(ni); }
      }
    }
  }
  flowReady = true;
}
const flowAt = (tx, ty) => { const x = tx - fox, y = ty - foy; return (x < 0 || y < 0 || x >= FW || y >= FW) ? -1 : flow[y * FW + x]; };
const fpass = (tx, ty) => { const x = tx - fox, y = ty - foy; return x >= 0 && y >= 0 && x < FW && y < FW && fcost[y * FW + x] > 0; };

// ---------- 좀비 ----------
const isNight = () => darkness() > 0.5;
function pickZType(x, y, lvl){
  const b = biomeAt(Math.floor(x / TS), Math.floor(y / TS)), r = Math.random(), n = isNight() ? 0.08 : 0;
  if (b === WASTE && lvl >= 2 && r < 0.25) return 'soldier';
  if (lvl >= 2 && r < Math.min(0.12, 0.02 * lvl)) return 'tank';
  if (lvl >= 2 && r > 0.9) return 'bloater';
  if (Math.random() < Math.min(0.4, 0.05 * lvl + n)) return 'runner';
  return 'walker';
}
function spawnZombieAt(x, y, alerted, type){
  const lvl = zLevelAt(x, y), t = type || pickZType(x, y, lvl), D = ZDEF[t], hm = 1 + 0.22 * (lvl - 1);
  const z = {id: newId(), x, y, r: D.r, type: t, lvl, hp: D.hp * hm, max: D.hp * hm, spd: D.spd * rand(0.9, 1.1), dmg: D.dmg * (1 + 0.12 * (lvl - 1)),
    ang: Math.random() * 7, wanderA: null, wanderT: 0, alert: alerted ? 12 : 0, atkT: 0, kx: 0, ky: 0, flash: 0, step: Math.random() * 9, barrT: 0, groanT: rand(2, 8), burn: 0, burnBy: null, dead: false};
  G.zombies.push(z); return z;
}
function spawnNear(p, minD, maxD, alerted){
  for (let k = 0; k < 25; k++){
    const a = Math.random() * Math.PI * 2, d = rand(minD, maxD), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (solidAt(tx, ty, true) || isStructT(getTile(tx, ty))) continue;
    let tooClose = false; for (const q of G.players.values()) if (dist(x, y, q.x, q.y) < minD * 0.8) tooClose = true;
    if (tooClose) continue;
    if (!alerted && nearBase(tx, ty, 7)) continue; // 기지 안쪽엔 자연 스폰 금지
    return spawnZombieAt(tx * TS + 8, ty * TS + 8, alerted);
  }
  return null;
}
function nearBase(tx, ty, r){
  for (const s of G.structs.values()) if (Math.abs(s.x - tx) <= r && Math.abs(s.y - ty) <= r) return true;
  return false;
}
function hurtZombie(z, dmg, kx, ky, by){
  if (z.dead) return;
  const kbm = z.type === 'tank' ? 0.3 : z.type === 'soldier' ? 0.6 : 1;
  z.hp -= dmg; z.kx += kx * kbm; z.ky += ky * kbm; z.flash = 0.07; z.alert = 10; z.lastBy = by;
  blood(z.x, z.y, 3 + Math.min(10, dmg / 6 | 0)); netEv({t:'zh', x: z.x | 0, y: z.y | 0, n: Math.min(10, dmg / 6 | 0)});
  if (z.hp <= 0) killZombie(z, by); else if (Math.random() < 0.3) sfxAt('zhit', z.x, z.y);
}
function killZombie(z, by){
  z.dead = true;
  blood(z.x, z.y, 16); paintCorpse(z.x, z.y, z.ang, z.type); sfxAt('zdie', z.x, z.y);
  netEv({t:'zd', x: z.x | 0, y: z.y | 0, a: +z.ang.toFixed(2), k: z.type});
  if (by) awardKill(by, Math.round(ZDEF[z.type].xp * (1 + 0.3 * (z.lvl - 1))));
  if (z.type === 'bloater') explode(z.x, z.y, 45, 50, by);
  // 잡은 사람이 들고 있는 총의 탄약이 잘 나옴
  const killer = by && G.players.get(by), kw = killer && W[killer.weapon], kam = kw && kw.ammo ? kw.ammo : null;
  dropHint = killer ? {x: killer.x, y: killer.y} : null;
  const drops = z.type === 'tank' ? 3 : z.type === 'soldier' ? 2 + (Math.random() < 0.5) : (Math.random() < 0.35 ? 1 : 0);
  for (let k = 0; k < drops; k++){
    const pool = z.type === 'soldier' ? [['rifle', 4], ['bullet', 4], ['shell', 2], ['parts', 3], ['fuel', 1], ['food', 1]] : [['food', 3], ['water', 3], ['bullet', 4], ['cloth', 2], ['scrap', 2], ['parts', 1.5], ['shell', 2], ['rifle', 1], ['fuel', 0.7], ['bandage', 1], ['seed', 1]];
    if (kam) pool.push([kam, kam === 'fuel' ? 4 : 6]);
    const t = weighted(pool); dropItem(z.x + rand(-6, 6), z.y + rand(-6, 6), t, lootAmount(t, z.lvl));
  }
  if (kam && kam !== 'fuel' && Math.random() < 0.25) dropItem(z.x + rand(-6, 6), z.y + rand(-6, 6), kam, Math.ceil(lootAmount(kam, z.lvl) * 0.5));
  dropHint = null;
}
function explode(x, y, r, dmg, by){
  sfxAt('boom', x, y); shakeAt(x, y, 6); boomFx(x, y); netEv({t:'bm', x: x | 0, y: y | 0});
  for (const z of G.zombies) if (!z.dead && dist(x, y, z.x, z.y) < r){ const a = Math.atan2(z.y - y, z.x - x); hurtZombie(z, dmg, Math.cos(a) * 200, Math.sin(a) * 200, by); }
  for (const p of G.players.values()) if (!p.dead && dist(x, y, p.x, p.y) < r) hurtPlayerId(p.id, 28, x, y);
}
function awardKill(pid, xp){
  if (pid === 't') return;
  if (G.me && pid === G.me.id){ G.me.kills++; gainXp(xp); }
  else NET.sendTo(pid, {t:'xp', n: xp, k: 1});
}
function updateZombies(dt){
  const night = isNight(), players = alivePlayers();
  for (const z of G.zombies){
    if (z.dead) continue;
    // 가장 가까운 플레이어
    let tp = null, d = 1e9;
    for (const p of players){ const dd = dist(z.x, z.y, p.x, p.y); if (dd < d){ d = dd; tp = p; } }
    let sight = night ? 85 : 150;
    if (tp && night && d < 170 && Math.abs(angDiff(Math.atan2(z.y - tp.y, z.x - tp.x), tp.ang)) < 0.45) sight = 170;
    if (tp && d < sight) z.alert = Math.max(z.alert, 4);
    let mvx = 0, mvy = 0, sp = 0;
    if (tp && z.alert > 0 && d < 560){
      if (d >= sight) z.alert -= dt;
      let gx = tp.x, gy = tp.y;
      if (d > 26 && flowReady){
        const tx = Math.floor(z.x / TS), ty = Math.floor(z.y / TS), f = flowAt(tx, ty);
        if (f > 0){
          let best = f, bx = 0, by = 0, found = false;
          for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++){
            if (!ox && !oy) continue; const v = flowAt(tx + ox, ty + oy); if (v < 0 || v >= best) continue;
            if (ox && oy && (!fpass(tx + ox, ty) || !fpass(tx, ty + oy))) continue;
            best = v; bx = tx + ox; by = ty + oy; found = true;
          }
          if (found){ gx = bx * TS + 8; gy = by * TS + 8; }
        }
      }
      const a = Math.atan2(gy - z.y, gx - z.x); z.ang += angDiff(a, z.ang) * Math.min(1, dt * 8);
      sp = z.spd * (night ? 1.22 : 1); mvx = Math.cos(a) * sp; mvy = Math.sin(a) * sp;
      z.groanT -= dt; if (z.groanT <= 0){ z.groanT = rand(3, 9); if (d < 220) sfxAt('groan', z.x, z.y); }
    } else {
      z.alert = 0; z.wanderT -= dt;
      if (z.wanderT <= 0){ z.wanderT = rand(1.5, 4); z.wanderA = Math.random() < 0.3 ? null : Math.random() * Math.PI * 2; }
      if (z.wanderA !== null){ z.ang += angDiff(z.wanderA, z.ang) * Math.min(1, dt * 3); sp = z.spd * 0.35; mvx = Math.cos(z.ang) * sp; mvy = Math.sin(z.ang) * sp; }
    }
    mvx += z.kx; mvy += z.ky; const kd = Math.exp(-9 * dt); z.kx *= kd; z.ky *= kd;
    const hit = moveEnt(z, mvx * dt, mvy * dt, true);
    if (mvx || mvy) z.step += dt * (sp || 10) * 0.25;
    // 구조물 공격
    if (hit >= 0 && z.alert > 0){
      const s = G.structs.get(hit);
      if (s){ z.barrT += dt; if (z.barrT > 0.9){ z.barrT = 0; damageStruct(s, Math.max(6, z.dmg)); } }
    }
    // 가시 함정
    const ztk = tileKey(Math.floor(z.x / TS), Math.floor(z.y / TS)), zs = G.structs.get(ztk);
    if (zs && zs.k === 'spike'){ hurtZombieDot(z, 30 * dt, 'spike'); zs.hp -= 4 * dt; if (zs.hp <= 0) removeStruct(zs.key); }
    // 화상
    if (z.burn > 0){ z.burn -= dt; hurtZombieDot(z, 14 * dt, z.burnBy); if (Math.random() < 0.3) G.parts.push({x: z.x + rand(-3, 3), y: z.y + rand(-3, 3), vx: rand(-8, 8), vy: rand(-30, -15), life: 0.4, col: Math.random() < 0.5 ? '#ff9a30' : '#ffd860', sz: 1, drag: 1}); }
    if (z.dead) continue;
    z.atkT -= dt; z.flash -= dt;
    if (tp && d < z.r + 5 + 4 && z.atkT <= 0){
      if (z.type === 'bloater'){ z.hp = 0; killZombie(z, null); continue; }
      z.atkT = z.type === 'runner' ? 0.6 : 0.9; hurtPlayerId(tp.id, z.dmg, z.x, z.y);
    }
  }
  // 겹침 해소
  const zs = G.zombies;
  for (let i = 0; i < zs.length; i++){
    const a = zs[i]; if (a.dead) continue;
    for (let j = i + 1; j < zs.length; j++){
      const b = zs[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
      const dd = Math.hypot(dx, dy) || 0.01; if (dd >= m) continue;
      const push = (m - dd) * 0.5, ux = dx / dd * push, uy = dy / dd * push;
      moveEnt(a, -ux, -uy, true); moveEnt(b, ux, uy, true);
    }
  }
  G.zombies = G.zombies.filter(z => !z.dead);
}
function hurtZombieDot(z, dmg, by){ if (z.dead) return; z.hp -= dmg; z.lastBy = by; if (z.hp <= 0) killZombie(z, by && by !== 'spike' ? by : null); }

// ---------- 플레이어 피해 ----------
function hurtPlayerId(pid, dmg, fx, fy){
  if (G.me && pid === G.me.id) hurtLocal(dmg, fx, fy);
  else NET.sendTo(pid, {t:'hurt', d: +dmg.toFixed(1), x: fx | 0, y: fy | 0});
}
function hurtLocal(dmg, fx, fy){
  const p = G.me; if (!p || p.dead || p.invT > 0 || G.mode !== 'play') return;
  dmg *= 1 - ARMOR[p.armor];
  p.hp -= dmg; p.invT = 0.35; hurtFlash = 0.35; shake(4); blood(p.x, p.y, 6); sfx('hurt'); p.search = null;
  if (fx != null){ const a = Math.atan2(p.y - fy, p.x - fx); moveEnt(p, Math.cos(a) * 4, Math.sin(a) * 4, false); }
  if (p.hp <= 0) playerDie();
}
function playerDie(){
  const p = G.me; if (p.dead) return;
  p.hp = 0; p.dead = true; p.deadT = 4; sfx('zdie');
  // 소지 자원·소모품은 유품 가방으로 떨어뜨림 (레벨·스킬·무기는 유지)
  const inv = {}; let any = false;
  for (const k of INV_KEYS) if (p.inv[k] > 0){ inv[k] = p.inv[k]; p.inv[k] = 0; any = true; }
  if (any) hostDo('drop', {x: p.x | 0, y: p.y | 0, inv});
  banner('사망했다…', '#e05040'); log('유품 가방을 사망 지점에 남겼다. 4초 후 ' + (p.spawn ? '침대' : '시작 지점') + '에서 부활', '#e88');
  p.search = null; p.reloadT = 0;
}
function respawn(){
  const p = G.me, s = p.spawn && G.structs.get(tileKey(Math.floor(p.spawn.x / TS), Math.floor(p.spawn.y / TS)));
  if (p.spawn && !(s && s.k === 'bed')){ p.spawn = null; log('침대가 부서져 시작 지점에서 부활했다', '#e88'); }
  const at = p.spawn || SPAWN_PX;
  p.x = at.x; p.y = at.y; p.dead = false; p.hp = maxHp(p) * 0.6; p.hunger = Math.max(p.hunger, 60); p.thirst = Math.max(p.thirst, 60); p.stam = maxStam(p); p.invT = 2;
  sfx('heal');
}

// ---------- 전투 ----------
function tryAttack(){
  const p = G.me, w = W[p.weapon], ws = wStat(p, p.weapon);
  if (p.fireT > 0 || p.reloadT > 0 || p.dead) return;
  if (w.melee){
    p.fireT = ws.rate; p.swing = 0.2; sfx('swing'); p.stam = Math.max(0, p.stam - 4);
    hostDo('mel', {x: p.x | 0, y: p.y | 0, a: +p.ang.toFixed(3), d: +ws.dmg.toFixed(1), r: w.range});
    return;
  }
  if (p.wm[p.weapon] <= 0){
    if (p.inv[w.ammo] > 0) startReload();
    else { sfx('empty'); if (!p.noAmmo || G.time - p.noAmmo > 2){ log(INAME[w.ammo] + '이(가) 없다! 제작 [I]', '#e66'); p.noAmmo = G.time; } p.fireT = 0.3; }
    return;
  }
  p.wm[p.weapon]--; p.fireT = ws.rate;
  if (w.flame){
    const a = p.ang + (Math.random() - 0.5) * w.spread;
    spawnFlame(p.x + Math.cos(p.ang) * 8, p.y + Math.sin(p.ang) * 8, a, ws.dmg, p.id, !auth());
    spawnFlame(p.x + Math.cos(p.ang) * 8, p.y + Math.sin(p.ang) * 8, p.ang + (Math.random() - 0.5) * w.spread, ws.dmg, p.id, !auth());
    if (!auth()) NET.toHost({t:'fl', x: p.x | 0, y: p.y | 0, a: +p.ang.toFixed(3), d: +ws.dmg.toFixed(1)});
    else netEv({t:'fx', k:'fl', x: p.x | 0, y: p.y | 0, a: +p.ang.toFixed(3), by: p.id});
    if ((G.time * 10 | 0) % 3 === 0) sfx('w6');
    makeNoise(p.x, p.y, w.noise);
  } else {
    const angs = [];
    for (let k = 0; k < w.pellets; k++) angs.push(+(p.ang + (Math.random() - 0.5) * 2 * w.spread).toFixed(3));
    fireBullets(p.x, p.y, angs, p.weapon, ws.dmg, w.kb, p.id, !auth());
    if (!auth()) NET.toHost({t:'sh', x: p.x | 0, y: p.y | 0, a: angs, w: p.weapon, d: +ws.dmg.toFixed(1)});
    else { netEv({t:'fx', k:'sh', x: p.x | 0, y: p.y | 0, a: angs, w: p.weapon, by: p.id}); makeNoise(p.x, p.y, w.noise); }
    muzzleT = 0.05; shake(w.shake); sfx('w' + p.weapon);
    const mx = p.x + Math.cos(p.ang) * 9, my = p.y + Math.sin(p.ang) * 9;
    for (let k = 0; k < 3; k++) G.parts.push({x: mx, y: my, vx: Math.cos(p.ang + rand(-0.5, 0.5)) * rand(40, 110), vy: Math.sin(p.ang + rand(-0.5, 0.5)) * rand(40, 110), life: 0.08, col: k ? '#ffd860' : '#fff6c0', sz: 1, drag: 8});
    G.parts.push({x: p.x, y: p.y, vx: Math.cos(p.ang + 1.6) * rand(30, 50), vy: Math.sin(p.ang + 1.6) * rand(30, 50), life: 0.4, col: '#d9b24a', sz: 1, drag: 6});
  }
  if (p.wm[p.weapon] === 0 && p.inv[w.ammo] > 0) startReload();
}
function fireBullets(x, y, angs, wi, dmg, kb, by, visual){
  const w = W[wi] || W[2];
  for (const a of angs){ const s = (w.speed || 440) * rand(0.92, 1.08); G.bullets.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.55, dmg, kb: kb || 60, by, vis: !!visual}); }
}
function spawnFlame(x, y, a, dmg, by, visual){
  const s = rand(130, 170);
  G.flames.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.42, 0.55), max: 0.5, dmg, by, vis: !!visual, hit: new Set()});
}
function startReload(){
  const p = G.me, w = W[p.weapon], ws = wStat(p, p.weapon);
  if (w.melee || p.reloadT > 0 || p.wm[p.weapon] >= ws.mag) return;
  if (p.inv[w.ammo] <= 0){ log('여분 ' + INAME[w.ammo] + '이(가) 없다', '#e66'); return; }
  p.reloadT = ws.reload; sfx('reload');
}
function finishReload(){
  const p = G.me, w = W[p.weapon], ws = wStat(p, p.weapon), take = Math.min(ws.mag - p.wm[p.weapon], p.inv[w.ammo]);
  p.wm[p.weapon] += take; p.inv[w.ammo] -= take;
}
function selectWeapon(i){
  const p = G.me; if (i === p.weapon || i < 0 || i >= NW) return;
  if (!p.wh[i]){ log(W[i].name + '이(가) 없다 — 루팅하거나 제작대에서 제작', '#aaa'); return; }
  p.weapon = i; p.reloadT = 0; p.fireT = Math.max(p.fireT, 0.2);
}
function cycleWeapon(dir){ let i = G.me.weapon; for (let k = 0; k < NW; k++){ i = (i + dir + NW) % NW; if (G.me.wh[i]){ selectWeapon(i); return; } } }
function makeNoise(x, y, r){ if (!auth()) return; for (const z of G.zombies) if (dist(z.x, z.y, x, y) < r) z.alert = Math.max(z.alert, 8); }

// 권한 측: 근접 공격 판정
function applyMelee(pid, x, y, a, dmg, range){
  let hit = false;
  for (const z of G.zombies){
    const dx = z.x - x, dy = z.y - y, d = Math.hypot(dx, dy);
    if (d < range + z.r && Math.abs(angDiff(Math.atan2(dy, dx), a)) < 1.05){ hurtZombie(z, dmg, dx / d * 190, dy / d * 190, pid); hit = true; }
  }
  const fx = x + Math.cos(a) * 14, fy = y + Math.sin(a) * 14, tx = Math.floor(fx / TS), ty = Math.floor(fy / TS), t = getTile(tx, ty);
  if (t === TREE || t === DEADT || t === ROCK){
    const k = tileKey(tx, ty), isRock = t === ROCK; let hp = G.res.get(k); if (hp == null) hp = isRock ? 6 : 4;
    hp--; G.res.set(k, hp);
    resFx(tx * TS + 8, ty * TS + 8, isRock); netEv({t:'rs', x: tx, y: ty, r: isRock ? 1 : 0});
    if (Math.random() < 0.5) give(pid, isRock ? 'stone' : 'wood', 1);
    if (hp <= 0){ G.res.delete(k); const nt = isRock ? groundFor(tx, ty) : (t === DEADT ? SAND : DIRT); setTile(tx, ty, nt === GRASS && t === DEADT ? DIRT : nt, true); netEv({t:'tile', x: tx, y: ty, v: getTile(tx, ty)}); give(pid, isRock ? 'stone' : 'wood', 2); }
    if (pid === G.me.id) shake(1.5);
  }
  if (hit){ sfxAt('hit', x, y); if (pid === G.me.id) shake(2.5); }
}
function resFx(x, y, rock){ for (let k = 0; k < 6; k++) G.parts.push({x, y, vx: rand(-70, 70), vy: rand(-70, 70), life: rand(0.2, 0.4), col: rock ? (k % 2 ? '#8a8680' : '#b0aca4') : (k % 2 ? '#8a6034' : '#c09060'), sz: 1, drag: 6}); sfxAt(rock ? 'mine' : 'chop', x, y); }

function updateBullets(dt){
  for (const b of G.bullets){
    const steps = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4);
    for (let s = 0; s < steps && b.life > 0; s++){
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      const t = tileAtPx(b.x, b.y);
      if (BBLOCK[t]){
        b.life = 0;
        for (let k = 0; k < 3; k++) G.parts.push({x: b.x, y: b.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.15, col: t === TREE ? '#6a8a3a' : '#d8c8a0', sz: 1, drag: 6});
        if (!b.vis && auth()){ const s2 = G.structs.get(tileKey(Math.floor(b.x / TS), Math.floor(b.y / TS))); /* 아군 구조물은 총알로 부서지지 않음 */ }
        break;
      }
      for (const z of G.zombies){
        if (z.dead) continue;
        if (Math.abs(z.x - b.x) < z.r + 1.5 && Math.abs(z.y - b.y) < z.r + 1.5){
          b.life = 0;
          if (!b.vis && auth()){ const sp = Math.hypot(b.vx, b.vy); hurtZombie(z, b.dmg, b.vx / sp * b.kb, b.vy / sp * b.kb, b.by); }
          break;
        }
      }
    }
    b.life -= dt;
  }
  G.bullets = G.bullets.filter(b => b.life > 0);
  for (const f of G.flames){
    f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.exp(-1.5 * dt); f.vy *= Math.exp(-1.5 * dt); f.life -= dt;
    if (BBLOCK[tileAtPx(f.x, f.y)]){ f.life = 0; continue; }
    if (f.vis || !auth()) continue;
    const rad = 4 + (1 - f.life / f.max) * 7;
    for (const z of G.zombies){
      if (z.dead || f.hit.has(z)) continue;
      if (dist(z.x, z.y, f.x, f.y) < rad + z.r){ f.hit.add(z); hurtZombie(z, f.dmg, f.vx * 0.15, f.vy * 0.15, f.by); z.burn = 3; z.burnBy = f.by; }
    }
  }
  G.flames = G.flames.filter(f => f.life > 0);
}

// ---------- 파티클 ----------
function blood(x, y, n){
  for (let k = 0; k < n; k++){ const a = Math.random() * Math.PI * 2, s = rand(15, 95);
    G.parts.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.15, 0.45), col: ['#7a1010', '#8f1a14', '#5a0b0b'][k % 3], sz: Math.random() < 0.3 ? 2 : 1, drag: 7, blood: true}); }
}
function boomFx(x, y){
  for (let k = 0; k < 40; k++){ const a = Math.random() * Math.PI * 2, s = rand(30, 160);
    G.parts.push({x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.2, 0.6), col: pick(['#ffd860', '#ff9a30', '#e04a20', '#9aaa4a', '#555']), sz: 2, drag: 4}); }
  flashes.push({x, y, r: 90, t: 0.15});
}
function updateParts(dt){
  for (const q of G.parts){
    q.x += q.vx * dt; q.y += q.vy * dt; const dr = Math.exp(-(q.drag || 0) * dt); q.vx *= dr; q.vy *= dr; q.life -= dt;
    if (q.life <= 0 && q.blood) paintBlood(q.x, q.y, q.col, q.sz);
  }
  G.parts = G.parts.filter(q => q.life > 0);
  if (G.parts.length > 1200) G.parts.splice(0, G.parts.length - 1200);
}

// ---------- 아이템 / 루팅 ----------
function weighted(pool){ let tot = 0; for (const e of pool) tot += e[1]; let r = Math.random() * tot; for (const e of pool){ r -= e[1]; if (r <= 0) return e[0]; } return pool[0][0]; }
function lootAmount(t, tier){
  tier = tier || 1; const m = 1 + (tier - 1) * 0.25;
  if (t === 'bullet') return Math.round(randi(10, 20) * m); if (t === 'shell') return Math.round(randi(4, 8) * m);
  if (t === 'rifle') return Math.round(randi(10, 20) * m); if (t === 'fuel') return Math.round(randi(15, 30) * m);
  if (['cloth', 'wood', 'scrap', 'stone'].includes(t)) return Math.round(randi(1, 3) * m);
  if (t === 'parts') return randi(2, 4);
  return 1;
}
function lootPool(kind, tier){
  const P = {food:10, water:10, bullet:13, shell:5, cloth:9, wood:6, scrap:10, bandage:4, seed:3, parts: tier >= 2 ? 7 : 5, fuel: tier >= 2 ? 3 : 1.5, rifle: tier >= 2 ? 4 : 1};
  const add = o => { for (const k in o) P[k] = (P[k] || 0) + o[k]; };
  if (kind === 'shop') add({food:20, water:20});
  if (kind === 'gas') add({fuel:34, parts:6, scrap:4, food:6, water:6});
  if (kind === 'med') add({medkit:6 + tier, bandage:14, cloth:8});
  if (kind === 'police') add({bullet:26, shell:16, rifle:6, w3:2, w4: tier >= 2 ? 1.5 : 0, armor2:1.5});
  if (kind === 'mil') add({rifle:22, bullet:16, shell:8, parts:12, fuel:10, w5:1.8, w4:2.5, w6: tier >= 4 ? 0.5 : 0, armor3:1.5, medkit:3});
  if (kind === 'car') add({scrap:16, parts:16, fuel:14, bullet:7, shell:3});
  if (kind === 'farm') add({seed:12, food:10});
  if (kind === 'camp') add({food:6, water:6, cloth:6, w1:1});
  if (kind === 'house') add({w1:1, w3: tier >= 2 ? 0.8 : 0.2, armor1:0.8});
  if (tier >= 2) add({shell:4, w4:0.4, armor1:1});
  if (tier >= 3) add({rifle:5, w5:0.5, armor2:0.8, fuel:4, parts:3});
  if (tier >= 5) add({w6:0.4, armor3:0.6});
  return Object.entries(P).filter(e => e[1] > 0);
}
// 걸을 수 있는 칸인지 (벽·차·나무·물·설치물 위 X)
const walkableT = (tx, ty) => !solidAt(tx, ty, false);
let dropHint = null;   // 아이템을 옮길 때 이 위치(줍는 사람)에 가까운 칸을 우선
function freeSpot(x, y, hint){
  const tx0 = Math.floor(x / TS), ty0 = Math.floor(y / TS);
  if (walkableT(tx0, ty0)){
    // 칸 가장자리에 붙어 벽 속으로 파묻히지 않게 안쪽으로
    return [clamp(x, tx0 * TS + 3, tx0 * TS + 13), clamp(y, ty0 * TS + 3, ty0 * TS + 13)];
  }
  for (let r = 1; r <= 6; r++){
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++){
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const tx = tx0 + dx, ty = ty0 + dy; if (!walkableT(tx, ty)) continue;
      const cx = tx * TS + 8, cy = ty * TS + 8, d = hint ? dist(cx, cy, hint.x, hint.y) : dist(cx, cy, x, y);
      if (d < bd){ bd = d; best = [cx + rand(-3, 3), cy + rand(-3, 3)]; }
    }
    if (best) return best;
  }
  return [x, y];
}
function dropItem(x, y, type, n, inv){
  if (!auth()) return;
  [x, y] = freeSpot(x, y, dropHint);
  const it = {id: newId(), x: Math.round(x), y: Math.round(y), type, n: n || 1, bob: Math.random() * 6};
  if (inv) it.inv = inv;
  G.items.push(it); netEv({t:'iadd', it: {id: it.id, x: it.x, y: it.y, type, n: it.n, inv: it.inv}});
}
// 아이템 받기 (받는 쪽에서 실행)
function receiveItem(type, n, inv){
  const p = G.me;
  if (type === '_refund'){ const parts = []; for (const k in inv || {}) if (INV_KEYS.includes(k) && inv[k] > 0){ p.inv[k] += inv[k]; parts.push(INAME[k] + ' ' + inv[k]); } if (parts.length) log('회수: ' + parts.join(', '), '#cde'); return; }
  sfx('pickup');
  if (type[0] === 'w' && type.length === 2){
    const wi = +type[1];
    if (p.wh[wi]){ const am = W[wi].ammo; if (am){ const k = am === 'fuel' ? 20 : am === 'shell' ? 6 : 15; p.inv[am] += k; log(W[wi].name + ' 중복 → ' + INAME[am] + ' +' + k, '#cde'); } else { p.inv.scrap += 3; log(W[wi].name + ' 중복 → 고철 +3', '#cde'); } }
    else { p.wh[wi] = true; p.wm[wi] = wStat(p, wi).mag; banner(W[wi].name + ' 획득!', '#ffd860'); log('★ ' + W[wi].name + ' 획득! [' + (wi + 1) + ']', '#ffd860'); }
  } else if (type.startsWith('armor')){
    const t = +type[5];
    if (t > p.armor){ p.armor = t; banner(ARMOR_NAME[t] + ' 착용!', '#ffd860'); log(ARMOR_NAME[t] + ' 착용 (피해 -' + Math.round(ARMOR[t] * 100) + '%)', '#ffd860'); }
    else { p.inv.cloth += 3; p.inv.scrap += 2; log(ARMOR_NAME[t] + ' 분해 → 천 +3, 고철 +2', '#cde'); }
  } else if (type === 'bag'){
    const parts = []; for (const k in inv || {}){ if (INV_KEYS.includes(k)){ p.inv[k] += inv[k]; parts.push(INAME[k] + ' ' + inv[k]); } }
    log('유품 가방 회수: ' + (parts.join(', ') || '비어있음'), '#ffd860');
  } else if (INV_KEYS.includes(type)){ p.inv[type] += n; log('+' + n + ' ' + INAME[type], '#cde'); }
}
function give(pid, type, n, inv){ if (G.me && pid === G.me.id) receiveItem(type, n, inv); else NET.sendTo(pid, {t:'give', type, n, inv}); }

function cratesNear(px, py, r){
  const out = [], tx0 = Math.floor((px - r) / TS), tx1 = Math.floor((px + r) / TS), ty0 = Math.floor((py - r) / TS), ty1 = Math.floor((py + r) / TS);
  for (let by = Math.floor(ty0 / BS); by <= Math.floor(ty1 / BS); by++) for (let bx = Math.floor(tx0 / BS); bx <= Math.floor(tx1 / BS); bx++)
    for (const c of blockStamp(bx, by).crates) if (Math.abs(c.x - px) < r && Math.abs(c.y - py) < r) out.push(c);
  for (const c of G.dyn) if (Math.abs(c.x - px) < r && Math.abs(c.y - py) < r) out.push(c);
  return out;
}
function findCrate(id){
  if (id.startsWith('sup')) return G.dyn.find(c => c.id === id);
  const [bx, by, k] = id.split(',').map(Number); return blockStamp(bx, by).crates[k];
}
// 권한 측: 상자/차량 열기
function applyOpen(pid, id, bonus){
  if (G.opened.has(id)) return;
  let kind, tier, x, y;
  if (id.startsWith('car:')){ const [tx, ty] = id.slice(4).split(',').map(Number); kind = 'car'; x = tx * TS + 8; y = ty * TS + 8; tier = clamp(1 + Math.floor(Math.hypot(tx, ty) / 160), 1, 6); }
  else { const c = findCrate(id); if (!c) return; kind = c.kind; tier = c.tier; x = c.x; y = c.y; }
  G.opened.add(id); netEv({t:'op', id}); sfxAt('open', x, y);
  const opener = G.players.get(pid); dropHint = opener ? {x: opener.x, y: opener.y} : null;
  const list = [];
  if (kind === 'supply'){
    list.push(['medkit', 1], ['bullet', 60], ['shell', 18], ['rifle', 40], ['fuel', 1], ['food', 2], ['water', 2], ['parts', 4], ['scrap', 8]);
    list.push([pick(['w3', 'w4', 'w5', 'armor2']), 1]);
  }
  let n = kind === 'car' ? randi(1, 2) : kind === 'supply' ? 0 : randi(2, 3);
  if (Math.random() < bonus) n++;
  const pool = lootPool(kind, tier);
  for (let k = 0; k < n; k++){ const t = weighted(pool); list.push([t, lootAmount(t, tier)]); }
  for (const [t, a] of list){ const ang = Math.random() * Math.PI * 2; dropItem(x + Math.cos(ang) * rand(6, 13), y + Math.sin(ang) * rand(6, 13), t, t === 'fuel' && kind === 'supply' ? 40 : a); }
  dropHint = null;
  if (pid !== 't') xpTo(pid, kind === 'supply' ? 30 : 5);
}
function xpTo(pid, n){ if (G.me && pid === G.me.id) gainXp(n); else NET.sendTo(pid, {t:'xp', n}); }
function applyPick(pid, iid){
  const i = G.items.findIndex(it => it.id === iid); if (i < 0) return;
  const it = G.items[i]; G.items.splice(i, 1); netEv({t:'idel', id: iid});
  give(pid, it.type, it.n, it.inv);
}
function pickupItems(){
  const p = G.me; if (p.dead) return;
  for (const it of G.items){
    if (it.pending > G.time || Math.abs(it.x - p.x) > 11 || Math.abs(it.y - p.y) > 11) continue;
    it.pending = G.time + 1.2; hostDo('pick', {id: it.id});
  }
}

// ---------- 구조물 ----------
function placeStructAt(x, y, k, hp, data, owner){
  const key = tileKey(x, y), d = ST[k];
  const s = {key, x, y, k, hp, max: hp, data: data || {}, under: getTile(x, y), owner};
  if (k === 'chest' && !s.data.inv) s.data.inv = {};
  G.structs.set(key, s); setTile(x, y, d.tile, false);
  return s;
}
function removeStruct(key){
  const s = G.structs.get(key); if (!s) return;
  G.structs.delete(key); setTile(s.x, s.y, s.under, false);
  if (auth()){
    netEv({t:'sdel', key});
    if (s.k === 'chest') for (const k in s.data.inv || {}) if (s.data.inv[k] > 0) dropItem(s.x * TS + 8, s.y * TS + 8, k, s.data.inv[k]);
  }
}
function damageStruct(s, dmg){
  s.hp -= dmg; sfxAt('barr', s.x * TS + 8, s.y * TS + 8); resFx(s.x * TS + 8, s.y * TS + 8, s.k === 'stone' || s.k === 'metal');
  if (s.hp <= 0){ if (s.k !== 'spike') log(ST[s.k].n + '이(가) 부서졌다!', '#e88'); removeStruct(s.key); }
  else netEv({t:'shp', key: s.key, hp: Math.round(s.hp)});
}
function canPlaceAt(tx, ty){
  const t = getTile(tx, ty); if (SOLID[t] || isStructT(t) || t === WATER) return false;
  const box = e => e.x + e.r > tx * TS && e.x - e.r < tx * TS + TS && e.y + e.r > ty * TS && e.y - e.r < ty * TS + TS;
  for (const p of G.players.values()) if (box(p)) return false;
  if (G.zombies.some(box)) return false;
  if (cratesNear(tx * TS + 8, ty * TS + 8, 9).length) return false;
  return true;
}
// 로컬: 건설 시도
function tryBuild(k, tx, ty){
  const p = G.me, d = ST[k]; if (!d || p.dead) return false;
  if (p.lvl < buildLv(p, k)){ log(d.n + ': Lv ' + buildLv(p, k) + ' 필요', '#e88'); return false; }
  if (dist(p.x, p.y, tx * TS + 8, ty * TS + 8) > 3.6 * TS){ log('너무 멀다 (3칸 이내)', '#e88'); return false; }
  const c = buildCost(p, d.cost);
  if (!hasCost(p, c)){ log('재료 부족: ' + costTxt(c), '#e88'); return false; }
  if (!canPlaceAt(tx, ty)){ log('여기엔 지을 수 없다', '#e88'); return false; }
  payCost(p, c); sfx('build'); shake(1);
  hostDo('build', {x: tx, y: ty, k, hp: Math.round(d.hp * structHpMul(p)), c});
  gainXp(3);
  return true;
}
function applyBuild(pid, x, y, k, hp, cost){
  if (!ST[k] || !canPlaceAt(x, y)){ if (cost) give(pid, '_refund', 0, cost); return; }
  const s = placeStructAt(x, y, k, hp, null, pid);
  netEv({t:'sadd', s: {x, y, k, hp: s.hp, max: s.max, data: s.data}});
}
function tryDemolish(tx, ty){
  const s = G.structs.get(tileKey(tx, ty)); if (!s) return;
  if (dist(G.me.x, G.me.y, tx * TS + 8, ty * TS + 8) > 3.6 * TS){ log('너무 멀다', '#e88'); return; }
  hostDo('demo', {key: s.key});
}
function applyDemo(pid, key){
  const s = G.structs.get(key); if (!s) return;
  const refund = {}; for (const k in ST[s.k].cost) refund[k] = Math.floor(ST[s.k].cost[k] * 0.5 * (s.hp / s.max));
  removeStruct(key); give(pid, '_refund', 0, refund); sfxAt('build', s.x * TS + 8, s.y * TS + 8);
}
// 구조물 상호작용 (권한 측)
function applySAct(pid, key, op, a){
  const s = G.structs.get(key); if (!s) return;
  const d = s.data;
  if (op === 'harvest' && s.k === 'farm'){ if ((d.g || 0) >= 1){ d.g = 0; give(pid, 'food', 2); if (Math.random() < 0.35) give(pid, 'seed', 1); xpTo(pid, 4); } }
  else if (op === 'collect' && s.k === 'rain'){ const n = Math.floor(d.w || 0); if (n > 0){ d.w -= n; give(pid, 'water', n); } }
  else if (op === 'load' && s.k === 'ammo'){ d.s = (d.s || 0) + (a.n || 0); }
  else if (op === 'collect' && s.k === 'ammo'){ const o = d.o || {}; for (const k of ['bullet', 'shell', 'rifle']) if (o[k] > 0){ give(pid, k, o[k]); o[k] = 0; } d.o = o; }
  else if (op === 'fill' && ST[s.k].tur){ d.ammo = (d.ammo || 0) + (a.n || 0); }
  else if (op === 'put' && s.k === 'chest'){ for (const k in a.items || {}) if (INV_KEYS.includes(k)) d.inv[k] = (d.inv[k] || 0) + a.items[k]; }
  else if (op === 'take' && s.k === 'chest'){ const k = a.item, n = Math.min(a.n || 0, d.inv[k] || 0); if (n > 0){ d.inv[k] -= n; give(pid, k, n); } }
  else if (op === 'repair'){ s.hp = Math.min(s.max, s.hp + (a.amt || 0)); netEv({t:'shp', key, hp: Math.round(s.hp)}); }
  netEv({t:'sdat', key, data: d});
}
function updateStructs(dt){
  for (const s of G.structs.values()){
    const d = s.data;
    if (s.k === 'farm'){ const before = d.g || 0; d.g = Math.min(1, before + dt / 150); if (before < 1 && d.g >= 1) netEv({t:'sdat', key: s.key, data: d}); }
    else if (s.k === 'rain'){ const before = Math.floor(d.w || 0); d.w = Math.min(5, (d.w || 0) + dt / 70); if (Math.floor(d.w) !== before) netEv({t:'sdat', key: s.key, data: d}); }
    else if (s.k === 'ammo'){
      // 12초마다 고철 1개 → 권총탄 6 / 권총탄 6 / 산탄 3 / 소총탄 5 순환 생산
      if (!(d.s > 0)) continue;
      const o = d.o || (d.o = {}), total = (o.bullet || 0) + (o.shell || 0) + (o.rifle || 0);
      if (total >= 150) continue;
      d.t = (d.t || 0) + dt; if (d.t < 12) continue;
      d.t = 0; d.s--; const c = (d.c = (d.c || 0) + 1) % 4;
      if (c < 2) o.bullet = (o.bullet || 0) + 6; else if (c === 2) o.shell = (o.shell || 0) + 3; else o.rifle = (o.rifle || 0) + 5;
      netEv({t:'sdat', key: s.key, data: d});
    }
    else if (ST[s.k].tur){
      d.cd = (d.cd || 0) - dt; if (d.cd > 0 || !(d.ammo > 0)) continue;
      const fire = s.k === 'fturret', range = fire ? 70 : 150, cx = s.x * TS + 8, cy = s.y * TS + 8;
      let best = null, bd = range;
      for (const z of G.zombies){ const dd = dist(cx, cy, z.x, z.y); if (dd < bd){ bd = dd; best = z; } }
      if (!best){ d.cd = 0.3; continue; }
      const a = Math.atan2(best.y - cy, best.x - cx); d.a = +a.toFixed(2);
      const bm = 1 + 0.15 * ((G.players.get(s.owner) || G.me).sk.build || 0);
      if (fire){ d.cd = 0.06; d.ammo--; spawnFlame(cx, cy, a + rand(-0.15, 0.15), 7 * bm, 't', false); if (Math.random() < 0.3) netEv({t:'fx', k:'fl', x: cx, y: cy, a: d.a, by: 't'}); }
      else { d.cd = 0.28; d.ammo--; const angs = [+(a + rand(-0.05, 0.05)).toFixed(3)]; fireBullets(cx, cy, angs, 2, 20 * bm, 50, 't', false); netEv({t:'fx', k:'sh', x: cx, y: cy, a: angs, w: 2, by: 't'}); sfxAt('turret', cx, cy); makeNoise(cx, cy, 160); }
      if (d.ammo <= 0) netEv({t:'sdat', key: s.key, data: d});
    }
  }
}
function benchNear(p){ for (const s of G.structs.values()) if (s.k === 'bench' && dist(p.x, p.y, s.x * TS + 8, s.y * TS + 8) < 4.5 * TS) return true; return false; }

// ---------- 제작 ----------
function craft(i){
  const p = G.me, r = RECIPES[i]; if (!r || p.dead) return;
  if (r.lv && p.lvl < r.lv){ log('Lv ' + r.lv + ' 필요', '#e88'); return; }
  if (r.bench && !benchNear(p)){ log('제작대 근처에서만 만들 수 있다', '#e88'); return; }
  if (!hasCost(p, r.cost)){ log('재료 부족: ' + costTxt(r.cost), '#e88'); return; }
  if (r.weapon != null && p.wh[r.weapon]){ log('이미 가지고 있다', '#aaa'); return; }
  if (r.armor != null && p.armor >= r.armor){ log('이미 더 좋은 방어구를 입고 있다', '#aaa'); return; }
  payCost(p, r.cost); sfx('build');
  if (r.give) for (const k in r.give) p.inv[k] += r.give[k];
  if (r.weapon != null){ p.wh[r.weapon] = true; p.wm[r.weapon] = wStat(p, r.weapon).mag; banner(W[r.weapon].name + ' 제작!', '#ffd860'); }
  if (r.armor != null){ p.armor = r.armor; banner(ARMOR_NAME[r.armor] + ' 착용!', '#ffd860'); }
  log(r.n + ' 제작 완료', '#8f8'); gainXp(r.weapon != null ? 25 : 2); updatePanels();
}
const upCost = l => ({scrap: 4 + 4 * l, parts: l});
function upgradeWeapon(i){
  const p = G.me, l = p.wl[i]; if (!p.wh[i] || l >= 5) return;
  if (!benchNear(p)){ log('제작대 근처에서만 강화할 수 있다', '#e88'); return; }
  const c = upCost(l); if (!hasCost(p, c)){ log('재료 부족: ' + costTxt(c), '#e88'); return; }
  payCost(p, c); p.wl[i]++; sfx('level'); log(W[i].name + ' 강화 +' + p.wl[i], '#ffd860'); gainXp(8); updatePanels();
}

// ---------- 상호작용 ----------
function findInteract(){
  const p = G.me; if (!p || p.dead) return null;
  // 구조물
  let bs = null, bd = 22;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++){
    const tx = Math.floor(p.x / TS) + ox, ty = Math.floor(p.y / TS) + oy, s = G.structs.get(tileKey(tx, ty));
    if (!s || !['chest', 'bench', 'bed', 'farm', 'rain', 'ammo', 'turret', 'fturret'].includes(s.k)) continue;
    const d = dist(p.x, p.y, tx * TS + 8, ty * TS + 8); if (d < bd){ bd = d; bs = s; }
  }
  if (bs) return {type: 'struct', s: bs};
  // 상자
  let bc = null; bd = 20;
  for (const c of cratesNear(p.x, p.y, 24)){ if (G.opened.has(c.id)) continue; const d = dist(c.x, c.y, p.x, p.y); if (d < bd){ bd = d; bc = c; } }
  if (bc) return {type: 'crate', c: bc};
  // 차량
  for (const [ox, oy] of [[Math.cos(p.ang) * 12, Math.sin(p.ang) * 12], [10, 0], [-10, 0], [0, 10], [0, -10]]){
    const tx = Math.floor((p.x + ox) / TS), ty = Math.floor((p.y + oy) / TS);
    if (getTile(tx, ty) === CAR){ const [hx, hy] = carHead(tx, ty), id = 'car:' + hx + ',' + hy; if (!G.opened.has(id)) return {type: 'car', id, x: tx * TS + 8, y: ty * TS + 8}; }
  }
  for (const [ox, oy] of [[Math.cos(p.ang) * 12, Math.sin(p.ang) * 12], [10, 0], [-10, 0], [0, 10], [0, -10]])
    if (tileAtPx(p.x + ox, p.y + oy) === WATER) return {type: 'water'};
  return null;
}
function interactLabel(it){
  if (!it) return '';
  if (it.type === 'crate') return it.c.kind === 'supply' ? '보급 상자 열기' : '상자 뒤지기';
  if (it.type === 'car') return '차량 뒤지기';
  if (it.type === 'water') return '연못 물 마시기';
  const s = it.s, d = s.data;
  return {chest: '보관함 열기', bench: '제작대 사용', bed: isNight() && auth() ? '잠자기 / 부활 지점 설정' : '부활 지점 설정',
    farm: (d.g || 0) >= 1 ? '작물 수확' : '자라는 중 ' + Math.floor((d.g || 0) * 100) + '%',
    rain: '물 받기 (' + Math.floor(d.w || 0) + ')',
    ammo: (() => { const o = d.o || {}, tot = (o.bullet || 0) + (o.shell || 0) + (o.rifle || 0); return (tot ? '탄약 꺼내기 (' + tot + ') · ' : '') + '고철 넣기 (보관 ' + (d.s || 0) + ')'; })(), turret: '권총탄 장전 (' + (d.ammo || 0) + ')', fturret: '연료 장전 (' + (d.ammo || 0) + ')'}[s.k] || '';
}
function interact(){
  const p = G.me; if (p.useT > 0 || p.dead) return;
  const it = findInteract();
  if (!it){ log('주변에 상호작용할 것이 없다', '#999'); return; }
  if (it.type === 'crate'){ const sup = it.c.kind === 'supply'; p.search = {id: it.c.id, x: it.c.x, y: it.c.y, t: 0, need: (sup ? 2 : 1.1) / searchMul(p)}; return; }
  if (it.type === 'car'){ p.search = {id: it.id, x: it.x, y: it.y, t: 0, need: 1.4 / searchMul(p)}; return; }
  if (it.type === 'water'){
    p.useT = 0.8; p.thirst = Math.min(100, p.thirst + 30); sfx('drink');
    if (Math.random() < 0.3){ p.hp -= 6; hurtFlash = 0.2; log('흙탕물… 배가 아프다 (-6 체력)', '#d9a'); if (p.hp <= 0) playerDie(); } else log('연못 물을 마셨다 (+30 갈증)', '#8cf');
    return;
  }
  const s = it.s; p.useT = 0.4;
  if (s.k === 'chest') openChest(s);
  else if (s.k === 'bench') openPanel('craft');
  else if (s.k === 'bed'){
    p.spawn = {x: s.x * TS + 8, y: s.y * TS + 8}; log('부활 지점을 침대로 설정했다', '#8f8');
    if (isNight() && auth()){
      const danger = G.zombies.some(z => z.alert > 0 && dist(z.x, z.y, p.x, p.y) < 260);
      if (danger) log('근처에 좀비가 있어 잠들 수 없다!', '#e88');
      else { G.tod = 0.999; p.hunger = Math.max(5, p.hunger - 25); p.thirst = Math.max(5, p.thirst - 30); p.hp = maxHp(p); log('푹 잤다. 체력 회복', '#8f8'); }
    }
  }
  else if (s.k === 'farm') hostDo('sact', {key: s.key, op: 'harvest'});
  else if (s.k === 'rain') hostDo('sact', {key: s.key, op: 'collect'});
  else if (s.k === 'ammo'){
    const o = s.data.o || {}, tot = (o.bullet || 0) + (o.shell || 0) + (o.rifle || 0);
    if (tot > 0){ hostDo('sact', {key: s.key, op: 'collect'}); if (!auth()) s.data.o = {}; }
    const n = Math.min(p.inv.scrap, 30 - (s.data.s || 0));
    if (n > 0){ p.inv.scrap -= n; hostDo('sact', {key: s.key, op: 'load', n}); if (!auth()) s.data.s = (s.data.s || 0) + n; log('탄약 제조기에 고철 ' + n + '개 넣음 (12초마다 탄약 생산)', '#ffd860'); sfx('reload'); }
    else if (!tot) log(p.inv.scrap ? '제조기가 가득 찼다 (고철 30)' : '넣을 고철이 없다', '#e88');
  }
  else if (s.k === 'turret' || s.k === 'fturret'){
    const am = s.k === 'turret' ? 'bullet' : 'fuel', n = Math.min(p.inv[am], s.k === 'turret' ? 40 : 60);
    if (n <= 0){ log(INAME[am] + '이(가) 없다', '#e88'); return; }
    p.inv[am] -= n; hostDo('sact', {key: s.key, op: 'fill', n}); log(ST[s.k].n + '에 ' + INAME[am] + ' ' + n + ' 장전', '#ffd860'); sfx('reload');
  }
}
function useItem(a){
  const p = G.me, inv = p.inv; if (G.mode !== 'play' || p.dead) return;
  if (a === 'eat'){ if (inv.food <= 0) return log('먹을 게 없다', '#e88'); if (p.hunger >= 99) return log('배부르다', '#aaa'); inv.food--; p.hunger = Math.min(100, p.hunger + 40); sfx('eat'); log('통조림을 먹었다 (+40 허기)', '#fc8'); }
  else if (a === 'drink'){ if (inv.water <= 0) return log('물이 없다 — 연못/빗물 수집기', '#e88'); if (p.thirst >= 99) return log('목마르지 않다', '#aaa'); inv.water--; p.thirst = Math.min(100, p.thirst + 45); sfx('drink'); log('물을 마셨다 (+45 갈증)', '#8cf'); }
  else if (a === 'heal' || a === 'medkit'){
    const mh = maxHp(p); if (p.hp >= mh) return log('다친 곳이 없다', '#aaa');
    const useMed = inv.medkit > 0 && (a === 'medkit' || inv.bandage <= 0 || p.hp < mh * 0.45);
    if (useMed){ inv.medkit--; p.hp = Math.min(mh, p.hp + 60 * healMul(p)); sfx('heal'); log('구급상자 사용', '#8f8'); }
    else if (inv.bandage > 0){ inv.bandage--; p.hp = Math.min(mh, p.hp + 22 * healMul(p)); sfx('heal'); log('붕대를 감았다', '#8f8'); }
    else log('치료 도구가 없다 (천 2개로 붕대 제작)', '#e88');
  }
}

// ---------- 권한 측 요청 처리 (solo·host 는 바로 실행, guest 는 호스트로 전송) ----------
function hostDo(t, m){
  if (auth()) applyAction(G.me.id, Object.assign({t}, m));
  else NET.toHost(Object.assign({t}, m));
}
function applyAction(pid, m){
  switch (m.t){
    case 'mel': applyMelee(pid, m.x, m.y, m.a, m.d, m.r); break;
    case 'open': applyOpen(pid, m.id, m.b || 0); break;
    case 'pick': applyPick(pid, m.id); break;
    case 'build': applyBuild(pid, m.x, m.y, m.k, m.hp, m.c); break;
    case 'demo': applyDemo(pid, m.key); break;
    case 'sact': applySAct(pid, m.key, m.op, m); break;
    case 'drop': dropItem(m.x, m.y, 'bag', 1, m.inv); break;
  }
}

// ---------- 낮/밤 ----------
function darkness(){
  const t = G.tod;
  if (t < 0.52) return 0; if (t < 0.62) return (t - 0.52) / 0.1 * 0.86; if (t < 0.92) return 0.86; return (1 - (t - 0.92) / 0.08) * 0.86;
}
function clockStr(){ const h = (6 + G.tod * 24) % 24, hh = h | 0, mm = ((h - hh) * 60) | 0; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }
function onNewDay(){
  G.day++; sfx('day'); banner('DAY ' + G.day, '#f0d890'); log(G.day + '일째 아침이 밝았다', '#f0d890');
  if (G.me && !G.me.dead) gainXp(25);
  netEv({t:'msg', s: G.day + '일째 아침', c: '#f0d890', day: 1});
  if (!auth()) return;
  const ps = alivePlayers(); if (!ps.length) return;
  const p = pick(ps);
  for (let k = 0; k < 80; k++){
    const a = Math.random() * Math.PI * 2, d = rand(18, 40) * TS, tx = Math.floor((p.x + Math.cos(a) * d) / TS), ty = Math.floor((p.y + Math.sin(a) * d) / TS);
    if (solidAt(tx, ty, false) || isStructT(getTile(tx, ty))) continue;
    const c = {id: 'sup' + G.day + '_' + (G.nextId++), x: tx * TS + 8, y: ty * TS + 8, kind: 'supply', tier: zLevelAt(tx * TS, ty * TS) + 1};
    G.dyn.push(c); netEv({t:'dyn', c});
    log('✈ 보급품이 투하되었다! (지도의 노란 점)', '#ffd860'); netEv({t:'msg', s: '✈ 보급품 투하! (지도의 노란 점)', c: '#ffd860'});
    break;
  }
  saveGame();
}
function onNightStart(){
  sfx('night'); banner('밤이 온다…', '#e05040'); log('어둠 속에서 놈들이 몰려온다', '#e88');
  if (!auth()) return;
  netEv({t:'msg', s: '밤이 온다…', c: '#e05040', night: 1});
  for (const p of alivePlayers()){ const n = 4 + G.day * 2 + Math.floor(zLevelAt(p.x, p.y) * 1.5); for (let k = 0; k < n; k++) spawnNear(p, 260, 380, true); }
}

// ---------- 저장 / 불러오기 ----------
const SAVE_KEY = 'lastdays2_world', CHAR_KEY = 'lastdays2_char';
function serPlayer(p){
  return {name: p.name, job: p.job, jacket: p.jacket, x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, hunger: p.hunger, thirst: p.thirst, weapon: p.weapon,
    wh: p.wh, wm: p.wm, wl: p.wl, armor: p.armor, inv: p.inv, lvl: p.lvl, xp: p.xp, sp: p.sp, sk: p.sk, kills: p.kills, spawn: p.spawn};
}
function loadPlayer(id, o){
  const p = newPlayer(id, o.name, o.job, o.jacket);
  for (const k of ['x', 'y', 'hp', 'hunger', 'thirst', 'weapon', 'armor', 'lvl', 'xp', 'sp', 'kills', 'spawn']) if (o[k] != null) p[k] = o[k];
  for (const k of ['wh', 'wm', 'wl']) if (Array.isArray(o[k])) o[k].forEach((v, i) => { if (i < NW) p[k][i] = v; });
  if (o.inv) for (const k of INV_KEYS) p.inv[k] = o.inv[k] || 0;
  if (o.sk) for (const k in p.sk) p.sk[k] = clamp(o.sk[k] || 0, 0, 5);
  if (p.hp <= 0) p.hp = maxHp(p) * 0.5;
  return p;
}
function saveGame(){
  if (G.mode !== 'play' && G.mode !== 'pause') return;
  try {
    if (G.role === 'guest'){ localStorage.setItem(CHAR_KEY, JSON.stringify(serPlayer(G.me))); return; }
    const o = {v: 2, seed: G.seed, day: G.day, tod: G.tod, nextId: G.nextId, me: serPlayer(G.me),
      structs: [...G.structs.values()].map(s => [s.x, s.y, s.k, Math.round(s.hp), s.max, s.data]),
      diffs: [...G.diffs].map(([k, m]) => [k, [...m]]), opened: [...G.opened], res: [...G.res], dyn: G.dyn,
      items: G.items.filter(i => i.type === 'bag' || i.type[0] === 'w' || i.type.startsWith('armor')).map(i => [i.x, i.y, i.type, i.n, i.inv || null])};
    localStorage.setItem(SAVE_KEY, JSON.stringify(o));
    localStorage.setItem(CHAR_KEY, JSON.stringify(serPlayer(G.me)));
  } catch (e){ console.warn('저장 실패', e); }
}
function loadSave(){ try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e){ return null; } }
function loadChar(){ try { const s = localStorage.getItem(CHAR_KEY); return s ? JSON.parse(s) : null; } catch (e){ return null; } }
// 월드 데이터 적용 (불러오기 / 게스트 초기화 공용)
function applyWorldData(o){
  resetWorld(o.seed);
  G.day = o.day || 1; G.tod = o.tod != null ? o.tod : 0.06; G.nextId = o.nextId || 1;
  for (const [k, list] of o.diffs || []){ const m = new Map(list); G.diffs.set(k, m); }
  for (const id of o.opened || []) G.opened.add(id);
  for (const [k, v] of o.res || []) G.res.set(k, v);
  G.dyn = o.dyn || [];
  for (const [x, y, k, hp, max, data] of o.structs || []){ if (!ST[k]) continue; const s = placeStructAt(x, y, k, hp, data, null); s.max = max || hp; }
}
