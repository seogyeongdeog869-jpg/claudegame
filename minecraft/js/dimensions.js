'use strict';
// ===== 차원: 오버월드(0) / 지옥(1) / 엔드(2) =====
const DIM_OVER = 0, DIM_NETHER = 1, DIM_END = 2;
const DIM_NAMES = ['오버월드', '지옥', '엔드'];

// ── 지옥 지형: 천장~바닥이 이어진 동굴 세계, 용암 바다, 발광석 ──
function genNetherChunk(world, ch){
  const d = ch.data, x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;
  for (let x = 0; x < CHUNK; x++) for (let z = 0; z < CHUNK; z++){
    const wx = x0 + x, wz = z0 + z, base = CIDX(x, z, 0);
    for (let y = 0; y < WORLD_H; y++){
      if (y === 0 || y === WORLD_H - 1){ d[base + y] = B.BEDROCK; continue; }
      let n = noise3(world.nCaveA, wx * 0.05, y * 0.07, wz * 0.05);
      if (y < 12) n += (12 - y) * 0.09;              // 바닥으로 갈수록 꽉 참
      if (y > WORLD_H - 14) n += (y - (WORLD_H - 14)) * 0.09; // 천장도
      if (n > -0.08) d[base + y] = B.NETHERRACK;
      else d[base + y] = y <= 26 ? B.LAVA : B.AIR;   // 용암 바다
    }
    // 표면 장식
    for (let y = 2; y < WORLD_H - 2; y++){
      const cur = d[base + y];
      if (cur === B.NETHERRACK && d[base + y + 1] === B.AIR){
        const r2 = hash3(wx, y, wz, world.seed ^ 0x9e7);
        if (r2 < 0.05) d[base + y] = B.SOUL_SAND;               // 영혼 모래 패치
        else if (r2 < 0.058) d[base + y + 1] = hash3(wx, y, wz, 3) < 0.5 ? B.MUSHROOM_R : B.MUSHROOM_B;
      }
      if (cur === B.AIR && d[base + y + 1] === B.NETHERRACK && y > 36 &&
          hash3(wx, y, wz, world.seed ^ 0x610) < 0.02){          // 천장 발광석 덩이
        d[base + y] = B.GLOWSTONE;
        if (hash3(wx, y, wz, 7) < 0.5 && d[base + y - 1] === B.AIR) d[base + y - 1] = B.GLOWSTONE;
      }
    }
  }
  // 저장된 편집 적용
  const em = world.edits.get(world.key(ch.cx, ch.cz));
  if (em) for (const [i, id] of em) d[i] = id;
}

// ── 엔드 지형: 공허 위에 뜬 엔드 돌 섬 + 흑요석 기둥 ──
function genEndChunk(world, ch){
  const d = ch.data, x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;
  for (let x = 0; x < CHUNK; x++) for (let z = 0; z < CHUNK; z++){
    const wx = x0 + x, wz = z0 + z, base = CIDX(x, z, 0);
    const r = Math.hypot(wx, wz);
    if (r < 60){
      const fall = Math.max(0, r - 20);
      const top = 50 + fbm2(world.nHills, wx * 0.03, wz * 0.03, 3) * 4 - fall * fall * 0.035;
      const bot = 42 - fbm2(world.nHills, wx * 0.05 + 99, wz * 0.05, 2) * 4 + fall * 0.5;
      for (let y = Math.max(1, Math.floor(bot)); y <= Math.min(WORLD_H - 2, Math.floor(top)); y++)
        d[base + y] = B.END_STONE;
    }
    // 흑요석 기둥 6개
    for (let k = 0; k < 6; k++){
      const ang = k * Math.PI / 3;
      const px = Math.cos(ang) * 24, pz = Math.sin(ang) * 24;
      if (Math.hypot(wx - px, wz - pz) < 2.3)
        for (let y = 45; y < 64 + (k % 3) * 3; y++) d[base + y] = B.OBSIDIAN;
    }
    // 입장 플랫폼(동쪽) + 귀환 포털
    if (Math.abs(wx - 44) <= 2 && Math.abs(wz) <= 2){
      d[base + 47] = B.OBSIDIAN;
      for (let y = 48; y < 52; y++) d[base + y] = B.AIR;
    }
    if (wx === 44 && wz === -2) d[base + 48] = B.END_PORTAL; // 밟으면 귀환
  }
  const em = world.edits.get(world.key(ch.cx, ch.cz));
  if (em) for (const [i, id] of em) d[i] = id;
}

