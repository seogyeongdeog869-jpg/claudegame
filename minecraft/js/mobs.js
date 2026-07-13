'use strict';
// ===== 몹: 동물(돼지/소/양/닭), 몬스터(좀비/거미/크리퍼/엔더맨), 엔더 드래곤 =====
// 파트: o=중심 오프셋, s=크기, c=색, leg:1/2(앞뒤 흔들림), head(살짝 위아래), wing(퍼덕임)
const MOBS = {
  pig: { name: '돼지', hp: 10, half: 0.35, h: 0.85, speed: 1.1, hostile: false, snd: 500,
    drops: () => [[IT.PORK_RAW, 1 + (Math.random() * 2 | 0)]],
    parts: [
      { o: [0, 0.55, 0.05], s: [0.6, 0.45, 0.85], c: [236, 160, 160] },
      { o: [0, 0.7, -0.55], s: [0.42, 0.4, 0.32], c: [242, 178, 178], head: 1 },
      { o: [0, 0.68, -0.73], s: [0.18, 0.14, 0.06], c: [255, 120, 140], head: 1 },
      { o: [-0.11, 0.8, -0.72], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [0.11, 0.8, -0.72], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [-0.18, 0.33, -0.28], s: [0.15, 0.33, 0.15], c: [216, 140, 140], leg: 1 },
      { o: [0.18, 0.33, -0.28], s: [0.15, 0.33, 0.15], c: [216, 140, 140], leg: 2 },
      { o: [-0.18, 0.33, 0.32], s: [0.15, 0.33, 0.15], c: [216, 140, 140], leg: 2 },
      { o: [0.18, 0.33, 0.32], s: [0.15, 0.33, 0.15], c: [216, 140, 140], leg: 1 },
    ] },
  cow: { name: '소', hp: 10, half: 0.4, h: 1.3, speed: 1.0, hostile: false, snd: 300,
    drops: () => [[IT.BEEF_RAW, 1 + (Math.random() * 2 | 0)]],
    parts: [
      { o: [0, 0.95, 0.05], s: [0.7, 0.55, 1.0], c: [92, 62, 46] },
      { o: [0, 0.72, 0.3], s: [0.5, 0.1, 0.45], c: [235, 230, 225] },
      { o: [0, 1.15, -0.62], s: [0.42, 0.42, 0.35], c: [104, 72, 54], head: 1 },
      { o: [0, 1.05, -0.8], s: [0.24, 0.14, 0.05], c: [230, 220, 210], head: 1 },
      { o: [-0.12, 1.26, -0.79], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [0.12, 1.26, -0.79], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [-0.26, 1.42, -0.6], s: [0.1, 0.08, 0.08], c: [200, 195, 185], head: 1 },
      { o: [0.26, 1.42, -0.6], s: [0.1, 0.08, 0.08], c: [200, 195, 185], head: 1 },
      { o: [-0.22, 0.6, -0.32], s: [0.18, 0.6, 0.18], c: [80, 54, 40], leg: 1 },
      { o: [0.22, 0.6, -0.32], s: [0.18, 0.6, 0.18], c: [80, 54, 40], leg: 2 },
      { o: [-0.22, 0.6, 0.38], s: [0.18, 0.6, 0.18], c: [80, 54, 40], leg: 2 },
      { o: [0.22, 0.6, 0.38], s: [0.18, 0.6, 0.18], c: [80, 54, 40], leg: 1 },
    ] },
  sheep: { name: '양', hp: 8, half: 0.4, h: 1.15, speed: 1.0, hostile: false, snd: 420,
    drops: m => [[m.woolId || B.WOOL_WHITE, 1], ...(Math.random() < 0.5 ? [[IT.BEEF_RAW, 1]] : [])],
    parts: [
      { o: [0, 0.85, 0.05], s: [0.75, 0.6, 1.0], c: [235, 235, 235], wool: 1 },
      { o: [0, 1.05, -0.6], s: [0.36, 0.36, 0.35], c: [222, 200, 180], head: 1 },
      { o: [-0.1, 1.12, -0.76], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [0.1, 1.12, -0.76], s: [0.06, 0.07, 0.03], c: [25, 25, 35], head: 1 },
      { o: [-0.2, 0.5, -0.3], s: [0.16, 0.5, 0.16], c: [210, 195, 180], leg: 1 },
      { o: [0.2, 0.5, -0.3], s: [0.16, 0.5, 0.16], c: [210, 195, 180], leg: 2 },
      { o: [-0.2, 0.5, 0.35], s: [0.16, 0.5, 0.16], c: [210, 195, 180], leg: 2 },
      { o: [0.2, 0.5, 0.35], s: [0.16, 0.5, 0.16], c: [210, 195, 180], leg: 1 },
    ] },
  chicken: { name: '닭', hp: 4, half: 0.22, h: 0.65, speed: 1.2, hostile: false, snd: 800,
    drops: () => [[IT.CHICKEN_RAW, 1]],
    parts: [
      { o: [0, 0.4, 0.02], s: [0.36, 0.35, 0.5], c: [240, 238, 232] },
      { o: [0, 0.68, -0.25], s: [0.22, 0.3, 0.2], c: [245, 243, 238], head: 1 },
      { o: [0, 0.72, -0.4], s: [0.1, 0.07, 0.08], c: [230, 170, 60], head: 1 },
      { o: [0, 0.63, -0.38], s: [0.07, 0.08, 0.05], c: [200, 60, 50], head: 1 },
      { o: [-0.06, 0.78, -0.34], s: [0.05, 0.06, 0.02], c: [25, 25, 35], head: 1 },
      { o: [0.06, 0.78, -0.34], s: [0.05, 0.06, 0.02], c: [25, 25, 35], head: 1 },
      { o: [-0.09, 0.2, 0], s: [0.08, 0.2, 0.08], c: [225, 165, 70], leg: 1 },
      { o: [0.09, 0.2, 0], s: [0.08, 0.2, 0.08], c: [225, 165, 70], leg: 2 },
    ] },
  zombie: { name: '좀비', hp: 20, half: 0.3, h: 1.9, speed: 1.5, hostile: true, dmg: 3, snd: 180, burns: true,
    drops: () => Math.random() < 0.3 ? [[IT.BERRY, 1]] : [],
    parts: [
      { o: [0, 1.6, 0], s: [0.45, 0.45, 0.45], c: [90, 150, 70], head: 1 },
      { o: [-0.1, 1.66, -0.24], s: [0.09, 0.09, 0.02], c: [20, 20, 25], head: 1 },
      { o: [0.1, 1.66, -0.24], s: [0.09, 0.09, 0.02], c: [20, 20, 25], head: 1 },
      { o: [0, 1.0, 0], s: [0.5, 0.65, 0.28], c: [58, 118, 138] },
      { o: [-0.33, 1.55, -0.28], s: [0.16, 0.16, 0.55], c: [80, 140, 62] }, // 앞으로 뻗은 팔
      { o: [0.33, 1.55, -0.28], s: [0.16, 0.16, 0.55], c: [80, 140, 62] },
      { o: [-0.13, 0.68, 0], s: [0.2, 0.68, 0.2], c: [52, 66, 120], leg: 1 },
      { o: [0.13, 0.68, 0], s: [0.2, 0.68, 0.2], c: [52, 66, 120], leg: 2 },
    ] },
  spider: { name: '거미', hp: 16, half: 0.6, h: 0.7, speed: 2.2, hostile: true, dmg: 2, snd: 900,
    drops: () => [[IT.STRING, 1 + (Math.random() * 2 | 0)]],
    parts: [
      { o: [0, 0.45, 0.25], s: [0.85, 0.5, 0.75], c: [38, 32, 30] },
      { o: [0, 0.4, -0.4], s: [0.45, 0.4, 0.45], c: [46, 38, 34], head: 1 },
      { o: [-0.12, 0.5, -0.62], s: [0.08, 0.08, 0.03], c: [180, 30, 30], head: 1 },
      { o: [0.12, 0.5, -0.62], s: [0.08, 0.08, 0.03], c: [180, 30, 30], head: 1 },
      { o: [-0.6, 0.3, -0.2], s: [0.5, 0.12, 0.12], c: [30, 26, 24], leg: 1 },
      { o: [0.6, 0.3, -0.2], s: [0.5, 0.12, 0.12], c: [30, 26, 24], leg: 2 },
      { o: [-0.6, 0.3, 0.15], s: [0.5, 0.12, 0.12], c: [30, 26, 24], leg: 2 },
      { o: [0.6, 0.3, 0.15], s: [0.5, 0.12, 0.12], c: [30, 26, 24], leg: 1 },
    ] },
  creeper: { name: '크리퍼', hp: 20, half: 0.3, h: 1.6, speed: 1.6, hostile: true, dmg: 0, snd: 240,
    drops: () => [[IT.COAL, 1 + (Math.random() * 2 | 0)]],
    parts: [
      { o: [0, 1.35, 0], s: [0.45, 0.45, 0.45], c: [96, 190, 92], head: 1 },
      { o: [-0.1, 1.42, -0.24], s: [0.1, 0.12, 0.02], c: [20, 25, 20], head: 1 },
      { o: [0.1, 1.42, -0.24], s: [0.1, 0.12, 0.02], c: [20, 25, 20], head: 1 },
      { o: [0, 1.28, -0.24], s: [0.12, 0.18, 0.02], c: [20, 25, 20], head: 1 },
      { o: [0, 0.65, 0], s: [0.4, 0.95, 0.3], c: [88, 178, 84] },
      { o: [-0.14, 0.12, -0.2], s: [0.22, 0.24, 0.22], c: [76, 156, 74], leg: 1 },
      { o: [0.14, 0.12, -0.2], s: [0.22, 0.24, 0.22], c: [76, 156, 74], leg: 2 },
      { o: [-0.14, 0.12, 0.2], s: [0.22, 0.24, 0.22], c: [76, 156, 74], leg: 2 },
      { o: [0.14, 0.12, 0.2], s: [0.22, 0.24, 0.22], c: [76, 156, 74], leg: 1 },
    ] },
  enderman: { name: '엔더맨', hp: 40, half: 0.3, h: 2.8, speed: 2.0, hostile: true, dmg: 4, snd: 120,
    drops: () => Math.random() < 0.6 ? [[IT.ENDER_PEARL, 1]] : [],
    parts: [
      { o: [0, 2.45, 0], s: [0.42, 0.42, 0.42], c: [16, 14, 18], head: 1 },
      { o: [-0.11, 2.5, -0.22], s: [0.14, 0.05, 0.02], c: [200, 90, 220], head: 1 },
      { o: [0.11, 2.5, -0.22], s: [0.14, 0.05, 0.02], c: [200, 90, 220], head: 1 },
      { o: [0, 1.8, 0], s: [0.42, 0.85, 0.25], c: [20, 18, 24] },
      { o: [-0.28, 1.3, 0], s: [0.1, 1.25, 0.1], c: [16, 14, 18] },
      { o: [0.28, 1.3, 0], s: [0.1, 1.25, 0.1], c: [16, 14, 18] },
      { o: [-0.12, 0.7, 0], s: [0.11, 1.35, 0.11], c: [16, 14, 18], leg: 1 },
      { o: [0.12, 0.7, 0], s: [0.11, 1.35, 0.11], c: [16, 14, 18], leg: 2 },
    ] },
  dragon: { name: '엔더 드래곤', hp: 80, half: 1.4, h: 1.6, speed: 9, hostile: true, dmg: 6, snd: 70, fly: true,
    drops: () => [[IT.DIAMOND, 16], [B.DRAGON_EGG, 1]],
    parts: [
      { o: [0, 0.8, 0.3], s: [1.3, 1.0, 2.2], c: [22, 20, 28] },
      { o: [0, 1.0, -1.5], s: [0.55, 0.5, 0.9], c: [26, 24, 34], head: 1 },
      { o: [-0.16, 1.15, -1.95], s: [0.12, 0.08, 0.04], c: [220, 100, 240], head: 1 },
      { o: [0.16, 1.15, -1.95], s: [0.12, 0.08, 0.04], c: [220, 100, 240], head: 1 },
      { o: [0, 0.9, 1.9], s: [0.4, 0.35, 1.6], c: [20, 18, 26] },
      { o: [-1.6, 1.3, 0.2], s: [2.2, 0.12, 1.4], c: [40, 30, 55], wing: 1 },
      { o: [1.6, 1.3, 0.2], s: [2.2, 0.12, 1.4], c: [40, 30, 55], wing: 2 },
    ] },
};
let _mobId = 1;

