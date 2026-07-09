// ================= PLAYER: movement, inventory, crafting, combat =================
'use strict';
const INV_SIZE = 40;   // first 10 slots = hotbar
const REACH = 6;

function newPlayer() {
  return {
    x: SPAWN.x + 0.5, y: SPAWN.y + 0.5,
    hp: 100, dir: 0, frame: 0, animT: 0, moving: false,
    inv: new Array(INV_SIZE).fill(null),
    queue: [],          // crafting queue [{rid, left, progress}]
    mineT: 0, mineTarget: null,
    shootCd: 0, hurtT: 0, regenT: 0,
  };
}
function giveStarterItems(p) {
  chestAdd(p.inv, 'drill', 3);
  chestAdd(p.inv, 'furnace', 3);
  chestAdd(p.inv, 'belt', 30);
  chestAdd(p.inv, 'inserter', 5);
  chestAdd(p.inv, 'chest', 2);
  chestAdd(p.inv, 'ammo', 30);
  chestAdd(p.inv, 'coal', 20);
  chestAdd(p.inv, 'iron_plate', 8);
}

const invAdd = (id, n) => {
  const left = chestAdd(G.player.inv, id, n);
  if (n - left > 0) refreshHotbar();
  return left;
};
const invCount = id => chestCount(G.player.inv, id);
const invRemove = (id, n) => { const r = chestRemove(G.player.inv, id, n); refreshHotbar(); return r; };

function playerBlocked(x, y) {
  const r = 0.32;
  for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    const tx = Math.floor(x + ox), ty = Math.floor(y + oy);
    if (!isLand(tx, ty)) return true;
    const e = entAt(tx, ty);
    if (e && e.type !== 'belt') return true;
  }
  return false;
}

function updatePlayer(p, dt, input) {
  let mx = 0, my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  const sp = 5.2 * dt;
  if (mx || my) {
    const d = Math.hypot(mx, my);
    mx = mx / d * sp; my = my / d * sp;
    if (!playerBlocked(p.x + mx, p.y)) p.x += mx;
    if (!playerBlocked(p.x, p.y + my)) p.y += my;
    p.moving = true;
    p.animT += Math.hypot(mx, my);
    p.frame = Math.floor(p.animT * 5) % 4;
    if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 3 : 1;
    else if (my) p.dir = my > 0 ? 0 : 2;
  } else { p.moving = false; p.frame = 0; }
  p.x = clamp(p.x, 1, MAPW - 1); p.y = clamp(p.y, 1, MAPH - 1);

  // belt riding
  const under = entAt(Math.floor(p.x), Math.floor(p.y));
  if (under && under.type === 'belt') {
    const [dx, dy] = DIRS[under.dir];
    const bs = BELT_SPEED * G.mods.beltSpeed * dt;
    if (!playerBlocked(p.x + dx * bs, p.y + dy * bs)) { p.x += dx * bs; p.y += dy * bs; }
  }

  // health regen
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (p.hurtT <= 0 && p.hp < G.mods.maxhp) p.hp = Math.min(G.mods.maxhp, p.hp + dt * 3);

  // hand crafting queue
  if (p.queue.length) {
    const q = p.queue[0];
    const r = RECIPE_BY_ID[q.rid];
    q.progress += dt / r.time;
    if (q.progress >= 1) {
      q.progress = 0; q.left--;
      invAdd(r.out, r.n);
      G.stats.crafted++;
      Sound.sfx('craft');
      if (q.left <= 0) p.queue.shift();
      refreshOpenUI();
    }
  }
  p.shootCd = Math.max(0, p.shootCd - dt);
}

function damagePlayer(dmg) {
  const p = G.player;
  if (!p || G.screen !== 'play') return;
  p.hp -= dmg;
  p.hurtT = 6;
  spawnBlood(p.x, p.y);
  Sound.sfx('hit');
  if (p.hp <= 0) {
    p.hp = 0;
    G.stats.deaths++;
    G.screen = 'dead';
    spawnExplosion(p.x, p.y, 1);
    document.getElementById('deathOverlay').style.display = 'flex';
  }
}
function respawn() {
  const p = G.player;
  p.x = SPAWN.x + 0.5; p.y = SPAWN.y + 0.5;
  p.hp = G.mods.maxhp; p.hurtT = 0;
  G.screen = 'play';
  document.getElementById('deathOverlay').style.display = 'none';
}

// -------- hand crafting --------
function canCraft(r, times) {
  for (const [id, n] of r.ing) if (invCount(id) < n * (times || 1)) return false;
  return true;
}
function startCraft(rid, times) {
  const r = RECIPE_BY_ID[rid];
  if (!recipeUnlocked(r)) { toast('연구가 필요합니다: ' + TECH_BY_ID[r.need].name, true); Sound.sfx('error'); return; }
  let t = times || 1;
  // clamp to available
  while (t > 0 && !canCraft(r, t)) t--;
  if (t <= 0) { Sound.sfx('error'); toast('재료가 부족합니다', true); return; }
  for (const [id, n] of r.ing) invRemove(id, n * t);
  const q = G.player.queue;
  const last = q[q.length - 1];
  if (last && last.rid === rid) last.left += t;
  else q.push({ rid, left: t, progress: 0 });
  Sound.sfx('click');
  refreshOpenUI();
}

