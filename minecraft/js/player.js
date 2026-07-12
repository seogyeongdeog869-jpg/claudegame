'use strict';
class Player {
  constructor(world){
    this.world = world;
    this.pos = { x: 0.5, y: WORLD_H, z: 0.5 }; // 발 밑 중심
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = 0; this.pitch = 0;
    this.half = 0.3; this.height = 1.8;
    this.onGround = false;
    this.flying = false;
    this.sneaking = false;
    this.sprinting = false;
    this.inWater = false;
    this.wasInWater = false;
    this.keys = {};
    this.hotbar = PALETTE.slice(0, 9);
    this.sel = 0;
    this.curFov = CFG.fov;
    this.bobPhase = 0;
    this.stepDist = 0;
    this.lastSpace = -1;
    this.lastW = -1;
  }
  eyePos(){
    const bob = this.onGround && !this.flying ? Math.sin(this.bobPhase) * 0.055 : 0;
    return { x: this.pos.x, y: this.pos.y + (this.sneaking ? 1.5 : 1.62) + bob, z: this.pos.z };
  }
  lookDir(){
    const cp = Math.cos(this.pitch);
    return { x: Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp };
  }
  heldBlock(){ return this.hotbar[this.sel]; }

  solidAt(bx, by, bz){
    const d = BLOCKS[this.world.getBlock(bx, by, bz)];
    return d.solid;
  }
  // 특정 위치에 몸이 서 있을 발판이 있는가 (웅크리기 낙하 방지용)
  hasSupport(){
    const y = Math.floor(this.pos.y - 0.06);
    const x0 = Math.floor(this.pos.x - this.half), x1 = Math.floor(this.pos.x + this.half);
    const z0 = Math.floor(this.pos.z - this.half), z1 = Math.floor(this.pos.z + this.half);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++)
      if (this.solidAt(x, y, z)) return true;
    return false;
  }

  moveAxis(axis, d){
    if (!d) return;
    const before = this.pos[axis];
    this.pos[axis] += d;
    // 웅크리기: 낭떠러지에서 발이 떨어지는 이동은 취소
    if ((axis === 'x' || axis === 'z') && this.sneaking && !this.flying && this.onGround && !this.hasSupport()){
      this.pos[axis] = before;
      this.vel[axis] = 0;
      return;
    }
    const h = this.height, hf = this.half;
    const minX = this.pos.x - hf, maxX = this.pos.x + hf;
    const minY = this.pos.y, maxY = this.pos.y + h;
    const minZ = this.pos.z - hf, maxZ = this.pos.z + hf;
    let hit = false;
    for (let bx = Math.floor(minX); bx <= Math.floor(maxX); bx++)
      for (let by = Math.floor(minY); by <= Math.floor(maxY); by++)
        for (let bz = Math.floor(minZ); bz <= Math.floor(maxZ); bz++){
          if (!this.solidAt(bx, by, bz)) continue;
          if (bx + 1 <= minX || bx >= maxX || by + 1 <= minY || by >= maxY || bz + 1 <= minZ || bz >= maxZ) continue;
          hit = true;
          if (axis === 'y'){
            if (d < 0){ this.pos.y = Math.max(this.pos.y, by + 1); this.onGround = true; }
            else this.pos.y = Math.min(this.pos.y, by - h - 0.001);
          } else if (axis === 'x'){
            if (d < 0) this.pos.x = Math.max(this.pos.x, bx + 1 + hf + 0.001);
            else this.pos.x = Math.min(this.pos.x, bx - hf - 0.001);
          } else {
            if (d < 0) this.pos.z = Math.max(this.pos.z, bz + 1 + hf + 0.001);
            else this.pos.z = Math.min(this.pos.z, bz - hf - 0.001);
          }
        }
    if (hit) this.vel[axis] = 0;
    return hit;
  }

  updateMedium(){
    const w = this.world, p = this.pos;
    const at = y => w.getBlock(Math.floor(p.x), Math.floor(y), Math.floor(p.z));
    this.inWater = at(p.y + 0.3) === B.WATER || at(p.y + 1.1) === B.WATER;
    this.eyeInWater = at(this.eyePos().y) === B.WATER;
  }

  pressSpace(now){
    if (now - this.lastSpace < 0.28){ // 더블 스페이스 → 비행 토글
      this.flying = !this.flying;
      this.vel.y = 0;
      this.lastSpace = -1;
    } else {
      this.lastSpace = now;
    }
  }
  pressW(now){
    if (now - this.lastW < 0.25) this.sprinting = true; // 더블 W → 달리기
    this.lastW = now;
  }

  tick(dt, now){
    const k = this.keys;
    this.sneaking = !!(k.ShiftLeft || k.ShiftRight);
    if (!(k.KeyW) || this.sneaking) this.sprinting = false;
    if (k.ControlLeft && k.KeyW) this.sprinting = true;

    // 이동 방향 (수평)
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = Math.sin(this.yaw);
    let mx = 0, mz = 0;
    if (k.KeyW){ mx += fx; mz += fz; }
    if (k.KeyS){ mx -= fx; mz -= fz; }
    if (k.KeyA){ mx -= rx; mz -= rz; }
    if (k.KeyD){ mx += rx; mz += rz; }
    const ml = Math.hypot(mx, mz);
    if (ml > 0){ mx /= ml; mz /= ml; }

    let speed = this.flying ? 10.9 : 4.32;
    if (this.sprinting) speed *= 1.3;
    if (this.sneaking && !this.flying) speed *= 0.3;
    if (this.inWater && !this.flying) speed *= 0.55;

    const acc = this.flying ? 7 : this.onGround ? 13 : this.inWater ? 4 : 2.3;
    const t = 1 - Math.exp(-acc * dt);
    this.vel.x += (mx * speed - this.vel.x) * t;
    this.vel.z += (mz * speed - this.vel.z) * t;

    // 수직
    if (this.flying){
      const target = (k.Space ? 9 : 0) + (this.sneaking ? -9 : 0);
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-9 * dt));
    } else if (this.inWater){
      const target = k.Space ? 4.0 : -2.2;
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-3.5 * dt));
    } else {
      this.vel.y -= 32 * dt;
      if (this.vel.y < -60) this.vel.y = -60;
      if (k.Space && this.onGround) this.vel.y = 8.94; // 점프 높이 약 1.25블록
    }

    const wasOnGround = this.onGround;
    this.onGround = false;
    this.moveAxis('y', this.vel.y * dt);
    if (this.flying && this.onGround) this.flying = false; // 착지하면 비행 해제
    // 웅크리기 판정은 이동 전 지면 상태 기준
    const og = this.onGround;
    this.onGround = this.onGround || wasOnGround;
    this.moveAxis('x', this.vel.x * dt);
    this.moveAxis('z', this.vel.z * dt);
    this.onGround = og;

    this.wasInWater = this.inWater;
    this.updateMedium();

    // 발소리/시야 흔들림
    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && hSpeed > 0.5){
      this.bobPhase += hSpeed * dt * 1.9;
      this.stepDist += hSpeed * dt;
      if (this.stepDist > 2.1){
        this.stepDist = 0;
        const below = this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.5), Math.floor(this.pos.z));
        if (below !== B.AIR) Sound.step(BLOCKS[below].mat);
      }
    } else {
      this.bobPhase *= 1 - Math.min(1, dt * 8);
    }
    if (this.inWater && !this.wasInWater && this.vel.y < -3) Sound.splash();

    // 달리기 시야각
    const targetFov = CFG.fov * (this.sprinting ? 1.13 : 1);
    this.curFov += (targetFov - this.curFov) * (1 - Math.exp(-10 * dt));

    // 낙사 방지 (기반암 뚫림 등 비정상 상황)
    if (this.pos.y < -12){
      this.pos.y = WORLD_H + 2;
      this.vel.y = 0;
    }
  }

  // 스폰 지점 탐색 — 바다가 아닌 땅 위
  spawn(){
    let sx = 0, sz = 0;
    for (let i = 0; i < 400; i++){
      const x = ((i * 73) % 257) - 128, z = ((i * 149) % 257) - 128;
      if (this.world.terrainHeight(x, z) >= SEA + 2){ sx = x; sz = z; break; }
    }
    this.pos.x = sx + 0.5; this.pos.z = sz + 0.5;
    this.pos.y = this.world.terrainHeight(sx, sz) + 1;
  }
  // 청크 생성 뒤 실제 지면 위로 스냅
  snapToGround(){
    const x = Math.floor(this.pos.x), z = Math.floor(this.pos.z);
    for (let y = WORLD_H - 1; y >= 0; y--){
      const b = this.world.getBlock(x, y, z);
      if (BLOCKS[b].solid){
        this.pos.y = y + 1;
        return;
      }
    }
  }
}
