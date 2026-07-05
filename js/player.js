// Player aircraft: procedural low-poly fighter, arcade flight model, chase cam.
import * as THREE from 'three';
import { clamp, lerp, damp, _v1, _v2, _v3, _q1 } from './util.js';
import { heightAt, SEA } from './world.js';

function buildAircraft() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0xdfe8f0, metalness: 0.6, roughness: 0.35, flatShading: true });
  const accent = new THREE.MeshStandardMaterial({ color: 0x1b3a5c, metalness: 0.5, roughness: 0.4, flatShading: true });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1a2a, metalness: 0.9, roughness: 0.1, emissive: 0x0a2740, emissiveIntensity: 0.6 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x3df0ff });

  // fuselage (nose toward -Z)
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 8.5, 8), body);
  fus.rotation.x = Math.PI / 2; fus.scale.set(1, 1, 1); g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 8), body);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -5.5; g.add(nose);

  // canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(0.9, 0.8, 1.8); canopy.position.set(0, 0.55, -1.6); g.add(canopy);

  // main wings (swept delta)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.6); wingShape.lineTo(6.4, -1.9); wingShape.lineTo(6.4, -3.0);
  wingShape.lineTo(0.4, -2.2); wingShape.lineTo(0, -2.0); wingShape.closed = true;
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.28, bevelEnabled: false });
  wingGeo.translate(0, 0, -0.14);
  const wingR = new THREE.Mesh(wingGeo, accent); wingR.rotation.x = Math.PI / 2; wingR.position.set(0.5, -0.15, 0.4); g.add(wingR);
  const wingL = wingR.clone(); wingL.scale.x = -1; wingL.position.x = -0.5; g.add(wingL);

  // tail fins
  const tShape = new THREE.Shape();
  tShape.moveTo(0, 0); tShape.lineTo(0, 2.1); tShape.lineTo(1.7, 2.4); tShape.lineTo(1.6, 0); tShape.closed = true;
  const tGeo = new THREE.ExtrudeGeometry(tShape, { depth: 0.16, bevelEnabled: false });
  const finR = new THREE.Mesh(tGeo, accent); finR.position.set(0.2, 0, 3.4); finR.rotation.y = 0.25; g.add(finR);
  const finL = finR.clone(); finL.scale.x = -1; finL.position.x = -0.2; g.add(finL);
  const hStab = new THREE.Mesh(wingGeo, accent); hStab.scale.set(0.42, 0.42, 0.7);
  hStab.rotation.x = Math.PI / 2; hStab.position.set(0.3, -0.1, 3.6); g.add(hStab);
  const hStabL = hStab.clone(); hStabL.scale.x = -0.42; hStabL.position.x = -0.3; g.add(hStabL);

  // engine glow / afterburner
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 8, 16), glow);
  ring.position.z = 4.3; g.add(ring);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3.5, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6fdcff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  flame.rotation.x = -Math.PI / 2; flame.position.z = 5.9; g.add(flame);
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.2, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  flameCore.rotation.x = -Math.PI / 2; flameCore.position.z = 5.4; g.add(flameCore);

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return { group: g, flame, flameCore, ring };
}

export class Player {
  constructor(scene) {
    const built = buildAircraft();
    this.mesh = built.group;
    this.flame = built.flame; this.flameCore = built.flameCore; this.ring = built.ring;
    scene.add(this.mesh);

    this.pos = this.mesh.position;
    this.quat = this.mesh.quaternion;

    this.reset();

    // control smoothing state
    this.pitchIn = 0; this.yawIn = 0; this.rollIn = 0;
    this.camShake = 0;
    this.fov = 68;
  }

  reset() {
    this.pos.set(0, 260, 900);
    this.quat.identity();
    this.speed = 170;
    this.throttle = 0.55;
    this.boost = 100;      // afterburner energy 0..100
    this.boosting = false;
    this.shield = 100; this.hull = 100;
    this.missiles = 3;
    this.alive = true;
    this.invuln = 0;
    this.mesh.rotation.set(0, 0, 0);
    // point roughly toward map centre
    this.mesh.lookAt(0, 180, 0);
  }

  forward(out = _v1) { return out.set(0, 0, -1).applyQuaternion(this.quat); }
  up(out = _v2) { return out.set(0, 1, 0).applyQuaternion(this.quat); }
  right(out = _v3) { return out.set(1, 0, 0).applyQuaternion(this.quat); }

  muzzles() {
    // two wing-tip cannons, returns array of world points
    const r = this.right(_v3);
    const f = this.forward(_v1);
    const a = this.pos.clone().add(r.clone().multiplyScalar(4.2)).add(f.clone().multiplyScalar(1.5));
    const b = this.pos.clone().add(r.clone().multiplyScalar(-4.2)).add(f.clone().multiplyScalar(1.5));
    return [a, b];
  }
  enginePos() { return this.pos.clone().add(this.forward(_v1).multiplyScalar(-6.2)); }

