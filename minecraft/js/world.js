'use strict';
const CIDX = (x, z, y) => ((x << 4) | z) * WORLD_H + y; // 청크 내부 인덱스

class Chunk {
  constructor(cx, cz){
    this.cx = cx; this.cz = cz;
    this.data = new Uint8Array(CHUNK * CHUNK * WORLD_H);
    this.dirty = true;       // 메시 재생성 필요
    this.mesh = null;        // {vboO, nO, vboW, nW}
    this.lights = null;      // 광원 목록 캐시
    this.lightsDirty = true;
  }
}

class World {
  constructor(seed){
    this.seed = seed | 0;
    this.dim = 0;
    this.pendingSpawners = []; // 청크 생성 시 발견한 던전 스포너             // 0=오버월드 1=지옥 2=엔드
    this.chunks = new Map();  // "cx,cz" → Chunk
    this.edits = new Map();   // "cx,cz" → Map(내부 인덱스 → 블록 id)
    this.nContinent = makeNoise(this.seed);
    this.nHills = makeNoise(this.seed ^ 0x51ab3c);
    this.nMountain = makeNoise(this.seed ^ 0x9e12f7);
    this.nForest = makeNoise(this.seed ^ 0x2c8f11);
    this.nCaveA = makeNoise(this.seed ^ 0x77aa22);
    this.nCaveB = makeNoise(this.seed ^ 0x33cc99);
    this.nCloud = makeNoise(this.seed ^ 0x1c10ed);
  }
  key(cx, cz){ return cx + ',' + cz; }

  terrainHeight(wx, wz){
    const c = fbm2(this.nContinent, wx * 0.004, wz * 0.004, 4);      // 대륙
    const e = fbm2(this.nHills, wx * 0.02, wz * 0.02, 3);            // 언덕
    const m = Math.pow(Math.max(0, fbm2(this.nMountain, wx * 0.007, wz * 0.007, 4) - 0.05), 1.7) * 90; // 산
    let h = 32 + c * 13 + e * 5 + m;
    if (c < -0.12) h += (c + 0.12) * 22; // 바다는 더 깊게
    return clamp(Math.round(h), 4, WORLD_H - 12);
  }

