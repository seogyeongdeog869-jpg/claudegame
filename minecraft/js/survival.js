'use strict';
// ===== 서바이벌 시스템: 드롭, 채굴, 블록 엔티티(화로/상자), 묘목, 먹기 =====

// ── 드롭 엔티티 ──
function spawnDrop(game, x, y, z, id, count){
  game.drops.push({
    id, count,
    x: x + 0.35 + Math.random() * 0.3, y: y + 0.3, z: z + 0.35 + Math.random() * 0.3,
    vx: (Math.random() - 0.5) * 2.2, vy: 2.5 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 2.2,
    age: 0, phase: Math.random() * 6.28,
  });
}
function updateDrops(game, dt){
  const w = game.world, p = game.player;
  for (let i = game.drops.length - 1; i >= 0; i--){
    const d = game.drops[i];
    d.age += dt;
    if (d.age > 300){ game.drops.splice(i, 1); continue; }
    const inWater = w.getBlock(Math.floor(d.x), Math.floor(d.y + 0.2), Math.floor(d.z)) === B.WATER;
    const inLava = w.getBlock(Math.floor(d.x), Math.floor(d.y + 0.2), Math.floor(d.z)) === B.LAVA;
    if (inLava){ game.drops.splice(i, 1); Sound.fizz(); continue; } // 용암에 소실
    d.vy -= (inWater ? 4 : 22) * dt;
    if (inWater && d.vy < -1) d.vy = -1;
    const ny = d.y + d.vy * dt;
    if (BLOCKS[w.getBlock(Math.floor(d.x), Math.floor(ny), Math.floor(d.z))].solid){
      d.vy = 0; d.vx *= 0.7; d.vz *= 0.7;
    } else d.y = ny;
    const nx = d.x + d.vx * dt, nz = d.z + d.vz * dt;
    if (!BLOCKS[w.getBlock(Math.floor(nx), Math.floor(d.y + 0.2), Math.floor(d.z))].solid) d.x = nx; else d.vx = 0;
    if (!BLOCKS[w.getBlock(Math.floor(d.x), Math.floor(d.y + 0.2), Math.floor(nz))].solid) d.z = nz; else d.vz = 0;
    if (d.y < -8){ game.drops.splice(i, 1); continue; }
    // 줍기
    if (game.mode === 'survival' && !p.dead && d.age > 0.4){
      const dist = Math.hypot(d.x - p.pos.x, d.y - (p.pos.y + 0.8), d.z - p.pos.z);
      if (dist < 1.5){
        const left = p.addItem(d.id, d.count);
        if (left < d.count){
          Sound.pop();
          UI.refreshHotbar();
          if (left === 0){ game.drops.splice(i, 1); continue; }
          d.count = left;
        }
      }
    }
  }
}

// ── 블록 파괴 공통 (드롭/사운드/파티클/위 블록 연쇄) ──
function destroyBlock(game, x, y, z, withDrops){
  const w = game.world;
  const id = w.getBlock(x, y, z);
  if (id === B.AIR) return;
  const def = BLOCKS[id];
  // 블록 엔티티 내용물 쏟기
  const ent = game.blockEnts.get(x + ',' + y + ',' + z);
  if (ent){
    const items = ent.type === 'chest' ? ent.slots : [ent.input, ent.fuel, ent.output];
    for (const it of items) if (it) spawnDrop(game, x, y, z, it.id, it.count);
    game.blockEnts.delete(x + ',' + y + ',' + z);
  }
  if (withDrops) for (const [did, n] of dropsOf(id, game.player.heldItem())) spawnDrop(game, x, y, z, did, n);
  w.setBlock(x, y, z, def.becomes || B.AIR); // 얼음 → 물
  Renderer.spawnBurst(x, y, z, def.tileIdx[1]);
  Sound.dig(def.mat);
  // 위에 얹힌 풀/꽃/횃불/사다리도 떨어뜨림
  const above = w.getBlock(x, y + 1, z);
  if (BLOCKS[above].cross || BLOCKS[above].torchModel) destroyBlock(game, x, y + 1, z, withDrops);
}

