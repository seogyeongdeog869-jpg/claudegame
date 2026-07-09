// ================= ENTITIES: placement, machines, inserters, turrets =================
'use strict';

function addEntity(e) {
  e.id = G.entSeq++;
  if (e.dir === undefined) e.dir = 0;
  G.ents.push(e);
  for (let dy = 0; dy < e.h; dy++) for (let dx = 0; dx < e.w; dx++)
    G.grid.set(tkey(e.x + dx, e.y + dy), e);
  return e;
}
function removeEntity(e) {
  const i = G.ents.indexOf(e);
  if (i >= 0) G.ents.splice(i, 1);
  for (let dy = 0; dy < e.h; dy++) for (let dx = 0; dx < e.w; dx++) {
    if (G.grid.get(tkey(e.x + dx, e.y + dy)) === e) G.grid.delete(tkey(e.x + dx, e.y + dy));
  }
  if (UI.openEnt === e) closeWindow();
}
function entAt(x, y) {
  if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) return null;
  return G.grid.get(tkey(x, y)) || null;
}
function canPlaceRect(x, y, w, h, natural) {
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
    const tx = x + dx, ty = y + dy;
    if (tx < 1 || ty < 1 || tx >= MAPW - 1 || ty >= MAPH - 1) return false;
    if (!isLand(tx, ty)) return false;
    if (G.grid.has(tkey(tx, ty))) return false;
    if (natural && G.oreType[tkey(tx, ty)]) return false;
  }
  if (!natural && G.player) { // don't place on player or biters
    const p = G.player;
    if (p.x + 0.35 > x && p.x - 0.35 < x + w && p.y + 0.35 > y && p.y - 0.35 < y + h) return false;
    for (const b of G.biters)
      if (b.x + 0.4 > x && b.x - 0.4 < x + w && b.y + 0.4 > y && b.y - 0.4 < y + h) return false;
  }
  return true;
}

// -------- build a machine entity of given type --------
function makeBuilding(type, x, y, dir) {
  const B = BUILDINGS[type];
  const e = { type, x, y, w: B.w, h: B.h, dir: B.rot ? dir : 0, hp: B.hp, maxhp: B.hp };
  switch (type) {
    case 'belt': e.items = []; break; // {id, pos 0..1}
    case 'inserter': e.holding = null; e.angle = Math.PI; e.state = 'wait'; break; // angle PI = at pickup(back)
    case 'drill': e.fuel = 0; e.fuelSlot = null; e.outBuf = null; e.progress = 0; e.anim = 0; break;
    case 'furnace': e.fuel = 0; e.fuelMax = 1; e.fuelSlot = null; e.inSlot = null; e.outSlot = null; e.progress = 0; break;
    case 'chest': e.slots = new Array(16).fill(null); break;
    case 'asm': e.recipe = null; e.inBuf = {}; e.outSlot = null; e.progress = 0; e.anim = 0; break;
    case 'lab': e.packSlot = null; e.progress = 0; e.anim = 0; break;
    case 'turret': e.ammoSlot = null; e.cd = 0; e.aim = 0; e.targetId = -1; break;
  }
  return e;
}