  // 나무 존재 여부 — 있으면 몸통 높이(4~6), 없으면 0. (x,z)만으로 결정되는 순수 함수
  treeAt(wx, wz){
    const r = hash2(wx, wz, this.seed);
    if (r >= 0.033) return 0;
    const f = fbm2(this.nForest, wx * 0.006, wz * 0.006, 2);
    const density = f > 0.05 ? 0.033 : f > -0.25 ? 0.007 : 0.0015; // 숲/평원/사막화 지대
    if (r >= density) return 0;
    const h = this.terrainHeight(wx, wz);
    if (h < SEA + 3 || h > 56) return 0; // 모래사장/설원 제외
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++){
      if (!dx && !dz) continue;
      const r2 = hash2(wx + dx, wz + dz, this.seed);
      if (r2 < 0.033 && r2 < r) return 0; // 더 우선순위 높은 이웃 나무에 양보
    }
    return 4 + (hash2(wx + 31337, wz - 17, this.seed) * 3 | 0);
  }

  ensureChunk(cx, cz){
    const k = this.key(cx, cz);
    let ch = this.chunks.get(k);
    if (!ch){
      ch = this.generateChunk(cx, cz);
      this.chunks.set(k, ch);
      // 새 지형이 생겼으니 인접 청크 경계면 다시 메시
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++){
        const n = this.chunks.get(this.key(cx + dx, cz + dz));
        if (n && n !== ch) n.dirty = true;
      }
    }
    return ch;
  }

  generateChunk(cx, cz){
    const ch = new Chunk(cx, cz);
    if (this.dim === 1){ genNetherChunk(this, ch); return ch; }
    if (this.dim === 2){ genEndChunk(this, ch); return ch; }
    const d = ch.data, x0 = cx * CHUNK, z0 = cz * CHUNK;
    for (let x = 0; x < CHUNK; x++) for (let z = 0; z < CHUNK; z++){
      const wx = x0 + x, wz = z0 + z;
      const h = this.terrainHeight(wx, wz);
      const base = CIDX(x, z, 0);
      const snowy = h >= 55 + hash2(wx, wz, this.seed ^ 5) * 4;
      const sandy = h <= SEA + 1 + (hash2(wx, wz, this.seed ^ 6) < 0.35 ? 1 : 0);

      for (let y = 0; y <= h; y++){
        let b = B.STONE;
        if (y >= h - 2) b = sandy ? B.SAND : B.DIRT;
        if (sandy && y >= h - 4 && y < h - 2) b = B.SANDSTONE; // 모래 아래 사암
        if (y === h){
          if (h < SEA){
            const fr = hash2(wx, wz, this.seed ^ 7);
            b = fr < 0.6 ? B.SAND : fr < 0.85 ? B.GRAVEL : B.CLAY; // 바다 바닥 (점토 포함)
          } else if (!sandy) b = snowy ? B.SNOWY_GRASS : B.GRASS;
        }
        if (y <= 2 && hash3(wx, y, wz, this.seed) < (y === 0 ? 2 : y === 1 ? 0.45 : 0.15)){
          b = B.BEDROCK;
        } else if (b === B.STONE){
          // 광석 — 2×2×2 셀 단위 군집
          const cr = hash3(wx >> 1, y >> 1, wz >> 1, this.seed ^ 0xabc);
          if (hash3(wx, y, wz, this.seed ^ 0xdef) < 0.8){
            if (cr < 0.0012 && y < 14) b = B.DIAMOND_ORE;
            else if (cr < 0.0022 && y < 20) b = B.REDSTONE_ORE;
            else if (cr < 0.0040 && y < 24) b = B.GOLD_ORE;
            else if (cr < 0.0055 && y < 32) b = B.LAPIS_ORE;
            else if (cr < 0.0105 && y < 44) b = B.IRON_ORE;
            else if (cr < 0.0220) b = B.COAL_ORE;
          }
        }
        d[base + y] = b;
      }

      // 동굴 — 스파게티(리지 교차) + 깊은 공동 + 협곡, 최심부는 용암
      const caveTop = h < SEA + 2 ? h - 6 : h; // 바다 바닥은 뚫지 않음
      const rv = Math.abs(fbm2(this.nCaveA, wx * 0.009 + 999, wz * 0.009 - 999, 2)); // 협곡 능선
      const ravine = rv < 0.014;
      const rvDepth = ravine ? 14 + fbm2(this.nCaveB, wx * 0.03, wz * 0.03, 2) * 8 : 0;
      for (let y = 3; y <= caveTop; y++){
        if (d[base + y] === B.BEDROCK) continue;
        let carve = false;
        const a = noise3(this.nCaveA, wx * 0.032, y * 0.06, wz * 0.032);
        if (Math.abs(a) < 0.085){
          carve = Math.abs(noise3(this.nCaveB, wx * 0.035, y * 0.07, wz * 0.035)) < 0.085;
        }
        if (!carve && y < h - 8){
          // 깊을수록 넓어지는 공동
          carve = noise3(this.nCaveB, wx * 0.09, y * 0.11, wz * 0.09) > 0.66 - Math.max(0, 24 - y) * 0.004;
        }
        if (!carve && ravine && y > caveTop - rvDepth) carve = true;
        if (carve) d[base + y] = y <= 10 ? B.LAVA : B.AIR; // 용암 지대
      }

      // 물 채우기 (설원은 수면이 얼음)
      if (h < SEA){
        for (let y = h + 1; y <= SEA; y++) d[base + y] = B.WATER;
        if (snowy || hash2(wx, wz, this.seed ^ 0xF1) < fbm2(this.nForest, wx * 0.005 - 300, wz * 0.005 + 300, 2) - 0.42)
          d[base + SEA] = B.ICE;
      }

      // 지표 장식 (풀/꽃/호박/선인장)
      if (d[base + h] === B.GRASS && h + 1 < WORLD_H){
        const r = hash2(wx, wz, this.seed ^ 0x8f);
        if (r < 0.10) d[base + h + 1] = B.TALLGRASS;
        else if (r < 0.113) d[base + h + 1] = hash2(wx, wz, this.seed ^ 0x90) < 0.5 ? B.DANDELION : B.ROSE;
        else if (r < 0.1145) d[base + h + 1] = B.PUMPKIN;
      }
      if (d[base + h] === B.SAND && h > SEA && hash2(wx, wz, this.seed ^ 0xCA) < 0.004){
        const ch2 = 1 + (hash2(wx, wz, this.seed ^ 0xCB) * 3 | 0); // 선인장 1~3칸
        for (let y = 1; y <= ch2 && h + y < WORLD_H; y++) d[base + h + y] = B.CACTUS;
      }
      // 동굴 버섯
      for (let y = 6; y < h - 6; y++){
        if (d[base + y] === B.AIR && d[base + y - 1] === B.STONE && hash3(wx, y, wz, this.seed ^ 0x517) < 0.02)
          d[base + y] = hash3(wx, y, wz, this.seed ^ 0x518) < 0.5 ? B.MUSHROOM_R : B.MUSHROOM_B;
      }
    }

    // 나무 — 이웃 열의 나무가 이 청크에 걸칠 수 있으므로 여유 3칸까지 훑는다
    for (let wx = x0 - 3; wx < x0 + CHUNK + 3; wx++)
      for (let wz = z0 - 3; wz < z0 + CHUNK + 3; wz++){
        const th = this.treeAt(wx, wz);
        if (th) this.stampTree(ch, wx, wz, th);
      }

    // 던전 — 드물게 지하 조약돌 방 + 몹 스포너
    if (hash2(cx, cz, this.seed ^ 0xD46) < 0.06){
      const rx = 4 + (hash2(cx, cz, this.seed ^ 0xD47) * 8 | 0);
      const rz = 4 + (hash2(cx, cz, this.seed ^ 0xD48) * 8 | 0);
      const ry = 10 + (hash2(cx, cz, this.seed ^ 0xD49) * 22 | 0);
      if (ry + 6 < this.terrainHeight(x0 + rx, z0 + rz)){
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++)
          for (let dy = -1; dy <= 3; dy++){
            const i = CIDX(rx + dx, rz + dz, ry + dy);
            if (d[i] !== B.BEDROCK) d[i] = dy === -1 ? B.COBBLE : B.AIR;
          }
        d[CIDX(rx, rz, ry)] = B.SPAWNER;
        this.pendingSpawners.push([x0 + rx, ry, z0 + rz,
          hash2(cx, cz, this.seed ^ 0xD4A) < 0.5 ? 'zombie' : 'spider']);
      }
    }

    // 저장된 편집 적용
    const em = this.edits.get(this.key(cx, cz));
    if (em) for (const [i, id] of em) d[i] = id;
    return ch;
  }

  stampTree(ch, wx, wz, th){
    const baseY = this.terrainHeight(wx, wz) + 1, top = baseY + th - 1;
    const x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;
    const set = (gx, gy, gz, b, force) => {
      const lx = gx - x0, lz = gz - z0;
      if (lx < 0 || lx >= CHUNK || lz < 0 || lz >= CHUNK || gy < 0 || gy >= WORLD_H) return;
      const i = CIDX(lx, lz, gy);
      const cur = ch.data[i];
      if (force || cur === B.AIR || (BLOCKS[cur] && BLOCKS[cur].replaceable && cur !== B.WATER)) ch.data[i] = b;
    };
    // 뿌리 밑 잔디 → 흙
    const lx = wx - x0, lz = wz - z0;
    if (lx >= 0 && lx < CHUNK && lz >= 0 && lz < CHUNK){
      const i = CIDX(lx, lz, baseY - 1);
      if (baseY - 1 >= 0 && (ch.data[i] === B.GRASS || ch.data[i] === B.SNOWY_GRASS)) ch.data[i] = B.DIRT;
    }
    for (let y = baseY; y <= top; y++) set(wx, y, wz, B.LOG, true);
    for (let y = top - 2; y <= top + 1; y++){
      const rad = y <= top - 1 ? 2 : 1;
      for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++){
        if (Math.abs(dx) === rad && Math.abs(dz) === rad &&
            (rad === 1 || hash3(wx + dx, y, wz + dz, this.seed) < 0.5)) continue; // 모서리 다듬기
        set(wx + dx, y, wz + dz, B.LEAVES, false);
      }
    }
  }

  getBlock(wx, wy, wz){
    if (wy < 0) return B.BEDROCK; // 월드 밑은 막힘 처리
    if (wy >= WORLD_H) return B.AIR;
    const ch = this.chunks.get(this.key(wx >> 4, wz >> 4));
    return ch ? ch.data[CIDX(wx & 15, wz & 15, wy)] : B.AIR;
  }

  setBlock(wx, wy, wz, id){
    if (wy < 0 || wy >= WORLD_H) return;
    const cx = wx >> 4, cz = wz >> 4, lx = wx & 15, lz = wz & 15;
    const ch = this.chunks.get(this.key(cx, cz));
    if (!ch){ // 청크가 로드되지 않아도 편집은 기록 (재생성 시 적용됨)
      let em0 = this.edits.get(this.key(cx, cz));
      if (!em0){ em0 = new Map(); this.edits.set(this.key(cx, cz), em0); }
      em0.set(CIDX(lx, lz, wy), id);
      if (this.onBlockChange) this.onBlockChange(wx, wy, wz, id);
      return;
    }
    const old = ch.data[CIDX(lx, lz, wy)];
    ch.data[CIDX(lx, lz, wy)] = id;
    let em = this.edits.get(this.key(cx, cz));
    if (!em){ em = new Map(); this.edits.set(this.key(cx, cz), em); }
    em.set(CIDX(lx, lz, wy), id);
    ch.dirty = true;
    ch.lightsDirty = true;
    // 광원이 바뀌면 빛이 이웃 청크까지 미치므로 3×3 전부 리메시
    const lightChanged = BLOCKS[old] && (BLOCKS[old].light || BLOCKS[id].light);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++){
      if (!dx && !dz) continue;
      if (!lightChanged){
        if ((dx === -1 && lx > 0) || (dx === 1 && lx < 15)) continue;
        if ((dz === -1 && lz > 0) || (dz === 1 && lz < 15)) continue;
      }
      const n = this.chunks.get(this.key(cx + dx, cz + dz));
      if (n) n.dirty = true;
    }
    LIQ.wake(this, wx, wy, wz); // 인접 액체 깨우기
    if (this.onBlockChange) this.onBlockChange(wx, wy, wz, id); // 멀티플레이 브로드캐스트
  }

  // 묘목 → 나무 (런타임, 편집으로 기록됨)
  growTree(wx, wy, wz){
    const th = 4 + (Math.random() * 2 | 0), top = wy + th - 1;
    const put = (x, y, z, b) => {
      const cur = this.getBlock(x, y, z);
      if (cur === B.AIR || (BLOCKS[cur].replaceable && cur !== B.WATER && cur !== B.LAVA) || (x === wx && z === wz && y <= top))
        this.setBlock(x, y, z, b);
    };
    for (let y = top + 1; y >= top - 2; y--){
      const rad = y <= top - 1 ? 2 : 1;
      if (y > wy || y >= top - 2) for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++){
        if (Math.abs(dx) === rad && Math.abs(dz) === rad && (rad === 1 || Math.random() < 0.5)) continue;
        if (y >= top - 2 && y <= top + 1) put(wx + dx, y, wz + dz, B.LEAVES);
      }
    }
    for (let y = wy; y <= top; y++) put(wx, y, wz, B.LOG);
  }

  neighborsReady(cx, cz){
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++){
      if (!this.chunks.has(this.key(cx + dx, cz + dz))) return false;
    }
    return true;
  }
}