  update(dt, input) {
    if (!this.alive) return;
    this.invuln = Math.max(0, this.invuln - dt);

    // --- throttle ---
    if (input.key('KeyW')) this.throttle = clamp(this.throttle + dt * 0.7, 0, 1);
    if (input.key('KeyS')) this.throttle = clamp(this.throttle - dt * 0.7, 0, 1);

    // --- afterburner ---
    this.boosting = input.key('ShiftLeft') || input.key('ShiftRight');
    if (this.boosting && this.boost > 1) {
      this.boost = clamp(this.boost - dt * 34, 0, 100);
    } else {
      this.boosting = false;
      this.boost = clamp(this.boost + dt * 9, 0, 100);
    }

    const baseSpeed = lerp(95, 330, this.throttle);
    const target = baseSpeed + (this.boosting ? 260 : 0);
    this.speed = lerp(this.speed, target, damp(dt, this.boosting ? 3.5 : 1.6));

    // --- steering inputs (mouse + keys) ---
    const sens = 0.055;
    let yaw = clamp(input.mx * sens, -1, 1);
    let pitch = clamp(-input.my * sens, -1, 1);
    input.mx *= 0.80; input.my *= 0.80;   // self-centering
    let roll = (input.key('KeyD') ? 1 : 0) - (input.key('KeyA') ? 1 : 0);

    // smooth
    this.yawIn = lerp(this.yawIn, yaw, damp(dt, 12));
    this.pitchIn = lerp(this.pitchIn, pitch, damp(dt, 12));
    // bank into turns for a nicer feel when not manually rolling
    let autoBank = 0;
    if (roll === 0) autoBank = -this.yawIn * 0.9;
    this.rollIn = lerp(this.rollIn, roll + autoBank, damp(dt, 8));

    // auto-level roll toward horizon when hands-off
    let levelRoll = 0;
    if (roll === 0) {
      const up = this.up(_v2);
      const rgt = this.right(_v3);
      levelRoll = clamp(-rgt.y * 1.6, -1, 1) * 0.5;
    }

    const pitchRate = 1.5, yawRate = 0.85, rollRate = 2.8;
    const wx = this.pitchIn * pitchRate;
    const wy = this.yawIn * yawRate;
    const wz = this.rollIn * rollRate + levelRoll;
    _q1.setFromEuler(new THREE.Euler(wx * dt, wy * dt, wz * dt, 'XYZ'));
    this.quat.multiply(_q1);

    // --- integrate position ---
    const fwd = this.forward(_v1);
    this.pos.addScaledVector(fwd, this.speed * dt);

    // --- terrain / sea collision ---
    const ground = Math.max(heightAt(this.pos.x, this.pos.z), SEA);
    const clearance = this.pos.y - ground;
    if (clearance < 6) {
      // push up and take damage (crash-graze)
      this.pos.y = ground + 6;
      if (this.invuln <= 0) { this.damage(clearance < 2 ? 60 : 22); this.invuln = 0.6; this.camShake = Math.max(this.camShake, 0.6); }
    }
    // soft ceiling
    if (this.pos.y > 1400) { this.pos.y = 1400; }

    // --- visuals: afterburner flame ---
    const bf = this.boosting ? 1 : 0;
    const flen = lerp(0.6, 1.0, this.throttle) + bf * 1.4;
    this.flame.scale.set(1 + bf * 0.4, 1 + bf * 0.4, flen);
    this.flameCore.scale.set(1, 1, flen * 0.9);
    this.flame.material.color.setHex(bf ? 0x9fe8ff : 0x6fbfff);
    this.flame.material.opacity = 0.55 + this.throttle * 0.3 + Math.random() * 0.1;
    this.flameCore.material.opacity = 0.7 + Math.random() * 0.2;
    this.ring.material.color.setHex(bf ? 0xffffff : 0x3df0ff);

    // regen shield slowly
    if (this.shield < 100) this.shield = clamp(this.shield + dt * 4.5, 0, 100);
  }

  damage(amount) {
    if (!this.alive) return true;
    let d = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, d);
      this.shield -= absorbed; d -= absorbed;
    }
    if (d > 0) this.hull = clamp(this.hull - d, 0, 100);
    this.camShake = Math.max(this.camShake, clamp(amount / 60, 0.2, 1));
    if (this.hull <= 0) this.alive = false;
    return this.hull <= 0;
  }

  addBoost(v) { this.boost = clamp(this.boost + v, 0, 100); }
  heal(v) { this.hull = clamp(this.hull + v, 0, 100); }

  updateCamera(camera, dt) {
    // chase camera behind & above, rolling partly with the craft
    const back = this.boosting ? 13.5 : 12;
    const offset = _v1.set(0, 3.1, back).applyQuaternion(this.quat).add(this.pos);
    camera.position.lerp(offset, damp(dt, this.boosting ? 6 : 5));

    // look a bit above the nose
    const fwd = this.forward(_v2);
    const target = _v3.copy(this.pos).addScaledVector(fwd, 24);
    target.y += 1.5;

    // camera up follows craft up partially for banking feel
    const cu = this.up(new THREE.Vector3());
    camera.up.set(0, 1, 0).lerp(cu, 0.55).normalize();

    // shake
    if (this.camShake > 0.001) {
      const s = this.camShake * 2.4;
      camera.position.x += (Math.random() - 0.5) * s;
      camera.position.y += (Math.random() - 0.5) * s;
      camera.position.z += (Math.random() - 0.5) * s;
      this.camShake = Math.max(0, this.camShake - dt * 2.2);
    }
    camera.lookAt(target);

    // FOV kick with speed / boost
    const wantFov = 66 + (this.speed - 170) * 0.03 + (this.boosting ? 10 : 0);
    this.fov = lerp(this.fov, clamp(wantFov, 62, 92), damp(dt, 4));
    if (Math.abs(camera.fov - this.fov) > 0.01) { camera.fov = this.fov; camera.updateProjectionMatrix(); }
  }
}