function spawnMob(game, type, x, y, z){
  const m = {
    id: _mobId++, type, x, y, z, vy: 0, yaw: Math.random() * Math.PI * 2,
    hp: MOBS[type].hp, dim: game.world.dim,
    t: 0, walk: 0, hurtT: 0, kx: 0, kz: 0, flee: 0, wander: null,
  };
  if (type === 'sheep'){
    const cols = [B.WOOL_WHITE, B.WOOL_WHITE, B.WOOL_WHITE, B.WOOL_BLACK, B.WOOL_ORANGE];
    m.woolId = cols[Math.random() * cols.length | 0];
  }
  game.mobs.push(m);
  return m;
}
function spawnDragon(game){
  const m = spawnMob(game, 'dragon', 0, 62, -26);
  UI.toast('⚠ 엔더 드래곤이 나타났다!');
  Sound.mob(70);
  return m;
}

// 몹 AABB 축 이동 (충돌 시 true)
function mobAxis(w, m, def, axis, d){
  if (!d) return false;
  m[axis === 'x' ? 'x' : axis === 'y' ? 'y' : 'z'] += d;
  const hf = def.half, h = def.h;
  const minX = m.x - hf, maxX = m.x + hf, minY = m.y, maxY = m.y + h, minZ = m.z - hf, maxZ = m.z + hf;
  let hit = false;
  for (let bx = Math.floor(minX); bx <= Math.floor(maxX); bx++)
    for (let by = Math.floor(minY); by <= Math.floor(maxY); by++)
      for (let bz = Math.floor(minZ); bz <= Math.floor(maxZ); bz++){
        const bd = BLOCKS[w.getBlock(bx, by, bz)];
        if (!bd.solid) continue;
        const bh = bd.boxH;
        if (bx + 1 <= minX || bx >= maxX || by + bh <= minY || by >= maxY || bz + 1 <= minZ || bz >= maxZ) continue;
        hit = true;
        if (axis === 'y'){
          if (d < 0){ m.y = Math.max(m.y, by + bh); m.onGround = true; }
          else m.y = Math.min(m.y, by - h - 0.001);
          m.vy = 0;
        } else if (axis === 'x'){
          m.x = d < 0 ? Math.max(m.x, bx + 1 + hf + 0.001) : Math.min(m.x, bx - hf - 0.001);
        } else {
          m.z = d < 0 ? Math.max(m.z, bz + 1 + hf + 0.001) : Math.min(m.z, bz - hf - 0.001);
        }
      }
  return hit;
}

