// Player cannons, enemy bolts, and homing missiles.
import * as THREE from 'three';
import { Pool, _v1, _v2 } from './util.js';

export class Projectiles {
  constructor(scene, particles) {
    this.scene = scene;
    this.particles = particles;

    // shared instanced-ish approach via small pooled meshes
    const boltGeo = new THREE.CapsuleGeometry(0.22, 2.4, 3, 6);
    boltGeo.rotateX(Math.PI / 2);
    this.playerMat = new THREE.MeshBasicMaterial({ color: 0x8ffcff });
    this.enemyMat = new THREE.MeshBasicMaterial({ color: 0xff5a6a });

    this.bolts = new Pool(
      () => { const m = new THREE.Mesh(boltGeo, this.playerMat); scene.add(m); return { mesh: m, vel: new THREE.Vector3(), life: 0, dmg: 0, enemy: false }; },
      (o) => { o.mesh.visible = false; }
    );

    // missiles
    const mGeo = new THREE.CylinderGeometry(0.35, 0.35, 3.2, 8);
    mGeo.rotateX(Math.PI / 2);
    this.missileMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, emissive: 0x552200, metalness: 0.4, roughness: 0.5 });
    this.missiles = new Pool(
      () => { const m = new THREE.Mesh(mGeo, this.missileMat); scene.add(m); return { mesh: m, vel: new THREE.Vector3(), life: 0, target: null, dmg: 0 }; },
      (o) => { o.mesh.visible = false; o.target = null; }
    );
  }

  fireBolt(pos, dir, speed, dmg, enemy) {
    const b = this.bolts.get();
    b.mesh.material = enemy ? this.enemyMat : this.playerMat;
    b.mesh.visible = true;
    b.mesh.position.copy(pos);
    b.vel.copy(dir).multiplyScalar(speed);
    b.mesh.quaternion.setFromUnitVectors(_v1.set(0, 0, 1), dir);
    b.life = 2.6; b.dmg = dmg; b.enemy = enemy;
    return b;
  }

  fireMissile(pos, dir, target, dmg) {
    const m = this.missiles.get();
    m.mesh.visible = true;
    m.mesh.position.copy(pos);
    m.vel.copy(dir).multiplyScalar(220);
    m.life = 4.5; m.target = target; m.dmg = dmg;
    return m;
  }

  // enemies: array with {pos, radius, hit(dmg), alive}; player: object with pos/radius/damage
  update(dt, enemies, player, onEnemyHit, onPlayerHit) {
    // bolts
    this.bolts.forEach((b) => {
      b.life -= dt;
      if (b.life <= 0) { this.bolts.release(b); return; }
      b.mesh.position.addScaledVector(b.vel, dt);
      if (b.enemy) {
        if (player.alive && b.mesh.position.distanceTo(player.pos) < 5.5) {
          onPlayerHit(b.dmg, b.mesh.position.clone());
          this.particles.hit(b.mesh.position, 0xff6a6a);
          this.bolts.release(b); return;
        }
      } else {
        for (const e of enemies) {
          if (e.dead) continue;
          if (b.mesh.position.distanceTo(e.pos) < e.radius) {
            onEnemyHit(e, b.dmg, b.mesh.position.clone());
            this.particles.hit(b.mesh.position, 0x9fe8ff);
            this.bolts.release(b); return;
          }
        }
      }
    });

    // missiles (homing)
    this.missiles.forEach((m) => {
      m.life -= dt;
      if (m.life <= 0) { this.particles.explosion(m.mesh.position, 0.7); this.missiles.release(m); return; }
      // reacquire if target dead
      if (!m.target || m.target.dead) {
        m.target = null; let best = Infinity;
        for (const e of enemies) { if (e.dead) continue; const d = m.mesh.position.distanceTo(e.pos); if (d < best) { best = d; m.target = e; } }
      }
      if (m.target) {
        const desired = _v1.copy(m.target.pos).sub(m.mesh.position).normalize();
        const vdir = _v2.copy(m.vel).normalize();
        vdir.lerp(desired, 0.10).normalize();
        m.vel.copy(vdir).multiplyScalar(Math.min(m.vel.length() + 220 * dt, 420));
      }
      m.mesh.position.addScaledVector(m.vel, dt);
      m.mesh.quaternion.setFromUnitVectors(_v1.set(0, 0, 1), _v2.copy(m.vel).normalize());
      this.particles.trail(m.mesh.position, 0xffb04a, 6);
      for (const e of enemies) {
        if (e.dead) continue;
        if (m.mesh.position.distanceTo(e.pos) < e.radius + 4) {
          onEnemyHit(e, m.dmg, m.mesh.position.clone());
          this.particles.explosion(m.mesh.position, 1.1, 0xffa040);
          this.missiles.release(m); return;
        }
      }
    });
  }

  reset() {
    this.bolts.clear((o) => { o.mesh.visible = false; });
    this.missiles.clear((o) => { o.mesh.visible = false; });
  }
}
