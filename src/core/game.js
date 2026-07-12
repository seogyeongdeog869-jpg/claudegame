// ============================================================
//  game.js — 게임 본체: 초기화, 메인 루프, 시스템 연결
//  갱신 순서: 환경→월드→마을→플레이어→전투→스킬→저주→보스→드랍→이펙트→카메라→HUD
// ============================================================
JJK.Game = class {
  constructor() {
    const canvas = document.getElementById('game-canvas');

    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);

    // ----- 시스템 -----
    this.input = new JJK.Input(canvas);
    this.progress = new JJK.Progress();
    this.gacha = new JJK.Gacha(this.progress);
    this.environment = new JJK.Environment(this.scene);
    this.world = new JJK.World(this.scene);
    this.effects = new JJK.Effects(this.scene);
    this.player = new JJK.Player(this.scene, this.world, JJK.getCharacter(this.progress.equippedChar));
    this.cameraCtl = new JJK.ThirdPersonCamera(this.camera, this.world);
    this.curses = new JJK.CurseManager(this.scene, this.world);
    this.village = new JJK.Village(this.scene, this.world);
    this.hud = new JJK.HUD();
    this.bosses = new JJK.BossManager(this.scene, this.world, this);
    this.loot = new JJK.LootManager(this.scene, this.world, this);
    this.combat = new JJK.Combat(this);
    this.techniques = new JJK.Techniques(this);
    this.menu = new JJK.Menu(this);

    // ----- 상태 -----
    this.hitStopTimer = 0;
    this.deathHandled = false;
    this._nearNpc = null;
    this.clock = new THREE.Clock();

    // ----- 오버레이 / 포인터 락 -----
    this.overlay = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlaySub = document.getElementById('overlay-sub');

    this.overlay.addEventListener('click', () => {
      if (this.player.dead) { this.player.respawn(); this.deathHandled = false; }
      this.input.requestLock();
    });
    this.input.onLockChange = (locked) => {
      if (locked) {
        this.overlay.classList.add('hidden');
        this.clock.getDelta();
      } else {
        if (this.menu.isOpen()) return;
        this._showOverlay(
          this.player.dead ? '패배 …' : '일시정지',
          this.player.dead ? '저주에 잠식당했다. 클릭하여 부활' : '클릭하여 계속'
        );
      }
    };

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.applyLoadout(false);
    this.world.update(this.player.position);

    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _showOverlay(title, sub) {
    this.overlayTitle.textContent = title;
    this.overlaySub.textContent = sub;
    this.overlay.classList.remove('hidden');
  }

  // 공격 대상 목록 (저주 + 활성 보스)
  hittableTargets() {
    const list = this.curses.curses;
    const b = this.bosses.activeBoss;
    if (b && b.state === 'active') return list.concat(b);
    return list;
  }

  // 장착 캐릭터/장비를 플레이어·HUD에 반영
  applyLoadout(rebuildModel) {
    const char = JJK.getCharacter(this.progress.equippedChar);
    if (rebuildModel) {
      this.player.applyCharacter(char);
      this.techniques.onCharacterChange();
    }
    this.player.applyMods(this.progress.mods);
    const nameEl = document.getElementById('player-name');
    if (nameEl) nameEl.textContent = char.name + ' · ' + char.title;
    this.hud.buildSkillBar(this);
  }

  hitStop(duration) { this.hitStopTimer = Math.max(this.hitStopTimer, duration); }

  // ----- 숙련도 획득 (+레벨업 알림) -----
  _gainMastery(xp) {
    const res = this.progress.addMastery(this.progress.equippedChar, xp);
    if (res) {
      const msg = res.unlockName
        ? '숙련도 Lv.' + res.level + ' — ' + res.unlockName + ' 해금!'
        : '숙련도 Lv.' + res.level + ' 달성!';
      this.hud.showNotice(msg);
      this.effects.burst(this.player.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
        { count: 24, color: 0xffe08a, speed: 8, life: 0.8, gravity: -3 });
      this.hud.buildSkillBar(this);
    }
  }

  // ----- 저주 제령 보상: 결정 + 숙련도 + 장비 드랍 -----
  onCurseKilled(curse) {
    this.player.kills += 1;
    this.player.ce = Math.min(this.player.maxCe, this.player.ce + curse.spec.ce);
    this.progress.addCrystals([6, 14, 30][curse.gradeIndex] || 6);
    this._gainMastery(curse.gradeIndex + 1);

    // 장비 드랍: 등급이 높을수록 잘 나온다
    const dropChance = [0.06, 0.13, 0.22][curse.gradeIndex] || 0.06;
    if (Math.random() < dropChance) {
      const r = Math.random();
      const rarity = r < 0.05 ? 5 : (r < 0.3 ? 4 : 3);
      this.loot.spawnDrop(curse.position, rarity);
    }

    const at = curse.position.clone().add(new THREE.Vector3(0, 1, 0));
    this.effects.burst(at, { count: 20, color: 0xffffff, speed: 9, life: 0.6 });
    this.effects.burst(at, { count: 12, color: curse.spec.color, speed: 6, life: 0.8 });
  }

  // ----- 보스 격파: 대량 보상 + 확정 드랍 + 반전술식 해금 -----
  onBossKilled(boss) {
    this.player.kills += 1;
    this.progress.addCrystals(boss.def.reward);
    this.progress.markBossDefeated(boss.def.id);
    this.bosses.markDefeated(boss.def.id);
    this._gainMastery(25);

    // 확정 장비 드랍 (왕은 특급 확정)
    const rarity = boss.def.id === 'onigami' ? 5 : (Math.random() < 0.4 ? 5 : 4);
    this.loot.spawnDrop(boss.position, rarity);

    // 첫 보스 격파 → 반전술식 비전서
    if (!this.progress.reverseUnlocked) {
      this.progress.unlockReverse();
      this.hud.buildSkillBar(this); // R 슬롯 잠금 해제 반영
      setTimeout(() => this.hud.showNotice('비전서 습득 — 반전술식 해금! (R 홀드로 회복)'), 2000);
    }

    this.hud.showNotice(boss.name + ' 격파! · 주력 결정 +' + boss.def.reward);
    const at = boss.position.clone().add(new THREE.Vector3(0, boss.def.scale, 0));
    this.effects.burst(at, { count: 60, color: 0xffffff, speed: 16, life: 1.0 });
    this.effects.burst(at, { count: 40, color: boss.def.accent, speed: 12, life: 1.2 });
    this.cameraCtl.shake(1.2);
    this.hitStop(0.2);
  }

  _loop() {
    requestAnimationFrame(this._loop);
    let dt = Math.min(this.clock.getDelta(), 0.05);

    if (this.hitStopTimer > 0) { this.hitStopTimer -= dt; dt *= 0.05; }

    const paused = !this.input.pointerLocked;

    if (!paused) {
      this.cameraCtl.applyMouse(this.input.mouseDX, this.input.mouseDY);

      this.environment.update(dt, this.player.position);
      this.world.update(this.player.position);
      this.village.update(dt);
      this.player.update(dt, this.input, this.cameraCtl.yaw, this.effects);
      this.combat.update(dt, this.input, this.cameraCtl.yaw);
      this.techniques.update(dt, this.input);
      this.curses.update(dt, this.player, {
        isNight: this.environment.isNight(),
        onPlayerHit: () => { this.hud.flashDamage(); this.cameraCtl.shake(0.5); },
      });
      this.bosses.update(dt, this.player);
      this.loot.update(dt, this.player);
      this.effects.update(dt);
      this.cameraCtl.update(dt, this.player.position);

      this._nearNpc = this.village.nearest(this.player.position, 4.5);
      if (this._nearNpc && this.input.wasPressed('KeyF')) {
        this.menu.openDialogue(this._nearNpc);
      }

      this.hud.update(dt, this);

      if (this.player.dead && !this.deathHandled) {
        this.deathHandled = true;
        this.techniques._closeDomain();
        document.exitPointerLock();
      }
    }

    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
  }
};

// ----- 부팅 -----
window.addEventListener('load', () => {
  window.game = new JJK.Game();
});
