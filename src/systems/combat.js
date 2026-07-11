// ============================================================
//  combat.js — 근접 전투 (3연타 콤보 + 흑섬)
//  좌클릭: 카메라가 보는 방향으로 주먹 콤보.
//  낮은 확률로 '흑섬' 발동 — 데미지 2.5배 + 히트스톱 연출.
// ============================================================
JJK.Combat = class {
  constructor(game) {
    this.game = game;
    this.comboStep = 0;
    this.comboTimer = 0;    // 콤보 유지 시간
    this.swingCooldown = 0;
  }

  update(dt, input, cameraYaw) {
    const C = JJK.CONFIG.COMBAT;
    if (this.swingCooldown > 0) this.swingCooldown -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboStep = 0;
    }

    if (input.justClicked && this.swingCooldown <= 0 && !this.game.player.dead) {
      this._melee(cameraYaw);
    }
  }

  _melee(cameraYaw) {
    const C = JJK.CONFIG.COMBAT;
    const player = this.game.player;
    const step = this.comboStep;

    this.swingCooldown = 0.32;
    this.comboTimer = C.COMBO_WINDOW;
    this.comboStep = (this.comboStep + 1) % C.MELEE_DAMAGE.length;

    // 공격 모션 + 카메라 방향으로 몸 돌리기
    player.attackAnim = 0.25;
    player.group.rotation.y = cameraYaw;

    // 전방 부채꼴 히트 판정
    const origin = player.position;
    let hitAny = false;
    for (const curse of this.game.curses.curses) {
      if (curse.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(curse.position, origin);
      const dist = to.length();
      if (dist > C.MELEE_RANGE + curse.spec.scale) continue;
      const ang = Math.atan2(to.x, to.z);
      if (Math.abs(JJK.Utils.angleDiff(ang, cameraYaw)) > C.MELEE_ARC / 2) continue;

      hitAny = true;

      // ----- 흑섬 판정 -----
      const isBlackFlash = Math.random() < C.BLACK_FLASH_CHANCE;
      let damage = C.MELEE_DAMAGE[step];
      if (isBlackFlash) damage = Math.round(damage * C.BLACK_FLASH_MULT);

      const killed = curse.takeDamage(damage, to, step === 2 ? 14 : 7);
      const hitPos = curse.position.clone().add(new THREE.Vector3(0, curse.spec.scale, 0));
      this.game.hud.spawnDamageNumber(hitPos, damage, isBlackFlash);

      if (isBlackFlash) {
        // 흑섬: 검붉은 스파크 + 히트스톱 + 강한 흔들림
        this.game.effects.burst(hitPos, { count: 26, color: 0xff2244, speed: 14, life: 0.7 });
        this.game.effects.burst(hitPos, { count: 14, color: 0x220011, speed: 9, life: 0.6 });
        this.game.hud.showNotice('흑섬 — 黑閃');
        this.game.hitStop(0.12);
        this.game.cameraCtl.shake(0.8);
      } else {
        this.game.effects.burst(hitPos, { count: 10, color: 0xffcc44, speed: 8, life: 0.45 });
        this.game.hitStop(step === 2 ? 0.06 : 0.03);
        this.game.cameraCtl.shake(step === 2 ? 0.4 : 0.2);
      }

      if (killed) this.game.onCurseKilled(curse);
    }

    if (!hitAny) this.game.cameraCtl.shake(0.05); // 헛스윙 미세 반동
  }
};
