// Small shared helpers.
import * as THREE from 'three';

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const TAU = Math.PI * 2;

// Frame-rate independent smoothing factor (approach `rate` per second).
export const damp = (dt, rate) => 1 - Math.exp(-rate * dt);

// Reusable scratch vectors to avoid per-frame allocation.
export const _v1 = new THREE.Vector3();
export const _v2 = new THREE.Vector3();
export const _v3 = new THREE.Vector3();
export const _q1 = new THREE.Quaternion();

// DOM shortcut
export const $ = (id) => document.getElementById(id);

// A simple object pool.
export class Pool {
  constructor(factory, reset) { this.factory = factory; this.reset = reset; this.free = []; this.active = []; }
  get() {
    const o = this.free.pop() || this.factory();
    this.active.push(o);
    return o;
  }
  release(o) {
    const i = this.active.indexOf(o);
    if (i >= 0) this.active.splice(i, 1);
    if (this.reset) this.reset(o);
    this.free.push(o);
  }
  forEach(fn) { for (let i = this.active.length - 1; i >= 0; i--) fn(this.active[i], i); }
  clear(fn) { for (const o of this.active) { if (fn) fn(o); this.free.push(o); } this.active.length = 0; }
}
