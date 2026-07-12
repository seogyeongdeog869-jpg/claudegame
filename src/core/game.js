// ============================================================
//  game.js — 게임 본체: 초기화, 메인 루프, 시스템 연결
//  갱신 순서: 환경→월드→마을→플레이어→전투→술식→저주→보스→이펙트→카메라→HUD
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
        if (this.menu.isOpen()) return; // 메뉴 중엔 일시정지 오버레이를 띄우지 않음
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

    // 장착 캐릭터의 능력치 반영(모델은 이미 생성됨) + 첫 월드 로드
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

  // 장착 정보(캐릭터/스킬)를 플레이어와 HUD에 반영
  applyLoadout(rebuildModel) {
    const char = JJK.getCharacter(this.progress.equippedChar);
    if (rebuildModel) this.player.applyCharacter(char);
    this.player.applyMods(this.progress.mods);
    const nameEl = document.getElementById('player-name');
    if (nameEl) nameEl.textContent = char.name + ' · ' + char.title;
  }

  hitStop(duration) { this.hitStopTimer = Math.max(this.hitStopTimer, duration); }

  // 저주 제령 보상 (주력 결정 + 주력 회복 + 연출)
  onCurseKilled(curse) {
    this.player.kills += 1;
    this.player.ce = Math.min(this.player.maxCe, this.player.ce + curse.spec.ce);
    const reward = [6, 14, 30][curse.gradeIndex] || 6;
    this.progress.addCrystals(reward);
    const at = curse.position.clone().add(new THREE.Vector3(0, 1, 0));
    this.effects.burst(at, { count: 20, color: 0xffffff, speed: 9, life: 0.6 });
    this.effects.burst(at, { count: 12, color: curse.spec.color, speed: 6, life: 0.8 });
  }

  // 보스 격파 보상
  onBossKilled(boss) {
    this.player.kills += 1;
    this.progress.addCrystals(boss.def.reward);
    this.progress.markBossDefeated(boss.def.id);
    this.bosses.markDefeated(boss.def.id);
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
      this.effects.update(dt);
      this.cameraCtl.update(dt, this.player.position);

      // NPC 상호작용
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
