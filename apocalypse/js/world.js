'use strict';
/* =========================================================
   world: 무한 청크 월드 / 바이옴 / 도시 구획 / 거점(POI) / 타일 렌더
   ========================================================= */
// 타일
const GRASS=0, DIRT=1, ROAD=2, LINEV=3, LINEH=4, FLOOR=5, WALL=6, WATER=7, TREE=8, CAR=9, RUBBLE=10, WALK=11,
      SAND=12, ROCK=13, MWALL=14, FENCE=15, TILEF=16, SWAMPG=17, DEADT=18, FARMD=19,
      S_WOOD=20, S_STONE=21, S_METAL=22, S_DOOR=23, S_OBJ=24, S_FLAT=25;
const SOLID = new Uint8Array(32); [WALL,WATER,TREE,CAR,ROCK,MWALL,FENCE,DEADT,S_WOOD,S_STONE,S_METAL,S_OBJ].forEach(t => SOLID[t] = 1);
const BBLOCK = new Uint8Array(32); [WALL,TREE,CAR,ROCK,MWALL,DEADT,S_WOOD,S_STONE,S_METAL].forEach(t => BBLOCK[t] = 1);
const isStructT = t => t >= 20;
// 바이옴
const CITY=0, PLAINS=1, FOREST=2, WASTE=3, SWAMP=4;
const BIOME_NAME = ['폐허 도시', '평원', '숲', '황무지', '늪지대'];

// 전역 게임 상태
const G = {
  seed: 0, S: 0, role: 'solo', mode: 'menu', day: 1, tod: 0.06, time: 0, me: null,
  players: new Map(), zombies: [], items: [], bullets: [], parts: [], flames: [],
  structs: new Map(), opened: new Set(), diffs: new Map(), res: new Map(), dyn: [], pois: new Map(), nextId: 1,
};

const tileKey = (tx, ty) => (tx + 30000) * 60000 + (ty + 30000);
const keyX = k => Math.floor(k / 60000) - 30000, keyY = k => (k % 60000) - 30000;
const chunkKey = (cx, cy) => (cx + 5000) * 10000 + (cy + 5000);

// ---------- 바이옴 / 도로 ----------
function biomeAt(tx, ty){
  const d = Math.hypot(tx, ty);
  let c = fbm(tx / 120 + 50, ty / 120, G.S + 11); if (d < 70) c = Math.max(c, 0.72 - d / 400);
  if (c > 0.6) return CITY;
  const m = fbm(tx / 85 + 100, ty / 85, G.S + 23);
  if (m > 0.64) return SWAMP; if (m > 0.5) return FOREST; if (m < 0.34) return WASTE; return PLAINS;
}
const blockBiomeCache = new Map();
function blockBiome(bx, by){
  const k = bx * 100003 + by; let v = blockBiomeCache.get(k);
  if (v === undefined){ v = biomeAt(bx * BS + 12, by * BS + 12); blockBiomeCache.set(k, v); }
  return v;
}
const blockCity = (bx, by) => blockBiome(bx, by) === CITY;
function roadVH(tx, ty){
  const bx = Math.floor(tx / BS), by = Math.floor(ty / BS), lx = tx - bx * BS, ly = ty - by * BS;
  const v = lx < 3 && (mod(bx, 4) === 0 || blockCity(bx - 1, by) || blockCity(bx, by));
  const h = ly < 3 && (mod(by, 4) === 0 || blockCity(bx, by - 1) || blockCity(bx, by));
  return [v, h, lx, ly];
}
const CAR_P = 0.03;
function carAt(tx, ty, vert){
  const lx = mod(tx, BS), ly = mod(ty, BS);
  if (vert){ if (lx === 1 || ly < 4 || ly > BS - 2) return false; return hash(tx, ty, G.S + 7) < CAR_P || (ly > 4 && hash(tx, ty - 1, G.S + 7) < CAR_P); }
  if (ly === 1 || lx < 4 || lx > BS - 2) return false; return hash(tx, ty, G.S + 7) < CAR_P || (lx > 4 && hash(tx - 1, ty, G.S + 7) < CAR_P);
}
// 차량 타일의 머리(루팅 ID 기준) 좌표
function carHead(tx, ty){
  const [v] = roadVH(tx, ty);
  if (hash(tx, ty, G.S + 7) < CAR_P) return [tx, ty, v];
  return v ? [tx, ty - 1, v] : [tx - 1, ty, v];
}