function tickMobs(game, dt){
  if (Net.isGuest()) return; // 게스트는 호스트 스냅샷 사용
  const p = game.player, w = game.world;
  for (let i = game.mobs.length - 1; i >= 0; i--){
    const m = game.mobs[i];
    if (m.dim !== w.dim) continue;
    const def = MOBS[m.type];
    m.hurtT = Math.max(0, m.hurtT - dt);
    // 디스폰
    const distP = Math.hypot(p.pos.x - m.x, p.pos.z - m.z);
    if (distP > 72){ game.mobs.splice(i, 1); continue; }
    if (m.type === 'dragon'){ tickDragon(game, m, dt); continue; }

    m.t -= dt;
    let targetYaw = m.yaw, moveSpeed = 0;
    const aggro = def.hostile && game.mode === 'survival' && !p.dead && distP < 16;
    if (aggro){
      targetYaw = Math.atan2(p.pos.x - m.x, -(p.pos.z - m.z));
      moveSpeed = def.speed;
      if (m.type === 'creeper'){
        if (distP < 2.8){
          if (!m.fuse) Sound.fizz();
          m.fuse = (m.fuse || 0) + dt;
          moveSpeed = 0;
          if (m.fuse > 1.5){
            game.mobs.splice(i, 1);
            explode(game, m.x, m.y + 0.6, m.z, 3);
            Net.send({ t: 'boomfx', x: m.x, y: m.y, z: m.z });
            continue;
          }
        } else if (distP > 6) m.fuse = 0;
      } else {
        m.atkCd = Math.max(0, (m.atkCd || 0) - dt);
        if (distP < 1.7 && Math.abs(p.pos.y - m.y) < 2.2 && m.atkCd <= 0){
          m.atkCd = 1.1;
          p.hurtCooldown = 0;
          p.damage(def.dmg);
          const kl = distP || 1;
          p.vel.x += (p.pos.x - m.x) / kl * 6;
          p.vel.z += (p.pos.z - m.z) / kl * 6;
          p.vel.y = Math.max(p.vel.y, 4);
        }
        if (m.type === 'enderman'){
          m.tpT = (m.tpT || 6) - dt;
          if (m.tpT <= 0){ m.tpT = 6 + Math.random() * 4; teleportMob(game, m); }
        }
      }
    } else {
      if (m.t <= 0){
        m.t = 2 + Math.random() * 4;
        m.wander = Math.random() < 0.6 ? Math.random() * Math.PI * 2 : null;
        if (Math.random() < 0.15) Sound.mob(def.snd);
      }
      if (m.flee > 0){
        m.flee -= dt;
        targetYaw = Math.atan2(m.x - p.pos.x, -(m.z - p.pos.z));
        moveSpeed = def.speed * 1.7;
      } else if (m.wander != null){
        targetYaw = m.wander;
        moveSpeed = def.speed * 0.45;
      }
    }
    // 회전 보간
    const dyaw = ((targetYaw - m.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    m.yaw += clamp(dyaw, -4 * dt, 4 * dt);
    // 물리
    const inLiq = BLOCKS[w.getBlock(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z))].liquid;
    m.vy -= 26 * dt;
    if (inLiq) m.vy = Math.max(m.vy, 1.5);
    if (m.vy < -50) m.vy = -50;
    m.onGround = false;
    mobAxis(w, m, def, 'y', m.vy * dt);
    const vx = Math.sin(m.yaw) * moveSpeed + m.kx, vz = -Math.cos(m.yaw) * moveSpeed + m.kz;
    m.kx *= Math.max(0, 1 - 5 * dt); m.kz *= Math.max(0, 1 - 5 * dt);
    const hx = mobAxis(w, m, def, 'x', vx * dt);
    const hz = mobAxis(w, m, def, 'z', vz * dt);
    if ((hx || hz) && m.onGround && moveSpeed > 0) m.vy = 7.5; // 한 칸 점프
    m.walk += moveSpeed * dt * 3.2;
    // 환경 피해: 용암, 좀비 햇빛
    const inLava = BLOCKS[w.getBlock(Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z))].fam === 'l';
    m.envT = (m.envT || 0) - dt;
    if (m.envT <= 0){
      m.envT = 0.8;
      if (inLava) damageMob(game, m, 3, 0, 0);
      else if (def.burns && w.dim === DIM_OVER){
        const sunY = Math.sin((game.time - 0.25) * Math.PI * 2);
        if (sunY > 0.15 && m.y >= w.terrainHeight(Math.floor(m.x), Math.floor(m.z)))
          damageMob(game, m, 1, 0, 0); // 아침 햇살에 타버림
      }
    }
    if (m.y < -10) game.mobs.splice(i, 1);
  }
}

