// ================= ENEMIES: biters, nests, waves =================
'use strict';

function spawnBiter(x, y, aggro) {
  const evo = G.evolution;
  const b = {
    x, y,
    hp: 28 * (1 + evo * 2.2), maxhp: 28 * (1 + evo * 2.2),
    dmg: 7 * (1 + evo * 1.5),
    speed: 2.1 + evo * 0.8 + Math.random() * 0.3,
    dir: 2, frame: 0, animT: 0,
    state: aggro ? 'attack' : 'idle',
    tx: x, ty: y,          // move target
    victim: null,           // entity or 'player'
    atkCd: 0, wanderT: Math.random() * 4,
    scale: 0.8 + evo * 0.5 + Math.random() * 0.2,
  };
  G.biters.push(b);
  return b;
}

function damageBiter(b, dmg, fromX, fromY) {
  b.hp -= dmg;
  b.state = 'attack';
  if (b.victim === null) b.victim = 'player';
  spawnBlood(b.x, b.y);
  if (b.hp <= 0) {
    const i = G.biters.indexOf(b);
    if (i >= 0) G.biters.splice(i, 1);
    G.stats.kills++;
    spawnCorpse(b.x, b.y, b.scale);
    Sound.sfx('die');
    // nearby nest defenders wake up
    for (const o of G.biters) if (dist2(o.x, o.y, b.x, b.y) < 36) { o.state = 'attack'; if (!o.victim) o.victim = 'player'; }
  }
}

function biterBlockedBy(b, nx, ny) {
  // returns blocking entity (attackable) or 'terrain' or null
  const tx = Math.floor(nx), ty = Math.floor(ny);
  if (!isLand(tx, ty)) return 'terrain';
  const e = entAt(tx, ty);
  if (e && e.type !== 'nest' && e.type !== 'tree') return e; // biters trample trees? no: pass through trees
  return null;
}

function updateBiter(b, dt) {
  b.atkCd = Math.max(0, b.atkCd - dt);
  const p = G.player;
  // aggro when player near
  if (b.state === 'idle') {
    if (p && dist2(b.x, b.y, p.x, p.y) < 49) { b.state = 'attack'; b.victim = 'player'; }
    else {
      b.wanderT -= dt;
      if (b.wanderT <= 0) {
        b.wanderT = 2 + Math.random() * 5;
        b.tx = b.x + (Math.random() - 0.5) * 6;
        b.ty = b.y + (Math.random() - 0.5) * 6;
      }
      moveBiterToward(b, b.tx, b.ty, dt, 0.5);
      return;
    }
  }
  // resolve victim
  let vx, vy, vr;
  if (b.victim === 'player' || !b.victim) {
    if (!p || G.screen !== 'play') { b.state = 'idle'; return; }
    vx = p.x; vy = p.y; vr = 0.5;
    b.victim = 'player';
  } else {
    if (b.victim.hp === undefined || b.victim.hp <= 0 || G.ents.indexOf(b.victim) < 0) {
      b.victim = 'player'; return;
    }
    vx = b.victim.x + b.victim.w / 2; vy = b.victim.y + b.victim.h / 2;
    vr = Math.max(b.victim.w, b.victim.h) / 2 + 0.2;
  }
  const d = Math.hypot(vx - b.x, vy - b.y);
  if (d < vr + 0.55) {
    // attack!
    if (b.atkCd <= 0) {
      b.atkCd = 1.1;
      Sound.sfx('hit');
      if (b.victim === 'player') damagePlayer(b.dmg);
      else damageEntity(b.victim, b.dmg * 2.4);
    }
    // face victim
    b.dir = Math.abs(vx - b.x) > Math.abs(vy - b.y) ? (vx > b.x ? 3 : 1) : (vy > b.y ? 0 : 2);
    return;
  }
  const blocked = moveBiterToward(b, vx, vy, dt, 1);
  if (blocked && blocked !== 'terrain') {
    // building in the way: attack it instead
    b.victim = blocked;
  }
}

