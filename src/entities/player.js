// ============================================================
//  player.js — 플레이어 (주술사)
//  이동/점프/대시 + 절차 애니메이션. 장착 캐릭터에 따라 외형과
//  능력치 배율(mods)이 바뀐다. applyCharacter(외형) / applyMods(수치).
// ============================================================
JJK.Player = class {
  constructor(scene, world, charDef) {
    this.scene = scene;
    this.world = world;
    const P = JJK.CONFIG.PLAYER;

    // 능력치 배율 (기본값 = 항등)
    this.mods = {
      hpMult: 1, ceMult: 1, speedMult: 1, dmgMult: 1, ceRegenMult: 1,
      dashCdMult: 1, blackFlashAdd: 0, lifesteal: 0, boltCountAdd: 0,
      boltDmgMult: 1, domainRadiusMult: 1, domainDpsMult: 1, healMult: 1,
    };

    this.maxHp = P.MAX_HP; this.hp = P.MAX_HP;
    this.maxCe = P.MAX_CE; this.ce = P.MAX_CE * 0.6;
    this.kills = 0;
    this.dead = false;

    // 물리 상태
    this.vy = 0;
    this.grounded = true;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = new THREE.Vector3(0, 0, 1);
    this.moveVel = new THREE.Vector3();
    this.attackAnim = 0;
    this.walkCycle = 0;
    this.invulnTimer = 0;

    this.group = null;
    this.applyCharacter(charDef || JJK.getCharacter('hayato'));
    this.group.position.set(0, world.getHeight(0, 0), 0);
  }

  get position() { return this.group.position; }

  // ----- 장착 캐릭터 외형 적용 (모델 재생성) -----
  applyCharacter(def) {
    this.charDef = def;
    const keepPos = this.group ? this.group.position.clone() : null;
    const keepRot = this.group ? this.group.rotation.y : 0;

    if (this.group) {
      this.scene.remove(this.group);
      this.group.traverse((o) => {
        if (o.isMesh || o.isSprite) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        }
      });
    }

    this._buildModel(def);
    if (keepPos) { this.group.position.copy(keepPos); this.group.rotation.y = keepRot; }
    this.scene.add(this.group);
  }

  // ----- 능력치 배율 적용 -----
  applyMods(mods) {
    this.mods = mods;
    const P = JJK.CONFIG.PLAYER;
    this.maxHp = Math.round(P.MAX_HP * mods.hpMult);
    this.maxCe = Math.round(P.MAX_CE * mods.ceMult);
    this.hp = Math.min(this.hp, this.maxHp);
    this.ce = Math.min(this.ce, this.maxCe);
  }

  // ----- 캐릭터별 외형 조립 -----
  _buildModel(def) {
    this.group = new THREE.Group();
    const col = def.colors;
    const uniformMat = new THREE.MeshLambertMaterial({ color: col.uniform });
    const skinMat = new THREE.MeshLambertMaterial({ color: col.skin });
    const hairMat = new THREE.MeshLambertMaterial({ color: col.hair });
    const accentMat = new THREE.MeshLambertMaterial({ color: col.aura, emissive: col.aura, emissiveIntensity: 0.3 });

    // 5급은 의상이 은은히 빛난다
    if (def.rarity >= 5) { uniformMat.emissive = new THREE.Color(col.aura); uniformMat.emissiveIntensity = 0.12; }

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.4), uniformMat);
    body.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), skinMat);
    head.position.y = 2.0;
    this.group.add(body, head);

    // ----- 머리 스타일 -----
    this._buildHair(def.hairStyle, hairMat, uniformMat);

    // 팔다리 (어깨/골반 축 회전)
    const armGeo = new THREE.BoxGeometry(0.2, 0.75, 0.2); armGeo.translate(0, -0.32, 0);
    this.armL = new THREE.Mesh(armGeo, uniformMat); this.armL.position.set(-0.46, 1.68, 0);
    this.armR = new THREE.Mesh(armGeo, uniformMat); this.armR.position.set(0.46, 1.68, 0);
    const legGeo = new THREE.BoxGeometry(0.26, 0.8, 0.26); legGeo.translate(0, -0.38, 0);
    this.legL = new THREE.Mesh(legGeo, uniformMat); this.legL.position.set(-0.18, 0.78, 0);
    this.legR = new THREE.Mesh(legGeo, uniformMat); this.legR.position.set(0.18, 0.78, 0);
    this.group.add(this.armL, this.armR, this.legL, this.legR);

    // ----- 액세서리 -----
    this._buildAccessory(def.accessory, accentMat, hairMat, skinMat);

    // ----- 오라 (등급이 높을수록 뚜렷) -----
    this.aura = null;
    if (def.rarity >= 4) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.6, 0.85, 24),
        new THREE.MeshBasicMaterial({ color: col.aura, transparent: true, opacity: def.rarity >= 5 ? 0.55 : 0.35, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
      this.aura = ring;
      this.group.add(ring);
    }

    // 그림자
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03;
    this.group.add(shadow);
  }

  _buildHair(style, hairMat, uniformMat) {
    const add = (m) => this.group.add(m);
    switch (style) {
      case 'spiky':
        for (let i = 0; i < 5; i++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), hairMat);
          spike.position.set((i - 2) * 0.11, 2.3, (Math.random() - 0.5) * 0.2);
          spike.rotation.z = (Math.random() - 0.5) * 0.5;
          add(spike);
        }
        break;
      case 'ponytail': {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), hairMat); cap.position.y = 2.25; add(cap);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), hairMat);
        tail.position.set(0, 2.05, -0.35); tail.rotation.x = 0.5; add(tail);
        break;
      }
      case 'buzz': {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.48), hairMat); cap.position.y = 2.22; add(cap);
        break;
      }
      case 'bob': {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.56), hairMat); cap.position.y = 2.12; add(cap);
        break;
      }
      case 'long': {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.52), hairMat); cap.position.y = 2.24; add(cap);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.12), hairMat);
        back.position.set(0, 1.75, -0.26); add(back);
        break;
      }
      case 'bun': {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), hairMat); cap.position.y = 2.24; add(cap);
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), hairMat); bun.position.y = 2.5; add(bun);
        break;
      }
      case 'hood': {
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.6, 6), uniformMat);
        hood.position.y = 2.35; add(hood);
        const shade = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.1),
          new THREE.MeshBasicMaterial({ color: 0x000000 }));
        shade.position.set(0, 2.0, 0.2); add(shade);
        break;
      }
      default: {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), hairMat); cap.position.y = 2.25; add(cap);
      }
    }
  }

  _buildAccessory(acc, accentMat, hairMat, skinMat) {
    const add = (m) => this.group.add(m);
    switch (acc) {
      case 'katana': {
        const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.14), accentMat);
        sheath.position.set(-0.2, 1.4, -0.28); sheath.rotation.z = 0.35; add(sheath);
        break;
      }
      case 'staff': {
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), hairMat);
        staff.position.set(0.62, 1.3, 0.1); add(staff);
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), accentMat);
        orb.position.set(0.62, 2.2, 0.1); add(orb);
        break;
      }
      case 'glasses': {
        const g = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.05),
          new THREE.MeshBasicMaterial({ color: 0x223344 }));
        g.position.set(0, 2.0, 0.24); add(g);
        break;
      }
      case 'cloak': {
        const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 0.08),
          new THREE.MeshLambertMaterial({ color: 0x0e0e18 }));
        cloak.position.set(0, 1.2, -0.26); add(cloak);
        break;
      }
      case 'aura_king': {
        // 어깨 견장 + 강한 오라는 _buildModel의 ring이 담당
        for (const sx of [-1, 1]) {
          const ep = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.5), accentMat);
          ep.position.set(sx * 0.5, 1.72, 0); add(ep);
        }
        break;
      }
    }
  }

  update(dt, input, cameraYaw, effects) {
    if (this.dead) return;
    const P = JJK.CONFIG.PLAYER;
    const M = this.mods;
    const pos = this.group.position;

    this.ce = Math.min(this.maxCe, this.ce + P.CE_REGEN * M.ceRegenMult * dt);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    const axis = input.moveAxis();
    const fwd = new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = new THREE.Vector3().addScaledVector(fwd, axis.z).addScaledVector(right, axis.x);

    // 대시
    if (input.wasPressed('ShiftLeft') && this.dashCooldown <= 0 && this.ce >= P.DASH_COST) {
      this.ce -= P.DASH_COST;
      this.dashTimer = 0.18;
      this.dashCooldown = P.DASH_COOLDOWN * M.dashCdMult;
      this.dashDir.copy(wish.lengthSq() > 0 ? wish : fwd).normalize();
      effects.burst(pos.clone().add(new THREE.Vector3(0, 1, 0)),
        { count: 10, color: this.charDef.colors.aura, speed: 5, life: 0.4, gravity: 0 });
    }

    // 수평 이동
    const moveSpeed = P.MOVE_SPEED * M.speedMult;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.moveVel.copy(this.dashDir).multiplyScalar(P.DASH_SPEED);
    } else {
      const target = wish.multiplyScalar(moveSpeed);
      this.moveVel.lerp(target, 1 - Math.pow(0.0001, dt));
    }
    pos.x += this.moveVel.x * dt;
    pos.z += this.moveVel.z * dt;

    // 점프 / 중력 / 지형
    const ground = this.world.getHeight(pos.x, pos.z);
    if (input.wasPressed('Space') && this.grounded) {
      this.vy = P.JUMP_POWER;
      this.grounded = false;
    }
    this.vy -= P.GRAVITY * dt;
    pos.y += this.vy * dt;
    if (pos.y <= ground) {
      pos.y = ground; this.vy = 0; this.grounded = true;
    } else if (this.grounded && this.vy <= 0 && pos.y - ground < 0.4) {
      pos.y = ground; this.vy = 0;
    } else {
      this.grounded = false;
    }

    // 모델 회전
    const speed = Math.hypot(this.moveVel.x, this.moveVel.z);
    if (speed > 0.5) {
      const targetYaw = Math.atan2(this.moveVel.x, this.moveVel.z);
      const d = JJK.Utils.angleDiff(targetYaw, this.group.rotation.y);
      this.group.rotation.y += d * Math.min(1, dt * 12);
    }

    this._animate(dt, speed);
  }

  _animate(dt, speed) {
    this.walkCycle += dt * Math.min(speed, 12) * 1.6;
    const swing = Math.sin(this.walkCycle) * Math.min(1, speed / 6) * 0.7;
    this.legL.rotation.x = swing;
    this.legR.rotation.x = -swing;
    this.armL.rotation.x = -swing * 0.8;

    if (this.attackAnim > 0) {
      this.attackAnim -= dt;
      const t = Math.max(0, this.attackAnim / 0.25);
      this.armR.rotation.x = -Math.PI * 0.55 * Math.sin(t * Math.PI);
    } else {
      this.armR.rotation.x = swing * 0.8;
    }

    if (!this.grounded) {
      this.legL.rotation.x = 0.4;
      this.legR.rotation.x = -0.3;
    }

    if (this.aura) this.aura.rotation.z += dt * 1.5; // 오라 회전
  }

  takeDamage(amount) {
    if (this.dead || this.invulnTimer > 0) return false;
    this.hp -= amount;
    this.invulnTimer = 0.5;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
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
