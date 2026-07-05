// Procedural world: terrain, animated ocean, atmospheric sky, clouds, foliage.
import * as THREE from 'three';
import { Sky } from '../vendor/jsm/objects/Sky.js';
import { ImprovedNoise } from '../vendor/jsm/math/ImprovedNoise.js';
import { rand, clamp, lerp } from './util.js';

export const WORLD = 6000;          // terrain extent (units)
export const SEA = 0;               // sea level (world Y)
const AMP = 360;                    // peak amplitude

const noise = new ImprovedNoise();

// Fractal Brownian motion in the XZ plane.
function fbm(x, z, oct, freq, gain = 0.5, lac = 2.0) {
  let a = 1, f = freq, sum = 0, norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += a * noise.noise(x * f, z * f, i * 13.37);
    norm += a; a *= gain; f *= lac;
  }
  return sum / norm;
}

// Analytic terrain height at world (x,z). Shared by mesh + collision + spawns.
export function heightAt(x, z) {
  const base = fbm(x, z, 6, 0.00042);                 // mountains / valleys
  const continent = fbm(x + 9000, z - 4000, 3, 0.00016); // large landmasses
  let e = base * 0.62 + continent * 0.85;
  // ridged detail for sharper peaks
  const ridge = 1 - Math.abs(fbm(x - 2000, z + 6000, 4, 0.0011));
  e += (ridge - 0.5) * 0.25 * clamp(e + 0.2, 0, 1);
  // radial falloff -> ocean at the edges of the map
  const r = Math.sqrt(x * x + z * z) / (WORLD * 0.52);
  e -= clamp(r * r * 1.15 - 0.15, 0, 2);
  let h = e * AMP;
  // flatten the deep sea floor a bit
  if (h < -60) h = -60 + (h + 60) * 0.4;
  return h;
}

// slope magnitude (0 flat .. ~1 steep) via finite differences
function slopeAt(x, z) {
  const d = 14;
  const hx = heightAt(x + d, z) - heightAt(x - d, z);
  const hz = heightAt(x, z + d) - heightAt(x, z - d);
  return Math.sqrt(hx * hx + hz * hz) / (2 * d);
}

const C = {
  deep:   new THREE.Color(0x0d2b33),
  sand:   new THREE.Color(0xcdb989),
  grass1: new THREE.Color(0x53823f),
  grass2: new THREE.Color(0x3a5f2c),
  rock:   new THREE.Color(0x6d675f),
  dirt:   new THREE.Color(0x6a563a),
  snow:   new THREE.Color(0xeef3f6),
};
const _c = new THREE.Color();
function terrainColor(h, slope, jitter) {
  if (h < -2) return _c.copy(C.deep).lerp(C.sand, clamp((h + 40) / 40, 0, 1)).multiplyScalar(0.7);
  if (h < 6) return _c.copy(C.sand).multiplyScalar(1 + jitter * 0.08);
  let col;
  if (h < 90) {
    col = _c.copy(C.grass1).lerp(C.grass2, clamp(slope * 1.4 + jitter * 0.3, 0, 1));
  } else if (h < 175) {
    col = _c.copy(C.grass2).lerp(C.dirt, clamp((h - 90) / 85, 0, 1));
  } else if (h < 255) {
    col = _c.copy(C.dirt).lerp(C.rock, clamp((h - 175) / 80, 0, 1));
  } else {
    col = _c.copy(C.rock).lerp(C.snow, clamp((h - 255) / 70 - jitter * 0.4, 0, 1));
  }
  // steep faces are always rocky
  col.lerp(C.rock, clamp((slope - 0.55) * 1.6, 0, 0.85));
  col.multiplyScalar(1 + jitter * 0.06);
  return col;
}

export class World {
  constructor(scene, renderer) {
    this.scene = scene;
    this.time = 0;
    this._buildSky(scene, renderer);
    this._buildLights(scene);
    this._buildTerrain(scene);
    this._buildWater(scene);
    this._buildClouds(scene);
    this._buildFoliage(scene);

    this.fogDensity = 0.000115;
    scene.fog = new THREE.FogExp2(this.horizon.getHex(), this.fogDensity);
  }

  // ---- sky + sun ----------------------------------------------------------
  _buildSky(scene, renderer) {
    const sky = new Sky();
    sky.scale.setScalar(60000);
    scene.add(sky);
    const u = sky.material.uniforms;
    u.turbidity.value = 10;
    u.rayleigh.value = 2.6;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.86;

    const elevation = 5.5, azimuth = 148;   // low, dramatic golden hour
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    this.sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    u.sunPosition.value.copy(this.sunDir);

    // warm horizon colour for fog / ambient tinting
    this.horizon = new THREE.Color(0xe08a4a).lerp(new THREE.Color(0x5f83ad), 0.3);
    this.sky = sky;
  }