// ---------- 구획 스탬프 (건물 / 거점) ----------
const stampCache = new Map();
const POI_NAME = {start:'은신처', shop:'마트', hospital:'병원', police:'경찰서', military:'군 기지', gas:'주유소', farm:'농가', cabin:'오두막', camp:'캠프', apart:'아파트', scrap:'고물상'};
function blockStamp(bx, by){
  const key = bx * 100003 + by; let st = stampCache.get(key); if (st) return st;
  const t = new Uint8Array(BS * BS).fill(255), crates = [];
  const R = mulberry32((hash(bx, by, G.S + 77) * 4294967296) | 0);
  const biome = blockBiome(bx, by), cxw = bx * BS + 12, cyw = by * BS + 12, d = Math.hypot(cxw, cyw);
  const tier = clamp(1 + Math.floor(d / 160), 1, 6);
  const r = hash(bx, by, G.S + 5);
  const set = (x, y, v) => { if (x >= 4 && y >= 4 && x <= 22 && y <= 22) t[y * BS + x] = v; };
  const get = (x, y) => t[y * BS + x];
  const crate = (x, y, kind, tb) => { if (get(x, y) === 255 || get(x, y) === FLOOR || get(x, y) === TILEF || get(x, y) === DIRT || get(x, y) === GRASS)
    crates.push({id: bx + ',' + by + ',' + crates.length, x: (bx * BS + x) * TS + 8, y: (by * BS + y) * TS + 8, kind, tier: tier + (tb || 0)}); };
  const house = (x0, y0, w, h, o) => {
    o = o || {}; const wall = o.wall || WALL, floor = o.floor || FLOOR;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, (x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1) ? wall : floor);
    const sides = [0, 1, 2, 3].sort(() => R() - 0.5), nd = o.doors || (R() < 0.6 ? 2 : 1);
    for (let k = 0; k < nd; k++){
      const s = sides[k], wide = R() < 0.5 ? 2 : 1;
      if (s < 2){ const x = x0 + 1 + (R() * (w - 2 - wide) | 0), y = s === 0 ? y0 : y0 + h - 1; for (let q = 0; q < wide; q++) set(x + q, y, floor); }
      else { const y = y0 + 1 + (R() * (h - 2 - wide) | 0), x = s === 2 ? x0 : x0 + w - 1; for (let q = 0; q < wide; q++) set(x, y + q, floor); }
    }
    if (w >= 9 && !o.open){ const mx = x0 + (w / 2 | 0), gy = y0 + 1 + (R() * (h - 4) | 0); for (let y = y0 + 1; y < y0 + h - 1; y++) if (y !== gy && y !== gy + 1) set(mx, y, wall); }
    if (o.ruin || R() < 0.25){ for (let k = 0; k < 3 + (R() * 5 | 0); k++){ const e = R() * 4 | 0; let x, y;
      if (e < 2){ x = x0 + 1 + (R() * (w - 2) | 0); y = e === 0 ? y0 : y0 + h - 1; } else { y = y0 + 1 + (R() * (h - 2) | 0); x = e === 2 ? x0 : x0 + w - 1; }
      set(x, y, RUBBLE); } }
    const n = o.crates != null ? o.crates : 1 + (R() * 2.4 | 0);
    for (let k = 0; k < n; k++) crate(x0 + 1 + (R() * (w - 2) | 0), y0 + 1 + (R() * (h - 2) | 0), o.kind || 'house', o.tb);
  };
  const fits = (x0, y0, w, h) => { for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++){ if (x < 4 || y < 4 || x > 22 || y > 22) return false; if (get(x, y) !== 255) return false; } return true; };
  let kind = 'none';
  if (bx === 0 && by === 0){
    kind = 'start'; house(7, 7, 9, 8, {doors: 2, crates: 3, open: true});
  } else if (biome === CITY){
    if (r < 0.1){ kind = 'park'; for (let k = 0; k < 14; k++) set(5 + (R() * 17 | 0), 5 + (R() * 17 | 0), TREE); crate(13, 13, 'camp'); }
    else if (r < 0.2){ kind = 'ruin'; for (let k = 0; k < 2; k++){ const w = 6 + (R() * 5 | 0), h = 6 + (R() * 4 | 0), x0 = 5 + (R() * (17 - w) | 0), y0 = 5 + (R() * (17 - h) | 0); if (fits(x0, y0, w, h)) house(x0, y0, w, h, {ruin: true}); }
      for (let k = 0; k < 25; k++) set(5 + (R() * 17 | 0), 5 + (R() * 17 | 0), RUBBLE); }
    else if (r < 0.28){ kind = 'shop'; house(5, 6, 16, 12, {doors: 2, crates: 6, kind: 'shop', open: true}); }
    else if (r < 0.33){ kind = 'hospital'; house(5, 5, 17, 15, {floor: TILEF, doors: 2, crates: 6, kind: 'med', tb: 1}); }
    else if (r < 0.38){ kind = 'police'; house(6, 6, 14, 12, {doors: 1, crates: 5, kind: 'police', tb: 1}); }
    else if (r < 0.43){ kind = 'apart'; house(4, 4, 19, 19, {doors: 2, crates: 0});
      for (let x = 5; x < 22; x++) if (x % 6) set(x, 13, WALL); for (let y = 5; y < 22; y++) if (y % 6) set(13, y, WALL);
      for (let k = 0; k < 7; k++) crate(5 + (R() * 17 | 0), 5 + (R() * 17 | 0), 'house'); }
    else { kind = 'houses'; const n = 2 + (R() * 3 | 0);
      for (let k = 0; k < n * 4; k++){ const w = 6 + (R() * 5 | 0), h = 6 + (R() * 4 | 0), x0 = 4 + (R() * (19 - w) | 0), y0 = 4 + (R() * (19 - h) | 0);
        if (fits(x0, y0, w, h)) house(x0, y0, w, h); if (crates.length >= n * 2) break; } }
  } else if (biome === PLAINS){
    if (r < 0.06){ kind = 'farm'; house(6, 6, 8, 7, {crates: 2});
      for (let x = 5; x <= 21; x++){ set(x, 4, FENCE); set(x, 22, FENCE); } for (let y = 4; y <= 22; y++){ set(4, y, FENCE); set(22, y, y === 13 || y === 14 ? 255 : FENCE); }
      for (let y = 15; y < 21; y++) for (let x = 6; x < 20; x++) set(x, y, FARMD); crate(16, 8, 'farm'); }
    else if (r < 0.1 && (mod(bx, 4) === 0 || mod(by, 4) === 0)){ kind = 'gas'; house(8, 6, 9, 7, {crates: 3, kind: 'shop', doors: 2});
      for (const x of [9, 12, 15]) set(x, 17, MWALL); crate(19, 18, 'car'); }
  } else if (biome === FOREST){
    if (r < 0.07){ kind = 'cabin'; house(9, 9, 7, 6, {crates: 2}); }
    else if (r < 0.1){ kind = 'camp'; for (let y = 10; y < 16; y++) for (let x = 10; x < 16; x++) set(x, y, DIRT); crate(11, 11, 'camp'); crate(14, 13, 'camp'); }
  } else if (biome === WASTE){
    if (r < 0.05){ kind = 'military';
      for (let x = 4; x <= 22; x++){ set(x, 4, MWALL); set(x, 22, MWALL); } for (let y = 4; y <= 22; y++){ set(4, y, MWALL); set(22, y, MWALL); }
      for (const p of [12, 13, 14]){ set(p, 22, DIRT); set(4, p, DIRT); }
      for (let y = 5; y < 22; y++) for (let x = 5; x < 22; x++) if (get(x, y) === 255) set(x, y, DIRT);
      t.fill(255, 0, 0); // no-op 유지
      house(6, 6, 7, 6, {crates: 2, kind: 'mil', tb: 2, doors: 1}); house(14, 6, 7, 6, {crates: 2, kind: 'mil', tb: 2, doors: 1});
      house(7, 14, 12, 6, {crates: 3, kind: 'mil', tb: 2, doors: 2}); }
    else if (r < 0.12){ kind = 'scrap'; for (let k = 0; k < 16; k++) set(5 + (R() * 17 | 0), 5 + (R() * 17 | 0), CAR); for (let k = 0; k < 4; k++) crate(5 + (R() * 17 | 0), 5 + (R() * 17 | 0), 'car', 1); }
  } else if (biome === SWAMP){
    if (r < 0.06){ kind = 'cabin'; for (let y = 7; y < 18; y++) for (let x = 7; x < 18; x++) set(x, y, SWAMPG); house(9, 9, 7, 6, {crates: 2}); }
  }
  st = {t, crates, kind, tier, bx, by, biome};
  stampCache.set(key, st);
  if (POI_NAME[kind]) G.pois.set(key, {x: cxw, y: cyw, kind});
  return st;
}