// ── TNT ──
function igniteTNT(game, x, y, z, fuse){
  game.world.setBlock(x, y, z, B.AIR);
  game.tnts.push({ x: x + 0.5, y, z: z + 0.5, vy: 0, fuse: fuse || 4, phase: Math.random() });
  Sound.fizz();
}
function updateTNTs(game, dt){
  for (let i = game.tnts.length - 1; i >= 0; i--){
    const t = game.tnts[i];
    t.fuse -= dt;
    t.vy -= 20 * dt;
    const ny = t.y + t.vy * dt;
    if (BLOCKS[game.world.getBlock(Math.floor(t.x), Math.floor(ny), Math.floor(t.z))].solid) t.vy = 0;
    else t.y = ny;
    if (t.fuse <= 0){
      game.tnts.splice(i, 1);
      explode(game, t.x, t.y + 0.5, t.z, 4.2);
    }
  }
}
function explode(game, cx, cy, cz, radius){
  const w = game.world, R = Math.ceil(radius);
  for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) for (let dz = -R; dz <= R; dz++){
    const dist = Math.hypot(dx, dy, dz);
    if (dist > radius) continue;
    const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, z = Math.floor(cz) + dz;
    const id = w.getBlock(x, y, z);
    const def = BLOCKS[id];
    if (id === B.AIR || def.liquid || id === B.BEDROCK || id === B.OBSIDIAN) continue;
    if (id === B.TNT){ igniteTNT(game, x, y, z, 0.4 + Math.random() * 0.6); continue; } // 연쇄 폭발
    const ent = game.blockEnts.get(x + ',' + y + ',' + z);
    if (ent){
      const items = ent.type === 'chest' ? ent.slots : [ent.input, ent.fuel, ent.output];
      for (const it of items) if (it) spawnDrop(game, x, y, z, it.id, it.count);
      game.blockEnts.delete(x + ',' + y + ',' + z);
    }
    if (game.mode === 'survival' && Math.random() < 0.3)
      for (const [did, n] of dropsOf(id, null)) spawnDrop(game, x, y, z, did, n);
    w.setBlock(x, y, z, B.AIR);
  }
  // 플레이어 피해 (거리 감쇠)
  const p = game.player;
  const d = Math.hypot(p.pos.x - cx, p.pos.y + 0.9 - cy, p.pos.z - cz);
  if (d < radius * 2 && game.mode === 'survival'){
    p.hurtCooldown = 0;
    p.damage(Math.round(18 * (1 - d / (radius * 2))));
  }
  for (let i = 0; i < 5; i++)
    Renderer.spawnBurst(cx - 0.5 + (Math.random() - 0.5) * 3, cy - 0.5 + Math.random() * 2, cz - 0.5 + (Math.random() - 0.5) * 3, TILE.tnt_side);
  Sound.explode();
}

// ── 침대 ──
function trySleep(game, x, y, z){
  const a = (game.time - 0.25) * Math.PI * 2;
  const sunY = Math.sin(a);
  if (sunY > -0.05){ UI.toast('밤에만 잘 수 있어요'); return; }
  game.time = 0.3;
  game.player.spawnPoint = { x: x + 0.5, y: y + 1, z: z + 0.5 };
  UI.toast('푹 잤습니다! 스폰 지점이 설정됐어요');
  if (typeof Net !== 'undefined') Net.send({ t: 'time', time: game.time });
}

// ── 농사 ──
function tickCrops(game, dt){
  for (let i = game.crops.length - 1; i >= 0; i--){
    const c = game.crops[i];
    if ((c.dim || 0) !== game.world.dim) continue;
    c.t -= dt;
    if (c.t > 0) continue;
    if (!game.world.chunks.has(game.world.key(c.x >> 4, c.z >> 4))){ c.t = 10; continue; } // 로드될 때까지 대기
    const cur = game.world.getBlock(c.x, c.y, c.z);
    if (cur === B.WHEAT0){ game.world.setBlock(c.x, c.y, c.z, B.WHEAT1); c.t = 40 + Math.random() * 40; }
    else if (cur === B.WHEAT1){ game.world.setBlock(c.x, c.y, c.z, B.WHEAT2); game.crops.splice(i, 1); }
    else game.crops.splice(i, 1);
  }
}

