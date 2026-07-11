// ============================================================
//  input.js — 키보드/마우스 입력 관리
//  - keys: 현재 눌려있는 키 (KeyW, Space, ShiftLeft ...)
//  - justPressed / justClicked: 이번 프레임에 처음 눌린 것 (매 프레임 초기화)
//  - mouseDX/DY: 포인터 락 상태의 마우스 이동량
// ============================================================
JJK.Input = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.justPressed = {};
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.justClicked = false;   // 좌클릭 (이번 프레임)
    this.pointerLocked = false;

    window.addEventListener('keydown', (e) => {
      if (!this.keys[e.code]) this.justPressed[e.code] = true;
      this.keys[e.code] = true;
      // 게임 조작키의 브라우저 기본 동작 방지 (스페이스 스크롤 등)
      if (['Space', 'ShiftLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    });
    document.addEventListener('mousedown', (e) => {
      if (this.pointerLocked && e.button === 0) this.justClicked = true;
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = (document.pointerLockElement === this.canvas);
      if (!this.pointerLocked) this.keys = {}; // 락 해제 시 키 상태 초기화
      if (this.onLockChange) this.onLockChange(this.pointerLocked);
    });
  }

  requestLock() {
    this.canvas.requestPointerLock();
  }

  // 이동 입력을 -1~1 벡터로 반환
  moveAxis() {
    let x = 0, z = 0;
    if (this.keys['KeyW']) z += 1;
    if (this.keys['KeyS']) z -= 1;
    if (this.keys['KeyA']) x -= 1;
    if (this.keys['KeyD']) x += 1;
    const len = Math.hypot(x, z);
    if (len > 0) { x /= len; z /= len; }
    return { x: x, z: z };
  }

  wasPressed(code) { return !!this.justPressed[code]; }

  // 매 프레임 끝에 호출 — 1회성 입력 초기화
  endFrame() {
    this.justPressed = {};
    this.justClicked = false;
    this.mouseDX = 0;
    this.mouseDY = 0;
  }
};