// ---------- 타일 생성 ----------
function genTile(tx, ty){
  const [v, h, lx, ly] = roadVH(tx, ty);
  if (v || h){
    if (v && h) return ROAD;
    if (v){ if (lx === 1) return LINEV; return carAt(tx, ty, true) ? CAR : ROAD; }
    if (ly === 1) return LINEH; return carAt(tx, ty, false) ? CAR : ROAD;
  }
  const bx = Math.floor(tx / BS), by = Math.floor(ty / BS);
  const sv = blockStamp(bx, by).t[ly * BS + lx]; if (sv !== 255) return sv;
  if (blockCity(bx, by) && (lx === 3 || ly === 3 || lx === BS - 1 || ly === BS - 1)) return WALK;
  const b = biomeAt(tx, ty), n1 = hash(tx, ty, G.S + 41);
  switch (b){
    case CITY: if (n1 < 0.015) return TREE; if (n1 < 0.022) return RUBBLE; return fbm(tx / 8, ty / 8, G.S) > 0.6 ? DIRT : GRASS;
    case PLAINS: if (fbm(tx / 14, ty / 14, G.S + 37) > 0.74) return WATER; if (n1 < 0.03) return TREE; if (n1 < 0.042) return ROCK; return fbm(tx / 10, ty / 10, G.S) > 0.62 ? DIRT : GRASS;
    case FOREST: { if (fbm(tx / 14, ty / 14, G.S + 37) > 0.76) return WATER; const f = fbm(tx / 12, ty / 12, G.S + 99); if (n1 < (f > 0.5 ? 0.42 : 0.18)) return TREE; if (n1 > 0.992) return ROCK; return GRASS; }
    case WASTE: if (n1 < 0.02) return DEADT; if (n1 < 0.055) return ROCK; return fbm(tx / 9, ty / 9, G.S + 3) > 0.5 ? SAND : DIRT;
    case SWAMP: if (fbm(tx / 9, ty / 9, G.S + 31) > 0.57) return WATER; if (n1 < 0.1) return TREE; if (n1 < 0.14) return DEADT; return SWAMPG;
  }
  return GRASS;
}