// ── 차원 월드 관리 ──
function getDimWorld(game, dim){
  if (!game.dims) game.dims = {};
  if (dim === DIM_OVER && game.dims[0]) return game.dims[0];
  if (!game.dims[dim]){
    const w = new World((game.baseSeed ^ (dim * 0x9E3779B9)) | 0);
    w.dim = dim;
    w.onBlockChange = (x, y, z, id) => { if (!game.suppressNet) Net.queueBlock(x, y, z, id, dim); };
    game.dims[dim] = w;
  }
  return game.dims[dim];
}
function switchDim(game, dim, px, py, pz){
  const p = game.player;
  game.dimReturn = game.dimReturn || {};
  game.dimReturn[game.world.dim] = { x: p.pos.x, y: p.pos.y, z: p.pos.z };
  game.world = getDimWorld(game, dim);
  p.world = game.world;
  p.pos = { x: px, y: py, z: pz };
  p.vel = { x: 0, y: 0, z: 0 };
  p.fallDist = 0;
  game.target = null; game.mining = null;
  game.mobs = game.mobs.filter(m => m.dim === dim); // 다른 차원 몹은 잠시 잊는다
  game.portalCd = 3; // 도착 직후 재이동 방지
  game.state = 'loading';
  UI.show('loading', true);
  UI.toast(DIM_NAMES[dim] + '(으)로 이동!');
  if (dim === DIM_END && !game.dragonDefeated) game.spawnDragon = true; // 로딩 후 스폰
}

// ── 지옥 포털 점화: 흑요석 프레임 내부를 감지해 포털 채움 ──
function tryIgnitePortal(game, x, y, z){
  const w = game.world;
  // 두 방향(x축/z축) 프레임 시도
  for (const axis of ['x', 'z']){
    const dx = axis === 'x' ? 1 : 0, dz = axis === 'x' ? 0 : 1;
    // 바닥 찾기
    let by = y;
    while (by > 0 && w.getBlock(x, by - 1, z) === B.AIR) by--;
    if (w.getBlock(x, by - 1, z) !== B.OBSIDIAN) continue;
    // 왼쪽 끝 찾기 (내부 폭 1~3)
    let sx = x, sz = z;
    while (w.getBlock(sx - dx, by, sz - dz) === B.AIR &&
           w.getBlock(sx - dx, by - 1, sz - dz) === B.OBSIDIAN) { sx -= dx; sz -= dz; }
    if (w.getBlock(sx - dx, by, sz - dz) !== B.OBSIDIAN) continue;
    let width = 0;
    while (width < 4 && w.getBlock(sx + dx * width, by, sz + dz * width) === B.AIR &&
           w.getBlock(sx + dx * width, by - 1, sz + dz * width) === B.OBSIDIAN) width++;
    if (width < 1 || w.getBlock(sx + dx * width, by, sz + dz * width) !== B.OBSIDIAN) continue;
    // 높이 (내부 2~4) + 옆/위 프레임 검사
    let height = 0, ok = true;
    for (let h = 0; h < 5; h++){
      let rowAir = true, rowTop = true;
      for (let i = 0; i < width; i++){
        const bxx = sx + dx * i, bzz = sz + dz * i;
        if (w.getBlock(bxx, by + h, bzz) !== B.AIR) rowAir = false;
        if (w.getBlock(bxx, by + h, bzz) !== B.OBSIDIAN) rowTop = false;
      }
      if (rowAir){
        if (w.getBlock(sx - dx, by + h, sz - dz) !== B.OBSIDIAN ||
            w.getBlock(sx + dx * width, by + h, sz + dz * width) !== B.OBSIDIAN){ ok = false; break; }
        height++;
      } else if (rowTop){ break; }
      else { ok = false; break; }
    }
    if (!ok || height < 2) continue;
    if (w.getBlock(sx, by + height, sz) !== B.OBSIDIAN) continue;
    for (let h = 0; h < height; h++) for (let i = 0; i < width; i++)
      w.setBlock(sx + dx * i, by + h, sz + dz * i, B.PORTAL);
    Sound.fizz();
    UI.toast('포털이 열렸습니다!');
    return true;
  }
  return false;
}