  _buildLights(scene) {
    const sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
    sun.position.copy(this.sunDir).multiplyScalar(1500);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 520;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 200, far: 3200 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 2.0;
    scene.add(sun);
    scene.add(sun.target);
    this.sun = sun;

    const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x3a3022, 0.75);
    scene.add(hemi);
    const fill = new THREE.DirectionalLight(0x9fc6ff, 0.35);
    fill.position.set(-this.sunDir.x, 0.4, -this.sunDir.z).multiplyScalar(1000);
    scene.add(fill);
  }

  // ---- terrain ------------------------------------------------------------
  _buildTerrain(scene) {
    const SEG = 300;
    const geo = new THREE.PlaneGeometry(WORLD, WORLD, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      const sl = slopeAt(x, z);
      const jit = noise.noise(x * 0.05, z * 0.05, 7.7);
      const col = terrainColor(h, sl, jit);
      colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    scene.add(mesh);
    this.terrain = mesh;
  }

  // ---- ocean (custom shader) ---------------------------------------------
  _buildWater(scene) {
    const geo = new THREE.PlaneGeometry(WORLD * 1.6, WORLD * 1.6, 240, 240);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: this.sunDir.clone() },
        uSunColor: { value: new THREE.Color(0xfff0cf) },
        uDeep: { value: new THREE.Color(0x041d2e) },
        uShallow: { value: new THREE.Color(0x14a0a8) },
        uSky: { value: this.horizon.clone() },
        uCam: { value: new THREE.Vector3() },
        uFogColor: { value: this.horizon.clone() },
        uFogDensity: { value: 0.000115 },
      },
      vertexShader: /* glsl */`
        uniform float uTime;
        varying vec3 vWorld;
        varying float vWave;
        // sum of gerstner-ish waves
        float wave(vec2 p, vec2 dir, float freq, float speed, float t){
          return sin(dot(dir, p) * freq + t * speed);
        }
        void main(){
          vec3 p = position;
          float t = uTime;
          float h = 0.0;
          h += wave(p.xz, normalize(vec2(1.0,0.3)), 0.010, 1.1, t) * 3.2;
          h += wave(p.xz, normalize(vec2(-0.4,1.0)), 0.021, 1.6, t) * 1.7;
          h += wave(p.xz, normalize(vec2(0.7,-0.6)), 0.043, 2.2, t) * 0.8;
          h += wave(p.xz, normalize(vec2(0.2,0.9)), 0.09, 3.0, t) * 0.35;
          p.y += h;
          vWave = h;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform vec3 uSunDir, uSunColor, uDeep, uShallow, uSky, uCam, uFogColor;
        uniform float uTime, uFogDensity;
        varying vec3 vWorld;
        varying float vWave;
        void main(){
          // analytic-ish normal from wave gradients
          vec2 p = vWorld.xz;
          float t = uTime;
          vec2 n2 = vec2(0.0);
          n2 += normalize(vec2(1.0,0.3)) * 0.010*3.2 * cos(dot(normalize(vec2(1.0,0.3)),p)*0.010 + t*1.1);
          n2 += normalize(vec2(-0.4,1.0)) * 0.021*1.7 * cos(dot(normalize(vec2(-0.4,1.0)),p)*0.021 + t*1.6);
          n2 += normalize(vec2(0.7,-0.6)) * 0.043*0.8 * cos(dot(normalize(vec2(0.7,-0.6)),p)*0.043 + t*2.2);
          n2 += normalize(vec2(0.2,0.9)) * 0.09*0.35 * cos(dot(normalize(vec2(0.2,0.9)),p)*0.09 + t*3.0);
          vec3 N = normalize(vec3(-n2.x, 1.0, -n2.y));
          vec3 V = normalize(uCam - vWorld);
          float fres = pow(clamp(1.0 - max(dot(N,V),0.0), 0.0, 1.0), 3.0);
          vec3 col = mix(uDeep, uShallow, clamp(vWave*0.10 + 0.22, 0.0, 1.0));
          col = mix(col, uSky, fres * 0.6);
          // sun specular
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N,H),0.0), 220.0);
          col += uSunColor * spec * 3.2;
          // glitter
          float g = pow(max(dot(N,H),0.0), 40.0) * 0.15;
          col += uSunColor * g;
          // distance fog
          float d = length(uCam - vWorld);
          float fog = 1.0 - exp(-uFogDensity*uFogDensity*d*d*1.442695);
          col = mix(col, uFogColor, clamp(fog,0.0,1.0));
          gl_FragColor = vec4(col, 0.92);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = SEA;
    mesh.renderOrder = 1;
    scene.add(mesh);
    this.water = mesh;
  }

  // ---- clouds -------------------------------------------------------------
  _cloudTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.4, 'rgba(255,250,244,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  _buildClouds(scene) {
    const tex = this._cloudTexture();
    const group = new THREE.Group();
    const tint = new THREE.Color(0xf0e4d2);
    for (let i = 0; i < 130; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex, color: tint, transparent: true, opacity: rand(0.22, 0.5),
        depthWrite: false, fog: true,
      });
      const s = new THREE.Sprite(mat);
      const R = rand(500, WORLD * 0.62);
      const a = rand(0, Math.PI * 2);
      s.position.set(Math.cos(a) * R, rand(320, 720), Math.sin(a) * R);
      const sc = rand(220, 620);
      s.scale.set(sc, sc * rand(0.5, 0.7), 1);
      s.userData.drift = rand(1, 4);
      group.add(s);
    }
    scene.add(group);
    this.clouds = group;
  }

  // ---- foliage (instanced trees + rocks) ---------------------------------
  _buildFoliage(scene) {
    // low-poly tree = trunk + foliage cone, rock = icosahedron
    const trunkGeo = new THREE.CylinderGeometry(0.9, 1.4, 8, 5);
    trunkGeo.translate(0, 4, 0);
    const leafGeo = new THREE.ConeGeometry(6, 18, 6);
    leafGeo.translate(0, 16, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b432a, roughness: 1, flatShading: true });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x35692f, roughness: 1, flatShading: true });
    const rockGeo = new THREE.IcosahedronGeometry(4, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b6660, roughness: 1, flatShading: true });

    const MAXT = 3200, MAXR = 900;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, MAXT);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, MAXT);
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, MAXR);
    trunks.castShadow = leaves.castShadow = rocks.castShadow = true;
    trunks.receiveShadow = leaves.receiveShadow = rocks.receiveShadow = true;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    const pos = new THREE.Vector3(), scl = new THREE.Vector3();
    let ti = 0, ri = 0, tries = 0;
    while ((ti < MAXT || ri < MAXR) && tries < 60000) {
      tries++;
      const x = rand(-WORLD * 0.46, WORLD * 0.46);
      const z = rand(-WORLD * 0.46, WORLD * 0.46);
      const h = heightAt(x, z);
      const sl = slopeAt(x, z);
      if (h > 8 && h < 150 && sl < 0.5 && ti < MAXT) {
        const s = rand(0.7, 1.7);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(0, Math.PI * 2));
        pos.set(x, h - 0.5, z); scl.set(s, s * rand(0.9, 1.3), s);
        m.compose(pos, q, scl);
        trunks.setMatrixAt(ti, m); leaves.setMatrixAt(ti, m); ti++;
      } else if (h > 120 && sl > 0.35 && ri < MAXR) {
        const s = rand(0.6, 2.6);
        q.setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)));
        pos.set(x, h, z); scl.set(s, s * rand(0.7, 1.3), s);
        m.compose(pos, q, scl);
        rocks.setMatrixAt(ri, m); ri++;
      }
    }
    trunks.count = ti; leaves.count = ti; rocks.count = ri;
    trunks.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = rocks.instanceMatrix.needsUpdate = true;
    scene.add(trunks, leaves, rocks);
    this.foliage = { trunks, leaves, rocks };
  }

  // find a spawn point at altitude above terrain, within radius of a center
  randomAirPoint(center, radius, minAlt = 80, maxAlt = 260) {
    const a = rand(0, Math.PI * 2), r = rand(radius * 0.3, radius);
    const x = center.x + Math.cos(a) * r;
    const z = center.z + Math.sin(a) * r;
    const y = Math.max(heightAt(x, z), SEA) + rand(minAlt, maxAlt);
    return new THREE.Vector3(x, y, z);
  }

  update(dt, camPos) {
    this.time += dt;
    this.water.material.uniforms.uTime.value = this.time;
    this.water.material.uniforms.uCam.value.copy(camPos);
    this.water.position.x = camPos.x;   // keep ocean centred on camera
    this.water.position.z = camPos.z;
    // drift clouds
    for (const s of this.clouds.children) s.position.x += s.userData.drift * dt;
    // move sun/shadow frustum with the player
    this.sun.position.copy(this.sunDir).multiplyScalar(1500).add(camPos);
    this.sun.target.position.copy(camPos);
    this.sun.target.updateMatrixWorld();
  }
}