// ---------- 청크 ----------
const chunks = new Map();
let lastCh = null, cvList = [];
function genChunk(cx, cy){
  const t = new Uint8Array(CH * CH);
  for (let ly = 0; ly < CH; ly++) for (let lx = 0; lx < CH; lx++) t[ly * CH + lx] = genTile(cx * CH + lx, cy * CH + ly);
  const dm = G.diffs.get(chunkKey(cx, cy)); if (dm) for (const [i, v] of dm) t[i] = v;
  const ch = {cx, cy, t, cv: null, ex: new Uint8Array(CH * CH)};
  chunks.set(chunkKey(cx, cy), ch);
  for (const s of G.structs.values()) if ((s.x >> 5) === cx && (s.y >> 5) === cy){ const i = (s.y & 31) * CH + (s.x & 31); s.under = t[i]; t[i] = ST[s.k].tile; }
  return ch;
}
function getChunk(cx, cy){
  if (lastCh && lastCh.cx === cx && lastCh.cy === cy) return lastCh;
  let ch = chunks.get(chunkKey(cx, cy)); if (!ch) ch = genChunk(cx, cy);
  lastCh = ch; return ch;
}
function getTile(tx, ty){ const ch = getChunk(tx >> 5, ty >> 5); return ch.t[(ty & 31) * CH + (tx & 31)]; }
const tileAtPx = (px, py) => getTile(Math.floor(px / TS), Math.floor(py / TS));
const solidAt = (tx, ty, zombie) => { const t = getTile(tx, ty); return SOLID[t] === 1 || (zombie && t === S_DOOR); };
// 타일 변경: record=true면 저장/동기화용 diff에 기록
function setTile(tx, ty, v, record){
  const ch = getChunk(tx >> 5, ty >> 5), i = (ty & 31) * CH + (tx & 31);
  ch.t[i] = v;
  if (record){ const k = chunkKey(ch.cx, ch.cy); let m = G.diffs.get(k); if (!m){ m = new Map(); G.diffs.set(k, m); } m.set(i, v); }
  if (ch.cv) drawTileTo(ch.cv.getContext('2d'), tx & 31, ty & 31, tx, ty, v);
}
function resetWorld(seed){
  G.seed = seed; G.S = seed % 10007;
  chunks.clear(); stampCache.clear(); blockBiomeCache.clear(); lastCh = null; cvList = [];
  G.structs = new Map(); G.opened = new Set(); G.diffs = new Map(); G.res = new Map(); G.dyn = []; G.pois = new Map();
}

