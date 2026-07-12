// ============================================================
//  combat.js — 근접 전투 (3연타 콤보 + 흑섬)
//  좌클릭: 카메라 방향 부채꼴 타격. 저주와 보스 모두 대상.
//  장착 캐릭터/스킬의 mods(데미지 배율·흑섬 확률·흡혈)가 반영된다.
// ============================================================
JJK.Combat = class {
  constructor(game) {
    this.game = game;
    this.comboStep = 0;
    this.comboTimer = 0;
    this.swingCooldown = 0;
  }

  update(dt, input, cameraYaw) {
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
    const M = player.mods;
    const step = this.comboStep;

    this.swingCooldown = 0.32;
    this.comboTimer = C.COMBO_WINDOW;
    this.comboStep = (this.comboStep + 1) % C.MELEE_DAMAGE.length;

    player.attackAnim = 0.25;
    player.group.rotation.y = cameraYaw;

    const origin = player.position;
    let hitAny = false;
    const bfChance = C.BLACK_FLASH_CHANCE + M.blackFlashAdd + player.buffBfAdd();

    for (const target of this.game.hittableTargets()) {
      if (target.state === 'dead') continue;
      const to = new THREE.Vector3().subVectors(target.position, origin);
      const dist = to.length();
      if (dist > C.MELEE_RANGE + target.spec.scale) continue;
      const ang = Math.atan2(to.x, to.z);
      if (Math.abs(JJK.Utils.angleDiff(ang, cameraYaw)) > C.MELEE_ARC / 2) continue;

      hitAny = true;

      const isBlackFlash = Math.random() < bfChance;
      let damage = C.MELEE_DAMAGE[step] * M.dmgMult * player.buffDmgMult();
      if (isBlackFlash) damage *= C.BLACK_FLASH_MULT;
      damage = Math.round(damage);

      const killed = target.takeDamage(damage, to, step === 2 ? 14 : 7);
      const hitPos = target.position.clone().add(new THREE.Vector3(0, target.spec.scale, 0));
      this.game.hud.spawnDamageNumber(hitPos, damage, isBlackFlash);
      this._lifesteal(damage, M);

      if (isBlackFlash) {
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

      if (killed) {
        if (target.isBoss) this.game.onBossKilled(target);
        else this.game.onCurseKilled(target);
      }
    }

    if (!hitAny) this.game.cameraCtl.shake(0.05);
  }

  _lifesteal(damage, M) {
    if (M.lifesteal <= 0) return;
    const p = this.game.player;
    if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + damage * M.lifesteal);
  }
};
