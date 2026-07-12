'use strict';
// 면 순서: [+x, -x, +y, -y, +z, -z]. 각 꼭짓점 = [x, y, z, u, v] (v=1이 블록 위쪽)
const FACES = [
  { n: [1, 0, 0],  c: [[1,0,1,0,0],[1,0,0,1,0],[1,1,0,1,1],[1,1,1,0,1]] },
  { n: [-1, 0, 0], c: [[0,0,0,0,0],[0,0,1,1,0],[0,1,1,1,1],[0,1,0,0,1]] },
  { n: [0, 1, 0],  c: [[0,1,1,0,1],[1,1,1,1,1],[1,1,0,1,0],[0,1,0,0,0]] },
  { n: [0, -1, 0], c: [[0,0,0,0,0],[1,0,0,1,0],[1,0,1,1,1],[0,0,1,0,1]] },
  { n: [0, 0, 1],  c: [[0,0,1,0,0],[1,0,1,1,0],[1,1,1,1,1],[0,1,1,0,1]] },
  { n: [0, 0, -1], c: [[1,0,0,0,0],[0,0,0,1,0],[0,1,0,1,1],[1,1,0,0,1]] },
];
const FACE_SHADE = [0.6, 0.6, 1.0, 0.5, 0.8, 0.8];
const QUAD_ORDER = [0, 1, 2, 2, 3, 0];
const FLIP_ORDER = [1, 2, 3, 3, 0, 1];
const REV_ORDER = [0, 3, 2, 2, 1, 0];
const VERT_FLOATS = 7; // pos(3) + uv(2) + 하늘빛(1) + 블록빛(1)

// 재사용 버퍼 (매 청크 재할당 방지)
const _scratch = { o: new Float32Array(1 << 18), w: new Float32Array(1 << 15) };
function _push(which, x, y, z, u, v, sky, blk){
  let a = _scratch[which.k];
  if (which.n + VERT_FLOATS > a.length){
    const b = new Float32Array(a.length * 2);
    b.set(a); a = _scratch[which.k] = b;
  }
  a[which.n++] = x; a[which.n++] = y; a[which.n++] = z;
  a[which.n++] = u; a[which.n++] = v; a[which.n++] = sky; a[which.n++] = blk;
}

// 블록빛 필드 (48×48×80, 청크+이웃) — 메시할 때마다 BFS로 다시 채움
const _lightBuf = new Uint8Array(48 * 48 * 80);
const LIDX = (gx, gz, y) => (gx * 48 + gz) * 80 + y;

// 청크의 광원 목록 (지연 재스캔)
function chunkLights(ch){
  if (!ch.lightsDirty && ch.lights) return ch.lights;
  const out = [];
  for (let x = 0; x < CHUNK; x++) for (let z = 0; z < CHUNK; z++){
    const col = CIDX(x, z, 0);
    for (let y = 0; y < WORLD_H; y++){
      const l = BLOCKS[ch.data[col + y]].light;
      if (l) out.push((x << 20) | (z << 12) | (y << 4) | l);
    }
  }
  ch.lights = out;
  ch.lightsDirty = false;
  return out;
}

