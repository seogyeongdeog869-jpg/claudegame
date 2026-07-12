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
    // 인벤토리: 0~8 핫바, 9~35 메인. 슬롯 = null | {id, count, dur?}
    this.inv = new Array(36).fill(null);
    this.sel = 0;
    this.curFov = CFG.fov;
    this.bobPhase = 0;
    this.stepDist = 0;
    this.lastSpace = -1;
    this.lastW = -1;
    // 서바이벌 스탯
    this.health = 20;
    this.hunger = 20;
    this.air = 10;
    this.dead = false;
    this.fallDist = 0;
    this.hurtCooldown = 0;
    this.regenTimer = 0;
    this.starveTimer = 0;
    this.exhaust = 0; // 누적 피로 → 허기 감소
    this.inLava = false;
    this.spawnPoint = null;
  }
  // ── 인벤토리 도우미 ──
  heldItem(){ return this.inv[this.sel]; }
  addItem(id, count){ // 남는 개수 반환
    const max = stackOf(id);
    for (let pass = 0; pass < 2 && count > 0; pass++){
      for (let i = 0; i < 36 && count > 0; i++){
        const s = this.inv[i];
        if (pass === 0 && s && s.id === id && s.count < max && !s.dur){
          const add = Math.min(count, max - s.count);
          s.count += add; count -= add;
        } else if (pass === 1 && !s){
          const add = Math.min(count, max);
          const it = { id, count: add };
          if (id >= 100 && ITEMS[id].tool) it.dur = ITEMS[id].tool.dur;
          this.inv[i] = it;
          count -= add;
        }
      }
    }
    return count;
  }
  consumeHeld(n){
    const s = this.inv[this.sel];
    if (!s) return;
    s.count -= n || 1;
    if (s.count <= 0) this.inv[this.sel] = null;
  }
  damage(amount){
    if (this.dead || amount <= 0 || this.hurtCooldown > 0) return;
    this.health = Math.max(0, this.health - amount);
    this.hurtCooldown = 0.5;
    Sound.hurt();
    if (this.health <= 0) this.dead = true;
  }
  eyePos(){
    const bob = this.onGround && !this.flying ? Math.sin(this.bobPhase) * 0.055 : 0;
    return { x: this.pos.x, y: this.pos.y + (this.sneaking ? 1.5 : 1.62) + bob, z: this.pos.z };
  }
  lookDir(){
    const cp = Math.cos(this.pitch);
    return { x: Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp };
  }
  solidAt(bx, by, bz){
    if (by >= 0 && by < WORLD_H && !this.world.chunks.has(this.world.key(bx >> 4, bz >> 4)))
      return true; // 아직 생성되지 않은 청크는 벽 취급 — 낙사 방지
    return BLOCKS[this.world.getBlock(bx, by, bz)].solid;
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
          const bDef = BLOCKS[this.world.getBlock(bx, by, bz)];
          const bh = bDef ? bDef.boxH : 1; // 반블록 높이
          if (bx + 1 <= minX || bx >= maxX || by + bh <= minY || by >= maxY || bz + 1 <= minZ || bz >= maxZ) continue;
          hit = true;
          if (axis === 'y'){
            if (d < 0){ this.pos.y = Math.max(this.pos.y, by + bh); this.onGround = true; }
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
    const at = y => BLOCKS[w.getBlock(Math.floor(p.x), Math.floor(y), Math.floor(p.z))];
    const low = at(p.y + 0.3), high = at(p.y + 1.1);
    this.inWater = low.fam === 'w' || high.fam === 'w';
    this.inLava = low.fam === 'l' || high.fam === 'l';
    this.onLadder = low.ladder || high.ladder;
    const eyeB = at(this.eyePos().y);
    this.eyeInWater = eyeB.fam === 'w';
    this.eyeInLava = eyeB.fam === 'l';
  }

  pressSpace(now, mode){
    if (mode === 'creative' && now - this.lastSpace < 0.28){ // 더블 스페이스 → 비행 토글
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

  tick(dt, now, mode){
    if (this.dead) return;
    const k = this.keys;
    const survival = mode === 'survival';
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    this.sneaking = !!(k.ShiftLeft || k.ShiftRight);
    if (!(k.KeyW) || this.sneaking) this.sprinting = false;
    if (k.ControlLeft && k.KeyW) this.sprinting = true;
    if (survival && this.hunger <= 6) this.sprinting = false; // 배고프면 못 달림
    if (survival) this.flying = false;

    // 이동 방향 (수평)
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = Math.sin(this.yaw);
    let mx = 0, mz = 0;
    if (k.KeyW){ mx += fx; mz += fz; }
    if (k.KeyS){ mx -= fx; mz -= fz; }
    if (k.KeyA){ mx -= rx; mz -= rz; }
    if (k.KeyD){ mx += rx; mz += rz; }
    if (this.touchMove){ // 모바일 조이스틱 (jx=우, jy=전)
      mx += fx * this.touchMove.jy + rx * this.touchMove.jx;
      mz += fz * this.touchMove.jy + rz * this.touchMove.jx;
      if (Math.hypot(this.touchMove.jx, this.touchMove.jy) > 0.92) this.sprinting = true;
    }
    let ml = Math.hypot(mx, mz);
    if (ml > 1){ mx /= ml; mz /= ml; ml = 1; }

    let speed = this.flying ? 10.9 : 4.32;
    if (this.sprinting) speed *= 1.3;
    if (this.sneaking && !this.flying) speed *= 0.3;
    if (this.inWater && !this.flying) speed *= 0.55;
    if (this.inLava) speed *= 0.3;

    // 얼음 위에서는 미끄러짐, 영혼 모래 위에서는 느려짐
    const below = BLOCKS[this.world.getBlock(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.5), Math.floor(this.pos.z))];
    const onIce = this.onGround && below && below.slippery;
    if (this.onGround && below && below.slow) speed *= 0.45;
    const acc = this.flying ? 7 : onIce ? 2.2 : this.onGround ? 13 : this.inWater ? 4 : 2.3;
    const t = 1 - Math.exp(-acc * dt);
    this.vel.x += (mx * speed - this.vel.x) * t;
    this.vel.z += (mz * speed - this.vel.z) * t;

    // 수직
    if (this.flying){
      const target = (k.Space ? 9 : 0) + (this.sneaking ? -9 : 0);
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-9 * dt));
    } else if (this.onLadder){
      const target = (k.KeyW || k.Space || (this.touchMove && this.touchMove.jy > 0.3)) ? 2.6 : this.sneaking ? -2.6 : -1.4;
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-14 * dt));
      this.fallDist = 0;
    } else if (this.inLava){
      const target = k.Space ? 2.2 : -1.4;
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-4 * dt));
    } else if (this.inWater){
      const target = k.Space ? 4.0 : -2.2;
      this.vel.y += (target - this.vel.y) * (1 - Math.exp(-3.5 * dt));
    } else {
      this.vel.y -= 32 * dt;
      if (this.vel.y < -60) this.vel.y = -60;
      if (k.Space && this.onGround){
        this.vel.y = 8.94; // 점프 높이 약 1.25블록
        this.exhaust += this.sprinting ? 0.8 : 0.2;
      }
    }

    // 낙하 거리 누적 (물/용암/비행은 초기화)
    if (this.flying || this.inWater || this.inLava) this.fallDist = 0;
    else if (this.vel.y < 0) this.fallDist -= this.vel.y * dt;

    const wasOnGround = this.onGround;
    this.onGround = false;
    this.moveAxis('y', this.vel.y * dt);
    if (this.onGround){
      if (survival && this.fallDist > 3.5){
        this.damage(Math.floor(this.fallDist - 3));
        Sound.thump && Sound.thump();
      }
      this.fallDist = 0;
    }
    if (this.flying && this.onGround) this.flying = false; // 착지하면 비행 해제
    // 웅크리기 판정은 이동 전 지면 상태 기준
    const og = this.onGround;
    this.onGround = this.onGround || wasOnGround;
    const hitX = this.moveAxis('x', this.vel.x * dt);
    const hitZ = this.moveAxis('z', this.vel.z * dt);
    this.onGround = og;

    this.wasInWater = this.inWater;
    this.updateMedium();

    // 물/용암에서 벽에 붙어 전진하면 블록 위로 뛰어오르기
    // (약한 부스트는 물 밖으로 나오는 순간 중력에 다시 끌려 실패하므로 점프 수준으로)
    this.swimGrace = (this.inWater || this.inLava) ? 0.25 : Math.max(0, (this.swimGrace || 0) - dt);
    if ((hitX || hitZ) && ml > 0 && this.swimGrace > 0){
      const fx2 = Math.floor(this.pos.x + mx * 0.8), fz2 = Math.floor(this.pos.z + mz * 0.8);
      const fy2 = Math.floor(this.pos.y);
      const wall = this.solidAt(fx2, fy2, fz2) || this.solidAt(fx2, fy2 + 1, fz2);
      const clear = !this.solidAt(fx2, fy2 + 2, fz2);
      if (wall && clear) this.vel.y = Math.max(this.vel.y, 8.2);
    }

    // ── 서바이벌 스탯 ──
    if (survival){
      // 산소
      if (this.eyeInWater){
        this.air -= dt;
        if (this.air <= 0){ this.air = 0; this.damage(1); this.hurtCooldown = Math.max(this.hurtCooldown, 0.9); }
      } else {
        this.air = Math.min(10, this.air + dt * 3);
      }
      // 용암 피해
      if (this.inLava || this.eyeInLava){
        this.damage(4);
        this.hurtCooldown = Math.max(this.hurtCooldown, 0.45);
        this.fallDist = 0;
      }
      // 선인장 접촉 피해
      const hf2 = this.half + 0.08;
      outer:
      for (let bx = Math.floor(this.pos.x - hf2); bx <= Math.floor(this.pos.x + hf2); bx++)
        for (let by = Math.floor(this.pos.y - 0.1); by <= Math.floor(this.pos.y + this.height); by++)
          for (let bz = Math.floor(this.pos.z - hf2); bz <= Math.floor(this.pos.z + hf2); bz++){
            if (BLOCKS[this.world.getBlock(bx, by, bz)].touchDamage){
              this.damage(1);
              break outer;
            }
          }
      // 피로 → 허기
      this.exhaust += dt * (this.sprinting ? 0.12 : 0.008);
      if (this.exhaust >= 4){ this.exhaust = 0; this.hunger = Math.max(0, this.hunger - 1); }
      // 재생/굶주림
      if (this.hunger >= 18 && this.health < 20){
        this.regenTimer += dt;
        if (this.regenTimer > 3){ this.regenTimer = 0; this.health = Math.min(20, this.health + 1); this.exhaust += 1.5; }
      }
      if (this.hunger <= 0){
        this.starveTimer += dt;
        if (this.starveTimer > 4){ this.starveTimer = 0; if (this.health > 2) { this.health -= 1; Sound.hurt(); } }
      }
    }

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

    // 월드 밖 추락: 오버월드는 복귀, 엔드/지옥은 공허 사망
    if (this.pos.y < -12){
      if (this.world.dim && survival){
        this.hurtCooldown = 0;
        this.damage(100);
      } else {
        this.pos.y = WORLD_H + 2;
        this.vel.y = 0;
      }
      this.fallDist = 0;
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
    this.spawnPoint = { x: this.pos.x, y: this.pos.y, z: this.pos.z };
  }
  respawn(){
    const s = this.spawnPoint || { x: 0.5, y: WORLD_H, z: 0.5 };
    this.pos = { x: s.x, y: s.y, z: s.z };
    this.vel = { x: 0, y: 0, z: 0 };
    this.health = 20; this.hunger = 20; this.air = 10;
    this.dead = false; this.fallDist = 0; this.exhaust = 0;
    this.flying = false;
    this.snapToGround();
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
