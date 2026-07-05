// Boost rings (fly through) and energy orbs (collect).
import * as THREE from 'three';
import { rand, _v1, _v2 } from './util.js';
import { heightAt, SEA, WORLD } from './world.js';

export class Pickups {
  constructor(scene, particles) {
    this.scene = scene;
    this.particles = particles;
    this.rings = [];
    this.orbs = [];

    // --- rings ---
    const ringGeo = new THREE.TorusGeometry(11, 1.1, 10, 32);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x0a3a44, emissive: 0x2fe6ff, emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.3 });
    const glowGeo = new THREE.TorusGeometry(11, 2.6, 8, 32);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x2fe6ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 7; i++) {
      const grp = new THREE.Group();
      const m = new THREE.Mesh(ringGeo, ringMat.clone()); grp.add(m);
      const glow = new THREE.Mesh(glowGeo, glowMat.clone()); grp.add(glow);
      grp.userData = { normal: new THREE.Vector3(), mesh: m, glow };
      scene.add(grp); this.rings.push(grp);
    }

    // --- orbs ---
    const orbGeo = new THREE.IcosahedronGeometry(2.2, 1);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x2a1a00, emissive: 0xffc24a, emissiveIntensity: 2.6, metalness: 0.3, roughness: 0.4 });
    const haloGeo = new THREE.SphereGeometry(4.2, 12, 12);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffca55, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 16; i++) {
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(orbGeo, orbMat.clone()));
      grp.add(new THREE.Mesh(haloGeo, haloMat.clone()));
      grp.userData = { phase: rand(0, 6) };
      scene.add(grp); this.orbs.push(grp);
    }
  }

  _placeRing(grp, near) {
    const a = rand(0, Math.PI * 2), r = rand(300, 900);
    const x = (near ? near.x : 0) + Math.cos(a) * r;
    const z = (near ? near.z : 0) + Math.sin(a) * r;
    const y = Math.max(heightAt(x, z), SEA) + rand(90, 260);
    grp.position.set(x, y, z);
    grp.rotation.set(rand(-0.5, 0.5), rand(0, Math.PI * 2), rand(-0.4, 0.4));
    grp.userData.normal.set(0, 0, 1).applyQuaternion(grp.quaternion).normalize();
  }
  _placeOrb(grp, near) {
    const a = rand(0, Math.PI * 2), r = rand(150, 800);
    const x = (near ? near.x : 0) + Math.cos(a) * r;
    const z = (near ? near.z : 0) + Math.sin(a) * r;
    const y = Math.max(heightAt(x, z), SEA) + rand(60, 240);
    grp.position.set(x, y, z);
  }

  reset(player) {
    for (const g of this.rings) this._placeRing(g, player.pos);
    for (const g of this.orbs) this._placeOrb(g, player.pos);
  }

  // returns {rings, orbs} counts collected this frame for scoring hooks
  update(dt, player, time, onRing, onOrb) {
    // rings
    for (const g of this.rings) {
      g.userData.mesh.rotation.z += dt * 0.6;
      const ud = g.userData;
      const to = _v1.copy(player.pos).sub(g.position);
      const axial = to.dot(ud.normal);
      const radial = _v2.copy(to).addScaledVector(ud.normal, -axial).length();
      if (Math.abs(axial) < 9 && radial < 10) {
        this.particles.explosion(g.position.clone(), 0.8, 0x2fe6ff);
        onRing(g.position.clone());
        this._placeRing(g, player.pos);
      }
    }
    // orbs
    for (const g of this.orbs) {
      const ud = g.userData;
      g.rotation.y += dt * 1.6;
      g.position.y += Math.sin(time * 1.5 + ud.phase) * dt * 3;
      const d = g.position.distanceTo(player.pos);
      if (d < 55) {
        // magnet
        g.position.lerp(player.pos, Math.min(1, dt * (55 - d) / 22));
      }
      if (d < 7) {
        this.particles.explosion(g.position.clone(), 0.5, 0xffca55);
        onOrb(g.position.clone());
        this._placeOrb(g, player.pos);
      }
    }
  }
}