// 청크 메시 생성 → { opaque, water } (Float32Array 뷰)
function buildChunkMesh(world, ch){
  // 3×3 이웃 청크를 미리 가져와 빠르게 샘플링
  const grid = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)
    grid.push(world.chunks.get(world.key(ch.cx + dx, ch.cz + dz)) || null);
  const bx0 = (ch.cx - 1) * CHUNK, bz0 = (ch.cz - 1) * CHUNK;
  function sample(wx, wy, wz){
    if (wy < 0) return B.BEDROCK;
    if (wy >= WORLD_H) return B.AIR;
    const gx = wx - bx0, gz = wz - bz0; // 0..47
    const c = grid[(gx >> 4) * 3 + (gz >> 4)];
    return c ? c.data[CIDX(gx & 15, gz & 15, wy)] : B.AIR;
  }
  const occ = id => BLOCKS[id].occludes ? 1 : 0;

  // ── 블록빛 BFS (횃불/용암/가동 화로) ──
  _lightBuf.fill(0);
  {
    const queue = [];
    for (let gi = 0; gi < 9; gi++){
      const c = grid[gi];
      if (!c) continue;
      const ox = (gi / 3 | 0) * 16, oz = (gi % 3) * 16;
      for (const packed of chunkLights(c)){
        const lx = packed >>> 20, lz = (packed >>> 12) & 255, y = (packed >>> 4) & 255, l = packed & 15;
        const li = LIDX(ox + lx, oz + lz, y);
        if (_lightBuf[li] < l){ _lightBuf[li] = l; queue.push(li); }
      }
    }
    for (let head = 0; head < queue.length; head++){
      const li = queue[head];
      const l = _lightBuf[li] - 1;
      if (l <= 0) continue;
      const y = li % 80, gz = (li / 80 | 0) % 48, gx = li / (80 * 48) | 0;
      // 6방향 전파 (불투명 블록은 빛을 막음)
      const tryCell = (nx, nz, ny) => {
        if (nx < 0 || nx > 47 || nz < 0 || nz > 47 || ny < 0 || ny >= WORLD_H) return;
        const ni = LIDX(nx, nz, ny);
        if (_lightBuf[ni] >= l) return;
        const c = grid[(nx >> 4) * 3 + (nz >> 4)];
        if (!c) return;
        if (BLOCKS[c.data[CIDX(nx & 15, nz & 15, ny)]].opaque) return;
        _lightBuf[ni] = l;
        queue.push(ni);
      };
      tryCell(gx + 1, gz, y); tryCell(gx - 1, gz, y);
      tryCell(gx, gz + 1, y); tryCell(gx, gz - 1, y);
      tryCell(gx, gz, y + 1); tryCell(gx, gz, y - 1);
    }
  }
  const blockLight = (wx, wy, wz) => {
    if (wy < 0 || wy >= WORLD_H) return 0;
    const gx = wx - bx0, gz = wz - bz0;
    if (gx < 0 || gx > 47 || gz < 0 || gz > 47) return 0;
    return _lightBuf[LIDX(gx, gz, wy)] / 14;
  };

  // 하늘빛: 열 최상단 차폐 블록(물 포함)보다 깊을수록 어둡게 — 동굴/수중 분위기
  const hm = new Int16Array(48 * 48).fill(-2);
  function skyLight(wx, wy, wz){
    if (world.dim) return 0.72; // 지옥/엔드는 균일한 어스름 (광원이 대비를 만든다)
    const gx = wx - bx0, gz = wz - bz0;
    if (gx < 0 || gx > 47 || gz < 0 || gz > 47) return 1;
    let H = hm[gx * 48 + gz];
    if (H === -2){
      H = 0;
      const c = grid[(gx >> 4) * 3 + (gz >> 4)];
      if (c){
        const col = CIDX(gx & 15, gz & 15, 0);
        for (let y = WORLD_H - 1; y >= 0; y--){
          const b = c.data[col + y];
          if (BLOCKS[b].occludes || BLOCKS[b].fam === 'w'){ H = y; break; }
        }
      }
      hm[gx * 48 + gz] = H;
    }
    return wy > H ? 1 : clamp(1 - 0.05 * (H - wy), 0.15, 1);
  }

  const O = { k: 'o', n: 0 }, W = { k: 'w', n: 0 };
  const x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;

  function emitFace(out, x, y, z, f, tile, wx, wz){
    const face = FACES[f], n = face.n;
    const nx = wx + n[0], ny = y + n[1], nz = wz + n[2];
    const shade = FACE_SHADE[f];
    const sky = skyLight(nx, ny, nz); // 면이 노출된 셀 기준
    const blk = blockLight(nx, ny, nz);
    const a0 = n[0] ? 0 : n[1] ? 1 : 2;      // 법선 축
    const t1 = (a0 + 1) % 3, t2 = (a0 + 2) % 3; // 접선 축
    const ox1 = t1 === 0 ? 1 : 0, oy1 = t1 === 1 ? 1 : 0, oz1 = t1 === 2 ? 1 : 0;
    const ox2 = t2 === 0 ? 1 : 0, oy2 = t2 === 1 ? 1 : 0, oz2 = t2 === 2 ? 1 : 0;
    const aos = [0, 0, 0, 0], skyL = [0, 0, 0, 0], blkL = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++){
      const c = face.c[i];
      const s1 = c[t1] ? 1 : -1, s2 = c[t2] ? 1 : -1;
      const o1 = occ(sample(nx + ox1 * s1, ny + oy1 * s1, nz + oz1 * s1));
      const o2 = occ(sample(nx + ox2 * s2, ny + oy2 * s2, nz + oz2 * s2));
      const oc = occ(sample(nx + ox1 * s1 + ox2 * s2, ny + oy1 * s1 + oy2 * s2, nz + oz1 * s1 + oz2 * s2));
      const ao = (o1 && o2) ? 0 : 3 - (o1 + o2 + oc);
      aos[i] = ao;
      const aoB = shade * (0.4 + 0.2 * ao);
      skyL[i] = aoB * sky;
      blkL[i] = aoB * blk;
    }
    const order = aos[0] + aos[2] < aos[1] + aos[3] ? FLIP_ORDER : QUAD_ORDER; // AO 이방성 보정
    const tx = tile & 15, ty = tile >> 4;
    for (const i of order){
      const c = face.c[i];
      _push(out, x + c[0], y + c[1], z + c[2], (tx + c[3]) / 16, (ty + 1 - c[4]) / 16, skyL[i], blkL[i]);
    }
  }

  // 액체: 레벨에 따른 높이, 같은 계열은 높이 차 밴드만 그림
  function liquidH(fam, id, wx, y, wz){
    if (BLOCKS[id].fam !== fam) return 0;
    if (BLOCKS[sample(wx, y + 1, wz)].fam === fam) return 1; // 위에 이어지면 가득
    return BLOCKS[id].flowLvl / 9 + 0.02;
  }
  function emitLiquid(id, x, y, z, wx, wz){
    const def = BLOCKS[id], fam = def.fam;
    const h1 = liquidH(fam, id, wx, y, wz);
    const tile = def.tileIdx[0], tx = tile & 15, ty = tile >> 4;
    const lava = fam === 'l';
    for (let f = 0; f < 6; f++){
      const face = FACES[f], n = face.n;
      const nid = sample(wx + n[0], y + n[1], wz + n[2]);
      const nFam = BLOCKS[nid].fam;
      let y0 = 0, y1 = h1; // 옆면의 세로 범위
      if (f < 2 || f > 3){ // 옆면
        if (nFam === fam){
          const nh = liquidH(fam, nid, wx + n[0], y, wz + n[2]);
          if (nh >= h1) continue;
          y0 = nh; // 높이 차 밴드만
        } else if (BLOCKS[nid].opaque) continue;
      } else if (f === 2){ // 윗면
        if (nFam === fam) continue;
      } else { // 아랫면
        if (nFam === fam || BLOCKS[nid].opaque) continue;
      }
      const sky = lava ? 1 : FACE_SHADE[f] * skyLight(wx + n[0], y + n[1], wz + n[2]);
      const blk = lava ? 1 : blockLight(wx + n[0], y + n[1], wz + n[2]);
      for (const i of QUAD_ORDER){
        const c = face.c[i];
        const vy = f === 2 ? h1 : f === 3 ? 0 : (c[1] ? y1 : y0);
        const vv = f >= 2 && f <= 3 ? c[4] : (c[1] ? y1 : y0); // 옆면 v는 높이에 맞춤
        _push(W, x + c[0], y + vy, z + c[2], (tx + c[3]) / 16, (ty + 1 - vv) / 16, sky, blk);
      }
    }
  }

  // 부분 높이 상자 (반블록/침대)
  function emitBox(x, y, z, def, wx, wz, bh){
    for (let f = 0; f < 6; f++){
      const face = FACES[f], n = face.n;
      if (f !== 2){ // 윗면은 bh<1이라 항상 노출
        const nid = sample(wx + n[0], y + n[1], wz + n[2]);
        if (BLOCKS[nid].opaque) continue;
      }
      const tile = f === 2 ? def.tileIdx[0] : f === 3 ? def.tileIdx[2] : def.tileIdx[1];
      const tx = tile & 15, ty = tile >> 4;
      const sky = FACE_SHADE[f] * skyLight(wx + n[0], y + n[1], wz + n[2]);
      const blk = blockLight(wx + n[0], y + n[1], wz + n[2]);
      for (const i of QUAD_ORDER){
        const c = face.c[i];
        const vy = c[1] ? bh : 0;
        const vv = (f === 2 || f === 3) ? c[4] : c[4] * bh; // 옆면 텍스처 아래쪽 절반
        _push(O, x + c[0], y + vy, z + c[2], (tx + c[3]) / 16, (ty + 1 - vv) / 16, sky, blk);
      }
    }
  }

  // 사다리: 인접한 벽면에 붙는 평면
  function emitLadder(x, y, z, def, wx, wz){
    const tile = def.tileIdx[1], tx = tile & 15, ty = tile >> 4;
    let f = 5; // 붙을 벽 방향 기본 -z
    for (let i = 0; i < 4; i++){
      const d = [0, 1, 4, 5][i];
      const n = FACES[d].n;
      if (BLOCKS[sample(wx + n[0], y, wz + n[2])].solid){ f = d; break; }
    }
    const n = FACES[f].n, off = 0.06;
    const cx0 = x + (n[0] === 1 ? 1 - off : n[0] === -1 ? off : 0);
    const cz0 = z + (n[2] === 1 ? 1 - off : n[2] === -1 ? off : 0);
    const sky = skyLight(wx, y, wz), blk = blockLight(wx, y, wz);
    const horiz = n[0] !== 0; // 벽이 x방향 → 면은 z축으로 펼침
    const v = horiz
      ? [[cx0, y, z, 0, 0], [cx0, y, z + 1, 1, 0], [cx0, y + 1, z + 1, 1, 1], [cx0, y + 1, z, 0, 1]]
      : [[x, y, cz0, 0, 0], [x + 1, y, cz0, 1, 0], [x + 1, y + 1, cz0, 1, 1], [x, y + 1, cz0, 0, 1]];
    for (const ord of [QUAD_ORDER, REV_ORDER])
      for (const i of ord){
        const c = v[i];
        _push(O, c[0], c[1], c[2], (tx + c[3]) / 16, (ty + 1 - c[4]) / 16, sky, blk);
      }
  }

  function emitCross(x, y, z, def, wx, wz){
    const tile = def.tileIdx[1], tx = tile & 15, ty = tile >> 4;
    const sky = 0.9 * skyLight(wx, y, wz);
    const blk = 0.9 * blockLight(wx, y, wz);
    const ox = (hash2(wx, wz, 0x5ee) - 0.5) * 0.4, oz = (hash2(wz, wx, 0xa11) - 0.5) * 0.4; // 위치 흔들기
    const quads = [
      [[0.08, 0.08], [0.92, 0.92]],
      [[0.08, 0.92], [0.92, 0.08]],
    ];
    for (const [a, b] of quads){
      const v = [
        [x + a[0] + ox, y,     z + a[1] + oz, 0, 0],
        [x + b[0] + ox, y,     z + b[1] + oz, 1, 0],
        [x + b[0] + ox, y + 1, z + b[1] + oz, 1, 1],
        [x + a[0] + ox, y + 1, z + a[1] + oz, 0, 1],
      ];
      for (const ord of [QUAD_ORDER, REV_ORDER]){ // 양면
        for (const i of ord){
          const c = v[i];
          _push(O, c[0], c[1], c[2], (tx + c[3]) / 16, (ty + 1 - c[4]) / 16, sky, blk);
        }
      }
    }
  }

  // 횃불: 가는 기둥 모델 (자체 발광)
  function emitTorch(x, y, z, def){
    const tile = def.tileIdx[1], tx = tile & 15, ty = tile >> 4;
    const u = f => (tx + f) / 16, v = f => (ty + f) / 16;
    const x0t = x + 0.4375, x1t = x + 0.5625, z0t = z + 0.4375, z1t = z + 0.5625;
    const y1t = y + 0.625;
    const quad = (a, b, c, d) => { // [x,y,z,u,v] × 4, 양면 불필요(컬링용 CCW 유지)
      for (const i of QUAD_ORDER){
        const p = [a, b, c, d][i];
        _push(O, p[0], p[1], p[2], p[3], p[4], 1, 1);
      }
    };
    const us0 = u(7 / 16), us1 = u(9 / 16), vs0 = v(6 / 16), vs1 = v(1);
    quad([x1t, y, z1t, us0, vs1], [x1t, y, z0t, us1, vs1], [x1t, y1t, z0t, us1, vs0], [x1t, y1t, z1t, us0, vs0]); // +x
    quad([x0t, y, z0t, us0, vs1], [x0t, y, z1t, us1, vs1], [x0t, y1t, z1t, us1, vs0], [x0t, y1t, z0t, us0, vs0]); // -x
    quad([x0t, y, z1t, us0, vs1], [x1t, y, z1t, us1, vs1], [x1t, y1t, z1t, us1, vs0], [x0t, y1t, z1t, us0, vs0]); // +z
    quad([x1t, y, z0t, us0, vs1], [x0t, y, z0t, us1, vs1], [x0t, y1t, z0t, us1, vs0], [x1t, y1t, z0t, us0, vs0]); // -z
    quad([x0t, y1t, z1t, u(7/16), v(8/16)], [x1t, y1t, z1t, u(9/16), v(8/16)], [x1t, y1t, z0t, u(9/16), v(6/16)], [x0t, y1t, z0t, u(7/16), v(6/16)]); // 윗면
  }

  for (let x = 0; x < CHUNK; x++) for (let z = 0; z < CHUNK; z++){
    const col = CIDX(x, z, 0), wx = x0 + x, wz = z0 + z;
    for (let y = 0; y < WORLD_H; y++){
      const id = ch.data[col + y];
      if (id === B.AIR) continue;
      const def = BLOCKS[id];
      if (def.torchModel){ emitTorch(x, y, z, def); continue; }
      if (def.ladder){ emitLadder(x, y, z, def, wx, wz); continue; }
      if (def.cross){ emitCross(x, y, z, def, wx, wz); continue; }
      if (def.liquid){ emitLiquid(id, x, y, z, wx, wz); continue; }
      if (def.boxH < 1){ emitBox(x, y, z, def, wx, wz, def.boxH); continue; }
      for (let f = 0; f < 6; f++){
        const n = FACES[f].n;
        const nid = sample(wx + n[0], y + n[1], wz + n[2]);
        if (BLOCKS[nid].opaque) continue;
        if (def.cullSame && nid === id) continue;
        const tile = f === 2 ? def.tileIdx[0] : f === 3 ? def.tileIdx[2] : def.tileIdx[1];
        emitFace(O, x, y, z, f, tile, wx, wz);
      }
    }
  }
  return {
    opaque: _scratch.o.subarray(0, O.n),
    water: _scratch.w.subarray(0, W.n),
  };
}