// ---------------- generic item exchange interfaces ----------------
// what can this entity give an inserter? returns item id or null (peek)
function entPeekOutput(e) {
  if (!e) return null;
  switch (e.type) {
    case 'chest': for (const s of e.slots) if (s) return s.id; return null;
    case 'furnace': return e.outSlot ? e.outSlot.id : null;
    case 'asm': return e.outSlot ? e.outSlot.id : null;
    case 'drill': return e.outBuf ? e.outBuf.id : null;
    default: return null;
  }
}
function entTakeOutput(e, id) {
  switch (e.type) {
    case 'chest': {
      for (const s of e.slots) if (s && s.id === id) { s.n--; if (s.n <= 0) e.slots[e.slots.indexOf(s)] = null; return true; }
      return false;
    }
    case 'furnace': if (e.outSlot && e.outSlot.id === id) { e.outSlot.n--; if (e.outSlot.n <= 0) e.outSlot = null; return true; } return false;
    case 'asm': if (e.outSlot && e.outSlot.id === id) { e.outSlot.n--; if (e.outSlot.n <= 0) e.outSlot = null; return true; } return false;
    case 'drill': if (e.outBuf && e.outBuf.id === id) { e.outBuf.n--; if (e.outBuf.n <= 0) e.outBuf = null; return true; } return false;
  }
  return false;
}
// can this entity accept item id (from inserter or drill chute)?
function entCanAccept(e, id) {
  if (!e) return false;
  switch (e.type) {
    case 'belt': return beltHasRoom(e, 0.5);
    case 'chest': return chestCanAdd(e.slots, id, 1);
    case 'furnace':
      if (ITEMS[id].fuel) return !e.fuelSlot || (e.fuelSlot.id === id && e.fuelSlot.n < 25) || (SMELT[id] && furnaceInOk(e, id));
      if (SMELT[id]) return furnaceInOk(e, id);
      return false;
    case 'asm': {
      if (!e.recipe) return false;
      const r = RECIPE_BY_ID[e.recipe];
      for (const [iid, n] of r.ing) if (iid === id) return (e.inBuf[id] || 0) < n * 3;
      return false;
    }
    case 'lab': return id === 'science' && (!e.packSlot || e.packSlot.n < 20);
    case 'turret': return id === 'ammo' && (!e.ammoSlot || e.ammoSlot.n < 50);
    default: return false;
  }
}
function furnaceInOk(e, id) {
  return SMELT[id] && (!e.inSlot || (e.inSlot.id === id && e.inSlot.n < 25));
}
function entGive(e, id) { // actually insert 1 item; returns true on success
  switch (e.type) {
    case 'belt': return beltInsert(e, id, 0.5);
    case 'chest': return chestAdd(e.slots, id, 1) === 0;
    case 'furnace':
      if (SMELT[id] && furnaceInOk(e, id)) {
        if (!e.inSlot) e.inSlot = { id, n: 1 }; else e.inSlot.n++;
        return true;
      }
      if (ITEMS[id].fuel && (!e.fuelSlot || (e.fuelSlot.id === id && e.fuelSlot.n < 25))) {
        if (!e.fuelSlot) e.fuelSlot = { id, n: 1 }; else e.fuelSlot.n++;
        return true;
      }
      return false;
    case 'asm':
      if (!entCanAccept(e, id)) return false;
      e.inBuf[id] = (e.inBuf[id] || 0) + 1;
      return true;
    case 'lab':
      if (!entCanAccept(e, id)) return false;
      if (!e.packSlot) e.packSlot = { id: 'science', n: 1 }; else e.packSlot.n++;
      return true;
    case 'turret':
      if (!entCanAccept(e, id)) return false;
      if (!e.ammoSlot) e.ammoSlot = { id: 'ammo', n: 1 }; else e.ammoSlot.n++;
      return true;
  }
  return false;
}

// chest slot array helpers (also used for player inventory)
function chestCanAdd(slots, id, n) {
  const st = ITEMS[id].stack;
  for (const s of slots) {
    if (!s) return true;
    if (s.id === id && s.n < st) { n -= st - s.n; if (n <= 0) return true; }
  }
  return false;
}
function chestAdd(slots, id, n) { // returns leftover
  const st = ITEMS[id].stack;
  for (let i = 0; i < slots.length && n > 0; i++) {
    const s = slots[i];
    if (s && s.id === id && s.n < st) { const add = Math.min(n, st - s.n); s.n += add; n -= add; }
  }
  for (let i = 0; i < slots.length && n > 0; i++) {
    if (!slots[i]) { const add = Math.min(n, st); slots[i] = { id, n: add }; n -= add; }
  }
  return n;
}
function chestCount(slots, id) {
  let c = 0;
  for (const s of slots) if (s && s.id === id) c += s.n;
  return c;
}
function chestRemove(slots, id, n) { // returns actually removed
  let need = n;
  for (let i = 0; i < slots.length && need > 0; i++) {
    const s = slots[i];
    if (s && s.id === id) {
      const take = Math.min(need, s.n);
      s.n -= take; need -= take;
      if (s.n <= 0) slots[i] = null;
    }
  }
  return n - need;
}

// gather all items inside a machine (for deconstruction refunds)
function entContents(e) {
  const out = [];
  const push = s => { if (s) out.push({ id: s.id, n: s.n }); };
  switch (e.type) {
    case 'belt': for (const it of e.items) out.push({ id: it.id, n: 1 }); break;
    case 'inserter': if (e.holding) out.push({ id: e.holding, n: 1 }); break;
    case 'chest': for (const s of e.slots) push(s); break;
    case 'furnace': push(e.fuelSlot); push(e.inSlot); push(e.outSlot); break;
    case 'drill': push(e.fuelSlot); push(e.outBuf); break;
    case 'asm': {
      for (const id in e.inBuf) if (e.inBuf[id] > 0) out.push({ id, n: e.inBuf[id] });
      push(e.outSlot); break;
    }
    case 'lab': push(e.packSlot); break;
    case 'turret': push(e.ammoSlot); break;
    case 'tree': out.push({ id: 'wood', n: 4 }); break;
    case 'rock': out.push({ id: 'stone', n: 10 }); break;
  }
  return out;
}

