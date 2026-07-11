// ============================================================
//  effects.js — 파티클 이펙트 (타격, 술식, 제령 연출)
//  작은 박스 파티클을 풀(pool) 없이 가볍게 생성/소멸시킨다.
//  새 연출이 필요하면 burst() 호출 한 줄이면 된다.
// ============================================================
JJK.Effects = class {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
  }

  // 지점에서 파티클 폭발
  // opts: { count, color, speed, life, size, gravity, up }
  burst(pos, opts) {
    opts = opts || {};
    const count = opts.count || 12;
    const speed = opts.speed || 8;
    const mat = new THREE.MeshBasicMaterial({
      color: opts.color != null ? opts.color : 0xffcc44,
      transparent: true,
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geo, mat);
      m.position.copy(pos);
      m.scale.setScalar(opts.size || 1);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * sp,
          Math.abs(Math.cos(phi)) * sp * (opts.up || 1),
          Math.sin(phi) * Math.sin(theta) * sp
        ),
        life: opts.life || 0.6,
        maxLife: opts.life || 0.6,
        gravity: opts.gravity != null ? opts.gravity : 14,
        mat: mat,
      });
      this.scene.add(m);
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 8;
      const t = p.life / p.maxLife;
      p.mat.opacity = t;
      p.mesh.scale.setScalar(Math.max(0.01, t));
    }
  }
};
