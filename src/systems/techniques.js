// ============================================================
//  techniques.js — 술식 시스템
//  E: 주력탄(원거리) / Q: 영역전개(토글) / R(홀드): 반전술식(회복)
//  새 술식을 추가하려면 update()에 키 입력 분기를 늘리고
//  config.js의 TECHNIQUES에 수치를 추가하면 된다.
// ============================================================
JJK.Techniques = class {
  constructor(game) {
    this.game = game;
    this.projectiles = [];

    // 영역전개 상태
    this.domainActive = false;
    this.domainTickTimer = 0;
    this.domainMesh = null;
    this._fogTint = new THREE.Color(0x2a0a3a);

    // 반전술식 이펙트 주기
    this.reverseFxTimer = 0;

    this.boltGeo = new THREE.SphereGeometry(0.35, 8, 8);
    this.boltMat = new THREE.MeshBasicMaterial({ color: 0x55ccff });
  }

  update(dt, input) {
    const T = JJK.CONFIG.TECHNIQUES;
    const player = this.game.player;

    if (!player.dead) {
      // ----- E: 주력탄 -----
      if (input.wasPressed('KeyE') && player.ce >= T.BOLT.COST) {
        player.ce -= T.BOLT.COST;
        this._fireBolt();
      }

      // ----- Q: 영역전개 토글 -----
      if (input.wasPressed('KeyQ')) {
        if (this.domainActive) this._closeDomain();
        else if (player.ce >= T.DOMAIN.COST) this._openDomain();
      }

      // ----- R 홀드: 반전술식 (주력 → 체력) -----
      if (input.keys['KeyR'] && player.hp < player.maxHp && player.ce > T.REVERSE.DRAIN * dt) {
        player.ce -= T.REVERSE.DRAIN * dt;
        player.hp = Math.min(player.maxHp, player.hp + T.REVERSE.HEAL * dt);
        this.reverseFxTimer -= dt;
        if (this.reverseFxTimer <= 0) {
          this.reverseFxTimer = 0.15;
          this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
            { count: 4, color: 0x66ff88, speed: 2.5, life: 0.5, gravity: -4 });
        }
      }
    }

    this._updateBolts(dt);
    this._updateDomain(dt);
  }

  // ============================================================
  //  주력탄 — 크로스헤어 방향으로 날아가는 주력 덩어리
  // ============================================================
  _fireBolt() {
    const T = JJK.CONFIG.TECHNIQUES.BOLT;
    const player = this.game.player;

    const dir = new THREE.Vector3();
    this.game.camera.getWorldDirection(dir); // 크로스헤어 조준 방향

    const mesh = new THREE.Mesh(this.boltGeo, this.boltMat);
    mesh.position.copy(player.position).add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(dir, 1.2);
    this.game.scene.add(mesh);
    this.projectiles.push({ mesh: mesh, dir: dir.clone(), life: T.LIFE });

    player.attackAnim = 0.25;
    player.group.rotation.y = Math.atan2(dir.x, dir.z);
    this.game.effects.burst(mesh.position, { count: 6, color: 0x55ccff, speed: 3, life: 0.3, gravity: 0 });
  }

  _updateBolts(dt) {
    const T = JJK.CONFIG.TECHNIQUES.BOLT;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, T.SPEED * dt);
      p.mesh.scale.setScalar(1 + Math.sin(p.life * 40) * 0.15); // 맥동

      let exploded = p.life <= 0;

      // 지형 충돌
      const ground = this.game.world.getHeight(p.mesh.position.x, p.mesh.position.z);
      if (p.mesh.position.y <= ground) exploded = true;

      // 저주 충돌
      if (!exploded) {
        for (const curse of this.game.curses.curses) {
          if (curse.state === 'dead') continue;
          const center = curse.position.clone().add(new THREE.Vector3(0, curse.spec.scale, 0));
          if (p.mesh.position.distanceTo(center) < T.RADIUS + curse.spec.scale * 0.5) {
            const killed = curse.takeDamage(T.DAMAGE, p.dir, 10);
            this.game.hud.spawnDamageNumber(center, T.DAMAGE, false);
            this.game.cameraCtl.shake(0.3);
            if (killed) this.game.onCurseKilled(curse);
            exploded = true;
            break;
          }
        }
      }

      if (exploded) {
        this.game.effects.burst(p.mesh.position, { count: 16, color: 0x55ccff, speed: 10, life: 0.5 });
        this.game.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  // ============================================================
  //  영역전개 — 주변 저주를 가두고 약화시키는 결계 (미완성 영역 컨셉)
  //  자신만의 영역 이름/효과로 바꿔보는 것이 이 뼈대의 확장 포인트.
  // ============================================================
  _openDomain() {
    const T = JJK.CONFIG.TECHNIQUES.DOMAIN;
    this.game.player.ce -= T.COST;
    this.domainActive = true;

    const geo = new THREE.SphereGeometry(T.RADIUS, 24, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x3a0a5a, transparent: true, opacity: 0.45, side: THREE.BackSide,
    });
    this.domainMesh = new THREE.Mesh(geo, mat);
    this.game.scene.add(this.domainMesh);

    this.game.hud.showNotice('영역전개 — 미완의 영역');
    this.game.cameraCtl.shake(0.6);
    this.game.effects.burst(this.game.player.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 30, color: 0xaa44ff, speed: 12, life: 0.8 });
  }

  _closeDomain() {
    this.domainActive = false;
    if (this.domainMesh) {
      this.game.scene.remove(this.domainMesh);
      this.domainMesh.geometry.dispose();
      this.domainMesh.material.dispose();
      this.domainMesh = null;
    }
  }

  _updateDomain(dt) {
    if (!this.domainActive) return;
    const T = JJK.CONFIG.TECHNIQUES.DOMAIN;
    const player = this.game.player;

    // 유지비: 주력이 바닥나면 붕괴
    player.ce -= T.DRAIN * dt;
    if (player.ce <= 1 || player.dead) {
      player.ce = Math.max(0, player.ce);
      this._closeDomain();
      return;
    }

    // 영역은 시전자를 따라다닌다
    this.domainMesh.position.copy(player.position);
    this.domainMesh.rotation.y += dt * 0.15;

    // 영역 내부 저주: 슬로우 + 지속 데미지
    for (const curse of this.game.curses.curses) {
      if (curse.state === 'dead') continue;
      if (curse.position.distanceTo(player.position) < T.RADIUS) {
        curse.slowFactor = T.SLOW;
      }
    }

    // 0.5초마다 데미지 틱
    this.domainTickTimer -= dt;
    if (this.domainTickTimer <= 0) {
      this.domainTickTimer = 0.5;
      const tick = Math.round(T.DPS * 0.5);
      for (const curse of this.game.curses.curses) {
        if (curse.state === 'dead') continue;
        if (curse.position.distanceTo(player.position) < T.RADIUS) {
          const killed = curse.takeDamage(tick, null, 0);
          this.game.hud.spawnDamageNumber(
            curse.position.clone().add(new THREE.Vector3(0, curse.spec.scale * 1.5, 0)), tick, false);
          if (killed) this.game.onCurseKilled(curse);
        }
      }
    }

    // 안개를 영역 색으로 물들인다 (environment가 매 프레임 되돌리므로 여기서 덮어씀)
    this.game.scene.fog.color.lerp(this._fogTint, 0.7);
    if (this.game.scene.background) this.game.scene.background.lerp(this._fogTint, 0.5);
  }
};