function moveBiterToward(b, tx, ty, dt, speedMul) {
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.05) return null;
  const sp = b.speed * speedMul * dt;
  let mx = dx / d * sp, my = dy / d * sp;
  // slight wobble
  const wob = Math.sin(G.time * 3 + b.x) * 0.15;
  const px = -my * wob, py = mx * wob;
  mx += px; my += py;
  let nx = b.x + mx, ny = b.y + my;
  let block = biterBlockedBy(b, nx, ny);
  if (!block) { setBiterPos(b, nx, ny, mx, my); return null; }
  // try sliding on each axis
  if (!biterBlockedBy(b, b.x + mx, b.y)) { setBiterPos(b, b.x + mx, b.y, mx, 0); return block === 'terrain' ? null : block; }
  if (!biterBlockedBy(b, b.x, b.y + my)) { setBiterPos(b, b.x, b.y + my, 0, my); return block === 'terrain' ? null : block; }
  // try perpendicular detour
  const sign = hash2(b.x * 7 | 0, b.y * 7 | 0, 3) < 0.5 ? 1 : -1;
  const ax = -my / (sp || 1) * sp * sign, ay = mx / (sp || 1) * sp * sign;
  if (!biterBlockedBy(b, b.x + ax, b.y + ay)) { setBiterPos(b, b.x + ax, b.y + ay, ax, ay); return block === 'terrain' ? null : block; }
  return block;
}
function setBiterPos(b, x, y, mx, my) {
  b.x = clamp(x, 1, MAPW - 1); b.y = clamp(y, 1, MAPH - 1);
  b.animT += Math.hypot(mx, my);
  b.frame = Math.floor(b.animT * 6) % 4;
  if (Math.abs(mx) > Math.abs(my)) b.dir = mx > 0 ? 3 : 1;
  else if (my !== 0) b.dir = my > 0 ? 0 : 2;
}

function updateNest(e, dt) {
  if (!G.enemies) return;
  e.spawnCd -= dt;
  if (e.spawnCd <= 0) {
    e.spawnCd = 14 + Math.random() * 14;
    // cap guards per nest area
    let nearby = 0;
    for (const b of G.biters) if (dist2(b.x, b.y, e.x + 1, e.y + 1) < 144) nearby++;
    if (nearby < 4 + G.evolution * 5) {
      spawnBiter(e.x + 1 + (Math.random() - 0.5) * 3, e.y + 1 + (Math.random() - 0.5) * 3, false);
    }
  }
}

function updateWaves(dt) {
  if (!G.enemies) return;
  G.evolution = clamp(G.time / 5400 + G.buildingsBuilt * 0.0022 + G.waveNum * 0.01, 0, 1);
  G.waveTimer -= dt;
  if (G.waveTimer > 0) return;
  G.waveNum++;
  G.waveTimer = Math.max(120, 260 - G.waveNum * 10);
  // pick nearest nests to base
  const nests = G.ents.filter(e => e.type === 'nest');
  if (!nests.length) return;
  const base = baseCenter();
  nests.sort((a, b) => dist2(a.x, a.y, base.x, base.y) - dist2(b.x, b.y, base.x, base.y));
  const src = nests[Math.floor(Math.random() * Math.min(3, nests.length))];
  const size = Math.min(20, 2 + Math.floor(G.waveNum * 1.5 + G.evolution * 6));
  for (let i = 0; i < size; i++) {
    const b = spawnBiter(src.x + 1 + (Math.random() - 0.5) * 6, src.y + 1 + (Math.random() - 0.5) * 6, true);
    b.victim = 'player';
    // half target a random building
    const builds = G.ents.filter(e => BUILDINGS[e.type]);
    if (builds.length && Math.random() < 0.6) b.victim = builds[Math.floor(Math.random() * builds.length)];
  }
  addAlert('⚠ 바이터 습격! (' + size + '마리)', src.x, src.y);
  toast('⚠ 바이터 무리가 몰려옵니다!', true);
}

function baseCenter() {
  let sx = 0, sy = 0, n = 0;
  for (const e of G.ents) if (BUILDINGS[e.type]) { sx += e.x; sy += e.y; n++; }
  if (!n) return { x: G.player ? G.player.x : SPAWN.x, y: G.player ? G.player.y : SPAWN.y };
  return { x: sx / n, y: sy / n };
}

// enemy toggle (settings)
function setEnemiesEnabled(on) {
  if (on === G.enemies) return;
  G.enemies = on;
  if (!on) {
    G.biters.length = 0;
    for (let i = G.ents.length - 1; i >= 0; i--)
      if (G.ents[i].type === 'nest') removeEntity(G.ents[i]);
    toast('괴물이 비활성화되었습니다. 평화 모드!');
  } else {
    // reseed nests far from base
    const rng = mulberry32((G.seed ^ (G.time * 1000)) >>> 0);
    genNests(rng);
    G.waveTimer = Math.max(G.waveTimer, 180);
    toast('괴물이 활성화되었습니다. 방어를 준비하세요!', true);
  }
}
