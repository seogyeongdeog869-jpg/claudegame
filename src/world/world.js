// ============================================================
//  world.js — 청크 기반 오픈월드 지형
//  플레이어 주변 청크만 생성/유지하고 멀어지면 해제한다.
//  지형 높이는 시드 노이즈 함수(getHeight)로 정의되어
//  어디서든 같은 좌표는 항상 같은 높이가 나온다.
// ============================================================
JJK.World = class {
  constructor(scene) {
    this.scene = scene;
    this.chunks = new Map(); // "cx,cz" -> { group, terrainGeo }
    this.cfg = JJK.CONFIG;

    this._buildSharedAssets();
  }

  // ----- 지형 높이 함수 (전투/이동 모두 이 함수를 기준으로 함) -----
  getHeight(x, z) {
    const c = this.cfg;
    const n = JJK.Utils.fbm(x * c.TERRAIN_SCALE, z * c.TERRAIN_SCALE, c.WORLD_SEED, 4);
    // 스폰 지점(원점) 주변은 평평하게 눌러서 시작하기 편하게
    const d = Math.hypot(x, z);
    const flatten = JJK.Utils.clamp(d / 40, 0, 1);
    return n * c.TERRAIN_HEIGHT * flatten;
  }

  // ----- 매 프레임: 플레이어 주변 청크 로드/언로드 -----
  update(playerPos) {
    const c = this.cfg;
    const pcx = Math.floor(playerPos.x / c.CHUNK_SIZE);
    const pcz = Math.floor(playerPos.z / c.CHUNK_SIZE);
    const R = c.VIEW_RADIUS;

    const needed = new Set();
    for (let dx = -R; dx <= R; dx++) {
      for (let dz = -R; dz <= R; dz++) {
        const key = (pcx + dx) + ',' + (pcz + dz);
        needed.add(key);
        if (!this.chunks.has(key)) this._createChunk(pcx + dx, pcz + dz);
      }
    }
    // 범위 밖 청크 제거
    for (const [key, chunk] of this.chunks) {
      if (!needed.has(key)) {
        this.scene.remove(chunk.group);
        chunk.terrainGeo.dispose(); // 지형 지오메트리는 청크 고유라 해제
        this.chunks.delete(key);
      }
    }
  }

  // ----- 청크 생성: 지형 + 장식물 -----
  _createChunk(cx, cz) {
    const c = this.cfg;
    const size = c.CHUNK_SIZE;
    const group = new THREE.Group();
    const originX = cx * size;
    const originZ = cz * size;

    // 지형 메쉬
    const geo = new THREE.PlaneGeometry(size, size, c.CHUNK_SEGMENTS, c.CHUNK_SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = originX + size / 2 + pos.getX(i);
      const wz = originZ + size / 2 + pos.getZ(i);
      const h = this.getHeight(wx, wz);
      pos.setY(i, h);

      // 높이에 따라 풀 → 마른 풀 → 바위 색 밴드
      const jitter = JJK.Utils.hash2(Math.round(wx * 7), Math.round(wz * 7), 99) * 0.08;
      if (h < 2.5)      col.setHSL(0.29, 0.42, 0.30 + jitter);
      else if (h < 4.5) col.setHSL(0.22, 0.38, 0.32 + jitter);
      else              col.setHSL(0.08, 0.10, 0.38 + jitter);
      colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // 법선은 높이 함수의 기울기로 직접 계산한다.
    // (computeVertexNormals는 청크 단위로만 평균해서 경계마다 조명 이음새가 생김)
    const normals = new Float32Array(pos.count * 3);
    const eps = size / c.CHUNK_SEGMENTS;
    for (let i = 0; i < pos.count; i++) {
      const wx = originX + size / 2 + pos.getX(i);
      const wz = originZ + size / 2 + pos.getZ(i);
      const dhx = this.getHeight(wx + eps, wz) - this.getHeight(wx - eps, wz);
      const dhz = this.getHeight(wx, wz + eps) - this.getHeight(wx, wz - eps);
      const inv = 1 / Math.hypot(dhx, 2 * eps, dhz);
      normals[i * 3] = -dhx * inv;
      normals[i * 3 + 1] = 2 * eps * inv;
      normals[i * 3 + 2] = -dhz * inv;
    }
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

    const terrain = new THREE.Mesh(geo, this.terrainMat);
    terrain.position.set(originX + size / 2, 0, originZ + size / 2);
    group.add(terrain);

    // 장식물 (시드 기반 → 항상 같은 자리에 같은 나무)
    this._decorate(group, cx, cz);

    this.scene.add(group);
    this.chunks.set(cx + ',' + cz, { group: group, terrainGeo: geo });
  }

  _decorate(group, cx, cz) {
    const c = this.cfg;
    const size = c.CHUNK_SIZE;
    const H = (k) => JJK.Utils.hash2(cx, cz, c.WORLD_SEED + k); // 청크 고유 난수

    // 나무
    const treeCount = 3 + Math.floor(H(1) * 6);
    for (let i = 0; i < treeCount; i++) {
      const x = cx * size + H(10 + i * 3) * size;
      const z = cz * size + H(11 + i * 3) * size;
      const y = this.getHeight(x, z);
      if (y > 4.5 || Math.hypot(x, z) < 38) continue; // 바위지대/마을 광장엔 나무 없음
      const tree = this.treeProto.clone();
      const s = 0.8 + H(12 + i * 3) * 0.7;
      tree.scale.setScalar(s);
      tree.position.set(x, y, z);
      tree.rotation.y = H(13 + i * 3) * Math.PI * 2;
      group.add(tree);
    }

    // 바위
    const rockCount = 1 + Math.floor(H(2) * 3);
    for (let i = 0; i < rockCount; i++) {
      const x = cx * size + H(40 + i * 3) * size;
      const z = cz * size + H(41 + i * 3) * size;
      if (Math.hypot(x, z) < 36) continue; // 마을 광장엔 바위 없음
      const y = this.getHeight(x, z);
      const rock = new THREE.Mesh(this.rockGeo, this.rockMat);
      const s = 0.5 + H(42 + i * 3) * 1.6;
      rock.scale.set(s, s * (0.6 + H(43 + i * 3) * 0.6), s);
      rock.position.set(x, y, z);
      rock.rotation.y = H(44 + i * 3) * Math.PI * 2;
      group.add(rock);
    }

    // 도리이 (붉은 문) — 가끔 등장하는 랜드마크. 저주받은 신사 컨셉.
    if (H(3) < 0.10) {
      const x = cx * size + 10 + H(50) * (size - 20);
      const z = cz * size + 10 + H(51) * (size - 20);
      const torii = this.toriiProto.clone();
      torii.position.set(x, this.getHeight(x, z), z);
      torii.rotation.y = H(52) * Math.PI * 2;
      group.add(torii);
    }

    // 석등
    if (H(4) < 0.22) {
      const x = cx * size + H(60) * size;
      const z = cz * size + H(61) * size;
      const lantern = this.lanternProto.clone();
      lantern.position.set(x, this.getHeight(x, z), z);
      group.add(lantern);
    }
  }

  // ----- 장식물 공용 지오메트리/머티리얼 (청크마다 재사용) -----
  _buildSharedAssets() {
    this.terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });

    // 나무 = 줄기 + 잎 2단
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x2d5a27 });
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.4, 6), trunkMat);
    trunk.position.y = 1.2;
    const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.0, 7), leafMat);
    leaf1.position.y = 3.4;
    const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 7), leafMat);
    leaf2.position.y = 4.8;
    tree.add(trunk, leaf1, leaf2);
    this.treeProto = tree;

    // 바위
    this.rockGeo = new THREE.IcosahedronGeometry(1.1, 0);
    this.rockMat = new THREE.MeshLambertMaterial({ color: 0x7d7a72 });

    // 도리이
    const redMat = new THREE.MeshLambertMaterial({ color: 0xb03028 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x2a2226 });
    const torii = new THREE.Group();
    const pillarGeo = new THREE.CylinderGeometry(0.3, 0.35, 5.5, 8);
    const pl = new THREE.Mesh(pillarGeo, redMat); pl.position.set(-2.2, 2.75, 0);
    const pr = new THREE.Mesh(pillarGeo, redMat); pr.position.set(2.2, 2.75, 0);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.5, 0.7), darkMat);
    topBeam.position.y = 5.7;
    const midBeam = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.35, 0.5), redMat);
    midBeam.position.y = 4.6;
    torii.add(pl, pr, topBeam, midBeam);
    this.toriiProto = torii;

    // 석등
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8a8a80 });
    const glowMat = new THREE.MeshLambertMaterial({ color: 0xffd080, emissive: 0xcc8830 });
    const lantern = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 6), stoneMat);
    base.position.y = 0.6;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), glowMat);
    box.position.y = 1.45;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.5, 4), stoneMat);
    roof.position.y = 1.95;
    lantern.add(base, box, roof);
    this.lanternProto = lantern;
  }
};
