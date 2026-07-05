// Additive point-sprite particle system: explosions, sparks, trails, flashes.
import * as THREE from 'three';
import { rand } from './util.js';

const MAX = 6000;

export class Particles {
  constructor(scene) {
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(MAX * 3);
    this.colors = new Float32Array(MAX * 3);
    this.sizes = new Float32Array(MAX);
    this.alphas = new Float32Array(MAX);
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    geo.setDrawRange(0, MAX);

    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {},
      vertexShader: /* glsl */`
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vColor = aColor; vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (320.0 / max(-mv.z, 1.0));
          gl_PointSize = min(gl_PointSize, 340.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vColor, a * vAlpha);
        }`,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    // per-particle sim data
    this.vx = new Float32Array(MAX); this.vy = new Float32Array(MAX); this.vz = new Float32Array(MAX);
    this.life = new Float32Array(MAX); this.max = new Float32Array(MAX);
    this.drag = new Float32Array(MAX); this.grav = new Float32Array(MAX);
    this.size0 = new Float32Array(MAX);
    this.cursor = 0;

    // flash light pool
    this.lights = [];
    for (let i = 0; i < 6; i++) {
      const l = new THREE.PointLight(0xffaa55, 0, 220, 2);
      scene.add(l); this.lights.push({ l, t: 0 });
    }
    this._c = new THREE.Color();
  }

  _spawn(x, y, z, vx, vy, vz, life, size, color, drag = 1.2, grav = 0) {
    const i = this.cursor; this.cursor = (this.cursor + 1) % MAX;
    this.positions[i * 3] = x; this.positions[i * 3 + 1] = y; this.positions[i * 3 + 2] = z;
    this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
    this.life[i] = life; this.max[i] = life; this.drag[i] = drag; this.grav[i] = grav;
    this.size0[i] = size; this.sizes[i] = size; this.alphas[i] = 1;
    const c = this._c.set(color);
    this.colors[i * 3] = c.r; this.colors[i * 3 + 1] = c.g; this.colors[i * 3 + 2] = c.b;
  }

  flash(x, y, z, color = 0xffaa55, intensity = 6, range = 220) {
    let best = this.lights[0], bt = Infinity;
    for (const o of this.lights) if (o.t < bt) { bt = o.t; best = o; }
    best.l.position.set(x, y, z); best.l.color.set(color);
    best.l.intensity = intensity; best.l.distance = range; best.t = 0.28;
  }

  explosion(p, scale = 1, color = 0xff7a2a) {
    const n = Math.floor(26 * scale);
    // bright core
    for (let i = 0; i < n; i++) {
      const s = rand(1, 2.4);
      this._spawn(p.x, p.y, p.z, rand(-1,1)*30*s, rand(-1,1)*30*s, rand(-1,1)*30*s,
        rand(0.4, 0.9), rand(6, 14) * scale, i < n*0.4 ? 0xffffff : color, 2.0);
    }
    // sparks
    for (let i = 0; i < n * 0.7; i++) {
      const sp = rand(40, 120) * scale;
      this._spawn(p.x, p.y, p.z, rand(-1,1)*sp, rand(-1,1)*sp, rand(-1,1)*sp,
        rand(0.5, 1.1), rand(2, 4), 0xffd27a, 1.0, -20);
    }
    // smoke
    for (let i = 0; i < n * 0.5; i++) {
      this._spawn(p.x + rand(-4,4), p.y + rand(-4,4), p.z + rand(-4,4),
        rand(-1,1)*10, rand(2,10), rand(-1,1)*10, rand(1.0, 1.8),
        rand(10, 20) * scale, 0x3a2a22, 0.7, 6);
    }
    this.flash(p.x, p.y, p.z, color, 8 * scale, 240 * scale);
  }

  hit(p, color = 0x9fe8ff) {
    for (let i = 0; i < 12; i++) {
      const sp = rand(20, 70);
      this._spawn(p.x, p.y, p.z, rand(-1,1)*sp, rand(-1,1)*sp, rand(-1,1)*sp,
        rand(0.25, 0.5), rand(2, 5), color, 1.5);
    }
    this.flash(p.x, p.y, p.z, color, 3, 90);
  }

  trail(p, color = 0x6fd8ff, size = 5) {
    this._spawn(p.x + rand(-0.6,0.6), p.y + rand(-0.6,0.6), p.z + rand(-0.6,0.6),
      rand(-2,2), rand(-2,2), rand(-2,2), rand(0.4, 0.7), size, color, 2.2);
  }

  muzzle(p, dir, color = 0xbff6ff) {
    for (let i = 0; i < 5; i++)
      this._spawn(p.x, p.y, p.z, dir.x*rand(10,30)+rand(-6,6), dir.y*rand(10,30)+rand(-6,6),
        dir.z*rand(10,30)+rand(-6,6), rand(0.08, 0.2), rand(3, 6), color, 2.0);
  }

  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) { if (this.alphas[i] !== 0) this.alphas[i] = 0; continue; }
      this.life[i] -= dt;
      const t = Math.max(0, this.life[i] / this.max[i]);
      const dr = Math.exp(-this.drag[i] * dt);
      this.vx[i] *= dr; this.vy[i] = this.vy[i] * dr - this.grav[i] * dt; this.vz[i] *= dr;
      this.positions[i*3]   += this.vx[i] * dt;
      this.positions[i*3+1] += this.vy[i] * dt;
      this.positions[i*3+2] += this.vz[i] * dt;
      this.alphas[i] = t;
      this.sizes[i] = this.size0[i] * (0.4 + t * 0.6);
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;

    for (const o of this.lights) {
      if (o.t > 0) { o.t -= dt; o.l.intensity = Math.max(0, o.l.intensity - dt * 30); }
    }
  }

  reset() {
    this.life.fill(0); this.alphas.fill(0);
  }
}
