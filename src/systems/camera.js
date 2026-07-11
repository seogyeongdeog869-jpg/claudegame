// ============================================================
//  camera.js — 3인칭 추적 카메라
//  마우스로 궤도 회전, 지형 아래로 파고들지 않게 보정.
//  shake()로 타격감용 화면 흔들림을 줄 수 있다.
// ============================================================
JJK.ThirdPersonCamera = class {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;
    this.yaw = Math.PI;        // 수평 회전각 (플레이어 이동 기준으로도 쓰임)
    this.pitch = 0.35;         // 수직 회전각
    this.distance = 7;         // 플레이어와의 거리
    this.sensitivity = 0.0024;
    this.shakeAmp = 0;
    this._pos = new THREE.Vector3();
  }

  applyMouse(dx, dy) {
    this.yaw -= dx * this.sensitivity;
    this.pitch = JJK.Utils.clamp(this.pitch + dy * this.sensitivity, -0.4, 1.25);
  }

  shake(amount) { this.shakeAmp = Math.max(this.shakeAmp, amount); }

  update(dt, targetPos) {
    // 바라볼 지점 (플레이어 가슴 높이)
    const look = new THREE.Vector3(targetPos.x, targetPos.y + 1.7, targetPos.z);

    // 궤도 위치 계산
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this._pos.set(
      look.x - Math.sin(this.yaw) * cp * this.distance,
      look.y + sp * this.distance,
      look.z - Math.cos(this.yaw) * cp * this.distance
    );

    // 지형 밑으로 들어가지 않게
    const ground = this.world.getHeight(this._pos.x, this._pos.z);
    if (this._pos.y < ground + 0.6) this._pos.y = ground + 0.6;

    // 흔들림 감쇠
    if (this.shakeAmp > 0.001) {
      this._pos.x += (Math.random() - 0.5) * this.shakeAmp;
      this._pos.y += (Math.random() - 0.5) * this.shakeAmp;
      this._pos.z += (Math.random() - 0.5) * this.shakeAmp;
      this.shakeAmp *= Math.pow(0.001, dt); // 빠른 감쇠
      if (this.shakeAmp < 0.001) this.shakeAmp = 0;
    }

    // 부드럽게 따라가기
    this.camera.position.lerp(this._pos, 1 - Math.pow(0.0001, dt));
    this.camera.lookAt(look);
  }
};
