// Enemy drones with steering AI, plus the final boss, and a wave manager.
import * as THREE from 'three';
import { rand, clamp, lerp, _v1, _v2, _v3 } from './util.js';
import { heightAt, SEA } from './world.js';

function buildDrone() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 0),
    new THREE.MeshStandardMaterial({ color: 0x2a0d12, emissive: 0xff2a44, emissiveIntensity: 2.4, metalness: 0.6, roughness: 0.4, flatShading: true }));
  g.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(5.2, 0),
    new THREE.MeshStandardMaterial({ color: 0x20242c, metalness: 0.7, roughness: 0.35, flatShading: true, transparent: true, opacity: 0.55 }));
  g.add(shell);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.5, 6, 20),
    new THREE.MeshStandardMaterial({ color: 0x101318, emissive: 0xff3a55, emissiveIntensity: 1.1, metalness: 0.8, roughness: 0.3 }));
  ring.rotation.x = Math.PI / 2; g.add(ring);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, core, ring };
}

function buildBoss() {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.IcosahedronGeometry(18, 1),
    new THREE.MeshStandardMaterial({ color: 0x181c24, metalness: 0.8, roughness: 0.3, flatShading: true }));
  g.add(hull);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(9, 0),
    new THREE.MeshStandardMaterial({ color: 0x2a0d12, emissive: 0xff2244, emissiveIntensity: 2.8, flatShading: true }));
  g.add(core);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(22 + i * 3, 0.8, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0x0c0e12, emissive: 0xff3a66, emissiveIntensity: 1.2, metalness: 0.9, roughness: 0.25 }));
    r.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
    g.add(r); rings.push(r);
  }
  // spikes
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(1.6, 10, 6),
      new THREE.MeshStandardMaterial({ color: 0x2b2f38, metalness: 0.7, roughness: 0.4, flatShading: true }));
    const a = (i / 8) * Math.PI * 2;
    s.position.set(Math.cos(a) * 17, 0, Math.sin(a) * 17);
    s.lookAt(s.position.clone().multiplyScalar(2)); s.rotateX(Math.PI / 2);
    g.add(s);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, core, rings };
}

export class Enemy {
  constructor(scene, isBoss = false) {
    this.scene = scene;
    this.isBoss = isBoss;
    const b = isBoss ? buildBoss() : buildDrone();
    this.mesh = b.group; this.core = b.core; this.ring = b.ring; this.rings = b.rings;
    this.pos = this.mesh.position;
    this.vel = new THREE.Vector3();
    this.radius = isBoss ? 22 : 6.5;
    this.dead = true;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this._fireT = 0; this._bob = rand(0, 6);
  }