// ---------- 타일 그리기 ----------
function groundFor(tx, ty){
  const b = biomeAt(tx, ty);
  return b === WASTE ? SAND : b === SWAMP ? SWAMPG : GRASS;
}
function drawBase(g, t, X, Y, tx, ty){
  let n = 0; const r = () => hash(tx * 31 + (n++), ty * 17 - n * 3, G.S);
  const P = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(X + x, Y + y, w, h); };
  switch (t){
    case GRASS:
      P('#4a5b2b', 0, 0, 16, 16);
      for (let k = 0; k < 12; k++) P(r() < 0.5 ? '#56692f' : '#3e4d24', r() * 16 | 0, r() * 16 | 0);
      if (r() < 0.25){ const x = r() * 14 | 0, y = 2 + r() * 12 | 0; P('#6a7a36', x, y - 2, 1, 3); P('#6a7a36', x + 1, y - 1, 1, 2); }
      if (r() < 0.06) P('#8a7a4a', r() * 15 | 0, r() * 15 | 0, 2, 1);
      break;
    case SWAMPG:
      P('#3a4626', 0, 0, 16, 16);
      for (let k = 0; k < 12; k++) P(r() < 0.5 ? '#44522c' : '#2e3a1e', r() * 16 | 0, r() * 16 | 0);
      if (r() < 0.2) P('#2a3a30', r() * 12 | 0, r() * 14 | 0, 4, 2);
      break;
    case DIRT: case FARMD:
      P('#6a5a3c', 0, 0, 16, 16);
      for (let k = 0; k < 12; k++) P(r() < 0.5 ? '#7a6a48' : '#5a4b31', r() * 16 | 0, r() * 16 | 0);
      if (t === FARMD){ for (let y = 2; y < 16; y += 5){ P('#4e3f28', 0, y, 16, 2); if (r() < 0.6) P('#5a7a2a', r() * 14 | 0, y - 1, 2, 1); } }
      else if (r() < 0.3) P('#8a8070', r() * 14 | 0, r() * 14 | 0, 2, 2);
      break;
    case SAND:
      P('#a08a5c', 0, 0, 16, 16);
      for (let k = 0; k < 12; k++) P(r() < 0.5 ? '#b09a6a' : '#8e784e', r() * 16 | 0, r() * 16 | 0);
      if (r() < 0.15) P('#7a6a4a', r() * 13 | 0, r() * 15 | 0, 3, 1);
      break;
    case ROAD: case LINEV: case LINEH: case CAR:
      P('#37383b', 0, 0, 16, 16);
      for (let k = 0; k < 10; k++) P(r() < 0.5 ? '#3f4044' : '#2f3033', r() * 16 | 0, r() * 16 | 0);
      if (r() < 0.3){ let x = r() * 16 | 0, y = r() * 16 | 0; for (let k = 0; k < 6; k++){ P('#252527', x, y); x = clamp(x + (r() * 3 | 0) - 1, 0, 15); y = clamp(y + 1, 0, 15); } }
      if (t === LINEV && mod(ty, 2) === 0) for (let y = 2; y < 14; y++) if (r() > 0.15) P('#a89a4a', 7, y, 2, 1);
      if (t === LINEH && mod(tx, 2) === 0) for (let x = 2; x < 14; x++) if (r() > 0.15) P('#a89a4a', x, 7, 1, 2);
      break;
    case WALK:
      P('#77746c', 0, 0, 16, 16);
      P('#66635c', 0, 0, 16, 1); P('#66635c', 0, 8, 16, 1); P('#66635c', 0, 0, 1, 16); P('#66635c', 8, 0, 1, 16);
      for (let k = 0; k < 8; k++) P(r() < 0.5 ? '#827f76' : '#6a675f', r() * 16 | 0, r() * 16 | 0);
      break;
    case FLOOR: case RUBBLE:
      P('#6b5843', 0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4){ P('#57462f', 0, y + 3, 16, 1); P('#57462f', (r() * 14 | 0) + 1, y, 1, 3); }
      for (let k = 0; k < 6; k++) P('#7a6650', r() * 16 | 0, r() * 16 | 0);
      if (t === RUBBLE) for (let k = 0; k < 7; k++) P(r() < 0.5 ? '#6e6a64' : '#4a4743', r() * 14 | 0, r() * 14 | 0, 2 + (r() * 2 | 0), 2);
      break;
    case TILEF:
      P('#bab6aa', 0, 0, 16, 16); P('#a29e92', 0, 0, 16, 1); P('#a29e92', 0, 8, 16, 1); P('#a29e92', 0, 0, 1, 16); P('#a29e92', 8, 0, 1, 16);
      for (let k = 0; k < 5; k++) P(r() < 0.7 ? '#9a968a' : '#7a3a30', r() * 16 | 0, r() * 16 | 0);
      break;
    case WALL:
      P('#5d4c40', 0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4){ P('#43362e', 0, y, 16, 1); const off = (y / 4) % 2 ? 4 : 0; for (let x = off; x < 16; x += 8) P('#43362e', x, y, 1, 4); }
      P('#7a6858', 0, 1, 16, 1); for (let k = 0; k < 4; k++) P('#3a2e26', r() * 15 | 0, r() * 15 | 0, 2, 1);
      break;
    case MWALL:
      P('#6a6c66', 0, 0, 16, 16); P('#85877f', 0, 0, 16, 2); P('#4a4c46', 0, 14, 16, 2);
      for (let x = 0; x < 16; x += 8) P('#55574f', x, 2, 1, 12);
      if (mod(tx + ty, 3) === 0){ P('#b0902a', 2, 6, 12, 2); }
      break;
    case WATER:
      P('#25404f', 0, 0, 16, 16);
      for (let k = 0; k < 5; k++) P('#2f5263', r() * 12 | 0, r() * 16 | 0, 3, 1);
      for (let k = 0; k < 4; k++) P('#1d3442', r() * 16 | 0, r() * 16 | 0);
      break;
  }
}
function drawTileTo(g, lx, ly, tx, ty, t){
  const X = lx * TS, Y = ly * TS;
  let base = t;
  if (t === TREE || t === ROCK || t === DEADT || t === FENCE) base = groundFor(tx, ty);
  else if (isStructT(t)){ const s = G.structs.get(tileKey(tx, ty)); base = s ? s.under : GRASS; if (isStructT(base)) base = GRASS; }
  drawBase(g, base, X, Y, tx, ty);
  if (t === TREE) g.drawImage(SPR.trees[(hash(tx, ty, G.S + 1) * 4) | 0], X, Y);
  else if (t === DEADT) g.drawImage(SPR.dead[(hash(tx, ty, G.S + 1) * 4) | 0], X, Y);
  else if (t === ROCK){
    const R = mulberry32(tx * 7919 + ty);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(X + 9, Y + 10, 6, 4, 0, 0, 7); g.fill();
    g.fillStyle = '#6e6a62'; g.beginPath(); g.ellipse(X + 8, Y + 8, 6 + R() * 1.5, 5, 0, 0, 7); g.fill();
    g.fillStyle = '#8e8a80'; g.fillRect(X + 4, Y + 5, 5, 2); g.fillStyle = '#56524a'; g.fillRect(X + 6, Y + 11, 6, 1);
  } else if (t === FENCE){
    g.fillStyle = '#6a5030'; for (let x = 1; x < 16; x += 5) g.fillRect(X + x, Y + 2, 2, 12);
    g.fillStyle = '#8a6a40'; g.fillRect(X, Y + 5, 16, 2); g.fillRect(X, Y + 10, 16, 2);
  } else if (t === CAR){
    const [hx, hy, v] = carHead(tx, ty), head = hx === tx && hy === ty;
    const col = ['#6b3a2a', '#3a4a5a', '#5a5a3a', '#7a7a72', '#4a2a2a'][(hash(hx, hy, 9) * 5) | 0];
    g.fillStyle = '#141414';
    if (v){ g.fillRect(X + 1, Y + (head ? 0 : 0), 14, 16); g.fillStyle = col; g.fillRect(X + 2, Y + (head ? 1 : 0), 12, head ? 15 : 15);
      g.fillStyle = '#1c2228'; g.fillRect(X + 4, Y + (head ? 6 : 4), 8, head ? 5 : 4); }
    else { g.fillRect(X, Y + 1, 16, 14); g.fillStyle = col; g.fillRect(X + (head ? 1 : 0), Y + 2, 15, 12);
      g.fillStyle = '#1c2228'; g.fillRect(X + (head ? 6 : 4), Y + 4, head ? 5 : 4, 8); }
    const R = mulberry32(tx * 99 + ty); for (let k = 0; k < 4; k++){ g.fillStyle = R() < 0.5 ? '#8a4a20' : '#5a2a10'; g.fillRect(X + 2 + (R() * 11 | 0), Y + 2 + (R() * 11 | 0), 2, 1); }
  }
}
function chunkCanvas(ch){
  if (ch.cv) return ch.cv;
  const c = document.createElement('canvas'); c.width = CH * TS; c.height = CH * TS; const g = c.getContext('2d');
  for (let ly = 0; ly < CH; ly++) for (let lx = 0; lx < CH; lx++) drawTileTo(g, lx, ly, ch.cx * CH + lx, ch.cy * CH + ly, ch.t[ly * CH + lx]);
  ch.cv = c; cvList.push(ch);
  if (cvList.length > 40){ const old = cvList.shift(); if (old !== ch) old.cv = null; }
  return c;
}
// 피/시체 데칼은 청크 캔버스에 직접 그림
function decalCtx(px, py){ const ch = chunks.get(chunkKey(Math.floor(px / TS) >> 5, Math.floor(py / TS) >> 5)); return ch && ch.cv ? [ch.cv.getContext('2d'), ch.cx * CH * TS, ch.cy * CH * TS] : null; }
function paintBlood(x, y, col, sz){
  if (SOLID[tileAtPx(x, y)]) return; const d = decalCtx(x, y); if (!d) return;
  d[0].fillStyle = col; d[0].fillRect((x - d[1]) | 0, (y - d[2]) | 0, sz, sz);
}
function paintCorpse(x, y, ang, type){
  const d = decalCtx(x, y); if (!d) return; const g = d[0];
  g.save(); g.translate(Math.round(x - d[1]), Math.round(y - d[2])); g.rotate(ang + rand(-0.6, 0.6));
  const s = ZDEF[type] ? ZDEF[type].scale : 1; g.scale(s, s);
  g.fillStyle = 'rgba(70,8,8,0.7)'; g.fillRect(-7, -6, 13, 12);
  const sp = SPR['zd_' + type] || SPR.zd_walker; g.drawImage(sp, -sp.width / 2 | 0, -sp.height / 2 | 0);
  g.restore();
}