function tickDragon(game, m, dt){
  const p = game.player;
  m.ang = (m.ang || 0) + dt * 0.35;
  m.swoopT = (m.swoopT == null ? 6 : m.swoopT) - dt;
  let tx, ty, tz;
  if (m.swoopT < 3 && m.swoopT > 0 && game.mode === 'survival' && !p.dead){
    tx = p.pos.x; ty = p.pos.y + 1; tz = p.pos.z; // 급강하
  } else {
    if (m.swoopT <= 0){ m.swoopT = 9 + Math.random() * 5; Sound.mob(70); }
    tx = Math.cos(m.ang) * 26; ty = 58 + Math.sin(m.ang * 2.3) * 4; tz = Math.sin(m.ang) * 26;
  }
  const dx = tx - m.x, dy = ty - m.y, dz = tz - m.z;
  const dist = Math.hypot(dx, dy, dz) || 1;
  const sp = MOBS.dragon.speed;
  m.x += dx / dist * sp * dt; m.y += dy / dist * sp * dt; m.z += dz / dist * sp * dt;
  m.yaw = Math.atan2(dx, -dz);
  m.walk += dt * 7; // 날개 퍼덕임
  if (game.mode === 'survival' && !p.dead &&
      Math.hypot(p.pos.x - m.x, p.pos.y + 0.9 - m.y, p.pos.z - m.z) < 2.8){
    p.hurtCooldown = 0;
    p.damage(MOBS.dragon.dmg);
    p.vel.x += dx / dist * 9; p.vel.y = 7; p.vel.z += dz / dist * 9;
  }
}

