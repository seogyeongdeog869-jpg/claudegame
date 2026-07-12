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
  w.setBlock(x, y, z, B.AIR);
  Renderer.spawnBurst(x, y, z, def.tileIdx[1]);
  Sound.dig(def.mat);
  // 위에 얹힌 풀/꽃/횃불도 떨어뜨림
  const above = w.getBlock(x, y + 1, z);
  if (BLOCKS[above].cross || BLOCKS[above].torchModel) destroyBlock(game, x, y + 1, z, withDrops);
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
      ? { type: 'chest', slots: new Array(27).fill(null) }
      : { type: 'furnace', input: null, fuel: null, output: null, burn: 0, burnMax: 0, prog: 0 };
    game.blockEnts.set(k, e);
  }
  return e;
}
function tickBlockEnts(game, dt){
  for (const [k, e] of game.blockEnts){
    if (e.type !== 'furnace') continue;
    const [x, y, z] = k.split(',').map(Number);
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
