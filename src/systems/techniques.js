// ============================================================
//  techniques.js — 캐릭터 고유 스킬 / 영역전개 / 반전술식
//  키: 1/2/3 = 장착 캐릭터의 고유 스킬 (숙련도로 해금)
//      Q     = 전용 영역전개 (숙련도 Lv.7)
//      R(홀드) = 반전술식 (보스를 처음 잡으면 비전서로 해금)
//  스킬이 하나도 해금되지 않았다면 주먹질(좌클릭)이 전부다.
// ============================================================
JJK.Techniques = class {
  constructor(game) {
    this.game = game;
    this.cooldowns = [0, 0, 0];   // 스킬 슬롯별 남은 쿨타임
    this.projectiles = [];        // { mesh, dir, speed, dmg, life, pierce, homing, hitSet }
    this.pendingStrikes = [];     // 연타 예약 { delay, skill, yaw }
    this.transients = [];         // 잠깐 보였다 사라지는 메쉬 (빔 등) { mesh, life, maxLife }

    // 영역전개 상태
    this.domainActive = false;
    this.domainTickTimer = 0;
    this.domainMesh = null;
    this.domainDef = null;
    this._fogTint = new THREE.Color(0x2a0a3a);

    this.reverseFxTimer = 0;
    this._reverseHintShown = false;
  }

  // 캐릭터 교체 시 호출 — 쿨타임 초기화, 영역 닫기
  onCharacterChange() {
    this.cooldowns = [0, 0, 0];
    this.pendingStrikes = [];
    this._closeDomain();
  }

  update(dt, input) {
    const player = this.game.player;
    const prog = this.game.progress;
    const char = player.charDef;

    for (let i = 0; i < 3; i++) if (this.cooldowns[i] > 0) this.cooldowns[i] -= dt;

    if (!player.dead) {
      // ----- 1/2/3: 고유 스킬 -----
      const keys = ['Digit1', 'Digit2', 'Digit3'];
      for (let slot = 0; slot < 3; slot++) {
        if (!input.wasPressed(keys[slot])) continue;
        const skill = char.skills[slot];
        if (!skill) continue;
        if (!prog.skillUnlocked(char.id, slot)) {
          const needLv = [JJK.UNLOCK_LV.s1, JJK.UNLOCK_LV.s2, JJK.UNLOCK_LV.s3][slot];
          this.game.hud.showNotice(skill.name + ' — 숙련도 Lv.' + needLv + ' 필요');
          continue;
        }
        if (this.cooldowns[slot] > 0) continue;
        if (player.ce < skill.cost) { this.game.hud.showNotice('주력이 부족하다…'); continue; }
        player.ce -= skill.cost;
        this.cooldowns[slot] = skill.cd;
        this._cast(skill);
      }

      // ----- Q: 전용 영역전개 -----
      if (input.wasPressed('KeyQ')) {
        if (this.domainActive) this._closeDomain();
        else if (!prog.domainUnlocked(char.id)) {
          this.game.hud.showNotice('영역전개 — 숙련도 Lv.' + JJK.UNLOCK_LV.domain + ' 필요');
        } else if (player.ce >= JJK.CONFIG.TECHNIQUES.DOMAIN.COST) {
          this._openDomain(char.domain);
        } else {
          this.game.hud.showNotice('주력이 부족하다…');
        }
      }

      // ----- R 홀드: 반전술식 (해금 필요) -----
      if (input.keys['KeyR']) {
        const T = JJK.CONFIG.TECHNIQUES.REVERSE;
        if (!prog.reverseUnlocked) {
          if (!this._reverseHintShown) {
            this._reverseHintShown = true;
            this.game.hud.showNotice('반전술식은 아직 모른다… (특급저주가 비전서를 지녔다는 소문)');
          }
        } else if (player.hp < player.maxHp && player.ce > T.DRAIN * dt) {
          player.ce -= T.DRAIN * dt;
          player.hp = Math.min(player.maxHp, player.hp + T.HEAL * player.mods.healMult * dt);
          this.reverseFxTimer -= dt;
          if (this.reverseFxTimer <= 0) {
            this.reverseFxTimer = 0.15;
            this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
              { count: 4, color: 0x66ff88, speed: 2.5, life: 0.5, gravity: -4 });
          }
        }
      } else {
        this._reverseHintShown = false;
      }
    }

    this._updatePendingStrikes(dt);
    this._updateProjectiles(dt);
    this._updateTransients(dt);
    this._updateDomain(dt);
  }

  // ============================================================
  //  스킬 시전 디스패치
  // ============================================================
  _cast(skill) {
    const player = this.game.player;
    const yaw = this.game.cameraCtl.yaw;
    player.attackAnim = 0.25;
    player.group.rotation.y = yaw;

    switch (skill.type) {
      case 'strike': this._castStrike(skill, yaw); break;
      case 'projectile': this._castProjectile(skill, false); break;
      case 'summon': this._castProjectile(skill, true); break;
      case 'pull': this._castPull(skill, yaw); break;
      case 'repel': this._castRepel(skill); break;
      case 'beam': this._castBeam(skill); break;
      case 'stun': this._castStun(skill); break;
      case 'buff': this._castBuff(skill); break;
      case 'swap': this._castSwap(skill, yaw); break;
      case 'explosion': this._castExplosion(skill); break;
    }
  }

  // 스킬 데미지 = 기본 × 스킬위력 배율 (근접형은 근접 배율도)
  _skillDmg(skill) {
    const M = this.game.player.mods;
    let d = skill.dmg * M.skillPowerMult;
    if (skill.type === 'strike') d *= M.dmgMult * this.game.player.buffDmgMult();
    return Math.round(d);
  }

  _award(target, killed) {
    if (!killed) return;
    if (target.isBoss) this.game.onBossKilled(target);
    else this.game.onCurseKilled(target);
  }

  // ----- 전방 강타 (hits로 연타) -----
  _castStrike(skill, yaw) {
    this._strikeOnce(skill, yaw);
    for (let i = 1; i < (skill.hits || 1); i++) {
      this.pendingStrikes.push({ delay: i * (skill.interval || 0.12), skill: skill, yaw: yaw });
    }
  }

  _strikeOnce(skill, yaw) {
    const player = this.game.player;
    if (player.dead) return;
    player.attackAnim = 0.2;
    const dmg = this._skillDmg(skill);
    let hitAny = false;
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(t.position, player.position);
      if (to.length() > skill.range + t.spec.scale) continue;
      if (Math.abs(JJK.Utils.angleDiff(Math.atan2(to.x, to.z), yaw)) > (skill.arc || 1.5) / 2) continue;
      hitAny = true;
      const killed = t.takeDamage(dmg, to, skill.knock || 10);
      const at = t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0));
      this.game.hud.spawnDamageNumber(at, dmg, false);
      this.game.effects.burst(at, { count: 12, color: player.charDef.colors.aura, speed: 9, life: 0.5 });
      this._lifesteal(dmg);
      this._award(t, killed);
    }
    if (hitAny) { this.game.hitStop(0.05); this.game.cameraCtl.shake(0.35); }
  }

  _updatePendingStrikes(dt) {
    for (let i = this.pendingStrikes.length - 1; i >= 0; i--) {
      const p = this.pendingStrikes[i];
      p.delay -= dt;
      if (p.delay <= 0) { this._strikeOnce(p.skill, p.yaw); this.pendingStrikes.splice(i, 1); }
    }
  }

  // ----- 투사체 / 유도 식신 -----
  _castProjectile(skill, homing) {
    const player = this.game.player;
    const dir = new THREE.Vector3();
    this.game.camera.getWorldDirection(dir);
    const count = skill.count || 1;
    const dmg = this._skillDmg(skill);
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * (skill.spread || 0.15);
      const d = dir.clone().applyAxisAngle(up, spread);
      const size = skill.size || 0.3;
      const mesh = new THREE.Mesh(
        homing
          ? new THREE.BoxGeometry(size * 2.2, size * 1.2, size * 3) // 식신은 길쭉한 몸체
          : new THREE.SphereGeometry(size, 8, 8),
        new THREE.MeshBasicMaterial({ color: skill.color != null ? skill.color : 0x55ccff })
      );
      mesh.position.copy(player.position).add(new THREE.Vector3(0, 1.6, 0)).addScaledVector(d, 1.2);
      this.game.scene.add(mesh);
      this.projectiles.push({
        mesh: mesh, dir: d, speed: skill.speed || 40, dmg: dmg,
        life: skill.life || 2.5, pierce: !!skill.pierce, homing: homing,
        hitSet: skill.pierce ? [] : null,
      });
    }
    this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.6, 0)),
      { count: 6, color: skill.color != null ? skill.color : 0x55ccff, speed: 3, life: 0.3, gravity: 0 });
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      // 유도: 가장 가까운 살아있는 적을 향해 선회
      if (p.homing) {
        let best = null, bestD = 1e9;
        for (const t of this.game.hittableTargets()) {
          if (t.state === 'dead') continue;
          const d = t.position.distanceToSquared(p.mesh.position);
          if (d < bestD) { bestD = d; best = t; }
        }
        if (best) {
          const want = new THREE.Vector3().subVectors(
            best.position.clone().add(new THREE.Vector3(0, best.spec.scale, 0)), p.mesh.position).normalize();
          p.dir.lerp(want, Math.min(1, dt * 6)).normalize();
          p.mesh.lookAt(p.mesh.position.clone().add(p.dir));
        }
      }

      p.mesh.position.addScaledVector(p.dir, p.speed * dt);
      let gone = p.life <= 0;
      const ground = this.game.world.getHeight(p.mesh.position.x, p.mesh.position.z);
      if (p.mesh.position.y <= ground) gone = true;

      if (!gone) {
        for (const t of this.game.hittableTargets()) {
          if (t.state === 'dead') continue;
          if (p.hitSet && p.hitSet.indexOf(t) >= 0) continue;
          const center = t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0));
          if (p.mesh.position.distanceTo(center) < 1.4 + t.spec.scale * 0.6) {
            const killed = t.takeDamage(p.dmg, p.dir, 10);
            this.game.hud.spawnDamageNumber(center, p.dmg, false);
            this.game.effects.burst(center, { count: 10, color: p.mesh.material.color.getHex(), speed: 8, life: 0.4 });
            this.game.cameraCtl.shake(0.25);
            this._lifesteal(p.dmg);
            this._award(t, killed);
            if (p.pierce) { p.hitSet.push(t); } else { gone = true; break; }
          }
        }
      }

      if (gone) {
        this.game.effects.burst(p.mesh.position, { count: 10, color: p.mesh.material.color.getHex(), speed: 8, life: 0.4 });
        this.game.scene.remove(p.mesh);
        p.mesh.geometry.dispose(); p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  // ----- 아오: 전방 한 점으로 끌어당김 -----
  _castPull(skill, yaw) {
    const player = this.game.player;
    const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const point = player.position.clone().addScaledVector(fwd, skill.dist || 12);
    const dmg = this._skillDmg(skill);

    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const d = t.position.distanceTo(point);
      if (d > (skill.radius || 10)) continue;
      const toPoint = new THREE.Vector3().subVectors(point, t.position).setY(0).normalize();
      if (t.knockback) t.knockback.add(toPoint.multiplyScalar(skill.strength || 26));
      const killed = t.takeDamage(dmg, null, 0);
      this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)), dmg, false);
      this._award(t, killed);
    }
    // 수렴 이펙트
    this._spawnRing(point, skill.radius || 10, skill.color != null ? skill.color : 0x2255ff, 0.35, true);
    this.game.effects.burst(point.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 20, color: skill.color != null ? skill.color : 0x2255ff, speed: 10, life: 0.5 });
    this.game.cameraCtl.shake(0.3);
  }

  // ----- 아카/드러밍: 주변 밀쳐내기 -----
  _castRepel(skill) {
    const player = this.game.player;
    const dmg = this._skillDmg(skill);
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(t.position, player.position);
      if (to.length() > (skill.radius || 10) + t.spec.scale) continue;
      const killed = t.takeDamage(dmg, to, skill.knock || 25);
      this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)), dmg, false);
      this._lifesteal(dmg);
      this._award(t, killed);
    }
    this._spawnRing(player.position, skill.radius || 10, skill.color != null ? skill.color : 0xff3a3a, 0.4, false);
    this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
      { count: 26, color: skill.color != null ? skill.color : 0xff3a3a, speed: 14, life: 0.6 });
    this.game.hitStop(0.06);
    this.game.cameraCtl.shake(0.6);
  }

  // ----- 무라사키: 관통 광선 -----
  _castBeam(skill) {
    const player = this.game.player;
    const dir = new THREE.Vector3();
    this.game.camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    const origin = player.position.clone().add(new THREE.Vector3(0, 1.5, 0));
    const range = skill.range || 40;
    const halfW = (skill.width || 4) / 2;
    const dmg = this._skillDmg(skill);

    // 광선 시각화 (길쭉한 박스, 잠깐 남았다 사라짐)
    const beamMesh = new THREE.Mesh(
      new THREE.BoxGeometry(skill.width || 4, skill.width || 4, range),
      new THREE.MeshBasicMaterial({ color: skill.color != null ? skill.color : 0xc060ff, transparent: true, opacity: 0.7 })
    );
    beamMesh.position.copy(origin).addScaledVector(dir, range / 2);
    beamMesh.lookAt(origin.clone().addScaledVector(dir, range + 1));
    this.game.scene.add(beamMesh);
    this.transients.push({ mesh: beamMesh, life: 0.3, maxLife: 0.3 });

    // 선분과의 거리로 판정
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(t.position, player.position); to.y = 0;
      const along = to.dot(dir);
      if (along < 0 || along > range) continue;
      const perp = to.clone().addScaledVector(dir, -along).length();
      if (perp > halfW + t.spec.scale) continue;
      const killed = t.takeDamage(dmg, dir, 20);
      this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)), dmg, false);
      this.game.effects.burst(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)),
        { count: 20, color: skill.color != null ? skill.color : 0xc060ff, speed: 12, life: 0.6 });
      this._lifesteal(dmg);
      this._award(t, killed);
    }
    this.game.hitStop(0.1);
    this.game.cameraCtl.shake(0.9);
  }

  // ----- 멈춰라: 범위 정지 -----
  _castStun(skill) {
    const player = this.game.player;
    const dmg = this._skillDmg(skill);
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      if (t.position.distanceTo(player.position) > (skill.radius || 12) + t.spec.scale) continue;
      t.stunTimer = Math.max(t.stunTimer || 0, skill.duration || 2.5);
      if (dmg > 0) {
        const killed = t.takeDamage(dmg, null, 0);
        this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)), dmg, false);
        this._award(t, killed);
      }
    }
    this._spawnRing(player.position, skill.radius || 12, 0xbfa0ff, 0.4, false);
    this.game.cameraCtl.shake(0.3);
  }

  // ----- 자기 강화 -----
  _castBuff(skill) {
    const player = this.game.player;
    player.setBuff({
      duration: skill.duration || 8,
      dmgMult: 1 + (skill.dmgMult || 0),
      bfAdd: skill.bfAdd || 0,
      speedMult: 1 + (skill.speedMult || 0),
    });
    this.game.hud.showNotice(skill.name + ' 발동!');
    this.game.effects.burst(player.position.clone().add(new THREE.Vector3(0, 1.2, 0)),
      { count: 24, color: player.charDef.colors.aura, speed: 8, life: 0.8, gravity: -2 });
  }

  // ----- 부기우기: 위치 교환 -----
  _castSwap(skill, yaw) {
    const player = this.game.player;
    let best = null, bestD = (skill.range || 16);
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead' || t.isBoss) continue; // 보스와는 교환 불가
      const to = new THREE.Vector3().subVectors(t.position, player.position);
      const d = to.length();
      if (d > bestD) continue;
      if (Math.abs(JJK.Utils.angleDiff(Math.atan2(to.x, to.z), yaw)) > 1.2) continue;
      best = t; bestD = d;
    }
    if (!best) { this.game.hud.showNotice('교환할 상대가 없다…'); this.cooldowns[1] = 0.5; return; }

    const pPos = player.position.clone();
    const tPos = best.position.clone();
    const fx = (pos, color) => this.game.effects.burst(pos.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 16, color: color, speed: 8, life: 0.5 });
    fx(pPos, 0xffca3a); fx(tPos, 0xffca3a);

    player.position.set(tPos.x, this.game.world.getHeight(tPos.x, tPos.z), tPos.z);
    best.position.set(pPos.x, this.game.world.getHeight(pPos.x, pPos.z), pPos.z);
    best.stunTimer = Math.max(best.stunTimer || 0, skill.stunSec || 1.0);

    const dmg = this._skillDmg(skill);
    const killed = best.takeDamage(dmg, null, 0);
    this.game.hud.spawnDamageNumber(best.position.clone().add(new THREE.Vector3(0, best.spec.scale, 0)), dmg, false);
    this._award(best, killed);
    this.game.cameraCtl.shake(0.4);
  }

  // ----- 조준 지점 폭발 -----
  _castExplosion(skill) {
    const player = this.game.player;
    const dir = new THREE.Vector3();
    this.game.camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    // 조준 방향으로 range만큼 (가장 가까운 적이 범위 내에 있으면 그 위치로)
    let point = player.position.clone().addScaledVector(dir, skill.range || 25);
    let best = null, bestD = 1e9;
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(t.position, player.position); to.y = 0;
      const along = to.dot(dir);
      if (along < 0 || along > (skill.range || 25)) continue;
      const perp = to.clone().addScaledVector(dir, -along).length();
      if (perp < 4 && along < bestD) { bestD = along; best = t; }
    }
    if (best) point = best.position.clone();

    const dmg = this._skillDmg(skill);
    const radius = skill.radius || 7;
    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(t.position, point);
      if (to.length() > radius + t.spec.scale) continue;
      const killed = t.takeDamage(dmg, to, 16);
      this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale, 0)), dmg, false);
      this._lifesteal(dmg);
      this._award(t, killed);
    }
    this._spawnRing(point, radius, skill.color != null ? skill.color : 0xff8a4a, 0.45, false);
    this.game.effects.burst(point.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 30, color: skill.color != null ? skill.color : 0xff8a4a, speed: 14, life: 0.7 });
    this.game.hitStop(0.07);
    this.game.cameraCtl.shake(0.7);
  }

  // 바닥 링 이펙트 (수렴/확산)
  _spawnRing(center, radius, color, life, converge) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.9, radius, 32),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(center.x, this.game.world.getHeight(center.x, center.z) + 0.15, center.z);
    this.game.scene.add(ring);
    this.transients.push({ mesh: ring, life: life, maxLife: life, converge: converge });
  }

  _updateTransients(dt) {
    for (let i = this.transients.length - 1; i >= 0; i--) {
      const t = this.transients[i];
      t.life -= dt;
      const f = Math.max(0.01, t.life / t.maxLife);
      t.mesh.material.opacity = f * 0.7;
      t.mesh.scale.setScalar(t.converge ? f : (2 - f));
      if (t.life <= 0) {
        this.game.scene.remove(t.mesh);
        t.mesh.geometry.dispose(); t.mesh.material.dispose();
        this.transients.splice(i, 1);
      }
    }
  }

  _lifesteal(damage) {
    const M = this.game.player.mods;
    if (M.lifesteal <= 0) return;
    const pl = this.game.player;
    if (pl.hp < pl.maxHp) pl.hp = Math.min(pl.maxHp, pl.hp + damage * M.lifesteal);
  }

  // ============================================================
  //  영역전개 — 캐릭터 전용 (색/범위/위력/특수효과가 다르다)
  // ============================================================
  _openDomain(def) {
    const T = JJK.CONFIG.TECHNIQUES.DOMAIN;
    this.game.player.ce -= T.COST;
    this.domainActive = true;
    this.domainDef = def;

    const geo = new THREE.SphereGeometry(def.radius, 24, 16);
    const mat = new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.5, side: THREE.BackSide });
    this.domainMesh = new THREE.Mesh(geo, mat);
    this.game.scene.add(this.domainMesh);
    this._fogTint.setHex(def.color);

    this.game.hud.showNotice('영역전개 — ' + def.name);
    this.game.cameraCtl.shake(0.8);
    this.game.effects.burst(this.game.player.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 36, color: def.color, speed: 14, life: 0.9 });
  }

  _closeDomain() {
    this.domainActive = false;
    this.domainDef = null;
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
    const def = this.domainDef;

    player.ce -= T.DRAIN * dt;
    if (player.ce <= 1 || player.dead) {
      player.ce = Math.max(0, player.ce);
      this._closeDomain();
      return;
    }

    this.domainMesh.position.copy(player.position);
    this.domainMesh.rotation.y += dt * 0.15;

    for (const t of this.game.hittableTargets()) {
      if (t.state === 'dead') continue;
      if (t.position.distanceTo(player.position) < def.radius) {
        if ('slowFactor' in t) t.slowFactor = def.slow;
        if (def.stun) t.stunTimer = Math.max(t.stunTimer || 0, 0.6); // 무량공처: 완전 정지
      }
    }

    this.domainTickTimer -= dt;
    if (this.domainTickTimer <= 0) {
      this.domainTickTimer = 0.5;
      const tick = Math.round(def.dps * 0.5 * player.mods.skillPowerMult);
      for (const t of this.game.hittableTargets()) {
        if (t.state === 'dead') continue;
        if (t.position.distanceTo(player.position) < def.radius) {
          const killed = t.takeDamage(tick, null, 0);
          this.game.hud.spawnDamageNumber(t.position.clone().add(new THREE.Vector3(0, t.spec.scale * 1.5, 0)), tick, false);
          this._lifesteal(tick);
          this._award(t, killed);
        }
      }
    }

    this.game.scene.fog.color.lerp(this._fogTint, 0.7);
    if (this.game.scene.background) this.game.scene.background.lerp(this._fogTint, 0.5);
  }
};