// ── 엔드 포털: 프레임 8개 링 감지 (설치 시 호출) ──
function checkEndPortalRing(game, x, y, z){
  const w = game.world;
  for (let cx = x - 1; cx <= x + 1; cx++) for (let cz = z - 1; cz <= z + 1; cz++){
    if (w.getBlock(cx, y, cz) !== B.AIR) continue;
    let ring = true;
    for (let dx = -1; dx <= 1 && ring; dx++) for (let dz = -1; dz <= 1 && ring; dz++){
      if (!dx && !dz) continue;
      if (w.getBlock(cx + dx, y, cz + dz) !== B.END_FRAME) ring = false;
    }
    if (ring){
      w.setBlock(cx, y, cz, B.END_PORTAL);
      Sound.fizz();
      UI.toast('엔드 포털이 열렸습니다!');
      return;
    }
  }
}

// ── 포털 위 서있기 감지 (매 프레임) ──
function tickPortals(game, dt){
  game.portalCd = Math.max(0, (game.portalCd || 0) - dt);
  if (game.portalCd > 0 || game.state !== 'playing') return;
  const p = game.player;
  const inBlock = game.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y + 0.2), Math.floor(p.pos.z));
  const under = game.world.getBlock(Math.floor(p.pos.x), Math.floor(p.pos.y - 0.4), Math.floor(p.pos.z));
  const portal = BLOCKS[inBlock].portal || BLOCKS[under].portal;
  if (!portal){ game.portalTime = 0; return; }
  game.portalTime = (game.portalTime || 0) + dt;
  if (game.portalTime < 0.9) return;
  game.portalTime = 0;
  const dim = game.world.dim;
  if (portal === 1){ // 지옥 포털
    if (dim === DIM_OVER){
      const nx = Math.round(p.pos.x / 4), nz = Math.round(p.pos.z / 4);
      switchDim(game, DIM_NETHER, nx + 0.5, 0, nz + 0.5);
      game.arrivePortal = { x: nx, z: nz };
    } else {
      const ox = Math.round(p.pos.x * 4), oz = Math.round(p.pos.z * 4);
      switchDim(game, DIM_OVER, ox + 0.5, 0, oz + 0.5);
      game.arrivePortal = { x: ox, z: oz };
    }
  } else if (portal === 2){ // 엔드 포털
    if (dim !== DIM_END){
      switchDim(game, DIM_END, 44.5, 49, 0.5);
    } else {
      const s = p.spawnPoint || { x: 0.5, y: 60, z: 0.5 };
      switchDim(game, DIM_OVER, s.x, s.y + 1, s.z);
    }
  }
}
// 도착 후 안전한 위치 + 귀환 포털 마련 (청크 로딩 완료 시 호출)
function settleArrival(game){
  const w = game.world, p = game.player;
  if (w.dim === DIM_END){ delete game.arrivePortal; return; }
  const x = Math.floor(p.pos.x), z = Math.floor(p.pos.z);
  // 설 수 있는 곳 찾기
  let y = -1;
  for (let yy = WORLD_H - 10; yy > 4; yy--){
    const b = w.getBlock(x, yy, z);
    if (BLOCKS[b].solid && w.getBlock(x, yy + 1, z) === B.AIR && w.getBlock(x, yy + 2, z) === B.AIR &&
        !BLOCKS[w.getBlock(x, yy + 1, z)].liquid){ y = yy + 1; break; }
  }
  if (y < 0){ // 마땅한 곳이 없으면 발판을 만든다
    y = w.dim === DIM_NETHER ? 32 : Math.max(SEA + 2, w.terrainHeight ? 40 : 40);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++){
      w.setBlock(x + dx, y - 1, z + dz, w.dim === DIM_NETHER ? B.NETHERRACK : B.STONE);
      for (let h = 0; h < 3; h++) w.setBlock(x + dx, y + h, z + dz, B.AIR);
    }
  }
  p.pos.y = y;
  // 귀환 포털 (2×3 프레임) 이 근처에 없으면 세운다
  if (game.arrivePortal){
    let found = false;
    for (let dx = -6; dx <= 6 && !found; dx++) for (let dy = -4; dy <= 4 && !found; dy++) for (let dz = -6; dz <= 6 && !found; dz++)
      if (w.getBlock(x + dx, y + dy, z + dz) === B.PORTAL) found = true;
    if (!found){
      const bx = x + 2;
      for (let h = -1; h <= 3; h++) for (let i = -1; i <= 2; i++){
        const isFrame = h === -1 || h === 3 || i === -1 || i === 2;
        w.setBlock(bx, y + h, z + i, isFrame ? B.OBSIDIAN : B.PORTAL);
      }
    }
    delete game.arrivePortal;
  }
}