// ---------------- machine updates ----------------
function frontTileOf(e) {
  // tile in front of the output chute (for drill: dir side, center-ish)
  const [dx, dy] = DIRS[e.dir];
  if (e.w === 1) return [e.x + dx, e.y + dy];
  // 2x2: chute at center of the facing edge
  const cx = e.x + (e.dir === 1 ? 2 : e.dir === 3 ? -1 : (e.w >> 1) - (dx === 0 && e.w === 2 ? 0 : 0));
  if (e.dir === 0) return [e.x + 0, e.y - 1];
  if (e.dir === 2) return [e.x + 1, e.y + 2];
  if (e.dir === 1) return [e.x + 2, e.y + 0];
  return [e.x - 1, e.y + 1];
}

function updateDrill(e, dt) {
  // refuel from fuel slot
  if (e.fuel <= 0 && e.fuelSlot) {
    e.fuel += ITEMS[e.fuelSlot.id].fuel;
    e.fuelSlot.n--; if (e.fuelSlot.n <= 0) e.fuelSlot = null;
  }
  // find ore under 2x2
  let target = null;
  for (let dy = 0; dy < 2 && !target; dy++) for (let dx = 0; dx < 2; dx++) {
    const tx = e.x + dx, ty = e.y + dy;
    if (oreAt(tx, ty) && oreAmtAt(tx, ty) > 0) { target = [tx, ty]; break; }
  }
  e.mining = false;
  if (target && e.fuel > 0 && (!e.outBuf || e.outBuf.n < 5)) {
    e.fuel -= dt;
    e.mining = true;
    e.anim += dt * 6;
    e.progress += dt * 0.5 * G.mods.mineSpeed; // 2s per ore base
    if (e.progress >= 1) {
      e.progress = 0;
      const oid = ORE_NAMES[oreAt(target[0], target[1])];
      takeOre(target[0], target[1], 1);
      if (!e.outBuf) e.outBuf = { id: oid, n: 1 };
      else if (e.outBuf.id === oid) e.outBuf.n++;
      G.stats.mined++;
      if (Math.random() < 0.3) spawnSmoke(e.x + 1, e.y + 0.4);
    }
  }
  // push output to front
  if (e.outBuf && e.outBuf.n > 0) {
    const [fx, fy] = frontTileOf(e);
    const t = entAt(fx, fy);
    if (t && entCanAccept(t, e.outBuf.id) && entGive(t, e.outBuf.id)) {
      e.outBuf.n--; if (e.outBuf.n <= 0) e.outBuf = null;
    }
  }
}

function updateFurnace(e, dt) {
  const rec = e.inSlot ? SMELT[e.inSlot.id] : null;
  const canWork = rec && e.inSlot.n >= rec.inN &&
    (!e.outSlot || (e.outSlot.id === rec.out && e.outSlot.n < ITEMS[rec.out].stack));
  if (e.fuel <= 0 && canWork && e.fuelSlot) {
    e.fuel += ITEMS[e.fuelSlot.id].fuel;
    e.fuelMax = e.fuel;
    e.fuelSlot.n--; if (e.fuelSlot.n <= 0) e.fuelSlot = null;
  }
  e.working = false;
  if (canWork && e.fuel > 0) {
    e.working = true;
    e.fuel -= dt;
    e.progress += dt / rec.time;
    if (e.progress >= 1) {
      e.progress = 0;
      e.inSlot.n -= rec.inN; if (e.inSlot.n <= 0) e.inSlot = null;
      if (!e.outSlot) e.outSlot = { id: rec.out, n: rec.outN };
      else e.outSlot.n += rec.outN;
      G.stats.crafted++;
    }
    if (Math.random() < dt * 2) spawnSmoke(e.x + 1, e.y + 0.3);
  } else if (!canWork) e.progress = 0;
  if (e.fuel > 0) e.working = e.working || false;
}

function updateAsm(e, dt) {
  if (!e.recipe) { e.working = false; return; }
  const r = RECIPE_BY_ID[e.recipe];
  const outOk = !e.outSlot || (e.outSlot.id === r.out && e.outSlot.n < ITEMS[r.out].stack);
  let haveAll = true;
  for (const [id, n] of r.ing) if ((e.inBuf[id] || 0) < n) { haveAll = false; break; }
  if (e.crafting) {
    e.working = true;
    e.anim += dt * 4;
    e.progress += dt / r.time;
    if (e.progress >= 1) {
      e.progress = 0; e.crafting = false;
      if (!e.outSlot) e.outSlot = { id: r.out, n: r.n }; else e.outSlot.n += r.n;
      G.stats.crafted++;
    }
  } else if (haveAll && outOk) {
    for (const [id, n] of r.ing) e.inBuf[id] -= n;
    e.crafting = true; e.progress = 0;
  } else e.working = false;
}