// 손에 든 블록/드롭 아이템용 단독 메시 (AO 없음, 월드 무관)
function buildSingleBlockMesh(id){
  const out = [];
  const pushV = (x, y, z, u, v, s, b) => out.push(x, y, z, u, v, s, b);
  if (id >= 100){ // 평면 아이템 스프라이트 (양면)
    const tile = TILE[ITEMS[id].tile], tx = tile & 15, ty = tile >> 4;
    const v = [
      [0.5, 0, 0.08, 0, 0], [0.5, 0, 0.92, 1, 0],
      [0.5, 1, 0.92, 1, 1], [0.5, 1, 0.08, 0, 1],
    ];
    for (const ord of [QUAD_ORDER, REV_ORDER])
      for (const i of ord) pushV(v[i][0], v[i][1], v[i][2], (tx + v[i][3]) / 16, (ty + 1 - v[i][4]) / 16, 1, 0);
    return new Float32Array(out);
  }
  const def = BLOCKS[id];
  const glow = def.light ? 1 : 0;
  if (def.cross || def.torchModel){
    const tile = def.tileIdx[1], tx = tile & 15, ty = tile >> 4;
    for (const [a, b] of [[[0.1, 0.1], [0.9, 0.9]], [[0.1, 0.9], [0.9, 0.1]]]){
      const v = [
        [a[0], 0, a[1], 0, 0], [b[0], 0, b[1], 1, 0],
        [b[0], 1, b[1], 1, 1], [a[0], 1, a[1], 0, 1],
      ];
      for (const ord of [QUAD_ORDER, REV_ORDER])
        for (const i of ord) pushV(v[i][0], v[i][1], v[i][2], (tx + v[i][3]) / 16, (ty + 1 - v[i][4]) / 16, 1, glow);
    }
  } else {
    for (let f = 0; f < 6; f++){
      const face = FACES[f];
      const tile = f === 2 ? def.tileIdx[0] : f === 3 ? def.tileIdx[2] : def.tileIdx[1];
      const tx = tile & 15, ty = tile >> 4;
      for (const i of QUAD_ORDER){
        const c = face.c[i];
        pushV(c[0], c[1], c[2], (tx + c[3]) / 16, (ty + 1 - c[4]) / 16, FACE_SHADE[f], glow * FACE_SHADE[f]);
      }
    }
  }
  return new Float32Array(out);
}
