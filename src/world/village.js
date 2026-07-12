// ============================================================
//  world/village.js — 시작 지점(원점)의 주술 마을 "본가(本家)"
//  건물/도리이/등롱/광장 + NPC 배치. 여기서 가챠와 인벤토리를 이용한다.
//  nearest()로 상호작용 대상 NPC를 찾고, update()로 NPC를 갱신한다.
// ============================================================
JJK.Village = class {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.npcs = [];
    this.center = new THREE.Vector3(0, 0, 0);
    this.group = new THREE.Group();
    scene.add(this.group);

    this._buildGround();
    this._buildStructures();
    this._placeNPCs();
  }

  // ----- 광장 바닥 (돌판) — 마을을 시각적으로 구분 -----
  _buildGround() {
    const disk = new THREE.Mesh(
      new THREE.CircleGeometry(34, 48),
      new THREE.MeshLambertMaterial({ color: 0x6b6459 })
    );
    disk.rotation.x = -Math.PI / 2;
    disk.position.y = this.world.getHeight(0, 0) + 0.06;
    this.group.add(disk);

    // 중앙 문양(작은 어두운 원)
    const seal = new THREE.Mesh(
      new THREE.RingGeometry(4, 5.4, 40),
      new THREE.MeshBasicMaterial({ color: 0x2a2230, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = this.world.getHeight(0, 0) + 0.08;
    this.group.add(seal);
  }

  _buildStructures() {
    // 공용 머티리얼
    const wall = new THREE.MeshLambertMaterial({ color: 0xd8cdb8 });
    const wood = new THREE.MeshLambertMaterial({ color: 0x5a4028 });
    const roof = new THREE.MeshLambertMaterial({ color: 0x3a2a3a });
    const red = new THREE.MeshLambertMaterial({ color: 0xb03028 });
    const dark = new THREE.MeshLambertMaterial({ color: 0x2a2226 });
    const glow = new THREE.MeshLambertMaterial({ color: 0xffd080, emissive: 0xcc8830 });

    const gy = (x, z) => this.world.getHeight(x, z);

    // 집 하나 생성 헬퍼 (벽 + 지붕 프리즘)
    const house = (x, z, w, d, h, rot) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
      base.position.y = h / 2;
      // 지붕: 삼각기둥 대용으로 살짝 눌린 원뿔(4각)
      const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, h * 0.7, 4), roof);
      rf.position.y = h + h * 0.35;
      rf.rotation.y = Math.PI / 4;
      // 문
      const door = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, h * 0.55, 0.1), wood);
      door.position.set(0, h * 0.28, d / 2 + 0.02);
      g.add(base, rf, door);
      g.position.set(x, gy(x, z), z);
      g.rotation.y = rot || 0;
      this.group.add(g);
    };

    // ----- 가챠 본전(가장 큰 건물, 뒤쪽) -----
    const hall = new THREE.Group();
    const hbase = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 9), new THREE.MeshLambertMaterial({ color: 0x3a2f4a }));
    hbase.position.y = 3;
    const hroof = new THREE.Mesh(new THREE.ConeGeometry(10, 4.5, 4), new THREE.MeshLambertMaterial({ color: 0x241a30 }));
    hroof.position.y = 8.2; hroof.rotation.y = Math.PI / 4;
    // 빛나는 간판
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6, 1.6, 0.3),
      new THREE.MeshLambertMaterial({ color: 0x8a2be2, emissive: 0x5a10a0 }));
    sign.position.set(0, 5, 4.6);
    // 기둥
    for (const sx of [-5, 5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 6, 8), red);
      p.position.set(sx, 3, 4.4);
      hall.add(p);
    }
    hall.add(hbase, hroof, sign);
    hall.position.set(0, gy(0, -22), -22);
    this.group.add(hall);

    // ----- 주변 민가들 -----
    house(-16, -6, 5, 5, 3.2, 0.3);
    house(16, -6, 5.5, 4.5, 3.4, -0.3);
    house(-20, 10, 4.5, 4.5, 3.0, 0.6);
    house(20, 10, 5, 5, 3.2, -0.5);
    house(-10, 18, 4.5, 4, 2.8, Math.PI);
    house(11, 19, 5, 4.5, 3.0, Math.PI);

    // ----- 정문 도리이 (남쪽 입구) -----
    const torii = new THREE.Group();
    const pillarGeo = new THREE.CylinderGeometry(0.4, 0.45, 7, 8);
    const pl = new THREE.Mesh(pillarGeo, red); pl.position.set(-3, 3.5, 0);
    const pr = new THREE.Mesh(pillarGeo, red); pr.position.set(3, 3.5, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 0.9), dark); top.position.y = 7.3;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 0.6), red); mid.position.y = 6.0;
    torii.add(pl, pr, top, mid);
    torii.position.set(0, gy(0, 30), 30);
    this.group.add(torii);

    // ----- 등롱 여러 개 (광장 둘레) -----
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * 26, z = Math.sin(a) * 26;
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 6), dark);
      post.position.y = 1.2;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), glow);
      lamp.position.y = 2.6;
      g.add(post, lamp);
      g.position.set(x, gy(x, z), z);
      this.group.add(g);
    }

    // ----- 안내 게시판 -----
    const board = new THREE.Group();
    const posts = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 0.15), wood); posts.position.y = 2;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), wood); p1.position.set(-1.4, 1.1, 0);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), wood); p2.position.set(1.4, 1.1, 0);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 0.1), new THREE.MeshLambertMaterial({ color: 0xcbb890 }));
    panel.position.y = 2.2;
    board.add(posts, p1, p2, panel);
    board.position.set(-6, gy(-6, 6), 6);
    board.rotation.y = 0.4;
    this.group.add(board);
  }

  _placeNPCs() {
    // NPC 정의 — 광장에 둘러 배치
    const defs = [
      {
        name: '유키에 · 계약처', role: 'gacha_char', action: 'gacha_char',
        color: 0x8a2be2, hair: 0x2a1a3a, labelColor: '#e0b0ff', markColor: 0xc77dff,
        x: -5, z: -8, facing: 0.4,
        lines: ['어서 오세요. 이곳은 주술사 계약처예요.', '주력 결정으로 새로운 동료와 계약할 수 있어요.'],
      },
      {
        name: '진 · 주구상', role: 'gacha_equip', action: 'gacha_equip',
        color: 0x1a4a5a, hair: 0x101820, labelColor: '#8fe6ff', markColor: 0x58c8ff,
        x: 6, z: -8, facing: -0.4,
        lines: ['무기·의복·부적… 좋은 주구를 갖춰야 오래 산다네.', '결정만 있으면 상자를 얼마든지 열어 가게.'],
      },
      {
        name: '하루 · 관리인', role: 'inventory', action: 'inventory',
        color: 0x3a5a2a, hair: 0x2a1f10, labelColor: '#b6ffa0', markColor: 0x9bff5a,
        x: -9, z: 4, facing: 0.8,
        lines: ['동료 교체와 장비 장착은 저에게 맡기세요.', '동료는 싸울수록 숙련도가 올라 새 술식이 열립니다.'],
      },
      {
        name: '노사 · 안내인', role: 'info', action: 'info',
        color: 0x5a4030, hair: 0xcfcfcf, labelColor: '#ffe08a', markColor: 0xffd166,
        x: 9, z: 5, facing: -0.8,
        lines: [
          '이 땅엔 다섯 특급저주가 봉인된 특별한 지역이 있다.',
          '북동 「참수귀」, 서쪽 「역병모」, 남쪽 「나선귀」, 남서 「화염귀」… 그리고 왕 「오니가미」.',
          '놈들 중 하나는 잃어버린 반전술식의 비전서를 지녔다더군.',
          '술식은 몸에 익어야 나온다 — 싸우고, 또 싸워 숙련도를 올리게.',
        ],
      },
    ];

    for (const d of defs) {
      this.npcs.push(new JJK.NPC(this.scene, this.world, d, d.x, d.z));
    }
  }

  // 반경 내 가장 가까운 NPC 반환 (없으면 null)
  nearest(pos, radius) {
    let best = null, bestD = radius * radius;
    for (const npc of this.npcs) {
      const d = npc.position.distanceToSquared(pos);
      if (d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }

  update(dt) {
    for (const npc of this.npcs) npc.update(dt);
  }
};
