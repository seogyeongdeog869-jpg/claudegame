// ============================================================
//  entities/npc.js — 마을 NPC + 머리 위 이름표
//  각 NPC는 상호작용(F) 시 action에 따라 대화/가챠/인벤토리를 연다.
//  action: 'gacha_char' | 'gacha_skill' | 'inventory' | 'info'
// ============================================================

// 머리 위에 떠 있는 이름표(항상 카메라를 향하는 스프라이트)
JJK.makeLabel = function (text, color) {
  const pad = 16, fontSize = 44;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = 'bold ' + fontSize + 'px Malgun Gothic, sans-serif';
  const w = ctx.measureText(text).width;
  cv.width = w + pad * 2;
  cv.height = fontSize + pad * 2;
  // 배경 알약
  ctx.font = 'bold ' + fontSize + 'px Malgun Gothic, sans-serif';
  ctx.fillStyle = 'rgba(10,10,20,0.72)';
  const r = 14;
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.arcTo(cv.width, 0, cv.width, cv.height, r);
  ctx.arcTo(cv.width, cv.height, 0, cv.height, r);
  ctx.arcTo(0, cv.height, 0, 0, r); ctx.arcTo(0, 0, cv.width, 0, r);
  ctx.fill();
  ctx.fillStyle = color || '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cv.width / 2, cv.height / 2);

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const aspect = cv.width / cv.height;
  sprite.scale.set(aspect * 1.1, 1.1, 1);
  return sprite;
};

JJK.NPC = class {
  constructor(scene, world, def, x, z) {
    this.scene = scene;
    this.world = world;
    this.def = def;              // { name, role, color, hair, action, lines }
    this.name = def.name;
    this.action = def.action;

    this._build();
    const y = world.getHeight(x, z);
    this.group.position.set(x, y, z);
    this.baseY = y;
    this.bob = Math.random() * Math.PI * 2;
    this.facing = def.facing != null ? def.facing : 0;
    this.group.rotation.y = this.facing;
    scene.add(this.group);
  }

  get position() { return this.group.position; }

  _build() {
    this.group = new THREE.Group();
    const c = this.def;
    const robe = new THREE.MeshLambertMaterial({ color: c.color });
    const skin = new THREE.MeshLambertMaterial({ color: 0xe8b890 });
    const hair = new THREE.MeshLambertMaterial({ color: c.hair != null ? c.hair : 0x1a1410 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.05, 0.42), robe);
    body.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), skin);
    head.position.y = 1.98;
    const hairMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.52), hair);
    hairMesh.position.y = 2.24;
    const armGeo = new THREE.BoxGeometry(0.19, 0.8, 0.19); armGeo.translate(0, -0.34, 0);
    const armL = new THREE.Mesh(armGeo, robe); armL.position.set(-0.47, 1.66, 0);
    const armR = new THREE.Mesh(armGeo, robe); armR.position.set(0.47, 1.66, 0);
    const legGeo = new THREE.BoxGeometry(0.25, 0.78, 0.25); legGeo.translate(0, -0.38, 0);
    const legL = new THREE.Mesh(legGeo, robe); legL.position.set(-0.17, 0.76, 0);
    const legR = new THREE.Mesh(legGeo, robe); legR.position.set(0.17, 0.76, 0);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 14),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 })
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03;

    this.group.add(body, head, hairMesh, armL, armR, legL, legR, shadow);

    // 이름표 (역할 색상)
    const label = JJK.makeLabel(this.def.name, this.def.labelColor || '#ffe08a');
    label.position.y = 2.9;
    this.group.add(label);

    // 상호작용 아이콘 (느낌표) — 가까이 오면 HUD 프롬프트로 안내되므로 간단한 표식만
    const markMat = new THREE.MeshBasicMaterial({ color: this.def.markColor || 0xffd166 });
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), markMat);
    mark.position.y = 3.55;
    this.mark = mark;
    this.group.add(mark);
  }

  update(dt) {
    // 가벼운 호흡 애니메이션 + 표식 상하 진동
    this.bob += dt * 2;
    this.group.position.y = this.baseY + Math.sin(this.bob) * 0.04;
    this.mark.position.y = 3.5 + Math.sin(this.bob * 1.5) * 0.12;
    this.mark.rotation.y += dt * 2;
  }
};
