// ============================================================
//  curse.js — 저주 (적) + 스폰 매니저
//  등급별 스펙은 config.js의 CURSE.GRADES에서 관리.
//  원점에서 멀어질수록 강한 등급이 나온다 (오픈월드 난이도 곡선).
// ============================================================

// ----- 저주 개체 -----
JJK.Curse = class {
  constructor(scene, world, gradeIndex, x, z) {
    this.scene = scene;
    this.world = world;
    this.gradeIndex = gradeIndex;
    this.spec = JJK.CONFIG.CURSE.GRADES[gradeIndex];

    this.hp = this.spec.hp;
    this.maxHp = this.spec.hp;
    this.state = 'wander';     // wander | chase | dead
    this.attackCooldown = 0;
    this.wanderTimer = 0;
    this.wanderDir = new THREE.Vector3();
    this.knockback = new THREE.Vector3();
    this.flashTimer = 0;
    this.deathTimer = 0;       // 죽음 연출 시간
    this.bobPhase = Math.random() * Math.PI * 2;
    this.slowFactor = 1;       // 영역전개 등 외부에서 걸어주는 슬로우
    this.stunTimer = 0;        // 언령/무량공처 등으로 정지된 시간

    this._buildModel();
    this.group.position.set(x, world.getHeight(x, z), z);
    this.home = this.group.position.clone();
    scene.add(this.group);
  }

  get position() { return this.group.position; }

  _buildModel() {
    this.group = new THREE.Group();
    const s = this.spec.scale;

    // 몸통 — 일그러진 구체
    this.bodyMat = new THREE.MeshLambertMaterial({ color: this.spec.color });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.8 * s, 8, 7), this.bodyMat);
    body.position.y = 0.9 * s;
    body.scale.set(1, 1.15, 0.9);

    // 뿔
    const hornMat = new THREE.MeshLambertMaterial({ color: 0x1a1015 });
    const hornGeo = new THREE.ConeGeometry(0.14 * s, 0.6 * s, 5);
    const hornL = new THREE.Mesh(hornGeo, hornMat);
    hornL.position.set(-0.35 * s, 1.75 * s, 0);
    hornL.rotation.z = 0.35;
    const hornR = new THREE.Mesh(hornGeo, hornMat);
    hornR.position.set(0.35 * s, 1.75 * s, 0);
    hornR.rotation.z = -0.35;

    // 빛나는 눈
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const eyeGeo = new THREE.SphereGeometry(0.09 * s, 6, 6);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.28 * s, 1.05 * s, 0.62 * s);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.28 * s, 1.05 * s, 0.62 * s);

    // 그림자
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.7 * s, 12),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;

    this.body = body;
    this.group.add(body, hornL, hornR, eyeL, eyeR, shadow);
  }

  update(dt, player, ctx) {
    const pos = this.group.position;

    // ----- 죽음 연출: 막타 넉백으로 밀려나며 쪼그라들어 소멸 -----
    if (this.state === 'dead') {
      this.deathTimer -= dt;
      const t = Math.max(0.01, this.deathTimer / 0.5);
      this.group.scale.setScalar(t);
      this.group.rotation.y += dt * 10;
      pos.addScaledVector(this.knockback, dt);
      this.knockback.multiplyScalar(Math.pow(0.01, dt));
      pos.y = this.world.getHeight(pos.x, pos.z);
      return;
    }

    // ----- 피격 플래시 -----
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      this.bodyMat.emissive.setHex(this.flashTimer > 0 ? 0xffffff : 0x000000);
      if (this.flashTimer <= 0) this.bodyMat.emissive.setHex(0x000000);
    }

    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    // ----- 스턴: 정지 상태 (움직임/공격 불가) -----
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      pos.addScaledVector(this.knockback, dt);
      this.knockback.multiplyScalar(Math.pow(0.01, dt));
      pos.y = this.world.getHeight(pos.x, pos.z);
      this.slowFactor = 1;
      return;
    }

    const toPlayer = new THREE.Vector3().subVectors(player.position, pos);
    const dist = toPlayer.length();
    const C = JJK.CONFIG.CURSE;

    // ----- 상태 전이 -----
    if (!player.dead && dist < C.AGGRO_RANGE) this.state = 'chase';
    else if (this.state === 'chase' && (dist > C.AGGRO_RANGE * 1.8 || player.dead)) this.state = 'wander';

    // ----- 이동 -----
    const speed = this.spec.speed * this.slowFactor;
    if (this.state === 'chase') {
      const attackRange = 1.6 + this.spec.scale;
      if (dist > attackRange * 0.8) {
        toPlayer.y = 0;
        toPlayer.normalize();
        pos.addScaledVector(toPlayer, speed * dt);
      }
      // 공격
      if (dist < attackRange && this.attackCooldown <= 0) {
        this.attackCooldown = 1.5;
        if (player.takeDamage(this.spec.damage)) {
          ctx.onPlayerHit(this.spec.damage);
        }
      }
      // 플레이어 바라보기
      this.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
    } else {
      // 배회: 집 주변을 어슬렁
      this.wanderTimer -= dt;
      if (this.wanderTimer <= 0) {
        this.wanderTimer = 2 + Math.random() * 3;
        const ang = Math.random() * Math.PI * 2;
        this.wanderDir.set(Math.sin(ang), 0, Math.cos(ang));
        if (pos.distanceTo(this.home) > 15) { // 너무 멀어지면 집으로
          this.wanderDir.subVectors(this.home, pos).setY(0).normalize();
        }
      }
      pos.addScaledVector(this.wanderDir, speed * 0.35 * dt);
      this.group.rotation.y = Math.atan2(this.wanderDir.x, this.wanderDir.z);
    }

    // ----- 넉백 -----
    pos.addScaledVector(this.knockback, dt);
    this.knockback.multiplyScalar(Math.pow(0.01, dt));

    // ----- 지형 부착 + 둥실거리는 움직임 -----
    this.bobPhase += dt * 5;
    pos.y = this.world.getHeight(pos.x, pos.z);
    this.body.position.y = (0.9 + Math.sin(this.bobPhase) * 0.08) * this.spec.scale;

    // 슬로우는 1프레임짜리 — 영역전개가 매 프레임 다시 걸어준다
    this.slowFactor = 1;
  }

  takeDamage(amount, knockDir, knockPower) {
    if (this.state === 'dead') return false;
    this.hp -= amount;
    this.flashTimer = 0.1;
    if (knockDir) {
      this.knockback.add(knockDir.clone().setY(0).normalize().multiplyScalar(knockPower || 8));
    }
    if (this.hp <= 0) {
      this.state = 'dead';
      this.deathTimer = 0.5;
      return true; // 제령 완료
    }
    return false;
  }

  dispose() {
    this.scene.remove(this.group);
    // 스폰/디스폰이 잦으므로 GPU 리소스를 반드시 해제해야 메모리가 새지 않는다
    this.group.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
  }
};

