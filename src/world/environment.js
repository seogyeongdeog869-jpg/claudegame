// ============================================================
//  environment.js — 하늘 / 조명 / 안개 / 낮밤 주기
//  DAY_LENGTH(초)마다 하루가 돌아간다. 밤에는 저주가 잘 어울린다.
// ============================================================
JJK.Environment = class {
  constructor(scene) {
    this.scene = scene;
    this.time = 0.3; // 0~1 (0.25 = 아침, 0.5 = 정오 근처)

    // 반구광 (전체 밝기 담당)
    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x3a4a2a, 0.9);
    scene.add(this.hemi);

    // 태양 (방향광)
    this.sun = new THREE.DirectionalLight(0xffffff, 0.9);
    this.sun.position.set(40, 60, 20);
    scene.add(this.sun);

    // 안개 — 오픈월드 청크 로딩 경계를 자연스럽게 가려준다
    const viewDist = JJK.CONFIG.CHUNK_SIZE * JJK.CONFIG.VIEW_RADIUS;
    scene.fog = new THREE.Fog(0x9db8d8, viewDist * 0.45, viewDist * 0.95);

    // 시간대별 팔레트: [하늘색, 안개색, 태양색, 태양세기, 반구세기]
    this.palettes = [
      { t: 0.00, sky: 0x0a0a1e, fog: 0x0d0d22, sun: 0x223366, sunI: 0.15, hemiI: 0.25 }, // 자정
      { t: 0.25, sky: 0xff9a5a, fog: 0xd8926a, sun: 0xffcc88, sunI: 0.7,  hemiI: 0.6  }, // 아침놀
      { t: 0.40, sky: 0x87b7e8, fog: 0x9db8d8, sun: 0xffffff, sunI: 1.0,  hemiI: 0.95 }, // 낮
      { t: 0.60, sky: 0x87b7e8, fog: 0x9db8d8, sun: 0xffffff, sunI: 1.0,  hemiI: 0.95 }, // 낮
      { t: 0.75, sky: 0xd86a4a, fog: 0xb06a5a, sun: 0xff8855, sunI: 0.6,  hemiI: 0.55 }, // 저녁놀
      { t: 0.90, sky: 0x0a0a1e, fog: 0x0d0d22, sun: 0x223366, sunI: 0.15, hemiI: 0.25 }, // 밤
      { t: 1.00, sky: 0x0a0a1e, fog: 0x0d0d22, sun: 0x223366, sunI: 0.15, hemiI: 0.25 },
    ];

    this._skyColor = new THREE.Color();
    this._fogColor = new THREE.Color();
    this._sunColor = new THREE.Color();
    this.apply();
  }

  update(dt, playerPos) {
    this.time = (this.time + dt / JJK.CONFIG.DAY_LENGTH) % 1;

    // 태양은 플레이어를 따라다니며 각도만 바뀐다 (방향광이라 위치는 방향만 의미)
    const ang = (this.time - 0.25) * Math.PI * 2; // 아침에 떠서 저녁에 진다
    this.sun.position.set(
      playerPos.x + Math.cos(ang) * 60,
      Math.sin(ang) * 80,
      playerPos.z + 30
    );
    this.sun.target.position.copy(playerPos);
    this.sun.target.updateMatrixWorld();

    this.apply();
  }

  // 현재 시간에 맞는 팔레트 보간 적용
  apply() {
    const P = this.palettes;
    let a = P[0], b = P[P.length - 1];
    for (let i = 0; i < P.length - 1; i++) {
      if (this.time >= P[i].t && this.time <= P[i + 1].t) { a = P[i]; b = P[i + 1]; break; }
    }
    const span = (b.t - a.t) || 1;
    const f = (this.time - a.t) / span;

    this._skyColor.setHex(a.sky).lerp(new THREE.Color(b.sky), f);
    this._fogColor.setHex(a.fog).lerp(new THREE.Color(b.fog), f);
    this._sunColor.setHex(a.sun).lerp(new THREE.Color(b.sun), f);

    this.scene.background = this._skyColor;
    this.scene.fog.color.copy(this._fogColor);
    this.sun.color.copy(this._sunColor);
    this.sun.intensity = JJK.Utils.lerp(a.sunI, b.sunI, f);
    this.hemi.intensity = JJK.Utils.lerp(a.hemiI, b.hemiI, f);
  }

  isNight() { return this.time < 0.22 || this.time > 0.78; }
};