// 복셀 광선 추적 (Amanatides & Woo) — 물/용암/공기는 통과 (hitLiquid=true면 액체에서 멈춤)
function raycast(world, ox, oy, oz, dx, dy, dz, maxDist, hitLiquid){
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(1 / dx) : Infinity;
  const tdy = dy !== 0 ? Math.abs(1 / dy) : Infinity;
  const tdz = dz !== 0 ? Math.abs(1 / dz) : Infinity;
  let tx = dx !== 0 ? (dx > 0 ? x + 1 - ox : ox - x) * tdx : Infinity;
  let ty = dy !== 0 ? (dy > 0 ? y + 1 - oy : oy - y) * tdy : Infinity;
  let tz = dz !== 0 ? (dz > 0 ? z + 1 - oz : oz - z) * tdz : Infinity;
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < 256; i++){
    const b = world.getBlock(x, y, z);
    if (b !== B.AIR && (hitLiquid || !BLOCKS[b].liquid)) return { x, y, z, id: b, nx, ny, nz };
    if (tx < ty && tx < tz){
      if (tx > maxDist) break;
      x += stepX; tx += tdx; nx = -stepX; ny = 0; nz = 0;
    } else if (ty < tz){
      if (ty > maxDist) break;
      y += stepY; ty += tdy; nx = 0; ny = -stepY; nz = 0;
    } else {
      if (tz > maxDist) break;
      z += stepZ; tz += tdz; nx = 0; ny = 0; nz = -stepZ;
    }
  }
  return null;
}