function teleportMob(game, m){
  const w = game.world;
  for (let tries = 0; tries < 12; tries++){
    const x = Math.floor(m.x + (Math.random() - 0.5) * 16);
    const z = Math.floor(m.z + (Math.random() - 0.5) * 16);
    for (let y = Math.min(WORLD_H - 4, Math.floor(m.y) + 6); y > 2; y--){
      if (BLOCKS[w.getBlock(x, y, z)].solid && w.getBlock(x, y + 1, z) === B.AIR && w.getBlock(x, y + 3, z) === B.AIR){
        Renderer.spawnBurst(m.x - 0.5, m.y + 1, m.z - 0.5, TILE.obsidian);
        m.x = x + 0.5; m.y = y + 1; m.z = z + 0.5;
        Sound.mob(140);
        return;
      }
    }
  }
}

// ── 스폰/디스폰 ──
function mobSpawnTick(game, dt){
  if (Net.isGuest()) return;
  game.spawnT = (game.spawnT || 0) - dt;
  if (game.spawnT > 0) return;
  game.spawnT = 2.5;
  const w = game.world, p = game.player, dim = w.dim;
  const inDim = game.mobs.filter(m => m.dim === dim);
  const animals = inDim.filter(m => !MOBS[m.type].hostile).length;
  const monsters = inDim.filter(m => MOBS[m.type].hostile && m.type !== 'dragon').length;
  const sunY = Math.sin((game.time - 0.25) * Math.PI * 2);
  for (let i = 0; i < 3; i++){
    const ang = Math.random() * Math.PI * 2, r = 22 + Math.random() * 26;
    const x = Math.floor(p.pos.x + Math.cos(ang) * r), z = Math.floor(p.pos.z + Math.sin(ang) * r);
    if (!w.chunks.has(w.key(x >> 4, z >> 4))) continue;
    let y = -1;
    for (let yy = WORLD_H - 3; yy > 2; yy--){
      if (BLOCKS[w.getBlock(x, yy, z)].solid && w.getBlock(x, yy + 1, z) === B.AIR && w.getBlock(x, yy + 2, z) === B.AIR){
        y = yy + 1; break;
      }
    }
    if (y < 0) continue;
    const ground = w.getBlock(x, y - 1, z);
    if (dim === DIM_OVER){
      if (ground === B.GRASS && sunY > 0 && animals < 8){
        spawnMob(game, ['pig', 'cow', 'sheep', 'chicken'][Math.random() * 4 | 0], x + 0.5, y, z + 0.5);
      } else if (game.mode === 'survival' && monsters < 8 &&
                 (sunY < -0.05 || y < w.terrainHeight(x, z) - 4)){
        const roll = Math.random();
        spawnMob(game, roll < 0.4 ? 'zombie' : roll < 0.7 ? 'spider' : roll < 0.92 ? 'creeper' : 'enderman', x + 0.5, y, z + 0.5);
      }
    } else if (dim === DIM_NETHER && game.mode === 'survival' && monsters < 8 && ground === B.NETHERRACK){
      spawnMob(game, Math.random() < 0.6 ? 'zombie' : 'spider', x + 0.5, y, z + 0.5);
    } else if (dim === DIM_END && game.mode === 'survival' && monsters < 5 && ground === B.END_STONE){
      spawnMob(game, 'enderman', x + 0.5, y, z + 0.5);
    }
  }
}

