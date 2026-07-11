// ============================================================
//  game.js — 게임 본체: 초기화, 메인 루프, 시스템 연결
//  모든 시스템은 여기서 만들어지고 매 프레임 순서대로 갱신된다.
//  갱신 순서: 환경 → 월드 → 플레이어 → 전투 → 술식 → 저주 → 이펙트 → 카메라 → HUD
// ============================================================
JJK.Game = class {
  constructor() {
    const canvas = document.getElementById('game-canvas');

    // ----- 렌더러 / 씬 / 카메라 -----
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 500);

    // ----- 시스템 -----
    this.input = new JJK.Input(canvas);
    this.environment = new JJK.Environment(this.scene);
    this.world = new JJK.World(this.scene);
    this.effects = new JJK.Effects(this.scene);
    this.player = new JJK.Player(this.scene, this.world);
    this.cameraCtl = new JJK.ThirdPersonCamera(this.camera, this.world);
    this.curses = new JJK.CurseManager(this.scene, this.world);
    this.combat = new JJK.Combat(this);
    this.techniques = new JJK.Techniques(this);
    this.hud = new JJK.HUD();

    // ----- 상태 -----
    this.hitStopTimer = 0;   // 타격 시 잠깐 시간이 멈추는 연출
    this.deathHandled = false;
    this.clock = new THREE.Clock();

    // ----- 오버레이 / 포인터 락 -----
    this.overlay = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlaySub = document.getElementById('overlay-sub');

    this.overlay.addEventListener('click', () => {
      if (this.player.dead) {
        this.player.respawn();
        this.deathHandled = false;
      }
      this.input.requestLock();
    });
    this.input.onLockChange = (locked) => {
      if (locked) {
        this.overlay.classList.add('hidden');
        this.clock.getDelta(); // 일시정지 동안 쌓인 시간 버리기
      } else {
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

    // 시작 전에도 월드가 보이도록 첫 로드
    this.world.update(this.player.position);

    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _showOverlay(title, sub) {
    this.overlayTitle.textContent = title;
    this.overlaySub.textContent = sub;
    this.overlay.classList.remove('hidden');
  }

  // ----- 타격감: 잠깐의 히트스톱 -----
  hitStop(duration) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  // ----- 저주 제령 시 보상 -----
  onCurseKilled(curse) {
    this.player.kills += 1;
    this.player.ce = Math.min(this.player.maxCe, this.player.ce + curse.spec.ce);
    this.effects.burst(curse.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 20, color: 0xffffff, speed: 9, life: 0.6 });
    this.effects.burst(curse.position.clone().add(new THREE.Vector3(0, 1, 0)),
      { count: 12, color: curse.spec.color, speed: 6, life: 0.8 });
  }

  // ----- 메인 루프 -----
  _loop() {
    requestAnimationFrame(this._loop);

    let dt = Math.min(this.clock.getDelta(), 0.05);

    // 히트스톱: 시간이 거의 멈춘다
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      dt *= 0.05;
    }

    const paused = !this.input.pointerLocked;

    if (!paused) {
      // 카메라 회전 입력
      this.cameraCtl.applyMouse(this.input.mouseDX, this.input.mouseDY);

      // 시스템 갱신 (순서 중요: 술식의 안개 물들이기가 환경 다음이어야 함)
      this.environment.update(dt, this.player.position);
      this.world.update(this.player.position);
      this.player.update(dt, this.input, this.cameraCtl.yaw, this.effects);
      this.combat.update(dt, this.input, this.cameraCtl.yaw);
      this.techniques.update(dt, this.input);
      this.curses.update(dt, this.player, {
        isNight: this.environment.isNight(),
        onPlayerHit: (damage) => {
          this.hud.flashDamage();
          this.cameraCtl.shake(0.5);
        },
      });
      this.effects.update(dt);
      this.cameraCtl.update(dt, this.player.position);
      this.hud.update(dt, this);

      // 사망 처리 — 영역전개도 함께 붕괴시킨다 (안 하면 부활 후에도 켜진 채 남음)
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