// ---------- 미니맵 색 ----------
const MMCOL = [];
[[GRASS,[74,91,43]],[DIRT,[106,90,60]],[ROAD,[56,57,60]],[LINEV,[56,57,60]],[LINEH,[56,57,60]],[FLOOR,[122,101,80]],[WALL,[30,24,20]],
 [WATER,[43,82,102]],[TREE,[38,56,26]],[CAR,[107,58,42]],[RUBBLE,[107,88,67]],[WALK,[119,116,108]],[SAND,[160,138,92]],[ROCK,[110,106,98]],
 [MWALL,[60,62,58]],[FENCE,[106,80,48]],[TILEF,[186,182,170]],[SWAMPG,[58,70,38]],[DEADT,[74,58,42]],[FARMD,[90,74,44]],
 [S_WOOD,[176,124,70]],[S_STONE,[150,150,150]],[S_METAL,[120,140,160]],[S_DOOR,[200,150,80]],[S_OBJ,[220,190,90]],[S_FLAT,[200,170,100]]].forEach(([t, c]) => MMCOL[t] = c);
function revealAround(px, py, R){
  const tx0 = Math.floor(px / TS), ty0 = Math.floor(py / TS);
  for (let y = ty0 - R; y <= ty0 + R; y++) for (let x = tx0 - R; x <= tx0 + R; x++){
    if ((x - tx0) ** 2 + (y - ty0) ** 2 > R * R) continue;
    getChunk(x >> 5, y >> 5).ex[(y & 31) * CH + (x & 31)] = 1;
  }
}
// 범위를 이미지로 (미니맵 / 큰 지도)
function drawMapImage(img, cx, cy, size){
  const d = img.data, half = size >> 1;
  for (let y = 0; y < size; y++){
    const ty = cy - half + y;
    for (let x = 0; x < size; x++){
      const tx = cx - half + x, o = (y * size + x) * 4;
      const ch = chunks.get(chunkKey(tx >> 5, ty >> 5));
      const i = (ty & 31) * CH + (tx & 31);
      if (ch && ch.ex[i]){ const c = MMCOL[ch.t[i]] || [0, 0, 0]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; }
      else { d[o] = 10; d[o + 1] = 10; d[o + 2] = 8; }
      d[o + 3] = 255;
    }
  }
}