  spawn(pos, wave) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.dead = false;
    this.mesh.visible = true;
    this.mesh.scale.setScalar(0.01);
    this._spawnT = 0.6;
    this.maxHp = this.isBoss ? (620 + wave * 40) : (26 + wave * 6);
    this.hp = this.maxHp;
    this.speed = this.isBoss ? 42 : rand(52, 82);
    this.pref = this.isBoss ? 210 : rand(70, 150);
    this._fireT = rand(0.6, 2.0);
    this.hitFlash = 0;
  }

  hit(dmg) {
    if (this.dead) return false;
    this.hp -= dmg;
    this.hitFlash = 0.09;
    if (this.hp <= 0) { this.dead = true; return true; }
    return false;
  }

  kill() { this.dead = true; this.mesh.visible = false; }

  update(dt, player, fire, time) {
    if (this.dead) { if (this.mesh.visible) this.mesh.visible = false; return; }
    if (this._spawnT > 0) { this._spawnT -= dt; this.mesh.scale.setScalar(clamp(1 - this._spawnT / 0.6, 0.01, 1)); }

    // hit flash
    const em = this.core.material;
    em.emissiveIntensity = this.hitFlash > 0 ? 6 : (this.isBoss ? 2.8 : 2.4);
    if (this.hitFlash > 0) this.hitFlash -= dt;

    // spin cosmetics
    if (this.ring) this.ring.rotation.z += dt * 2.2;
    if (this.rings) { this.rings[0].rotation.x += dt; this.rings[1].rotation.y += dt * 0.8; this.rings[2].rotation.z += dt * 1.2; }
    this.core.rotation.y += dt * 1.5;

    // --- steering ---
    const toP = _v1.copy(player.pos).sub(this.pos);
    const dist = toP.length();
    toP.normalize();
    const desired = _v2.set(0, 0, 0);
    if (dist > this.pref + 25) desired.copy(toP);
    else if (dist < this.pref - 25) desired.copy(toP).multiplyScalar(-1);
    else {
      // strafe perpendicular around the player
      desired.crossVectors(toP, _v3.set(0, 1, 0)).normalize();
      if (Math.sin(time * 0.5 + this._bob) < 0) desired.multiplyScalar(-1);
      desired.y += Math.sin(time + this._bob) * 0.25;
    }
    // avoid terrain
    const ground = Math.max(heightAt(this.pos.x, this.pos.z), SEA);
    if (this.pos.y - ground < 40) desired.y += 1.2;

    const accel = this.speed * 2.5;
    this.vel.addScaledVector(desired.normalize(), accel * dt);
    const vmax = this.speed;
    if (this.vel.length() > vmax) this.vel.setLength(vmax);
    this.pos.addScaledVector(this.vel, dt);
    if (this.pos.y - ground < 22) this.pos.y = ground + 22;

    // face the player
    _v3.copy(player.pos); this.mesh.lookAt(_v3);

    // --- firing ---
    this._fireT -= dt;
    if (this._fireT <= 0 && dist < 520 && player.alive) {
      const boltSpeed = this.isBoss ? 300 : 240;
      const travel = dist / boltSpeed;
      const lead = _v1.copy(player.pos).addScaledVector(player.forward(_v3), player.speed * travel);
      const dir = lead.sub(this.pos).normalize();
      if (this.isBoss) {
        // spread fan
        for (let k = -2; k <= 2; k++) {
          const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.10);
          fire(this.pos.clone().addScaledVector(d, 20), d, boltSpeed, 10);
        }
        this._fireT = 1.5;
      } else {
        fire(this.pos.clone().addScaledVector(dir, 7), dir, boltSpeed, 8);
        this._fireT = rand(1.3, 2.6);
      }
    }
  }
}

export class Enemies {
  constructor(scene) {
    this.scene = scene;
    this.list = [];       // active
    this.pool = [];       // reusable drones
    this.boss = new Enemy(scene, true);
    this.bossActive = false;
  }

  _getDrone() {
    let e = this.pool.find((d) => d.dead && !d.mesh.visible);
    if (!e) { e = new Enemy(this.scene, false); this.pool.push(e); }
    return e;
  }

  spawnWave(n, world, player, wave) {
    for (let i = 0; i < n; i++) {
      const e = this._getDrone();
      const p = world.randomAirPoint(player.pos, 520, 120, 320);
      e.spawn(p, wave);
      if (!this.list.includes(e)) this.list.push(e);
    }
  }

  spawnBoss(world, player, wave) {
    const p = world.randomAirPoint(player.pos, 400, 200, 340);
    this.boss.spawn(p, wave);
    this.bossActive = true;
    this.list.push(this.boss);
  }

  get aliveCount() { return this.list.reduce((a, e) => a + (e.dead ? 0 : 1), 0); }

  update(dt, player, fire, time) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i];
      e.update(dt, player, fire, time);
      if (e.dead) {
        if (e === this.boss) this.bossActive = false;
        this.list.splice(i, 1);
      }
    }
  }

  reset() {
    for (const e of this.list) e.kill();
    for (const e of this.pool) e.kill();
    this.list.length = 0;
    this.boss.kill();
    this.bossActive = false;
  }
}
