// ============================================================
//  entities/boss.js — 특급저주(보스) + 보스 매니저(전용 지역 전투)
//  보스는 data/bosses.js의 arena 좌표 부근 "특별 지역"에서만 출현.
//  매니저가 아레나 표식/발판을 세우고, 플레이어가 접근하면 보스를 소환한다.
//  보스는 combat/techniques의 공격 대상(hittableTargets)에 포함된다.
// ============================================================

// ----- 보스 개체 -----
JJK.Boss = class {
  constructor(scene, world, game, def) {
    this.scene = scene;
    this.world = world;
    this.game = game;
    this.def = def;
    this.name = def.name;
    this.isBoss = true;
    this.spec = { scale: def.scale, ce: 0 };

    this.hp = def.hp;
    this.maxHp = def.hp;
    this.state = 'active';       // active | dead
    this.deathTimer = 0;

    this.contactCd = 0;
    this.actionTimer = 2.0;      // 첫 패턴까지 여유
    this.slowFactor = 1;         // 영역전개 슬로우
    this.stunTimer = 0;          // 스턴(정지)
    this.charging = false;
    this.chargeTimer = 0;
    this.chargeDir = new THREE.Vector3();
    this.flashTimer = 0;
    this.bob = 0;

    this._build();
    const a = def.arena;
    this.group.position.set(a.x, world.getHeight(a.x, a.z), a.z);
    scene.add(this.group);
  }

  get position() { return this.group.position; }

  _build() {
    this.group = new THREE.Group();
    const s = this.def.scale;
    this.bodyMat = new THREE.MeshLambertMaterial({ color: this.def.color });
    const accentMat = new THREE.MeshLambertMaterial({ color: this.def.accent, emissive: this.def.accent, emissiveIntensity: 0.4 });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x120c10 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: this.def.accent });

    // 공통 몸통
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.9 * s, 12, 10), this.bodyMat);
    body.position.y = 1.1 * s; body.scale.set(1, 1.2, 0.95);
    this.body = body;
    this.group.add(body);

    const addEye = (dx, dy) => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s, 8, 8), eyeMat);
      e.position.set(dx * s, dy * s, 0.72 * s);
      this.group.add(e);
    };
    const addHorn = (dx, tilt, h) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16 * s, (h || 0.8) * s, 6), darkMat);
      horn.position.set(dx * s, 1.9 * s, 0); horn.rotation.z = tilt;
      this.group.add(horn);
    };

    // 스타일별 특징
    switch (this.def.style) {
      case 'brute': {
        addHorn(-0.4, 0.4, 1.0); addHorn(0.4, -0.4, 1.0);
        addEye(-0.3, 1.15); addEye(0.3, 1.15);
        // 어깨 판
        for (const sx of [-1, 1]) {
          const sh = new THREE.Mesh(new THREE.BoxGeometry(0.7 * s, 0.4 * s, 0.7 * s), darkMat);
          sh.position.set(sx * 0.95 * s, 1.5 * s, 0);
          this.group.add(sh);
        }
        // 큰 낫(날)
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 2.4 * s, 0.5 * s), accentMat);
        blade.position.set(1.5 * s, 1.4 * s, 0.2 * s); blade.rotation.z = 0.3;
        this.group.add(blade);
        break;
      }
      case 'plague': {
        // 울퉁불퉁한 혹
        for (let i = 0; i < 5; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry((0.3 + Math.random() * 0.3) * s, 7, 6), this.bodyMat);
          b.position.set((Math.random() - 0.5) * 1.6 * s, (0.8 + Math.random() * 1.0) * s, (Math.random() - 0.5) * 1.2 * s);
          this.group.add(b);
        }
        for (let i = 0; i < 6; i++) addEye((Math.random() - 0.5) * 1.2, 0.9 + Math.random() * 0.8);
        break;
      }
      case 'spiral': {
        // 나선 뿔들
        for (let i = 0; i < 4; i++) {
          const t = i / 4;
          const ring = new THREE.Mesh(new THREE.TorusGeometry((0.7 - t * 0.12) * s, 0.09 * s, 6, 14), accentMat);
          ring.position.y = (0.7 + t * 0.9) * s; ring.rotation.x = Math.PI / 2; ring.rotation.z = t * 2;
          this.group.add(ring);
        }
        addEye(0, 1.25);
        const eb = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 10, 10), eyeMat);
        eb.position.set(0, 1.1 * s, 0.8 * s); this.group.add(eb);
        break;
      }
      case 'inferno': {
        addHorn(-0.35, 0.5, 0.9); addHorn(0.35, -0.5, 0.9);
        addEye(-0.3, 1.15); addEye(0.3, 1.15);
        // 불꽃 왕관
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2 * s, 0.9 * s, 5), accentMat);
          flame.position.set(Math.cos(a) * 0.7 * s, 2.0 * s, Math.sin(a) * 0.7 * s);
          this.group.add(flame);
        }
        break;
      }
      case 'king': {
        addHorn(-0.5, 0.35, 1.3); addHorn(0.5, -0.35, 1.3);
        addEye(-0.35, 1.2); addEye(0.35, 1.2); addEye(-0.15, 1.45); addEye(0.15, 1.45);
        // 왕관
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14 * s, 0.8 * s, 4), accentMat);
          spike.position.set(Math.cos(a) * 0.8 * s, 2.1 * s, Math.sin(a) * 0.8 * s);
          this.group.add(spike);
        }
        // 망토
        const cape = new THREE.Mesh(new THREE.BoxGeometry(2.2 * s, 2.6 * s, 0.1 * s), darkMat);
        cape.position.set(0, 1.2 * s, -0.9 * s); this.group.add(cape);
        break;
      }
    }

    // 그림자
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.1 * s, 18),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05;
    this.group.add(shadow);
  }

  update(dt, player, mgr) {
    const pos = this.group.position;

    // ----- 사망 연출 -----
    if (this.state === 'dead') {
      this.deathTimer -= dt;
      const t = Math.max(0.01, this.deathTimer / 1.2);
      this.group.scale.setScalar(t);
      this.group.rotation.y += dt * 6;
      this.group.position.y += dt * 2.5; // 떠오르며 소멸
      return;
    }

    // ----- 피격 플래시 -----
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      this.bodyMat.emissive.setHex(this.flashTimer > 0 ? 0x888888 : 0x000000);
    }

    this.bob += dt * 3;
    if (this.contactCd > 0) this.contactCd -= dt;

    // ----- 스턴: 정지 (무량공처 등) -----
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      pos.y = this.world.getHeight(pos.x, pos.z) + Math.sin(this.bob) * 0.05;
      this.slowFactor = 1;
      return;
    }

    const to = new THREE.Vector3().subVectors(player.position, pos); to.y = 0;
    const dist = to.length();
    if (dist > 0.001) to.normalize();
    this.group.rotation.y = Math.atan2(to.x, to.z);

    // ----- 이동 / 돌진 (영역전개 슬로우 반영) -----
    const spd = this.def.moveSpeed * this.slowFactor;
    if (this.charging) {
      this.chargeTimer -= dt;
      pos.addScaledVector(this.chargeDir, spd * 3 * dt);
      if (this.chargeTimer <= 0) this.charging = false;
    } else if (!player.dead && dist > this.def.scale * 0.9 + 2.2) {
      pos.addScaledVector(to, spd * dt);
    }

    // ----- 접촉 데미지 -----
    if (!player.dead && dist < this.def.scale * 0.9 + 2.0 && this.contactCd <= 0) {
      this.contactCd = 1.1;
      if (player.takeDamage(this.def.contactDamage)) mgr.onPlayerHit(this.def.contactDamage);
    }

    // ----- 패턴 시전 -----
    this.actionTimer -= dt;
    if (this.actionTimer <= 0 && !player.dead && dist < 65) {
      this.actionTimer = 2.6 + Math.random() * 1.4;
      const name = this.def.patterns[Math.floor(Math.random() * this.def.patterns.length)];
      this._doPattern(name, player, mgr, to, dist);
    }

    // ----- 지형 부착 + 둥실 -----
    pos.y = this.world.getHeight(pos.x, pos.z) + Math.sin(this.bob) * 0.1;

    // 슬로우는 1프레임짜리 — 영역전개가 매 프레임 다시 걸어준다
    this.slowFactor = 1;
  }

  _doPattern(name, player, mgr, dir, dist) {
    const s = this.def.scale;
    const center = this.position.clone();
    switch (name) {
      case 'charge':
        this.charging = true; this.chargeTimer = 0.7;
        this.chargeDir.copy(dir);
        this.game.hud.showNotice(this.name + ' — 돌진!');
        break;
      case 'slam':
        mgr.spawnNova(center, s * 3.4, this.def.contactDamage * 1.2, this.def.accent, 0.5);
        this.game.cameraCtl.shake(0.5);
        break;
      case 'novapulse':
        mgr.spawnNova(center, s * 5.5, this.def.contactDamage * 1.4, this.def.accent, 0.7);
        this.game.hud.showNotice(this.name + ' — 업화!');
        this.game.cameraCtl.shake(0.7);
        break;
      case 'volley': {
        const n = this.def.style === 'spiral' ? 8 : 5;
        const base = Math.atan2(dir.x, dir.z);
        for (let i = 0; i < n; i++) {
          const spread = (i - (n - 1) / 2) * 0.16;
          const a = base + spread;
          const d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
          mgr.spawnProjectile(
            this.position.clone().add(new THREE.Vector3(0, s * 1.1, 0)),
            d, this.def.accent, this.def.contactDamage * 0.9
          );
        }
        break;
      }
      case 'summon': {
        const grade = this.def.style === 'king' ? 2 : 1;
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = s * 2 + Math.random() * 4;
          mgr.game.curses.spawnAt(grade, center.x + Math.cos(a) * r, center.z + Math.sin(a) * r);
        }
        this.game.hud.showNotice(this.name + ' — 저주 소환!');
        break;
      }
    }
  }

  takeDamage(amount, knockDir, knockPower) {
    if (this.state === 'dead') return false;
    this.hp -= amount;
    this.flashTimer = 0.08;
    if (this.hp <= 0) {
      this.state = 'dead';
      this.deathTimer = 1.2;
      return true;
    }
    return false;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); }
    });
  }
};