// ── 양동이 ──
function useBucket(game){
  const p = game.player, held = p.inv[p.sel];
  if (!held) return false;
  const e = p.eyePos(), d = p.lookDir();
  if (held.id === IT.BUCKET){
    const t = raycast(game.world, e.x, e.y, e.z, d.x, d.y, d.z, 5, true); // 액체 조준
    if (!t || !BLOCKS[t.id].liquid || BLOCKS[t.id].flowLvl !== 8) return false;
    game.world.setBlock(t.x, t.y, t.z, B.AIR);
    p.inv[p.sel] = { id: BLOCKS[t.id].fam === 'w' ? IT.WATER_BUCKET : IT.LAVA_BUCKET, count: 1 };
    Sound.splash();
    UI.refreshHotbar();
    return true;
  }
  if (held.id === IT.WATER_BUCKET || held.id === IT.LAVA_BUCKET){
    const t = game.target;
    if (!t) return false;
    let x = t.x, y = t.y, z = t.z;
    if (!BLOCKS[t.id].replaceable){ x += t.nx; y += t.ny; z += t.nz; }
    if (!BLOCKS[game.world.getBlock(x, y, z)].replaceable) return false;
    game.world.setBlock(x, y, z, held.id === IT.WATER_BUCKET ? B.WATER : B.LAVA);
    p.inv[p.sel] = { id: IT.BUCKET, count: 1 };
    Sound.splash();
    UI.refreshHotbar();
    return true;
  }
  return false;
}

// ── 채굴 (꾹 눌러 부수기) ──
function updateMining(game, dt){
  if (!game.breakHeld || game.mode !== 'survival'){ game.mining = null; return; }
  const t = game.target;
  if (!t){ game.mining = null; return; }
  let m = game.mining;
  if (!m || m.x !== t.x || m.y !== t.y || m.z !== t.z || m.id !== t.id){
    const total = miningTime(t.id, game.player.heldItem());
    if (total === Infinity){ game.mining = null; return; }
    m = game.mining = { x: t.x, y: t.y, z: t.z, id: t.id, progress: 0, total, snd: 0 };
  }
  m.progress += dt / m.total;
  m.snd -= dt;
  if (m.snd <= 0){ m.snd = 0.25; Sound.crack(BLOCKS[m.id].mat); }
  game.swingTimer -= dt;
  if (game.swingTimer <= 0){ game.swingTimer = 0.3; game.swing = 1; }
  if (m.progress >= 1){
    destroyBlock(game, m.x, m.y, m.z, true);
    game.player.exhaust += 0.05;
    damageTool(game);
    game.mining = null;
  }
}
function damageTool(game){
  const p = game.player, s = p.inv[p.sel];
  if (!s || s.id < 100 || !ITEMS[s.id].tool) return;
  s.dur -= 1;
  if (s.dur <= 0){
    p.inv[p.sel] = null;
    Sound.toolBreak();
  }
  UI.refreshHotbar();
}