// ── 전투 ──
function raycastMob(game, ox, oy, oz, dx, dy, dz, maxDist){
  let best = null, bestT = maxDist;
  for (const m of game.mobs){
    if (m.dim !== game.world.dim) continue;
    const def = MOBS[m.type];
    for (let t = 0.3; t < bestT; t += 0.2){
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (Math.abs(x - m.x) < def.half + 0.15 && Math.abs(z - m.z) < def.half + 0.15 &&
          y > m.y - 0.1 && y < m.y + def.h + 0.15){
        best = m; bestT = t; break;
      }
    }
  }
  return best;
}
function attackMob(game, m){
  const p = game.player;
  p.attackCd = p.attackCd || 0;
  if (game.tGlobal < p.attackCd) return;
  p.attackCd = game.tGlobal + 0.35;
  const held = p.inv[p.sel];
  const tool = held && held.id >= 100 ? ITEMS[held.id].tool : null;
  let dmg = 1;
  if (game.mode === 'creative') dmg = 10;
  else if (tool) dmg = tool.cls === 'sword' ? 3 + tool.tier : 2;
  game.swing = 1;
  if (tool && tool.cls === 'sword' && game.mode === 'survival') damageTool(game);
  if (Net.isGuest()){ // 게스트: 호스트에게 위임 (드롭 복제 방지), 타격감만 로컬 표시
    m.hurtT = 0.4;
    Sound.mob(MOBS[m.type].snd * 0.8);
    Net.send({ t: 'hitmob', id: m.id, dmg });
    return;
  }
  const dl = Math.hypot(m.x - p.pos.x, m.z - p.pos.z) || 1;
  damageMob(game, m, dmg, (m.x - p.pos.x) / dl * 7, (m.z - p.pos.z) / dl * 7);
}
function damageMob(game, m, dmg, kx, kz){
  m.hp -= dmg;
  m.hurtT = 0.4;
  m.kx = (m.kx || 0) + kx; m.kz = (m.kz || 0) + kz;
  if (m.type !== 'dragon') m.vy = Math.max(m.vy || 0, 4.5);
  if (!MOBS[m.type].hostile) m.flee = 5;
  if (m.type === 'enderman' && Math.random() < 0.5) teleportMob(game, m);
  Sound.mob(MOBS[m.type].snd * 0.8);
  if (m.hp <= 0) killMob(game, m);
}
function killMob(game, m){
  const idx = game.mobs.indexOf(m);
  if (idx >= 0) game.mobs.splice(idx, 1);
  Renderer.spawnBurst(m.x - 0.5, m.y + 0.3, m.z - 0.5, TILE.tnt_side);
  Sound.mob(MOBS[m.type].snd * 0.5);
  if (game.mode === 'survival')
    for (const [id, n] of MOBS[m.type].drops(m)) spawnDrop(game, Math.floor(m.x), Math.floor(m.y + 0.3), Math.floor(m.z), id, n);
  if (m.type === 'dragon'){
    game.dragonDefeated = true;
    UI.toast('🏆 엔더 드래곤을 물리쳤다!');
    for (let i = 0; i < 8; i++)
      Renderer.spawnBurst(m.x - 2 + Math.random() * 4, m.y + Math.random() * 2, m.z - 2 + Math.random() * 4, TILE.portal);
    Sound.explode();
  }
}
// 양털 깎기 (가위 우클릭)
function tryShearMob(game){
  const p = game.player, held = p.inv[p.sel];
  if (!held || held.id !== IT.SHEARS) return false;
  const e = p.eyePos(), d = p.lookDir();
  const m = raycastMob(game, e.x, e.y, e.z, d.x, d.y, d.z, 3.5);
  if (!m || m.type !== 'sheep' || m.sheared) return false;
  m.sheared = true;
  setTimeout(() => { m.sheared = false; }, 90000);
  spawnDrop(game, Math.floor(m.x), Math.floor(m.y + 0.5), Math.floor(m.z), m.woolId || B.WOOL_WHITE, 1 + (Math.random() * 2 | 0));
  if (game.mode === 'survival') damageTool(game);
  Sound.mob(420);
  return true;
}

