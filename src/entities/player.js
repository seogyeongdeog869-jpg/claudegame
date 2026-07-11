// ============================================================
//  player.js — 플레이어 (주술사)
//  이동/점프/대시 + 간단한 절차 애니메이션(팔다리 스윙).
//  모델은 박스 조합 플레이스홀더 — 나중에 GLTF 모델로 교체 지점.
// ============================================================
JJK.Player = class {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    const P = JJK.CONFIG.PLAYER;

    // 스탯
    this.maxHp = P.MAX_HP; this.hp = P.MAX_HP;
    this.maxCe = P.MAX_CE; this.ce = P.MAX_CE * 0.6;
    this.kills = 0;
    this.dead = false;

    // 물리 상태
    this.vy = 0;
    this.grounded = true;
    this.dashTimer = 0;        // 대시 지속 시간
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, 1);
    this.moveVel = new THREE.Vector3(); // 수평 이동 속도
    this.attackAnim = 0;       // 공격 모션 타이머 (combat이 설정)
    this.walkCycle = 0;
    this.invulnTimer = 0;      // 피격 직후 무적

    this._buildModel();
    this.group.position.set(0, world.getHeight(0, 0), 0);
    scene.add(this.group);
  }

  get position() { return this.group.position; }

  // ----- 플레이스홀더 모델 (교복 입은 주술사 느낌) -----
  _buildModel() {
    this.group = new THREE.Group();
    const uniformMat = new THREE.MeshLambertMaterial({ color: 0x1a1a2e }); // 남색 교복
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xe8b890 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x18120e });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.4), uniformMat);
    body.position.y = 1.25;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), skinMat);
    head.position.y = 2.0;
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), hairMat);
    hair.position.y = 2.25;

    // 팔다리는 어깨/골반이 회전축이 되도록 지오메트리를 아래로 내려둔다
    const armGeo = new THREE.BoxGeometry(0.2, 0.75, 0.2); armGeo.translate(0, -0.32, 0);
    this.armL = new THREE.Mesh(armGeo, uniformMat);
    this.armL.position.set(-0.46, 1.68, 0);
    this.armR = new THREE.Mesh(armGeo, uniformMat);
    this.armR.position.set(0.46, 1.68, 0);

    const legGeo = new THREE.BoxGeometry(0.26, 0.8, 0.26); legGeo.translate(0, -0.38, 0);
    this.legL = new THREE.Mesh(legGeo, uniformMat);
    this.legL.position.set(-0.18, 0.78, 0);
    this.legR = new THREE.Mesh(legGeo, uniformMat);
    this.legR.position.set(0.18, 0.78, 0);

    // 그림자 (지형에 붙는 원)
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;

    this.group.add(body, head, hair, this.armL, this.armR, this.legL, this.legR, shadow);
  }

  update(dt, input, cameraYaw, effects) {
    if (this.dead) return;
    const P = JJK.CONFIG.PLAYER;
    const pos = this.group.position;

    // ----- 주력 자동 회복 -----
    this.ce = Math.min(this.maxCe, this.ce + P.CE_REGEN * dt);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    // ----- 카메라 기준 이동 방향 계산 -----
    const axis = input.moveAxis();
    const fwd = new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = new THREE.Vector3()
      .addScaledVector(fwd, axis.z)
      .addScaledVector(right, axis.x);

    // ----- 대시 -----
    if (input.wasPressed('ShiftLeft') && this.dashCooldown <= 0 && this.ce >= P.DASH_COST) {
      this.ce -= P.DASH_COST;
      this.dashTimer = 0.18;
      this.dashCooldown = P.DASH_COOLDOWN;
      this.dashDir.copy(wish.lengthSq() > 0 ? wish : fwd).normalize();
      effects.burst(pos.clone().add(new THREE.Vector3(0, 1, 0)),
        { count: 10, color: 0x66ccff, speed: 5, life: 0.4, gravity: 0 });
    }

    // ----- 수평 이동 -----
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.moveVel.copy(this.dashDir).multiplyScalar(P.DASH_SPEED);
    } else {
      const target = wish.multiplyScalar(P.MOVE_SPEED);
      this.moveVel.lerp(target, 1 - Math.pow(0.0001, dt)); // 가감속
    }
    pos.x += this.moveVel.x * dt;
    pos.z += this.moveVel.z * dt;

    // ----- 점프 / 중력 / 지형 부착 -----
    const ground = this.world.getHeight(pos.x, pos.z);
    if (input.wasPressed('Space') && this.grounded) {
      this.vy = P.JUMP_POWER;
      this.grounded = false;
    }
    this.vy -= P.GRAVITY * dt;
    pos.y += this.vy * dt;
    if (pos.y <= ground) {
      pos.y = ground;
      this.vy = 0;
      this.grounded = true;
    } else if (this.grounded && this.vy <= 0 && pos.y - ground < 0.4) {
      // 완만한 내리막: 지면에 붙여 유지 (점프 입력 씹힘 방지)
      pos.y = ground;
      this.vy = 0;
    } else {
      this.grounded = false; // 절벽/능선에서 떨어지는 중 — 공중 점프 방지
    }

    // ----- 모델 회전 (이동 방향 바라보기) -----
    const speed = Math.hypot(this.moveVel.x, this.moveVel.z);
    if (speed > 0.5) {
      const targetYaw = Math.atan2(this.moveVel.x, this.moveVel.z);
      const d = JJK.Utils.angleDiff(targetYaw, this.group.rotation.y);
      this.group.rotation.y += d * Math.min(1, dt * 12);
    }

    this._animate(dt, speed);
  }

  // ----- 절차 애니메이션: 걷기 스윙 + 공격 펀치 -----
  _animate(dt, speed) {
    this.walkCycle += dt * Math.min(speed, 12) * 1.6;
    const swing = Math.sin(this.walkCycle) * Math.min(1, speed / 6) * 0.7;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.8;

    if (this.attackAnim > 0) {
      this.attackAnim -= dt;
      // 오른팔 펀치: 앞으로 뻗었다가 되돌아온다
      const t = Math.max(0, this.attackAnim / 0.25);
      this.armR.rotation.x = -Math.PI * 0.55 * Math.sin(t * Math.PI);
    } else {
      this.armR.rotation.x = swing * 0.8;
    }

    if (!this.grounded) { // 공중 자세
      this.legL.rotation.x = 0.4;
      this.legR.rotation.x = -0.3;
    }
  }

  takeDamage(amount) {
    if (this.dead || this.invulnTimer > 0) return false;
    this.hp -= amount;
    this.invulnTimer = 0.5;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
    }
    return true;
  }

  respawn() {
    this.dead = false;
    this.hp = this.maxHp;
    this.ce = this.maxCe * 0.6;
    this.group.position.set(0, this.world.getHeight(0, 0), 0);
    this.moveVel.set(0, 0, 0);
    this.vy = 0;
  }
};
