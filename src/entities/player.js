// ============================================================
//  player.js — 플레이어 (주술사)
//  장착 캐릭터에 따라 외형/능력치가 바뀐다.
//  기본 공격은 주먹질(좌클릭)뿐이고, 고유 스킬은 숙련도로 해금된다.
// ============================================================
JJK.Player = class {
  constructor(scene, world, charDef) {
    this.scene = scene;
    this.world = world;
    const P = JJK.CONFIG.PLAYER;

    // 능력치 배율 (progress.recompute 결과가 들어옴)
    this.mods = {
      hpMult: 1, ceMult: 1, speedMult: 1, dmgMult: 1, ceRegenMult: 1,
      blackFlashAdd: 0, lifesteal: 0, skillPowerMult: 1, dmgTakenMult: 1, healMult: 1,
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

    // 일시 버프 (buff 스킬)
    this.buff = null; // { timer, dmgMult, bfAdd, speedMult }

    this.group = null;
    this.applyCharacter(charDef || JJK.getCharacter('yuji'));
    this.group.position.set(0, world.getHeight(0, 0), 0);
  }

  get position() { return this.group.position; }

  // ----- 버프 -----
  setBuff(b) { this.buff = { timer: b.duration, dmgMult: b.dmgMult || 1, bfAdd: b.bfAdd || 0, speedMult: b.speedMult || 1 }; }
  buffDmgMult() { return this.buff ? this.buff.dmgMult : 1; }
  buffBfAdd() { return this.buff ? this.buff.bfAdd : 0; }
  buffSpeedMult() { return this.buff ? this.buff.speedMult : 1; }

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

  applyMods(mods) {
    this.mods = mods;
    const P = JJK.CONFIG.PLAYER;
    this.maxHp = Math.round(P.MAX_HP * mods.hpMult);
    this.maxCe = Math.round(P.MAX_CE * mods.ceMult);
    this.hp = Math.min(this.hp, this.maxHp);
    this.ce = Math.min(this.ce, this.maxCe);
  }

  // ----- 캐릭터별 외형 -----
  _buildModel(def) {
    this.group = new THREE.Group();
    const col = def.colors;
    const uniformMat = new THREE.MeshLambertMaterial({ color: col.uniform });
    const skinMat = new THREE.MeshLambertMaterial({ color: col.skin });
    const hairMat = new THREE.MeshLambertMaterial({ color: col.hair });
    const accentMat = new THREE.MeshLambertMaterial({ color: col.aura, emissive: col.aura, emissiveIntensity: 0.3 });

    if (def.rarity >= 5) { uniformMat.emissive = new THREE.Color(col.aura); uniformMat.emissiveIntensity = 0.1; }

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.4), uniformMat);
    body.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), skinMat);
    head.position.y = 2.0;
    this.group.add(body, head);

    this._buildHair(def.hairStyle, hairMat, uniformMat);

    const armGeo = new THREE.BoxGeometry(0.2, 0.75, 0.2); armGeo.translate(0, -0.32, 0);
    this.armL = new THREE.Mesh(armGeo, uniformMat); this.armL.position.set(-0.46, 1.68, 0);
    this.armR = new THREE.Mesh(armGeo, uniformMat); this.armR.position.set(0.46, 1.68, 0);
    const legGeo = new THREE.BoxGeometry(0.26, 0.8, 0.26); legGeo.translate(0, -0.38, 0);
    this.legL = new THREE.Mesh(legGeo, uniformMat); this.legL.position.set(-0.18, 0.78, 0);
    this.legR = new THREE.Mesh(legGeo, uniformMat); this.legR.position.set(0.18, 0.78, 0);
    this.group.add(this.armL, this.armR, this.legL, this.legR);

    this._buildAccessory(def.accessory, accentMat, hairMat);

    // 오라 링 (SR 이상)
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
          spike.position.set((i - 2) * 0.11, 2.3, ((i * 37) % 10 - 5) * 0.03);
          spike.rotation.z = ((i * 53) % 10 - 5) * 0.06;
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
      case 'ears': { // 판다 귀
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.5), hairMat); cap.position.y = 2.26; add(cap);
        for (const sx of [-1, 1]) {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), hairMat);
          ear.position.set(sx * 0.24, 2.38, 0); add(ear);
        }
        break;
      }
      default: {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), hairMat); cap.position.y = 2.25; add(cap);
      }
    }
  }

  _buildAccessory(acc, accentMat, hairMat) {
    const add = (m) => this.group.add(m);
    switch (acc) {
      case 'blindfold': { // 고죠 안대
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5),
          new THREE.MeshLambertMaterial({ color: 0x0a0a10 }));
        band.position.y = 2.05; add(band);
        break;
      }
      case 'katana': {
        const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.14), accentMat);
        sheath.position.set(-0.2, 1.4, -0.28); sheath.rotation.z = 0.35; add(sheath);
        break;
      }
      case 'spear': {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), hairMat);
        pole.position.set(0.62, 1.5, -0.1); pole.rotation.z = 0.15; add(pole);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 6), accentMat);
        tip.position.set(0.78, 2.65, -0.1); add(tip);
        break;
      }
      case 'hammer': {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), hairMat);
        handle.position.set(-0.55, 1.1, 0.1); add(handle);
        const headM = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.18), accentMat);
        headM.position.set(-0.55, 1.55, 0.1); add(headM);
        break;
      }
      case 'collar': { // 이누마키 옷깃
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.5),
          new THREE.MeshLambertMaterial({ color: 0xf0f0f4 }));
        collar.position.y = 1.78; add(collar);
        break;
      }
      case 'tattoo': { // 스쿠나 문신 느낌의 라인
        for (const sy of [1.95, 2.1]) {
          const line = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.03, 0.47),
            new THREE.MeshBasicMaterial({ color: 0x441111 }));
          line.position.y = sy; add(line);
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

    // 버프 타이머
    if (this.buff) {
      this.buff.timer -= dt;
      if (this.buff.timer <= 0) this.buff = null;
    }

    this.ce = Math.min(this.maxCe, this.ce + P.CE_REGEN * M.ceRegenMult * dt);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    const axis = input.moveAxis();
    const fwd = new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = new THREE.Vector3().addScaledVector(fwd, axis.z).addScaledVector(right, axis.x);

    if (input.wasPressed('ShiftLeft') && this.dashCooldown <= 0 && this.ce >= P.DASH_COST) {
      this.ce -= P.DASH_COST;
      this.dashTimer = 0.18;
      this.dashCooldown = P.DASH_COOLDOWN;
      this.dashDir.copy(wish.lengthSq() > 0 ? wish : fwd).normalize();
      effects.burst(pos.clone().add(new THREE.Vector3(0, 1, 0)),
        { count: 10, color: this.charDef.colors.aura, speed: 5, life: 0.4, gravity: 0 });
    }

    const moveSpeed = P.MOVE_SPEED * M.speedMult * this.buffSpeedMult();
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.moveVel.copy(this.dashDir).multiplyScalar(P.DASH_SPEED);
    } else {
      const target = wish.multiplyScalar(moveSpeed);
      this.moveVel.lerp(target, 1 - Math.pow(0.0001, dt));
    }
    pos.x += this.moveVel.x * dt;
    pos.z += this.moveVel.z * dt;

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

    if (this.aura) {
      this.aura.rotation.z += dt * 1.5;
      // 버프 중엔 오라가 커진다
      const s = this.buff ? 1.5 : 1;
      this.aura.scale.setScalar(s);
    }
  }

  takeDamage(amount) {
    if (this.dead || this.invulnTimer > 0) return false;
    this.hp -= amount * this.mods.dmgTakenMult; // 피해 감소 반영
    this.invulnTimer = 0.5;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; }
    return true;
  }

  respawn() {
    this.dead = false;
    this.hp = this.maxHp;
    this.ce = this.maxCe * 0.6;
    this.buff = null;
    this.group.position.set(0, this.world.getHeight(0, 0), 0);
    this.moveVel.set(0, 0, 0);
    this.vy = 0;
  }
};