// ── PvP: 원격 플레이어 조준/공격 ──
function raycastPlayer(game, ox, oy, oz, dx, dy, dz, maxDist){
  let best = null, bestT = maxDist;
  for (const rp of game.remotePlayers.values()){
    if ((rp.dim || 0) !== game.world.dim || !rp.uid) continue;
    for (let t = 0.3; t < bestT; t += 0.2){
      const x = ox + dx * t, y = oy + dy * t, z = oz + dz * t;
      if (Math.abs(x - rp.x) < 0.45 && Math.abs(z - rp.z) < 0.45 && y > rp.y - 0.1 && y < rp.y + 2.0){
        best = rp; bestT = t; break;
      }
    }
  }
  return best;
}
function attackPlayer(game, rp){
  const p = game.player;
  if (game.tGlobal < (p.attackCd || 0)) return;
  p.attackCd = game.tGlobal + 0.35;
  const held = p.inv[p.sel];
  const tool = held && held.id >= 100 ? ITEMS[held.id].tool : null;
  const dmg = tool ? (tool.cls === 'sword' ? 3 + tool.tier : 2) : 1;
  const dl = Math.hypot(rp.x - p.pos.x, rp.z - p.pos.z) || 1;
  Net.send({ t: 'pvp', to: rp.uid, dmg, kx: (rp.x - p.pos.x) / dl * 7, kz: (rp.z - p.pos.z) / dl * 7, from: Net.myName() });
  if (tool && tool.cls === 'sword' && game.mode === 'survival') damageTool(game);
  game.swing = 1;
  Sound.mob(300);
}

