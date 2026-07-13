'use strict';
// ===== 물/용암 흐름 시뮬레이션 =====
// 소스(레벨 8) → 옆으로 퍼지며 감소 (물 -1, 용암 -2), 아래로는 최대 세기로 낙하.
// 물 × 용암: 용암 소스 → 흑요석, 흐르는 용암 → 조약돌, 물 쪽은 돌로 굳음.

const LIQ = (() => {
  const famOf = id => BLOCKS[id] ? BLOCKS[id].fam : null;
  const lvlOf = id => BLOCKS[id] ? BLOCKS[id].flowLvl : 0;
  const flowId = (fam, lvl) => fam === 'w'
    ? B.WATER_F1 + clamp(lvl, 1, 7) - 1
    : B.LAVA_F1 + clamp(Math.ceil(lvl / 2), 1, 3) - 1;
  const DEC = { w: 1, l: 2 };
  const DELAY = { w: 0.25, l: 0.9 };

  let queue = new Map(); // "dim:x,y,z" → {at, w}
  let now = 0;

  function schedule(w, x, y, z, fam){
    if (y < 0 || y >= WORLD_H) return;
    const k = w.dim + ':' + x + ',' + y + ',' + z;
    if (!queue.has(k)) queue.set(k, { at: now + DELAY[fam || 'w'], w });
  }
  // setBlock 후 호출 — 자신/이웃의 액체를 깨운다
  function wake(world, x, y, z){
    for (const [dx, dy, dz] of [[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      const f = famOf(world.getBlock(x + dx, y + dy, z + dz));
      if (f) schedule(world, x + dx, y + dy, z + dz, f);
    }
  }

  // 액체가 밀어낼 수 있는가
  function canFlowInto(id){
    const d = BLOCKS[id];
    return id === B.AIR || (d && (d.cross || d.torchModel) && id !== B.AIR);
  }
  // 반대 액체와의 접촉 굳힘 — 대상 셀을 굳히고 true
  function harden(w, x, y, z, targetId){
    const f = famOf(targetId);
    let solidified;
    if (f === 'l') solidified = lvlOf(targetId) === 8 ? B.OBSIDIAN : B.COBBLE;
    else solidified = B.STONE;
    w.setBlock(x, y, z, solidified);
    Sound.fizz();
    Renderer.spawnBurst(x, y, z, BLOCKS[B.STONE].tileIdx[1]);
    return true;
  }

  function update(game, w, x, y, z){
    const id = w.getBlock(x, y, z);
    const fam = famOf(id);
    if (!fam) return;
    const dec = DEC[fam];
    let lvl = lvlOf(id);

    if (lvl < 8){ // 흐름 블록: 유입 재계산
      let best = 0;
      const above = w.getBlock(x, y + 1, z);
      if (famOf(above) === fam) best = 8 - dec; // 낙하수
      let srcCount = 0;
      for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const n = w.getBlock(x + dx, y, z + dz);
        if (famOf(n) === fam){
          best = Math.max(best, lvlOf(n) - dec);
          if (lvlOf(n) === 8) srcCount++;
        }
      }
      // 무한 수원: 물 소스 2개 사이 + 아래가 막혀 있으면 소스가 된다
      if (fam === 'w' && srcCount >= 2){
        const below = w.getBlock(x, y - 1, z);
        if (BLOCKS[below].solid || famOf(below) === 'w'){
          w.setBlock(x, y, z, B.WATER);
          lvl = 8;
        }
      }
      if (lvl < 8){
        if (best <= 0){ w.setBlock(x, y, z, B.AIR); return; }
        if (best !== lvl){ w.setBlock(x, y, z, flowId(fam, best)); lvl = best; }
      }
    }

    // 아래로 낙하
    const below = w.getBlock(x, y - 1, z);
    const belowFam = famOf(below);
    if (belowFam && belowFam !== fam){ harden(w, x, y - 1, z, below); return; }
    if (y > 0 && canFlowInto(below) && !belowFam){
      if (below !== B.AIR) popCross(game, w, x, y - 1, z);
      w.setBlock(x, y - 1, z, flowId(fam, 8 - dec));
      return; // 아래로 흐르면 옆으로는 안 퍼짐
    }
    // 옆으로 확산 — 바닥이 막혔거나 소스 수면 위에서만 (낙하 중 공중 확산 금지)
    if (lvl > dec && (BLOCKS[below].solid || (belowFam === fam && lvlOf(below) === 8))){
      for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx = x + dx, nz = z + dz;
        const n = w.getBlock(nx, y, nz);
        const nf = famOf(n);
        if (nf && nf !== fam){ harden(w, nx, y, nz, n); continue; }
        if (nf) continue;
        if (!canFlowInto(n)) continue;
        if (n !== B.AIR) popCross(game, w, nx, y, nz);
        w.setBlock(nx, y, nz, flowId(fam, lvl - dec));
      }
    }
  }
  function popCross(game, w, x, y, z){ // 액체에 쓸려가는 풀/꽃/횃불
    const id = w.getBlock(x, y, z);
    if (game.mode === 'survival')
      for (const [did, n] of dropsOf(id, null)) spawnDrop(game, x, y, z, did, n);
  }

  function tick(game, t){
    now = t;
    if (queue.size === 0) return;
    const due = [];
    for (const [k, e] of queue){
      if (e.at <= t) due.push([k, e.w]);
      if (due.length >= 240) break; // 프레임당 상한
    }
    for (const [k, w] of due){
      queue.delete(k);
      const [x, y, z] = k.split(':')[1].split(',').map(Number);
      update(game, w, x, y, z);
    }
  }
  const clear = () => { queue = new Map(); };
  return { schedule, wake, tick, clear, famOf, lvlOf };
})();
