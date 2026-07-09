// ================= SAVE / LOAD (localStorage) =================
'use strict';
const SAVE_KEY = 'factory_game_save_v1';

function serializeEnt(e) {
  const o = { t: e.type, x: e.x, y: e.y, d: e.dir, hp: e.hp };
  switch (e.type) {
    case 'tree': case 'rock': o.v = e.variant; break;
    case 'belt': o.items = e.items.map(it => [it.id, Math.round(it.pos * 1000)]); break;
    case 'inserter': o.hold = e.holding; break;
    case 'drill': o.fuel = e.fuel; o.fs = e.fuelSlot; o.ob = e.outBuf; break;
    case 'furnace': o.fuel = e.fuel; o.fm = e.fuelMax; o.fs = e.fuelSlot; o.is = e.inSlot; o.os = e.outSlot; break;
    case 'chest': o.slots = e.slots; break;
    case 'asm': o.rec = e.recipe; o.ib = e.inBuf; o.os = e.outSlot; o.pr = e.progress; o.cr = e.crafting; break;
    case 'lab': o.ps = e.packSlot; break;
    case 'turret': o.as = e.ammoSlot; break;
    case 'nest': o.cd = e.spawnCd; break;
  }
  return o;
}
function deserializeEnt(o) {
  let e;
  if (o.t === 'tree' || o.t === 'rock') {
    e = { type: o.t, x: o.x, y: o.y, w: 1, h: 1, hp: o.hp, variant: o.v || 0 };
  } else if (o.t === 'nest') {
    e = { type: 'nest', x: o.x, y: o.y, w: 2, h: 2, hp: o.hp, spawnCd: o.cd || 10 };
  } else {
    e = makeBuilding(o.t, o.x, o.y, o.d || 0);
    e.hp = o.hp;
    switch (o.t) {
      case 'belt': e.items = (o.items || []).map(([id, pos]) => ({ id, pos: pos / 1000 })); break;
      case 'inserter': e.holding = o.hold || null; break;
      case 'drill': e.fuel = o.fuel || 0; e.fuelSlot = o.fs || null; e.outBuf = o.ob || null; break;
      case 'furnace': e.fuel = o.fuel || 0; e.fuelMax = o.fm || 1; e.fuelSlot = o.fs || null; e.inSlot = o.is || null; e.outSlot = o.os || null; break;
      case 'chest': e.slots = o.slots || new Array(16).fill(null); break;
      case 'asm': e.recipe = o.rec || null; e.inBuf = o.ib || {}; e.outSlot = o.os || null; e.progress = o.pr || 0; e.crafting = o.cr || false; break;
      case 'lab': e.packSlot = o.ps || null; break;
      case 'turret': e.ammoSlot = o.as || null; break;
    }
  }
  return e;
}

function saveGame(silent) {
  if (!G.player || G.screen === 'title') return;
  try {
    const data = {
      v: 1, seed: G.seed, time: G.time, enemies: G.enemies,
      evolution: G.evolution, waveTimer: G.waveTimer, waveNum: G.waveNum,
      buildingsBuilt: G.buildingsBuilt, stats: G.stats, won: G.won,
      oreDelta: G.oreDelta,
      research: G.research,
      player: {
        x: G.player.x, y: G.player.y, hp: G.player.hp,
        inv: G.player.inv, queue: G.player.queue,
      },
      ents: G.ents.map(serializeEnt),
      biters: G.biters.map(b => ({ x: b.x, y: b.y, hp: b.hp, mh: b.maxhp, dmg: b.dmg, sp: b.speed, sc: b.scale, st: b.state })),
      sound: Sound.enabled,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (!silent) toast('저장 완료');
  } catch (err) {
    toast('저장 실패: ' + err.message, true);
  }
}

function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
}

function loadGame() {
  let data;
  try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { return false; }
  if (!data) return false;
  genWorld(data.seed);
  // clear generated natural entities; restore saved ones
  G.ents = []; G.grid = new Map();
  for (const o of data.ents) {
    try { addEntity(deserializeEnt(o)); } catch (e) { /* skip corrupt ent */ }
  }
  // ore deltas
  G.oreDelta = data.oreDelta || {};
  for (const k in G.oreDelta) {
    G.oreAmt[k] = G.oreDelta[k];
  }
  G.time = data.time || 0;
  G.enemies = data.enemies !== false;
  G.evolution = data.evolution || 0;
  G.waveTimer = data.waveTimer || 240;
  G.waveNum = data.waveNum || 0;
  G.buildingsBuilt = data.buildingsBuilt || 0;
  G.stats = data.stats || { mined: 0, crafted: 0, kills: 0, deaths: 0 };
  G.won = data.won || false;
  G.research = data.research || { done: {}, current: null, progress: 0 };
  applyTechEffects();
  G.player = newPlayer();
  G.player.x = data.player.x; G.player.y = data.player.y;
  G.player.hp = data.player.hp;
  G.player.inv = data.player.inv;
  G.player.queue = data.player.queue || [];
  G.biters = [];
  for (const b of (data.biters || [])) {
    const nb = spawnBiter(b.x, b.y, b.st === 'attack');
    nb.hp = b.hp; nb.maxhp = b.mh; nb.dmg = b.dmg; nb.speed = b.sp; nb.scale = b.sc;
  }
  Sound.enabled = data.sound !== false;
  chunkCache.clear();
  buildMinimapBase();
  return true;
}
function deleteSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
}