// ── 몹 스포너 ──
const SPAWNER_MOBS = ['zombie', 'spider', 'creeper', 'enderman', 'pig', 'cow', 'sheep', 'chicken'];
function tickSpawner(game, k, e, dt){
  if ((e.dim || 0) !== game.world.dim) return;
  e.cd = (e.cd || 0) - dt;
  if (e.cd > 0) return;
  e.cd = 2;
  const [x, y, z] = k.split(',').map(Number);
  if (!game.world.chunks.has(game.world.key(x >> 4, z >> 4))) return;
  if (game.world.getBlock(x, y, z) !== B.SPAWNER){ game.blockEnts.delete(k); return; }
  if (Net.isGuest()) return; // 몹은 호스트가 관리
  const p = game.player;
  if (!p || (p.pos.x - x) ** 2 + (p.pos.y - y) ** 2 + (p.pos.z - z) ** 2 > 256) return;
  let near = 0;
  for (const m of game.mobs)
    if (m.type === e.mob && m.dim === game.world.dim &&
        (m.x - x) ** 2 + (m.z - z) ** 2 < 81) near++;
  if (near >= 6) return;
  e.cd = 4 + Math.random() * 4;
  for (let i = 0; i < 8; i++){
    const sx = x + 0.5 + (Math.random() * 7 - 3.5), sz = z + 0.5 + (Math.random() * 7 - 3.5);
    const sy = y - 1 + (Math.random() * 3 | 0);
    const bx = Math.floor(sx), bz = Math.floor(sz);
    if (BLOCKS[game.world.getBlock(bx, sy, bz)].solid ||
        BLOCKS[game.world.getBlock(bx, sy + 1, bz)].solid ||
        !BLOCKS[game.world.getBlock(bx, sy - 1, bz)].solid) continue;
    spawnMob(game, e.mob, sx, sy, sz);
    Sound.mob(180);
    break;
  }
}