// -------- mining (hold RMB) --------
function updateMining(p, dt, input) {
  if (!input.rmb || G.screen !== 'play' || UI.hoverUI) { p.mineT = 0; p.mineTarget = null; return; }
  const tx = Math.floor(input.wx), ty = Math.floor(input.wy);
  if (dist2(p.x, p.y, input.wx, input.wy) > REACH * REACH) { p.mineT = 0; p.mineTarget = null; return; }
  const e = entAt(tx, ty);
  let target = null, time = 1;
  if (e && e.type !== 'nest') {
    target = e;
    time = e.type === 'tree' ? 0.7 : e.type === 'rock' ? 1.6 : 0.45;
  } else if (oreAt(tx, ty) && oreAmtAt(tx, ty) > 0) {
    target = 'ore:' + tx + ':' + ty;
    time = 1.4;
  }
  if (!target) { p.mineT = 0; p.mineTarget = null; return; }
  const tid = typeof target === 'string' ? target : 'ent:' + target.id;
  if (p.mineTarget !== tid) { p.mineTarget = tid; p.mineT = 0; }
  p.mineT += dt * G.mods.mineSpeed;
  p.mineTime = time;
  if (G.tick % 14 === 0) Sound.sfx(typeof target !== 'string' && target.type === 'tree' ? 'chop' : 'mine');
  // face target
  const dx = input.wx - p.x, dy = input.wy - p.y;
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 0 : 2);
  if (p.mineT >= time) {
    p.mineT = 0;
    if (typeof target === 'string') {
      const oid = ORE_NAMES[oreAt(tx, ty)];
      if (invAdd(oid, 1) === 0) {
        takeOre(tx, ty, 1);
        G.stats.mined++;
        spawnFloaty(input.wx, input.wy, '+1 ' + ITEMS[oid].name);
      } else toast('인벤토리가 가득 찼습니다', true);
    } else {
      // deconstruct building / chop tree / mine rock
      const drops = entContents(target);
      if (BUILDINGS[target.type]) drops.push({ id: target.type, n: 1 });
      let full = false;
      for (const d of drops) if (invAdd(d.id, d.n) > 0) full = true;
      removeEntity(target);
      Sound.sfx('place');
      spawnPuff(tx + target.w / 2, ty + target.h / 2);
      if (full) toast('인벤토리가 가득 차 일부 아이템을 잃었습니다', true);
      p.mineTarget = null;
    }
    refreshHotbar();
  }
}

// -------- shooting (space / click on biter) --------
function tryShoot(p) {
  if (p.shootCd > 0) return;
  if (invCount('ammo') <= 0) { if (G.tick % 30 === 0) toast('탄약이 없습니다!', true); return; }
  const range = 7.5;
  let best = null, bd = range * range;
  for (const b of G.biters) {
    const d = dist2(b.x, b.y, p.x, p.y);
    if (d < bd) { bd = d; best = b; }
  }
  if (!best) return;
  p.shootCd = 0.28;
  invRemove('ammo', 1);
  damageBiter(best, 9 * G.mods.dmg, p.x, p.y);
  spawnTracer(p.x, p.y - 0.3, best.x, best.y);
  Sound.sfx('shoot');
  const dx = best.x - p.x, dy = best.y - p.y;
  p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 0 : 2);
}

// ================= particles =================
function spawnSmoke(x, y) {
  G.particles.push({ kind: 'smoke', x, y, vx: (Math.random() - 0.5) * 0.2, vy: -0.5 - Math.random() * 0.3, t: 0, life: 1.6 + Math.random(), s: 0.25 + Math.random() * 0.2 });
}
function spawnPuff(x, y) {
  for (let i = 0; i < 6; i++)
    G.particles.push({ kind: 'puff', x, y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, t: 0, life: 0.5, s: 0.2 });
}
function spawnBlood(x, y) {
  for (let i = 0; i < 5; i++)
    G.particles.push({ kind: 'blood', x, y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, t: 0, life: 0.4, s: 0.1 });
}
function spawnExplosion(x, y, size) {
  for (let i = 0; i < 12 * size; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * 3 * size;
    G.particles.push({ kind: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.4 + Math.random() * 0.4, s: 0.15 + Math.random() * 0.25 });
  }
  for (let i = 0; i < 5; i++) spawnSmoke(x + (Math.random() - 0.5), y + (Math.random() - 0.5));
}
function spawnTracer(x0, y0, x1, y1) {
  G.particles.push({ kind: 'tracer', x: x0, y: y0, x1, y1, t: 0, life: 0.08 });
  G.particles.push({ kind: 'flash', x: x0, y: y0, t: 0, life: 0.07, s: 0.3 });
}
function spawnCorpse(x, y, scale) {
  G.particles.push({ kind: 'corpse', x, y, t: 0, life: 25, s: scale });
}
function spawnFloaty(x, y, text) {
  G.floaties.push({ x, y, text, t: 0, life: 1.1 });
}
function updateParticles(dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.t += dt;
    if (p.t >= p.life) { G.particles.splice(i, 1); continue; }
    if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; }
    if (p.kind === 'smoke') { p.s += dt * 0.25; }
  }
  for (let i = G.floaties.length - 1; i >= 0; i--) {
    const f = G.floaties[i];
    f.t += dt; f.y -= dt * 0.8;
    if (f.t >= f.life) G.floaties.splice(i, 1);
  }
}
