// ============================================================
//  techniques.js — 술식 시스템
//  E: 주력탄(원거리) / Q: 영역전개(토글) / R(홀드): 반전술식(회복)
//  장착 캐릭터/스킬의 mods(주력탄 수·위력, 영역 범위·위력, 회복량)가 반영된다.
// ============================================================
JJK.Techniques = class {
  constructor(game) {
    this.game = game;
    this.projectiles = [];

    this.domainActive = false;
    this.domainTickTimer = 0;
    this.domainMesh = null;
    this.domainRadius = JJK.CONFIG.TECHNIQUES.DOMAIN.RADIUS;
    this._fogTint = new THREE.Color(0x2a0a3a);

    this.reverseFxTimer = 0;

    this.boltGeo = new THREE.SphereGeometry(0.35, 8, 8);
    this.boltMat = new THREE.MeshBasicMaterial({ color: 0x55ccff });
  }

  update(dt, input) {
    const T = JJK.CONFIG.TECHNIQUES;
    const player = this.game.player;
    const M = player.mods;

    if (!player.dead) {
      if (input.wasPressed('KeyE') && player.ce >= T.BOLT.COST) {
        player.ce -= T.BOLT.COST;
        this._fireBolt(M);
      }
      if (input.wasPressed('KeyQ')) {
        if (this.domainActive) this._closeDomain();
        else if (player.ce >= T.DOMAIN.COST) this._openDomain(M);
      }
      if (input.keys['KeyR'] && player.hp < player.maxHp && player.ce > T.REVERSE.DRAIN * dt) {
        player.ce -= T.REVERSE.DRAIN * dt;
        player.hp = Math.min(player.maxHp, player.hp + T.REVERSE.HEAL * M.healMult * dt);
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

  // ----- 주력탄 (mods로 발사 수/위력 증가) -----
  _fireBolt(M) {
    const T = JJK.CONFIG.TECHNIQUES.BOLT;
    const player = this.game.player;
    const dir = new THREE.Vector3();
    this.game.camera.getWorldDirection(dir);

    const count = 1 + (M.boltCountAdd || 0);
    const dmg = Math.round(T.DAMAGE * M.boltDmgMult);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.12;
      const d = dir.clone().applyAxisAngle(up, spread);
      const mesh = new THREE.Mesh(this.boltGeo, this.boltMat);
      mesh.position.copy(player.position).add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(d, 1.2);
      this.game.scene.add(mesh);
      this.projectiles.push({ mesh: mesh, dir: d, life: T.LIFE, dmg: dmg });
    }

    player.attackAnim = 0.25;
    player.group.rotation.y = Math.atan2(dir.x, dir.z);
    this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.6, 0).addScaledVector(dir, 1.2)),
      { count: 6, color: 0x55ccff, speed: 3, life: 0.3, gravity: 0 });
  }

  _updateBolts(dt) {
    const T = JJK.CONFIG.TECHNIQUES.BOLT;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.dir, T.SPEED * dt);
      p.mesh.scale.setScalar(1 + Math.sin(p.life * 40) * 0.15);

      let exploded = p.life <= 0;
      const ground = this.game.world.getHeight(p.mesh.position.x, p.mesh.position.z);
      if (p.mesh.position.y <= ground) exploded = true;

      if (!exploded) {
        for (const target of this.game.hittableTargets()) {
          if (target.state === 'dead') continue;
          const center = target.position.clone().add(new THREE.Vector3(0, target.spec.scale, 0));
          if (p.mesh.position.distanceTo(center) < T.RADIUS + target.spec.scale * 0.5) {
            const killed = target.takeDamage(p.dmg, p.dir, 10);
            this.game.hud.spawnDamageNumber(center, p.dmg, false);
            this.game.cameraCtl.shake(0.3);
            this._lifesteal(p.dmg);
            if (killed) {
              if (target.isBoss) this.game.onBossKilled(target);
              else this.game.onCurseKilled(target);
            }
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

  _lifesteal(damage) {
    const M = this.game.player.mods;
    if (M.lifesteal <= 0) return;
    const pl = this.game.player;
    if (pl.hp < pl.maxHp) pl.hp = Math.min(pl.maxHp, pl.hp + damage * M.lifesteal);
  }

  // ----- 영역전개 (mods로 범위/위력 증가) -----
  _openDomain(M) {
    const T = JJK.CONFIG.TECHNIQUES.DOMAIN;
    this.game.player.ce -= T.COST;
    this.domainActive = true;
    this.domainRadius = T.RADIUS * (M ? M.domainRadiusMult : 1);

    const geo = new THREE.SphereGeometry(this.domainRadius, 24, 16);
    const mat = new THREE.MeshBasicMaterial({ color: 0x3a0a5a, transparent: true, opacity: 0.45, side: THREE.BackSide });
    this.domainMesh = new THREE.Mesh(geo, mat);
    this.game.scene.add(this.domainMesh);

    this.game.hud.showNotice('영역전개 — ' + (this.game.player.charDef.rarity >= 5 ? '완성된 영역' : '미완의 영역'));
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
    const M = player.mods;
    const R = this.domainRadius;

    player.ce -= T.DRAIN * dt;
    if (player.ce <= 1 || player.dead) {
      player.ce = Math.max(0, player.ce);
      this._closeDomain();
      return;
    }

    this.domainMesh.position.copy(player.position);
    this.domainMesh.rotation.y += dt * 0.15;

    for (const target of this.game.hittableTargets()) {
      if (target.state === 'dead') continue;
      if (target.position.distanceTo(player.position) < R && 'slowFactor' in target) {
        target.slowFactor = T.SLOW;
      }
    }

    this.domainTickTimer -= dt;
    if (this.domainTickTimer <= 0) {
      this.domainTickTimer = 0.5;
      const tick = Math.round(T.DPS * 0.5 * M.domainDpsMult);
      for (const target of this.game.hittableTargets()) {
        if (target.state === 'dead') continue;
        if (target.position.distanceTo(player.position) < R) {
          const killed = target.takeDamage(tick, null, 0);
          this.game.hud.spawnDamageNumber(
            target.position.clone().add(new THREE.Vector3(0, target.spec.scale * 1.5, 0)), tick, false);
          this._lifesteal(tick);
          if (killed) {
            if (target.isBoss) this.game.onBossKilled(target);
            else this.game.onCurseKilled(target);
          }
        }
      }
    }

    this.game.scene.fog.color.lerp(this._fogTint, 0.7);
    if (this.game.scene.background) this.game.scene.background.lerp(this._fogTint, 0.5);
  }
};
