// ================= WORLD GENERATION =================
'use strict';

const SPAWN = { x: MAPW / 2, y: MAPH / 2 };

function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) return 3; // out of bounds = water
  return G.terrain[tkey(x, y)];
}
function isLand(x, y) { return terrainAt(x, y) !== 3; }
function oreAt(x, y) {
  if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) return 0;
  return G.oreType[tkey(x, y)];
}
function oreAmtAt(x, y) {
  if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) return 0;
  return G.oreAmt[tkey(x, y)];
}
function takeOre(x, y, n) {
  const k = tkey(x, y);
  const left = Math.max(0, G.oreAmt[k] - n);
  G.oreAmt[k] = left;
  G.oreDelta[k] = left;
  if (left === 0) markChunkDirty(x, y);
  return left;
}
const ORE_NAMES = [null, 'iron_ore', 'copper_ore', 'coal', 'stone'];
const ORE_SPRITE = [null, 'ore_iron', 'ore_copper', 'ore_coal', 'ore_stone'];

function genWorld(seed) {
  G.seed = seed;
  G.terrain = new Uint8Array(MAPW * MAPH);
  G.tvar = new Uint8Array(MAPW * MAPH);
  G.oreType = new Uint8Array(MAPW * MAPH);
  G.oreAmt = new Uint16Array(MAPW * MAPH);
  G.oreDelta = {};
  G.ents = []; G.grid = new Map();
  G.biters = []; G.bullets = []; G.particles = []; G.floaties = [];

  const S = seed;
  // terrain
  for (let y = 0; y < MAPH; y++) for (let x = 0; x < MAPW; x++) {
    const k = tkey(x, y);
    // border fade to water
    const edge = Math.min(x, y, MAPW - 1 - x, MAPH - 1 - y);
    const edgeF = clamp(edge / 14, 0, 1);
    let e = fbm(x / 42, y / 42, S, 4) * edgeF;
    // keep spawn area on land
    const ds = Math.hypot(x - SPAWN.x, y - SPAWN.y);
    if (ds < 24) e = Math.max(e, lerp(0.55, e, ds / 24));
    const moist = fbm(x / 31 + 99, y / 31, S + 5000, 3);
    let t;
    if (e < 0.34) t = 3;                 // water
    else if (e < 0.375) t = 2;           // sand shore
    else if (moist < 0.38) t = 1;        // dirt
    else t = 0;                          // grass
    G.terrain[k] = t;
    G.tvar[k] = (hash2(x, y, S + 7) * 8) | 0;
  }

  // ore patches
  const rng = mulberry32(S ^ 0x9E3779B9);
  function orePatch(type, cx, cy, rad, rich) {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      if (x < 1 || y < 1 || x >= MAPW - 1 || y >= MAPH - 1) continue;
      const d = Math.hypot(x - cx, y - cy) / rad;
      if (d > 1) continue;
      const n = fbm(x / 6, y / 6, S + type * 131, 2);
      if (d + n * 0.35 > 1.05) continue;
      const k = tkey(x, y);
      if (G.terrain[k] === 3) continue;
      G.oreType[k] = type;
      G.oreAmt[k] = Math.max(60, Math.floor(rich * (1 - d * 0.7) * (0.7 + n)));
    }
  }
  // guaranteed starter patches near spawn
  const starter = [[1, -14, -8], [2, 12, -12], [3, -10, 12], [4, 13, 10]];
  for (const [type, ox, oy] of starter)
    orePatch(type, SPAWN.x + ox + rng() * 4, SPAWN.y + oy + rng() * 4, 5.5 + rng() * 2, 900);
  // scattered patches
  for (let i = 0; i < 46; i++) {
    const type = 1 + (i % 4);
    let x, y, tries = 0;
    do { x = 12 + rng() * (MAPW - 24); y = 12 + rng() * (MAPH - 24); tries++; }
    while (tries < 30 && (Math.hypot(x - SPAWN.x, y - SPAWN.y) < 30 || !isLand(x | 0, y | 0)));
    const dist = Math.hypot(x - SPAWN.x, y - SPAWN.y);
    orePatch(type, x, y, 5 + rng() * 6, 700 + dist * 14);
  }

  // trees (forest noise) & rocks
  for (let y = 2; y < MAPH - 2; y++) for (let x = 2; x < MAPW - 2; x++) {
    const k = tkey(x, y);
    if (G.terrain[k] !== 0 || G.oreType[k]) continue;
    if (G.grid.has(k)) continue;
    const ds = Math.hypot(x - SPAWN.x, y - SPAWN.y);
    if (ds < 7) continue; // clear spawn
    const forest = fbm(x / 23, y / 23, S + 900, 3);
    const h = hash2(x, y, S + 33);
    if (forest > 0.62 && h < 0.34) {
      addEntity({ type: 'tree', x, y, w: 1, h: 1, hp: 40, variant: (h * 997 | 0) % 6 });
    } else if (h > 0.9975) {
      addEntity({ type: 'rock', x, y, w: 1, h: 1, hp: 120, variant: (h * 991 | 0) % 4 });
    }
  }

  // biter nests (only meaningful when enemies on; generated regardless, culled if off)
  genNests(rng);

  G.dirtyChunks.clear();
  if (typeof chunkCache !== 'undefined') chunkCache.clear();
}

function genNests(rng) {
  let placed = 0, tries = 0;
  while (placed < 15 && tries++ < 800) {
    const x = 8 + (rng() * (MAPW - 16)) | 0;
    const y = 8 + (rng() * (MAPH - 16)) | 0;
    const ds = Math.hypot(x - SPAWN.x, y - SPAWN.y);
    if (ds < 62) continue;
    if (!canPlaceRect(x, y, 2, 2, true)) continue;
    addEntity({ type: 'nest', x, y, w: 2, h: 2, hp: 350, spawnCd: 5 + rng() * 10 });
    placed++;
    // cluster friends
    for (let j = 0; j < 2; j++) {
      const nx = x + ((rng() * 10 - 5) | 0), ny = y + ((rng() * 10 - 5) | 0);
      if (canPlaceRect(nx, ny, 2, 2, true)) {
        addEntity({ type: 'nest', x: nx, y: ny, w: 2, h: 2, hp: 350, spawnCd: 5 + rng() * 10 });
      }
    }
  }
}

// chunk dirty marking (terrain cache invalidation)
const CHUNK = 16;
function markChunkDirty(x, y) {
  G.dirtyChunks.add(((y / CHUNK) | 0) * 64 + ((x / CHUNK) | 0));
}