// ----- 보스 매니저: 아레나 표식 + 트리거 소환 + 투사체/파동 -----
JJK.BossManager = class {
  constructor(scene, world, game) {
    this.scene = scene;
    this.world = world;
    this.game = game;
    this.activeBoss = null;
    this.projectiles = [];
    this.novas = [];
    this.markers = {};   // bossId -> { beaconMat }
    this._buildArenas();
  }

  // 각 아레나에 바닥 링 + 기둥 + 하늘로 뻗는 봉화(빛기둥) 설치
  _buildArenas() {
    for (const def of JJK.BOSSES) {
      const a = def.arena;
      const gy = this.world.getHeight(a.x, a.z);
      const g = new THREE.Group();

      const defeated = this.game.progress.isBossDefeated(def.id);
      const beaconColor = defeated ? 0x888888 : def.accent;

      // 바닥 결계 링
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(JJK.BOSS_TRIGGER - 4, JJK.BOSS_TRIGGER, 48),
        new THREE.MeshBasicMaterial({ color: def.accent, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.y = gy + 0.1;
      g.add(ring);

      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(6, 8, 40),
        new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
      );
      innerRing.rotation.x = -Math.PI / 2; innerRing.position.y = gy + 0.12;
      g.add(innerRing);

      // 둘레 기둥
      const pillarMat = new THREE.MeshLambertMaterial({ color: 0x2a2230 });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const px = a.x + Math.cos(ang) * (JJK.BOSS_TRIGGER - 2);
        const pz = a.z + Math.sin(ang) * (JJK.BOSS_TRIGGER - 2);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 6, 6), pillarMat);
        p.position.set(px, this.world.getHeight(px, pz) + 3, pz);
        g.add(p);
      }

      // 봉화(멀리서도 보이는 빛기둥)
      const beaconMat = new THREE.MeshBasicMaterial({ color: beaconColor, transparent: true, opacity: 0.32 });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 60, 8), beaconMat);
      beacon.position.set(a.x, gy + 30, a.z);
      g.add(beacon);

      this.scene.add(g);
      this.markers[def.id] = { beaconMat: beaconMat, ringMat: ring.material };
    }
  }

  onPlayerHit(dmg) {
    this.game.hud.flashDamage();
    this.game.cameraCtl.shake(0.6);
  }

  spawnProjectile(from, dir, color, damage) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 8, 8),
      new THREE.MeshBasicMaterial({ color: color })
    );
    mesh.position.copy(from);
    this.scene.add(mesh);
    this.projectiles.push({ mesh: mesh, dir: dir.clone().normalize(), speed: 22, life: 3.5, dmg: damage, radius: 1.1 });
  }

  // 지면에 퍼지는 충격파(telegraph 후 판정)
  spawnNova(center, radius, damage, color, telegraph) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.96, radius, 40),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(center.x, this.world.getHeight(center.x, center.z) + 0.15, center.z);
    ring.scale.setScalar(0.02);
    this.scene.add(ring);
    this.novas.push({ mesh: ring, center: center.clone(), radius: radius, dmg: damage, t: 0, telegraph: telegraph, damaged: false });
  }

  update(dt, player) {
    // ----- 활성 보스 -----
    if (this.activeBoss) {
      this.activeBoss.update(dt, player, this);

      if (this.activeBoss.state === 'dead') {
        if (this.activeBoss.deathTimer <= 0) {
          this.activeBoss.dispose();
          this.activeBoss = null;
        }
      } else {
        // 너무 멀어지면 전투 취소(보스 소멸, 미격파)
        const d = this.activeBoss.position.distanceTo(player.position);
        if (d > JJK.BOSS_LEAVE || player.dead) {
          this.game.hud.showNotice(this.activeBoss.name + ' 이(가) 어둠 속으로 사라졌다…');
          this.activeBoss.dispose();
          this.activeBoss = null;
        }
      }
    } else {
      // ----- 트리거 검사: 아레나 접근 시 소환 -----
      for (const def of JJK.BOSSES) {
        if (this.game.progress.isBossDefeated(def.id)) continue;
        const dx = player.position.x - def.arena.x;
        const dz = player.position.z - def.arena.z;
        if (dx * dx + dz * dz < JJK.BOSS_TRIGGER * JJK.BOSS_TRIGGER) {
          this._spawnBoss(def);
          break;
        }
      }
    }

    this._updateProjectiles(dt, player);
    this._updateNovas(dt, player);
  }

  _spawnBoss(def) {
    this.activeBoss = new JJK.Boss(this.scene, this.world, this.game, def);
    this.game.hud.showNotice('특급저주 출현 — ' + def.name);
    this.game.cameraCtl.shake(1.0);
  }

  _updateProjectiles(dt, player) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, p.speed * dt);

      let gone = p.life <= 0;
      const ground = this.world.getHeight(p.mesh.position.x, p.mesh.position.z);
      if (p.mesh.position.y <= ground) gone = true;

      if (!gone && !player.dead && p.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < p.radius + 0.8) {
        if (player.takeDamage(p.dmg)) this.onPlayerHit(p.dmg);
        this.game.effects.burst(p.mesh.position, { count: 12, color: p.mesh.material.color.getHex(), speed: 8, life: 0.4 });
        gone = true;
      }

      if (gone) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose(); p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  _updateNovas(dt, player) {
    for (let i = this.novas.length - 1; i >= 0; i--) {
      const n = this.novas[i];
      n.t += dt;
      const frac = Math.min(1, n.t / n.telegraph);
      n.mesh.scale.setScalar(frac);
      n.mesh.material.opacity = 0.5 * (1 - frac) + 0.2;

      // telegraph 종료 순간 판정 (한 번)
      if (!n.damaged && n.t >= n.telegraph) {
        n.damaged = true;
        n.mesh.material.opacity = 0.7;
        if (!player.dead) {
          const d = Math.hypot(player.position.x - n.center.x, player.position.z - n.center.z);
          if (d <= n.radius) {
            if (player.takeDamage(n.dmg)) this.onPlayerHit(n.dmg);
          }
        }
        this.game.cameraCtl.shake(0.4);
      }

      if (n.t > n.telegraph + 0.25) {
        this.scene.remove(n.mesh);
        n.mesh.geometry.dispose(); n.mesh.material.dispose();
        this.novas.splice(i, 1);
      }
    }
  }

  // 보스 격파 시 아레나 표식을 흐리게 처리
  markDefeated(id) {
    const m = this.markers[id];
    if (m) { m.beaconMat.color.setHex(0x888888); m.beaconMat.opacity = 0.15; }
  }
};