function updateLab(e, dt) {
  e.working = false;
  const R = G.research;
  if (!R.current || !e.packSlot || e.packSlot.n <= 0) return;
  const tech = TECH_BY_ID[R.current];
  e.working = true;
  e.anim += dt * 2;
  e.progress += dt * 0.35 * G.mods.labSpeed; // ~3s per pack
  if (e.progress >= 1) {
    e.progress = 0;
    e.packSlot.n--; if (e.packSlot.n <= 0) e.packSlot = null;
    R.progress++;
    if (R.progress >= tech.cost) {
      R.done[R.current] = true;
      R.current = null; R.progress = 0;
      applyTechEffects();
      Sound.sfx('research');
      toast('연구 완료: ' + tech.name + ' — ' + tech.desc);
      if (allResearchDone() && !G.won) { G.won = true; showWin(); }
      refreshOpenUI();
    }
  }
}

function updateInserter(e, dt) {
  // pickup at back tile, drop at front tile
  const [dx, dy] = DIRS[e.dir];
  const back = entAt(e.x - dx, e.y - dy);
  const front = entAt(e.x + dx, e.y + dy);
  const speed = 2.6 * G.mods.insSpeed; // radians/s
  if (!e.holding) {
    // move arm toward pickup position (PI)
    if (e.angle < Math.PI) e.angle = Math.min(Math.PI, e.angle + speed * dt);
    else {
      // try pick
      let got = null;
      if (back) {
        if (back.type === 'belt') got = beltTakeNear(back, id => frontAccepts(front, id));
        else {
          const id = entPeekFor(back, iid => frontAccepts(front, iid));
          if (id && entTakeOutput(back, id)) got = id;
        }
      }
      if (got) { e.holding = got; }
    }
  } else {
    if (e.angle > 0) e.angle = Math.max(0, e.angle - speed * dt);
    else if (front && entCanAccept(front, e.holding) && entGive(front, e.holding)) {
      e.holding = null;
    }
  }
}
function frontAccepts(front, id) {
  return front && entCanAccept(front, id);
}
function entPeekFor(e, pred) {
  if (!e) return null;
  switch (e.type) {
    case 'chest': for (const s of e.slots) if (s && pred(s.id)) return s.id; return null;
    case 'furnace': return e.outSlot && pred(e.outSlot.id) ? e.outSlot.id : null;
    case 'asm': return e.outSlot && pred(e.outSlot.id) ? e.outSlot.id : null;
    case 'drill': return e.outBuf && pred(e.outBuf.id) ? e.outBuf.id : null;
    default: return null;
  }
}

function updateTurret(e, dt) {
  e.cd = Math.max(0, e.cd - dt);
  if (!e.ammoSlot || e.ammoSlot.n <= 0) return;
  const cx = e.x + 1, cy = e.y + 1;
  const range = 8.5;
  // find target
  let best = null, bd = range * range;
  for (const b of G.biters) {
    const d = dist2(b.x, b.y, cx, cy);
    if (d < bd) { bd = d; best = b; }
  }
  if (!best) return;
  const ang = Math.atan2(best.x - cx, -(best.y - cy)); // 0 = up
  e.aim = ang;
  if (e.cd <= 0) {
    e.cd = 0.26;
    e.ammoSlot.n--; if (e.ammoSlot.n <= 0) e.ammoSlot = null;
    damageBiter(best, 11 * G.mods.dmg, cx, cy);
    spawnTracer(cx, cy, best.x, best.y);
    Sound.sfx('shoot');
  }
}

// ---------------- damage / destruction ----------------
function damageEntity(e, dmg) {
  if (e.hp === undefined) return;
  e.hp -= dmg;
  if (e.hp <= 0) {
    destroyEntity(e);
  }
}
function destroyEntity(e) {
  removeEntity(e);
  spawnExplosion(e.x + e.w / 2, e.y + e.h / 2, e.w);
  if (e.type !== 'tree' && e.type !== 'rock' && e.type !== 'nest') {
    Sound.sfx('boom');
    addAlert('건물이 파괴되었습니다: ' + (BUILDINGS[e.type] ? BUILDINGS[e.type].name : e.type), e.x, e.y);
  }
  if (e.type === 'nest') {
    G.stats.kills++;
    Sound.sfx('boom');
  }
}
function addAlert(text, x, y) {
  G.alerts.push({ text, x, y, t: 6 });
  if (G.alerts.length > 5) G.alerts.shift();
  Sound.sfx('alert');
}