// ── 화로/상자 블록 엔티티 ──
function getBlockEnt(game, x, y, z, type){
  const k = x + ',' + y + ',' + z;
  let e = game.blockEnts.get(k);
  if (!e){
    e = type === 'chest'
      ? { type: 'chest', slots: new Array(27).fill(null), dim: game.world.dim }
      : { type: 'furnace', input: null, fuel: null, output: null, burn: 0, burnMax: 0, prog: 0, dim: game.world.dim };
    game.blockEnts.set(k, e);
  }
  return e;
}
function tickBlockEnts(game, dt){
  const ps = game.world.pendingSpawners;
  if (ps && ps.length) for (const [x, y, z, mob] of ps.splice(0)){
    const k = x + ',' + y + ',' + z;
    if (!game.blockEnts.has(k)) game.blockEnts.set(k, { type: 'spawner', mob, dim: game.world.dim, cd: 0 });
  }
  for (const [k, e] of game.blockEnts){
    if (e.type === 'spawner'){ tickSpawner(game, k, e, dt); continue; }
    if (e.type !== 'furnace') continue;
    if ((e.dim || 0) !== game.world.dim) continue; // 다른 차원은 잠시 멈춤
    const [x, y, z] = k.split(',').map(Number);
    if (!game.world.chunks.has(game.world.key(x >> 4, z >> 4))) continue; // 언로드 청크는 건너뜀
    const cur = game.world.getBlock(x, y, z);
    if (cur !== B.FURNACE && cur !== B.FURNACE_LIT) { game.blockEnts.delete(k); continue; }
    const outId = e.input && SMELT.get(e.input.id);
    const canSmelt = outId !== undefined && outId !== null &&
      (!e.output || (e.output.id === outId && e.output.count < stackOf(outId)));
    if (e.burn <= 0 && canSmelt && e.fuel && FUEL.has(e.fuel.id)){
      e.burn = e.burnMax = FUEL.get(e.fuel.id);
      e.fuel.count -= 1;
      if (e.fuel.count <= 0) e.fuel = null;
    }
    if (e.burn > 0){
      e.burn -= dt;
      if (canSmelt){
        e.prog += dt;
        if (e.prog >= SMELT_TIME){
          e.prog = 0;
          if (e.output) e.output.count += 1;
          else e.output = { id: outId, count: 1 };
          e.input.count -= 1;
          if (e.input.count <= 0) e.input = null;
        }
      } else e.prog = 0;
      if (cur === B.FURNACE) game.world.setBlock(x, y, z, B.FURNACE_LIT);
    } else {
      e.prog = Math.max(0, e.prog - dt * 2);
      if (cur === B.FURNACE_LIT) game.world.setBlock(x, y, z, B.FURNACE);
    }
  }
}

// ── 묘목 성장 ──
function tickSaplings(game, dt){
  for (let i = game.saplings.length - 1; i >= 0; i--){
    const s = game.saplings[i];
    s.t -= dt;
    if (s.t > 0) continue;
    if ((s.dim || 0) !== game.world.dim){ continue; }
    game.saplings.splice(i, 1);
    if (game.world.getBlock(s.x, s.y, s.z) !== B.SAPLING) continue;
    if (!game.world.chunks.has(game.world.key(s.x >> 4, s.z >> 4))){ s.t = 10; game.saplings.push(s); continue; }
    game.world.growTree(s.x, s.y, s.z);
  }
}

// ── 먹기 ──
function tryEat(game){
  const p = game.player, s = p.inv[p.sel];
  if (game.mode !== 'survival' || !s || s.id < 100 || !ITEMS[s.id].food) return false;
  if (p.hunger >= 20) return false;
  p.hunger = Math.min(20, p.hunger + ITEMS[s.id].food);
  p.consumeHeld(1);
  Sound.eat();
  game.swing = 1;
  UI.refreshHotbar();
  return true;
}

// ── 사망 시 인벤토리 드롭 ──
function dropAllInventory(game){
  const p = game.player;
  for (let i = 0; i < 36; i++){
    const s = p.inv[i];
    if (s) spawnDrop(game, Math.floor(p.pos.x), Math.floor(p.pos.y + 0.5), Math.floor(p.pos.z), s.id, s.count);
    p.inv[i] = null;
  }
  if (game.cursorItem){
    spawnDrop(game, Math.floor(p.pos.x), Math.floor(p.pos.y + 0.5), Math.floor(p.pos.z), game.cursorItem.id, game.cursorItem.count);
    game.cursorItem = null;
  }
}

// ── Q 키: 든 아이템 버리기 ──
function tossHeld(game){
  const p = game.player, s = p.inv[p.sel];
  if (!s) return;
  const d = p.lookDir(), e = p.eyePos();
  game.drops.push({
    id: s.id, count: 1,
    x: e.x + d.x * 0.6, y: e.y - 0.3, z: e.z + d.z * 0.6,
    vx: d.x * 6, vy: d.y * 6 + 2, vz: d.z * 6,
    age: 0, phase: Math.random() * 6.28,
  });
  if (game.mode === 'survival') p.consumeHeld(1);
  UI.refreshHotbar();
}