// ----- 스폰/제거 매니저 -----
JJK.CurseManager = class {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.curses = [];
    this.spawnTimer = 1.0; // 시작 직후 첫 스폰
  }

  update(dt, player, ctx) {
    const C = JJK.CONFIG.CURSE;

    // ----- 스폰 -----
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = C.SPAWN_INTERVAL;
      const maxNearby = ctx.isNight ? C.MAX_NEARBY + 3 : C.MAX_NEARBY; // 밤엔 저주가 늘어난다
      if (this.curses.length < maxNearby) this._spawnNear(player);
    }

    // ----- 개체 업데이트 & 정리 -----
    for (let i = this.curses.length - 1; i >= 0; i--) {
      const c = this.curses[i];
      c.update(dt, player, ctx);

      const dist = c.position.distanceTo(player.position);
      const gone = (c.state === 'dead' && c.deathTimer <= 0) || dist > C.DESPAWN_DIST;
      if (gone) {
        c.dispose();
        this.curses.splice(i, 1);
      }
    }
  }

  // 특정 좌표에 지정 등급 저주 소환 (보스의 소환 패턴 등에서 사용)
  spawnAt(gradeIndex, x, z) {
    const g = Math.max(0, Math.min(JJK.CONFIG.CURSE.GRADES.length - 1, gradeIndex));
    const c = new JJK.Curse(this.scene, this.world, g, x, z);
    this.curses.push(c);
    return c;
  }

  _spawnNear(player) {
    const C = JJK.CONFIG.CURSE;
    const ang = Math.random() * Math.PI * 2;
    const dist = JJK.Utils.randRange(C.SPAWN_MIN_DIST, C.SPAWN_MAX_DIST);
    const x = player.position.x + Math.sin(ang) * dist;
    const z = player.position.z + Math.cos(ang) * dist;

    // 원점에서 멀수록 강한 저주 (오픈월드 난이도 곡선)
    const fromOrigin = Math.hypot(x, z);
    let maxGrade = 0;
    if (fromOrigin > 90) maxGrade = 1;
    if (fromOrigin > 180) maxGrade = 2;
    const grade = Math.floor(Math.random() * (maxGrade + 1));

    this.curses.push(new JJK.Curse(this.scene, this.world, grade, x, z));
  }
};
