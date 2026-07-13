'use strict';
const Renderer = (() => {
  let gl, canvas;
  let progWorld, progSky, progColor, progPart;
  let atlasTex;
  let skyVbo, hlVbo, celVbo, cloudVbo, cloudCount = 0, partVbo;
  let heldVbo = null, heldCount = 0, heldFor = -1;
  const proj = mat4Identity(), view = mat4Identity(), mvp = mat4Identity();
  let cloudPcx = 1e9, cloudPcz = 1e9;
  const particles = [];
  const stats = { chunks: 0, verts: 0 };

  function compile(type, src){
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error('셰이더 컴파일 실패: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(vsSrc, fsSrc, attrs, unis){
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS))
      throw new Error('셰이더 링크 실패: ' + gl.getProgramInfoLog(p));
    const o = { p, a: {}, u: {} };
    for (const a of attrs) o.a[a] = gl.getAttribLocation(p, a);
    for (const u of unis) o.u[u] = gl.getUniformLocation(p, u);
    return o;
  }

  const WORLD_VS = `
attribute vec3 aPos; attribute vec2 aUV; attribute float aLight; attribute float aBlk;
uniform mat4 uMVP; uniform vec3 uOrigin; uniform vec3 uCamPos;
varying vec2 vUV; varying float vLight; varying float vBlk; varying float vDist;
void main(){
  vec3 wp = aPos + uOrigin;
  gl_Position = uMVP * vec4(wp, 1.0);
  vUV = aUV; vLight = aLight; vBlk = aBlk;
  vDist = distance(wp, uCamPos);
}`;
  const WORLD_FS = `
precision mediump float;
varying vec2 vUV; varying float vLight; varying float vBlk; varying float vDist;
uniform sampler2D uTex; uniform vec3 uAmbient; uniform vec3 uFogColor;
uniform float uFogNear; uniform float uFogFar; uniform float uAlphaTest;
uniform vec2 uUVOff;
void main(){
  vec4 t = texture2D(uTex, vUV + uUVOff);
  if (t.a < uAlphaTest) discard;
  vec3 l = max(uAmbient * vLight, vec3(1.0, 0.9, 0.72) * vBlk); // 하늘빛 vs 따뜻한 블록빛
  vec3 col = t.rgb * l;
  float f = clamp((vDist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  gl_FragColor = vec4(mix(col, uFogColor, f), t.a);
}`;
  const SKY_VS = `
attribute vec2 aP; varying vec2 vP;
void main(){ vP = aP; gl_Position = vec4(aP, 0.999, 1.0); }`;
  const SKY_FS = `
precision mediump float;
varying vec2 vP;
uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUp;
uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSunDir;
uniform float uTanFov; uniform float uAspect; uniform float uNight; uniform float uGlow;
float hash(vec3 p){
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main(){
  vec3 dir = normalize(uFwd + uRight * (vP.x * uTanFov * uAspect) + uUp * (vP.y * uTanFov));
  vec3 col = mix(uTop, uHorizon, pow(1.0 - clamp(dir.y, 0.0, 1.0), 1.5));
  if (dir.y < 0.0) col = mix(uHorizon, uHorizon * 0.55, clamp(-dir.y * 2.0, 0.0, 1.0)); // 지평선 아래는 옅은 안개빛
  float s = max(dot(dir, uSunDir), 0.0);
  col += vec3(1.0, 0.5, 0.22) * pow(s, 6.0) * uGlow;   // 노을
  col += vec3(1.0, 0.85, 0.5) * pow(s, 48.0) * uGlow * 0.7;
  if (uNight > 0.001 && dir.y > -0.05){                 // 별
    vec3 g = floor(dir * 130.0);
    float h = hash(g);
    float d = length(fract(dir * 130.0) - 0.5);
    col += vec3(0.9, 0.92, 1.0) * uNight * step(0.9965, h) * smoothstep(0.5, 0.15, d);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
  const COLOR_VS = `
attribute vec3 aPos;
uniform mat4 uMVP; uniform vec3 uOrigin;
void main(){ gl_Position = uMVP * vec4(aPos + uOrigin, 1.0); }`;
  const COLOR_FS = `
precision mediump float; uniform vec4 uColor;
void main(){ gl_FragColor = uColor; }`;
  const PART_VS = `
attribute vec3 aPos; attribute vec3 aColor; attribute float aSize;
uniform mat4 uMVP; uniform float uScale;
varying vec3 vColor;
void main(){
  gl_Position = uMVP * vec4(aPos, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(gl_Position.w, 0.1), 1.0, 40.0);
  vColor = aColor;
}`;
  const PART_FS = `
precision mediump float; varying vec3 vColor; uniform vec3 uAmbient;
void main(){ gl_FragColor = vec4(vColor * uAmbient, 1.0); }`;

  function init(cv){
    canvas = cv;
    gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL을 사용할 수 없습니다');
    progWorld = program(WORLD_VS, WORLD_FS, ['aPos', 'aUV', 'aLight', 'aBlk'],
      ['uMVP', 'uOrigin', 'uCamPos', 'uTex', 'uAmbient', 'uFogColor', 'uFogNear', 'uFogFar', 'uAlphaTest', 'uUVOff']);
    progSky = program(SKY_VS, SKY_FS, ['aP'],
      ['uFwd', 'uRight', 'uUp', 'uTop', 'uHorizon', 'uSunDir', 'uTanFov', 'uAspect', 'uNight', 'uGlow']);
    progColor = program(COLOR_VS, COLOR_FS, ['aPos'], ['uMVP', 'uOrigin', 'uColor']);
    progPart = program(PART_VS, PART_FS, ['aPos', 'aColor', 'aSize'], ['uMVP', 'uScale', 'uAmbient']);

    atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    skyVbo = gl.createBuffer(); // 전체 화면 삼각형
    gl.bindBuffer(gl.ARRAY_BUFFER, skyVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    hlVbo = gl.createBuffer(); // 블록 하이라이트 (12개 모서리 선)
    const e = 0.004, lo = -e, hi = 1 + e, L = [];
    for (const [a, b] of [
      [[lo,lo,lo],[hi,lo,lo]], [[lo,hi,lo],[hi,hi,lo]], [[lo,lo,hi],[hi,lo,hi]], [[lo,hi,hi],[hi,hi,hi]],
      [[lo,lo,lo],[lo,hi,lo]], [[hi,lo,lo],[hi,hi,lo]], [[lo,lo,hi],[lo,hi,hi]], [[hi,lo,hi],[hi,hi,hi]],
      [[lo,lo,lo],[lo,lo,hi]], [[hi,lo,lo],[hi,lo,hi]], [[lo,hi,lo],[lo,hi,hi]], [[hi,hi,lo],[hi,hi,hi]],
    ]) L.push(...a, ...b);
    gl.bindBuffer(gl.ARRAY_BUFFER, hlVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.STATIC_DRAW);

    celVbo = gl.createBuffer();   // 해/달
    cloudVbo = gl.createBuffer(); // 구름
    partVbo = gl.createBuffer();  // 파티클

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 1);
  }

  function resize(){
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h){
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function uploadChunkMesh(ch, mesh){
    deleteChunkMesh(ch);
    const m = { vboO: null, nO: mesh.opaque.length / VERT_FLOATS, vboW: null, nW: mesh.water.length / VERT_FLOATS };
    if (m.nO){
      m.vboO = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vboO);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.opaque, gl.STATIC_DRAW);
    }
    if (m.nW){
      m.vboW = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vboW);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.water, gl.STATIC_DRAW);
    }
    ch.mesh = m;
  }
  function deleteChunkMesh(ch){
    if (!ch.mesh) return;
    if (ch.mesh.vboO) gl.deleteBuffer(ch.mesh.vboO);
    if (ch.mesh.vboW) gl.deleteBuffer(ch.mesh.vboW);
    ch.mesh = null;
  }

  function bindWorldAttribs(prog){
    const S = VERT_FLOATS * 4;
    gl.enableVertexAttribArray(prog.a.aPos);
    gl.vertexAttribPointer(prog.a.aPos, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(prog.a.aUV);
    gl.vertexAttribPointer(prog.a.aUV, 2, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(prog.a.aLight);
    gl.vertexAttribPointer(prog.a.aLight, 1, gl.FLOAT, false, S, 20);
    gl.enableVertexAttribArray(prog.a.aBlk);
    gl.vertexAttribPointer(prog.a.aBlk, 1, gl.FLOAT, false, S, 24);
  }

  // ===== 구름 =====
  function updateClouds(world, camX, camZ, cloudOff){
    const pcx = Math.floor((camX + cloudOff) / 12), pcz = Math.floor(camZ / 12);
    if (pcx === cloudPcx && pcz === cloudPcz) return;
    cloudPcx = pcx; cloudPcz = pcz;
    const R = 30, v = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++){
      if (fbm2(world.nCloud, (pcx + i) * 0.18, (pcz + j) * 0.18, 2) <= 0.28) continue;
      const x = i * 12, z = j * 12;
      v.push(x, 0, z, x + 12, 0, z, x + 12, 0, z + 12,
             x, 0, z, x + 12, 0, z + 12, x, 0, z + 12);
    }
    cloudCount = v.length / 3;
    gl.bindBuffer(gl.ARRAY_BUFFER, cloudVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
  }

  // ===== 파티클 =====
  function spawnBurst(x, y, z, tileIdx){
    const c = TILE_AVG[tileIdx] || [128, 128, 128];
    for (let i = 0; i < 22; i++){
      const f = 0.75 + Math.random() * 0.5;
      particles.push({
        x: x + 0.2 + Math.random() * 0.6, y: y + 0.2 + Math.random() * 0.6, z: z + 0.2 + Math.random() * 0.6,
        vx: (Math.random() - 0.5) * 4, vy: 1 + Math.random() * 4, vz: (Math.random() - 0.5) * 4,
        life: 0.4 + Math.random() * 0.45,
        r: clamp(c[0] * f, 0, 255) / 255, g: clamp(c[1] * f, 0, 255) / 255, b: clamp(c[2] * f, 0, 255) / 255,
        size: 0.07 + Math.random() * 0.08,
      });
    }
  }
  function updateParticles(dt, world){
    for (let i = particles.length - 1; i >= 0; i--){
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0){ particles.splice(i, 1); continue; }
      p.vy -= 18 * dt;
      const ny = p.y + p.vy * dt;
      if (BLOCKS[world.getBlock(Math.floor(p.x), Math.floor(ny), Math.floor(p.z))].solid){
        p.vy = 0; p.vx *= 0.6; p.vz *= 0.6; // 바닥에 안착
      } else {
        p.y = ny;
      }
      p.x += p.vx * dt; p.z += p.vz * dt;
    }
  }

  function setHeldBlock(id){
    if (heldFor === id) return;
    heldFor = id;
    const data = buildSingleBlockMesh(id);
    heldCount = data.length / VERT_FLOATS;
    if (!heldVbo) heldVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, heldVbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  }

  // ── 파괴 크랙 오버레이 (5단계 큐브 메시 캐시) ──
  const crackVbos = [];
  function crackMesh(stage){
    if (crackVbos[stage]) return crackVbos[stage];
    const tile = TILE['crack' + stage], tx = tile & 15, ty = tile >> 4;
    const out = [];
    for (let f = 0; f < 6; f++){
      for (const i of QUAD_ORDER){
        const c = FACES[f].c[i];
        out.push(c[0], c[1], c[2], (tx + c[3]) / 16, (ty + 1 - c[4]) / 16, 1, 0.4);
      }
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    crackVbos[stage] = { vbo, n: out.length / VERT_FLOATS };
    return crackVbos[stage];
  }

  // ── 아바타용 단위 큐브 (위치만) ──
  let _avatarVbo = null;
  function avatarVbo(){
    if (_avatarVbo) return _avatarVbo;
    const v = [];
    for (let f = 0; f < 6; f++)
      for (const i of QUAD_ORDER){
        const c = FACES[f].c[i];
        v.push(c[0], c[1], c[2]);
      }
    _avatarVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, _avatarVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    return _avatarVbo;
  }

  // ── 드롭 아이템 메시 캐시 ──
  const dropMeshes = new Map();
  function dropMesh(id){
    let m = dropMeshes.get(id);
    if (!m){
      const data = buildSingleBlockMesh(id);
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      m = { vbo, n: data.length / VERT_FLOATS };
      dropMeshes.set(id, m);
    }
    return m;
  }

  // ===== 메인 렌더 =====
  function render(game){
    resize();
    const { world, player } = game;
    const eye = player.eyePos();
    const aspect = canvas.width / canvas.height;
    const fov = player.curFov;
    mat4Perspective(proj, fov, aspect, 0.1, 1000);
    mat4View(view, eye.x, eye.y, eye.z, player.yaw, player.pitch);
    mat4Mul(mvp, proj, view);
    const planes = frustumPlanes(mvp);

    // 낮/밤 상태 (차원별 하늘)
    const dim = game.world.dim || 0;
    const a = (game.time - 0.25) * Math.PI * 2;
    const sun = [Math.cos(a), Math.sin(a), 0.18];
    const sl = Math.hypot(sun[0], sun[1], sun[2]);
    sun[0] /= sl; sun[1] /= sl; sun[2] /= sl;
    let dl = clamp((sun[1] + 0.08) * 5, 0, 1);              // 낮 정도
    let night = clamp(1 - dl * 1.6, 0, 1);
    let glow = clamp(1 - Math.abs(sun[1]) * 3.3, 0, 1) * 0.85 + dl * 0.1;
    const mixc = (n, d) => [lerp(n[0], d[0], dl), lerp(n[1], d[1], dl), lerp(n[2], d[2], dl)];
    let top = mixc([0.012, 0.02, 0.06], [0.42, 0.65, 1.0]);
    let hor = mixc([0.04, 0.06, 0.13], [0.72, 0.84, 0.98]);
    let ambient = mixc([0.26, 0.28, 0.38], [1, 1, 1]);
    let fogNear = CFG.renderDist * CHUNK * 0.55, fogFar = CFG.renderDist * CHUNK - 4;
    if (dim === 1){ // 지옥: 붉은 안개, 해/별 없음
      top = [0.14, 0.03, 0.03]; hor = [0.32, 0.08, 0.06];
      ambient = [0.62, 0.5, 0.48]; night = 0; glow = 0;
      fogNear *= 0.5; fogFar *= 0.75;
    } else if (dim === 2){ // 엔드: 보랏빛 별하늘
      top = [0.02, 0.015, 0.05]; hor = [0.1, 0.07, 0.17];
      ambient = [0.62, 0.58, 0.72]; night = 1; glow = 0;
    }
    if (game.eyeInLava){
      hor = [0.75, 0.25, 0.05];
      fogNear = 0; fogFar = 3.5;
      ambient = [1, 0.7, 0.5];
    } else if (game.eyeInWater){
      hor = [0.03 + dl * 0.03, 0.12 + dl * 0.14, 0.3 + dl * 0.3];
      fogNear = 0; fogFar = 26;
    }

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // --- 하늘 ---
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(progSky.p);
    const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
    const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
    const fwd = [sy * cp, sp, -cy * cp], right = [cy, 0, sy];
    const up = [right[1]*fwd[2] - right[2]*fwd[1], right[2]*fwd[0] - right[0]*fwd[2], right[0]*fwd[1] - right[1]*fwd[0]];
    gl.uniform3fv(progSky.u.uFwd, fwd);
    gl.uniform3fv(progSky.u.uRight, right);
    gl.uniform3fv(progSky.u.uUp, up);
    gl.uniform3fv(progSky.u.uTop, top);
    gl.uniform3fv(progSky.u.uHorizon, hor);
    gl.uniform3fv(progSky.u.uSunDir, sun);
    gl.uniform1f(progSky.u.uTanFov, Math.tan(fov / 2));
    gl.uniform1f(progSky.u.uAspect, aspect);
    gl.uniform1f(progSky.u.uNight, night);
    gl.uniform1f(progSky.u.uGlow, glow);
    gl.bindBuffer(gl.ARRAY_BUFFER, skyVbo);
    gl.enableVertexAttribArray(progSky.a.aP);
    gl.vertexAttribPointer(progSky.a.aP, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // --- 해/달 (사각형, 오버월드 전용) ---
    if (dim === 0){
    gl.useProgram(progColor.p);
    gl.uniformMatrix4fv(progColor.u.uMVP, false, mvp);
    gl.uniform3f(progColor.u.uOrigin, eye.x, eye.y, eye.z);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const cel = [];
    const quadTo = (dir, size) => {
      const t1 = [0, 0, 1];
      const t2 = [dir[1]*t1[2] - dir[2]*t1[1], dir[2]*t1[0] - dir[0]*t1[2], dir[0]*t1[1] - dir[1]*t1[0]];
      const D = 430, s = size;
      const c0 = [dir[0]*D - t1[0]*s - t2[0]*s, dir[1]*D - t1[1]*s - t2[1]*s, dir[2]*D - t1[2]*s - t2[2]*s];
      const c1 = [dir[0]*D + t1[0]*s - t2[0]*s, dir[1]*D + t1[1]*s - t2[1]*s, dir[2]*D + t1[2]*s - t2[2]*s];
      const c2 = [dir[0]*D + t1[0]*s + t2[0]*s, dir[1]*D + t1[1]*s + t2[1]*s, dir[2]*D + t1[2]*s + t2[2]*s];
      const c3 = [dir[0]*D - t1[0]*s + t2[0]*s, dir[1]*D - t1[1]*s + t2[1]*s, dir[2]*D - t1[2]*s + t2[2]*s];
      cel.push(...c0, ...c1, ...c2, ...c0, ...c2, ...c3);
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, celVbo);
    gl.enableVertexAttribArray(progColor.a.aPos);
    gl.vertexAttribPointer(progColor.a.aPos, 3, gl.FLOAT, false, 0, 0);
    quadTo(sun, 34);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cel), gl.DYNAMIC_DRAW);
    gl.uniform4f(progColor.u.uColor, 1.0, lerp(0.6, 0.93, dl), lerp(0.3, 0.72, dl), 1.0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    cel.length = 0;
    quadTo([-sun[0], -sun[1], -sun[2]], 20);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cel), gl.DYNAMIC_DRAW);
    gl.uniform4f(progColor.u.uColor, 0.88, 0.9, 1.0, 0.9);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.disable(gl.BLEND);
    }
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    // --- 지형(불투명 + 컷아웃) ---
    gl.useProgram(progWorld.p);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.uniform1i(progWorld.u.uTex, 0);
    gl.uniformMatrix4fv(progWorld.u.uMVP, false, mvp);
    gl.uniform3f(progWorld.u.uCamPos, eye.x, eye.y, eye.z);
    gl.uniform3fv(progWorld.u.uAmbient, ambient);
    gl.uniform3fv(progWorld.u.uFogColor, hor);
    gl.uniform1f(progWorld.u.uFogNear, fogNear);
    gl.uniform1f(progWorld.u.uFogFar, fogFar);
    gl.uniform1f(progWorld.u.uAlphaTest, 0.5);
    gl.uniform2f(progWorld.u.uUVOff, 0, 0);
    stats.chunks = 0; stats.verts = 0;
    const visible = [];
    for (const ch of world.chunks.values()){
      if (!ch.mesh) continue;
      const x0 = ch.cx * CHUNK, z0 = ch.cz * CHUNK;
      if (!aabbVisible(planes, x0, 0, z0, x0 + CHUNK, WORLD_H, z0 + CHUNK)) continue;
      visible.push(ch);
      if (!ch.mesh.nO) continue;
      gl.uniform3f(progWorld.u.uOrigin, x0, 0, z0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ch.mesh.vboO);
      bindWorldAttribs(progWorld);
      gl.drawArrays(gl.TRIANGLES, 0, ch.mesh.nO);
      stats.chunks++; stats.verts += ch.mesh.nO;
    }

    // --- 파티클 ---
    if (particles.length){
      const buf = new Float32Array(particles.length * 7);
      let n = 0;
      for (const p of particles){
        buf[n++] = p.x; buf[n++] = p.y; buf[n++] = p.z;
        buf[n++] = p.r; buf[n++] = p.g; buf[n++] = p.b; buf[n++] = p.size;
      }
      gl.useProgram(progPart.p);
      gl.uniformMatrix4fv(progPart.u.uMVP, false, mvp);
      gl.uniform1f(progPart.u.uScale, canvas.height / (2 * Math.tan(fov / 2)));
      gl.uniform3fv(progPart.u.uAmbient, ambient);
      gl.bindBuffer(gl.ARRAY_BUFFER, partVbo);
      gl.bufferData(gl.ARRAY_BUFFER, buf, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(progPart.a.aPos);
      gl.vertexAttribPointer(progPart.a.aPos, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(progPart.a.aColor);
      gl.vertexAttribPointer(progPart.a.aColor, 3, gl.FLOAT, false, 28, 12);
      gl.enableVertexAttribArray(progPart.a.aSize);
      gl.vertexAttribPointer(progPart.a.aSize, 1, gl.FLOAT, false, 28, 24);
      gl.drawArrays(gl.POINTS, 0, particles.length);
    }

    // --- 구름 (오버월드 전용) ---
    if (dim === 0) updateClouds(world, eye.x, eye.z, game.tGlobal * 1.5);
    if (dim === 0 && cloudCount){
      gl.useProgram(progColor.p);
      gl.uniformMatrix4fv(progColor.u.uMVP, false, mvp);
      gl.uniform3f(progColor.u.uOrigin, cloudPcx * 12 - game.tGlobal * 1.5, CLOUD_Y, cloudPcz * 12);
      gl.uniform4f(progColor.u.uColor, ambient[0], ambient[1], ambient[2] * 1.05, 0.72);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      gl.depthMask(false);
      gl.bindBuffer(gl.ARRAY_BUFFER, cloudVbo);
      gl.enableVertexAttribArray(progColor.a.aPos);
      gl.vertexAttribPointer(progColor.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, cloudCount);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
    }

    // --- 물 (반투명) ---
    gl.useProgram(progWorld.p);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE); // 수면 아래에서도 보이도록
    const wFrame = (game.tGlobal * 2.5 | 0) % 4;
    gl.uniform2f(progWorld.u.uUVOff, wFrame / 16, 0);
    gl.uniform1f(progWorld.u.uAlphaTest, 0.02);
    for (const ch of visible){
      if (!ch.mesh || !ch.mesh.nW) continue;
      gl.uniform3f(progWorld.u.uOrigin, ch.cx * CHUNK, 0, ch.cz * CHUNK);
      gl.bindBuffer(gl.ARRAY_BUFFER, ch.mesh.vboW);
      bindWorldAttribs(progWorld);
      gl.drawArrays(gl.TRIANGLES, 0, ch.mesh.nW);
    }
    gl.enable(gl.CULL_FACE);

    // --- 드롭 아이템 (회전하며 떠다니는 미니 블록/스프라이트) ---
    if (game.drops && game.drops.length){
      gl.useProgram(progWorld.p);
      gl.enable(gl.BLEND);
      gl.uniform3f(progWorld.u.uOrigin, 0, 0, 0);
      gl.uniform1f(progWorld.u.uAlphaTest, 0.5);
      gl.uniform2f(progWorld.u.uUVOff, 0, 0);
      gl.uniform1f(progWorld.u.uFogNear, 999); // 로컬 좌표라 안개 거리 무의미
      gl.uniform1f(progWorld.u.uFogFar, 1000);
      const T = mat4Identity(), Sm = mat4Identity();
      for (const d of game.drops){
        const m = dropMesh(d.id);
        const bob = Math.sin(d.age * 2.2 + d.phase) * 0.06;
        let M = mat4Identity();
        M = mat4Translate(M, M, d.x, d.y + 0.12 + bob, d.z);
        M = mat4RotateY(M, M, d.age * 1.6 + d.phase);
        const sc = d.id >= 100 ? 0.36 : 0.26;
        Sm.fill(0); Sm[0] = Sm[5] = Sm[10] = sc; Sm[15] = 1;
        M = mat4Mul(M, M, Sm);
        M = mat4Translate(M, M, -0.5, 0, -0.5); // 중심 정렬
        gl.uniformMatrix4fv(progWorld.u.uMVP, false, mat4Mul(T, mvp, M));
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        bindWorldAttribs(progWorld);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
      gl.uniformMatrix4fv(progWorld.u.uMVP, false, mvp);
      gl.disable(gl.BLEND);
    }

    // --- 점화된 TNT (점멸하며 낙하) ---
    if (game.tnts && game.tnts.length){
      gl.useProgram(progWorld.p);
      gl.uniform3f(progWorld.u.uOrigin, 0, 0, 0);
      gl.uniform1f(progWorld.u.uAlphaTest, 0.5);
      gl.uniform2f(progWorld.u.uUVOff, 0, 0);
      gl.uniform1f(progWorld.u.uFogNear, 999);
      gl.uniform1f(progWorld.u.uFogFar, 1000);
      const T = mat4Identity();
      for (const t of game.tnts){
        const m = dropMesh(B.TNT);
        const blink = Math.sin(t.fuse * 12) > 0 ? 1.06 : 1.0; // 점멸 팽창
        let M = mat4Identity();
        M = mat4Translate(M, M, t.x, t.y, t.z);
        const Sm = mat4Identity(); Sm[0] = Sm[5] = Sm[10] = blink;
        M = mat4Mul(M, M, Sm);
        M = mat4Translate(M, M, -0.5, 0, -0.5);
        gl.uniformMatrix4fv(progWorld.u.uMVP, false, mat4Mul(T, mvp, M));
        gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
        bindWorldAttribs(progWorld);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
      gl.uniformMatrix4fv(progWorld.u.uMVP, false, mvp);
    }

    // --- 원격 플레이어 (멀티플레이) ---
    if (game.remotePlayers && game.remotePlayers.size){
      gl.useProgram(progColor.p);
      gl.uniform3f(progColor.u.uOrigin, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, avatarVbo());
      gl.enableVertexAttribArray(progColor.a.aPos);
      gl.vertexAttribPointer(progColor.a.aPos, 3, gl.FLOAT, false, 0, 0);
      const T2 = mat4Identity();
      // 부위: [x폭, y높이, z폭, y오프셋, r, g, b]
      const parts = [
        [0.5, 0.5, 0.5, 1.4, 0.87, 0.68, 0.55],   // 머리
        [0.55, 0.75, 0.3, 0.7, 0.2, 0.65, 0.75],  // 몸통
        [0.24, 0.7, 0.24, 0.0, 0.25, 0.3, 0.55],  // 다리
      ];
      for (const rp of game.remotePlayers.values()){
        if (rp.dim !== undefined && rp.dim !== dim) continue; // 다른 차원
        for (const [sx, sy, sz, oy, r, g, b] of parts){
          let M = mat4Identity();
          M = mat4Translate(M, M, rp.x, rp.y + oy, rp.z);
          M = mat4RotateY(M, M, -rp.yaw);
          const Sm = mat4Identity(); Sm[0] = sx; Sm[5] = sy; Sm[10] = sz;
          M = mat4Mul(M, M, Sm);
          M = mat4Translate(M, M, -0.5, 0, -0.5);
          gl.uniformMatrix4fv(progColor.u.uMVP, false, mat4Mul(T2, mvp, M));
          gl.uniform4f(progColor.u.uColor, r, g, b, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        }
      }
      gl.uniformMatrix4fv(progColor.u.uMVP, false, mvp);
    }

    // --- 몹 ---
    if (game.mobs && game.mobs.length){
      gl.useProgram(progColor.p);
      gl.uniform3f(progColor.u.uOrigin, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, avatarVbo());
      gl.enableVertexAttribArray(progColor.a.aPos);
      gl.vertexAttribPointer(progColor.a.aPos, 3, gl.FLOAT, false, 0, 0);
      const Tm = mat4Identity();
      for (const m of game.mobs){
        if (m.dim !== undefined && m.dim !== dim) continue;
        const dx = m.x - eye.x, dz = m.z - eye.z;
        if (dx * dx + dz * dz > 4900) continue; // 70블록 밖 생략
        const def = MOBS[m.type];
        const dark = dim === 0 ? Math.max(ambient[0], 0.35) : 0.85; // 밤에는 어둡게
        const legSwing = Math.sin(m.walk || 0) * 0.35;
        const flash = m.hurtT > 0 ? 0.6 : 0; // 피격 시 붉게
        const fusePulse = m.fuse ? (Math.sin(m.fuse * 18) > 0 ? 0.7 : 0) : 0; // 크리퍼 점멸
        for (const part of def.parts){
          if (part.wool && m.sheared) continue; // 깎인 양
          let M = mat4Identity();
          M = mat4Translate(M, M, m.x, m.y, m.z);
          M = mat4RotateY(M, M, -m.yaw + Math.PI); // 파트는 -z가 정면
          M = mat4Translate(M, M, part.o[0], part.o[1], part.o[2]);
          if (part.leg) M = mat4RotateX(M, M, legSwing * (part.leg === 1 ? 1 : -1));
          if (part.head) M = mat4RotateX(M, M, Math.sin((m.walk || 0) * 0.5) * 0.06);
          if (part.wing){
            const flap = Math.sin(m.walk || 0) * 0.5;
            const t = mat4Identity(), c = Math.cos(flap * (part.wing === 1 ? 1 : -1)), s = Math.sin(flap * (part.wing === 1 ? 1 : -1));
            t[5] = c; t[6] = s; t[9] = -s; t[10] = c; // 대략적인 퍼덕임
            M = mat4Mul(M, M, t);
          }
          const Sm = mat4Identity();
          Sm[0] = part.s[0]; Sm[5] = part.s[1]; Sm[10] = part.s[2];
          M = mat4Mul(M, M, Sm);
          M = mat4Translate(M, M, -0.5, part.leg ? -1 : part.o[1] > 0 ? -0.5 : 0, -0.5);
          gl.uniformMatrix4fv(progColor.u.uMVP, false, mat4Mul(Tm, mvp, M));
          const r = (part.c[0] / 255) * dark, g2 = (part.c[1] / 255) * dark, b2 = (part.c[2] / 255) * dark;
          gl.uniform4f(progColor.u.uColor,
            Math.min(1, r + flash + fusePulse), Math.min(1, g2 * (1 - flash) + fusePulse), Math.min(1, b2 * (1 - flash) + fusePulse), 1);
          gl.drawArrays(gl.TRIANGLES, 0, 36);
        }
      }
      gl.uniformMatrix4fv(progColor.u.uMVP, false, mvp);
    }

    // --- 채굴 크랙 오버레이 ---
    if (game.mining && game.mining.progress > 0.02){
      const stage = Math.min(4, game.mining.progress * 5 | 0);
      const cm = crackMesh(stage);
      gl.useProgram(progWorld.p);
      gl.enable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-2, -2);
      gl.uniformMatrix4fv(progWorld.u.uMVP, false, mvp);
      gl.uniform3f(progWorld.u.uOrigin, game.mining.x, game.mining.y, game.mining.z);
      gl.uniform1f(progWorld.u.uAlphaTest, 0.1);
      gl.uniform2f(progWorld.u.uUVOff, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, cm.vbo);
      bindWorldAttribs(progWorld);
      gl.drawArrays(gl.TRIANGLES, 0, cm.n);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disable(gl.BLEND);
    }

    // --- 조준 블록 하이라이트 ---
    if (game.target){
      gl.useProgram(progColor.p);
      gl.uniformMatrix4fv(progColor.u.uMVP, false, mvp);
      gl.uniform3f(progColor.u.uOrigin, game.target.x, game.target.y, game.target.z);
      gl.uniform4f(progColor.u.uColor, 0, 0, 0, 0.45);
      gl.lineWidth(2);
      gl.bindBuffer(gl.ARRAY_BUFFER, hlVbo);
      gl.enableVertexAttribArray(progColor.a.aPos);
      gl.vertexAttribPointer(progColor.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 24);
    }

    // --- 손에 든 블록 ---
    if (game.heldId){
      setHeldBlock(game.heldId);
      gl.clear(gl.DEPTH_BUFFER_BIT); // 지형에 가려지지 않게
      const dip = Math.sin(clamp(game.swing, 0, 1) * Math.PI);
      let M = mat4Identity();
      M = mat4Translate(M, M, 0.52, -0.62 - dip * 0.3 + Math.sin(game.bobPhase) * 0.018,
        -0.78 - dip * 0.1);
      M = mat4RotateY(M, M, 0.62 - dip * 0.55);
      M = mat4RotateX(M, M, -dip * 0.75);
      const S = mat4Identity(); S[0] = S[5] = S[10] = 0.32;
      M = mat4Mul(M, M, S);
      const hmvp = mat4Mul(mat4Identity(), proj, M);
      gl.useProgram(progWorld.p);
      gl.uniformMatrix4fv(progWorld.u.uMVP, false, hmvp);
      gl.uniform3f(progWorld.u.uOrigin, 0, 0, 0);
      gl.uniform3f(progWorld.u.uCamPos, 0, 0, 0);
      gl.uniform1f(progWorld.u.uFogNear, 999);
      gl.uniform1f(progWorld.u.uFogFar, 1000);
      gl.uniform1f(progWorld.u.uAlphaTest, 0.02);
      gl.uniform2f(progWorld.u.uUVOff, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, heldVbo);
      bindWorldAttribs(progWorld);
      gl.drawArrays(gl.TRIANGLES, 0, heldCount);
    }
    gl.disable(gl.BLEND);
  }

  return { init, render, uploadChunkMesh, deleteChunkMesh, spawnBurst, updateParticles, stats };
})();
