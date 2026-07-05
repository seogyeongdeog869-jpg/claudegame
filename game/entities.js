/* =====================================================================
   ETHERGARD — entities: Player, Enemy, Boss AI, Projectile, Item, NPC
   Each update(dt, G) where G is the game controller.
   ===================================================================== */
"use strict";

const DIRVEC = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // down,left,right,up
function facingFrom(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 1 : 2;
  return dy < 0 ? 3 : 0;
}

/* ================================================================== */
/* PLAYER                                                             */
/* ================================================================== */
class Player {
  constructor(x, y) {
    this.x = x; this.y = y; this.r = 13; this.dir = 0;
    this.level = 1; this.xp = 0; this.xpNext = 50;
    this.baseHp = 100; this.baseMp = 40; this.baseAtk = 5; this.baseDef = 0;
    this.hp = 100; this.mp = 40; this.gold = 30;
    this.speed = 168;
    this.equip = { weapon: 'rusty_sword', armor: 'cloth_armor', shield: null, acc: null };
    this.inv = [{ id: 'potion_hp', count: 3 }, { id: 'potion_mp', count: 1 }];
    this.animPhase = 0; this.idleT = 0; this.moving = false;
    this.attackT = -1; this.attackDur = 0.30; this.attackCd = 0; this.combo = 0; this.comboTimer = 0;
    this.hitSet = null;
    this.dashT = 0; this.dashCd = 0; this.dashVX = 0; this.dashVY = 0;
    this.invuln = 0; this.hurtFlash = 0;
    this.skill = 0; this.skillCd = { fireball: 0, frost: 0, heal: 0, bolt: 0 };
    this.unlockedSkills = ['fireball'];
    this.dead = false; this.stepT = 0;
    this.aimX = 1; this.aimY = 0;
    this.kx = 0; this.ky = 0;
  }
  get maxHp() { return this.baseHp + this._bonus('hp'); }
  get maxMp() { return this.baseMp + this._bonus('mp'); }
  get atk()   { return this.baseAtk + this.level * 1.5 + this._bonus('atk'); }
  get def()   { return this.baseDef + Math.floor(this.level * 0.5) + this._bonus('def'); }
  get spd()   { return this.speed + this._bonus('spd'); }
  _bonus(stat) {
    let s = 0;
    for (const k of ['weapon', 'armor', 'shield', 'acc']) {
      const id = this.equip[k]; if (id && ITEMS[id] && ITEMS[id][stat]) s += ITEMS[id][stat];
    }
    return s;
  }
  weaponElement() { const w = this.equip.weapon; return w && ITEMS[w] ? ITEMS[w].element : null; }

  addItem(id, n = 1) {
    const def = ITEMS[id];
    if (def && def.stack) {
      const slot = this.inv.find(s => s.id === id);
      if (slot) { slot.count += n; return; }
    }
    this.inv.push({ id, count: n });
  }
  hasItem(id) { return this.inv.some(s => s.id === id); }
  removeItem(id, n = 1) {
    const i = this.inv.findIndex(s => s.id === id);
    if (i < 0) return;
    this.inv[i].count -= n;
    if (this.inv[i].count <= 0) this.inv.splice(i, 1);
  }

  addXp(n, G) {
    this.xp += n;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext; this.level++;
      this.baseHp += 14; this.baseMp += 6; this.baseAtk += 2; this.baseDef += 1;
      this.hp = this.maxHp; this.mp = this.maxMp;
      this.xpNext = Math.floor(50 + this.level * this.level * 12);
      Audio.play('levelup', 0.8);
      FloatText.add(this.x, this.y - 40, "레벨 업!", "#ffd24a", 26, true);
      G.notify(`레벨 ${this.level} 달성!`, "#ffd24a");
      Particles.burst(this.x, this.y, 30, { color: ["#ffd24a", "#fff2b0"], glow: true, spMax: 220, lifeMax: 0.9 });
      // unlock skills by level
      if (this.level >= 3 && !this.unlockedSkills.includes('frost')) { this.unlockedSkills.push('frost'); G.notify('새 마법 습득: 빙결 폭발!', '#7ad2ff'); }
      if (this.level >= 5 && !this.unlockedSkills.includes('heal')) { this.unlockedSkills.push('heal'); G.notify('새 마법 습득: 치유!', '#8fffa8'); }
      if (this.level >= 8 && !this.unlockedSkills.includes('bolt')) { this.unlockedSkills.push('bolt'); G.notify('새 마법 습득: 번개 창!', '#e6ff5a'); }
    }
  }

  attack(G) {
    if (this.attackCd > 0 || this.dashT > 0) return;
    if (this.comboTimer > 0) this.combo = (this.combo + 1) % 3; else this.combo = 0;
    this.attackT = 0; this.attackDur = this.combo === 2 ? 0.36 : 0.28;
    this.attackCd = this.attackDur + 0.06; this.comboTimer = 0.55;
    this.hitSet = new Set();
    // face toward aim
    this.dir = facingFrom(this.aimX, this.aimY);
    Audio.play('swing', 0.5, this.combo === 2 ? 0.85 : 1);
  }

  dash(G) {
    if (this.dashCd > 0 || this.dashT > 0) return;
    let dx = 0, dy = 0;
    if (Input.hold('a', 'arrowleft')) dx -= 1; if (Input.hold('d', 'arrowright')) dx += 1;
    if (Input.hold('w', 'arrowup')) dy -= 1; if (Input.hold('s', 'arrowdown')) dy += 1;
    if (dx === 0 && dy === 0) { const v = DIRVEC[this.dir]; dx = v[0]; dy = v[1]; }
    const m = Math.hypot(dx, dy) || 1;
    this.dashVX = dx / m * 520; this.dashVY = dy / m * 520;
    this.dashT = 0.18; this.dashCd = 0.55; this.invuln = Math.max(this.invuln, 0.26);
    Audio.play('dash', 0.5);
    Particles.burst(this.x, this.y, 8, { color: ["#cfe6ff"], spMax: 60, lifeMax: 0.4, sizeMax: 5 });
  }

  castSkill(G) {
    const id = this.unlockedSkills[this.skill] || this.unlockedSkills[0];
    const sk = SKILLS[id];
    if (!sk || this.skillCd[id] > 0) return;
    if (this.mp < sk.mp) { G.notify('마나가 부족합니다', '#8ab0ff'); Audio.play('menu', 0.3); return; }
    this.mp -= sk.mp; this.skillCd[id] = sk.cd;
    Audio.play(sk.sfx || 'cast', 0.6);
    const ang = Math.atan2(this.aimY, this.aimX);
    if (sk.type === 'projectile') {
      G.spawnProjectile(this.x, this.y - 16, ang, sk, 'player');
      Particles.burst(this.x + Math.cos(ang) * 16, this.y - 16 + Math.sin(ang) * 16, 8, { color: [sk.color], glow: true, spMax: 90, lifeMax: 0.4 });
    } else if (sk.type === 'nova') {
      for (const e of G.enemies) {
        if (!e.dead && dist(e.x, e.y, this.x, this.y) < sk.range) {
          e.takeDamage(sk.dmg + this.atk * 0.4, G, this.x, this.y, 180);
          e.slow = sk.slow;
        }
      }
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU;
        Particles.spawn({ x: this.x, y: this.y - 14, vx: Math.cos(a) * sk.range * 2, vy: Math.sin(a) * sk.range * 2,
          life: 0.4, size: 6, color: "#9fe4ff", glow: true, shape: 'circle', drag: 0.86 }); }
      Camera.shake(6);
    } else if (sk.type === 'heal') {
      const amt = sk.amount + this.level * 3;
      this.hp = Math.min(this.maxHp, this.hp + amt);
      FloatText.add(this.x, this.y - 40, "+" + amt, "#8fffa8", 22);
      Particles.burst(this.x, this.y - 14, 20, { color: ["#8fffa8", "#e0ffe8"], glow: true, grav: -60, spMax: 80, lifeMax: 0.9 });
    }
  }

  useConsumable(id, G) {
    const def = ITEMS[id]; if (!def) return;
    let used = false;
    if (def.heal) { const before = this.hp; this.hp = Math.min(this.maxHp, this.hp + def.heal);
      if (this.hp > before) { FloatText.add(this.x, this.y - 40, "+" + (this.hp - before | 0), "#8fffa8", 20); used = true; } }
    if (def.mp) { const before = this.mp; this.mp = Math.min(this.maxMp, this.mp + def.mp);
      if (this.mp > before) { FloatText.add(this.x, this.y - 24, "+" + (this.mp - before | 0), "#8ab0ff", 20); used = true; } }
    if (used || def.heal || def.mp) {
      this.removeItem(id, 1); Audio.play(def.sfx || 'potion', 0.6);
      Particles.burst(this.x, this.y - 14, 12, { color: ["#fff"], glow: true, grav: -40 });
    }
  }

  takeDamage(dmg, G, srcx, srcy) {
    if (this.invuln > 0 || this.dead) return;
    const d = Math.max(1, Math.round(dmg - this.def * 0.6));
    this.hp -= d; this.invuln = 0.7; this.hurtFlash = 0.4;
    FloatText.add(this.x, this.y - 36, "-" + d, "#ff6a6a", 22);
    Audio.play('hurt', 0.6);
    Camera.shake(7); Time.freeze(0.04);
    if (srcx != null) { const a = angleTo(srcx, srcy, this.x, this.y); this.kx = Math.cos(a) * 220; this.ky = Math.sin(a) * 220; }
    Particles.burst(this.x, this.y - 14, 8, { color: ["#ff5555", "#ffaaaa"], spMax: 140 });
    if (this.hp <= 0) { this.hp = 0; this.dead = true; G.onPlayerDeath(); }
  }

  update(dt, G) {
    if (this.dead) return;
    this.idleT += dt;
    for (const k in this.skillCd) if (this.skillCd[k] > 0) this.skillCd[k] -= dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    if (this.comboTimer > 0) this.comboTimer -= dt; else this.combo = 0;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt * 2.5;

    // aim toward mouse (world)
    const mwx = Input.mouse.x + Camera.vx, mwy = Input.mouse.y + Camera.vy;
    const adx = mwx - this.x, ady = mwy - (this.y - 16);
    if (Math.hypot(adx, ady) > 4) { const m = Math.hypot(adx, ady); this.aimX = adx / m; this.aimY = ady / m; }

    // movement
    let dx = 0, dy = 0;
    if (this.dashT > 0) {
      this.dashT -= dt;
      World.move(G.map, this, this.dashVX * dt, this.dashVY * dt);
      this.moving = true;
    } else {
      if (Input.hold('a', 'arrowleft')) dx -= 1; if (Input.hold('d', 'arrowright')) dx += 1;
      if (Input.hold('w', 'arrowup')) dy -= 1; if (Input.hold('s', 'arrowdown')) dy += 1;
      const m = Math.hypot(dx, dy);
      this.moving = m > 0 && this.attackT < 0;
      if (m > 0) {
        dx /= m; dy /= m;
        if (this.attackT < 0) this.dir = facingFrom(dx, dy);
        const sp = this.spd * (this.attackT >= 0 ? 0.35 : 1);
        World.move(G.map, this, dx * sp * dt, dy * sp * dt);
        this.animPhase += dt * 10;
        this.stepT -= dt; if (this.stepT <= 0) { this.stepT = 0.28; Audio.play('step', 0.18); }
      }
    }
    // knockback decay
    if (Math.abs(this.kx) + Math.abs(this.ky) > 4) {
      World.move(G.map, this, this.kx * dt, this.ky * dt);
      this.kx *= 0.82; this.ky *= 0.82;
    }
    // lava/hazard damage
    const t = World.tileAt(G.map, this.x, this.y);
    if (t.damage && this.invuln <= 0) this.takeDamage(t.damage, G, this.x, this.y - 40);

    // attack progression + hit detection
    if (this.attackT >= 0) {
      this.attackT += dt / this.attackDur;
      if (this.attackT >= 0.15 && this.attackT <= 0.75) this._doHit(G);
      if (this.attackT >= 1) this.attackT = -1;
    }
    // mp regen
    this.mp = Math.min(this.maxMp, this.mp + dt * 2.2);
  }

  _doHit(G) {
    const v = DIRVEC[this.dir]; const reach = 62 + this.combo * 6;
    const cx = this.x + v[0] * 26, cy = (this.y - 16) + v[1] * 26;
    const comboMult = [1, 1.05, 1.5][this.combo];
    const elem = this.weaponElement();
    for (const e of G.enemies) {
      if (e.dead || this.hitSet.has(e)) continue;
      const d = dist(cx, cy, e.x, e.y - 12);
      if (d > reach + e.r) continue;
      // arc check
      const to = angleTo(this.x, this.y - 16, e.x, e.y - 12);
      const fa = Math.atan2(v[1], v[0]);
      let diff = Math.abs(((to - fa + Math.PI) % TAU) - Math.PI);
      if (diff > 1.4) continue;
      this.hitSet.add(e);
      const crit = chance(0.14 + this.level * 0.004);
      let dmg = this.atk * comboMult * rand(0.9, 1.12);
      if (crit) dmg *= 1.75;
      e.takeDamage(dmg, G, this.x, this.y, 260 + this.combo * 60, crit, elem);
      // impact fx
      const hx = e.x, hy = e.y - 14;
      Particles.burst(hx, hy, crit ? 14 : 8, { color: crit ? ["#fff2b0", "#ffcf3a"] : ["#ffffff", "#ffd0a0"], glow: true, spMax: crit ? 220 : 150 });
      Particles.spawn({ x: hx, y: hy, vx: v[0] * 120, vy: v[1] * 120, life: 0.18, size: 14, color: "#ffffff", glow: true, shape: 'spark', rot: fa, drag: 0.8 });
      Camera.shake(crit ? 9 : 5); Time.freeze(crit ? 0.07 : 0.035);
      Audio.play('hit', 0.5, crit ? 0.8 : 1);
      if (elem === 'fire') Particles.burst(hx, hy, 8, { color: ["#ff8a2a", "#ffd24a"], glow: true, grav: -60 });
    }
  }

  draw(ctx, G) {
    const sx = this.x - Camera.vx, sy = this.y - Camera.vy;
    // dash trail
    if (this.dashT > 0) { ctx.globalAlpha = 0.3; ctx.fillStyle = "#8ecbff";
      ell(ctx, sx - this.dashVX * 0.02, sy - this.dashVY * 0.02 - 18, 24, 34, "#8ecbff"); ctx.globalAlpha = 1; }
    ctx.globalAlpha = (this.invuln > 0 && Math.floor(this.invuln * 20) % 2) ? 0.5 : 1;
    Sprites.hero(ctx, sx, sy, {
      dir: this.dir, moving: this.moving, walkPhase: this.animPhase, idleT: this.idleT,
      attackT: this.attackT >= 0 ? clamp(this.attackT, 0, 1) : -1,
      hurt: Math.max(0, this.hurtFlash), scale: 1,
      equip: { element: this.weaponElement() },
    });
    ctx.globalAlpha = 1;
  }
}

/* ================================================================== */
/* ENEMY                                                              */
/* ================================================================== */
class Enemy {
  constructor(type, x, y) {
    const d = ENEMIES[type];
    this.type = type; this.def = d;
    this.x = x; this.y = y; this.r = d.r; this.dir = 0;
    this.hp = d.hp; this.maxHp = d.hp;
    this.palette = d.palette;
    this.animT = rand(0, 10); this.walkPhase = 0; this.moving = false;
    this.state = 'idle'; this.timer = rand(0, 2);
    this.attackT = -1; this.attackCd = rand(0.5, 1.5);
    this.kx = 0; this.ky = 0; this.hurtFlash = 0; this.slow = 0;
    this.dead = false; this.hasHit = false;
    this.boss = d.boss || false;
    this.spawnAnim = 0.4;
    this.telegraph = 0; this.charging = false; this.chargeVX = 0; this.chargeVY = 0;
    this.phase = 1; this.actionCd = 2.0; this.hopCd = rand(0.3, 1);
  }

  takeDamage(dmg, G, srcx, srcy, kb = 200, crit = false, elem = null) {
    if (this.dead) return;
    let d = Math.max(1, Math.round(dmg - this.def.def * 0.5));
    if (elem === 'fire' && this.def.name.includes('슬라임')) d = Math.round(d * 1.3);
    this.hp -= d; this.hurtFlash = 1;
    FloatText.add(this.x, this.y - this.def.h - 4, (crit ? "" : "") + d, crit ? "#ffe14a" : "#ffffff", crit ? 30 : 22, crit);
    if (srcx != null) { const a = angleTo(srcx, srcy, this.x, this.y);
      this.kx += Math.cos(a) * kb; this.ky += Math.sin(a) * kb; }
    Audio.play('ehit', 0.4, 1 + rand(-0.1, 0.1));
    if (this.hp <= 0) this._die(G);
  }
  _die(G) {
    this.dead = true;
    Audio.play('death', 0.5);
    Particles.burst(this.x, this.y - this.def.h * 0.4, this.boss ? 60 : 18,
      { color: [this.palette[0], this.palette[1], "#ffffff"], glow: true, spMax: this.boss ? 320 : 180, lifeMax: this.boss ? 1.2 : 0.7 });
    G.onEnemyKilled(this);
  }

  update(dt, G) {
    if (this.dead) return;
    this.animT += dt;
    if (this.spawnAnim > 0) { this.spawnAnim -= dt; }
    if (this.hurtFlash > 0) this.hurtFlash -= dt * 3;
    if (this.slow > 0) this.slow -= dt;
    if (this.attackCd > 0) this.attackCd -= dt;
    const p = G.player;
    const dToP = dist(this.x, this.y, p.x, p.y);
    const spdMul = this.slow > 0 ? 0.45 : 1;

    // knockback
    if (Math.abs(this.kx) + Math.abs(this.ky) > 6) {
      World.move(G.map, this, this.kx * dt, this.ky * dt);
      this.kx *= 0.80; this.ky *= 0.80; this.moving = false;
      return;
    }

    if (this.boss) { this._boss(dt, G, p, dToP); return; }

    const beh = this.def.behavior;
    this.moving = false;
    const aggro = beh === 'ranged' ? 420 : 340;
    const chase = () => {
      const a = angleTo(this.x, this.y, p.x, p.y);
      const sp = this.def.spd * spdMul;
      World.move(G.map, this, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt);
      this.dir = facingFrom(Math.cos(a), Math.sin(a)); this.walkPhase += dt * 9; this.moving = true;
    };

    if (beh === 'hop') {
      if (dToP < aggro) {
        this.hopCd -= dt;
        if (this.hopCd <= 0 && dToP > 22) {
          const a = angleTo(this.x, this.y, p.x, p.y);
          this.kx = Math.cos(a) * 150; this.ky = Math.sin(a) * 150; this.hopCd = rand(0.6, 1.1);
          this.dir = facingFrom(Math.cos(a), Math.sin(a));
        }
      }
      this._contactDmg(G, p, dToP);
    } else if (beh === 'chase') {
      if (dToP < aggro) {
        if (dToP > 34) chase();
        else this._meleeSwing(dt, G, p, dToP);
      }
    } else if (beh === 'flit') {
      if (dToP < aggro) {
        const a = angleTo(this.x, this.y, p.x, p.y) + Math.sin(this.animT * 4) * 0.7;
        const sp = this.def.spd * spdMul;
        World.move(G.map, this, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt);
        this.walkPhase += dt * 12; this.moving = true;
      }
      this._contactDmg(G, p, dToP);
    } else if (beh === 'ranged') {
      if (dToP < aggro) {
        const a = angleTo(this.x, this.y, p.x, p.y);
        // keep distance ~220
        if (dToP < 180) { World.move(G.map, this, -Math.cos(a) * this.def.spd * spdMul * dt, -Math.sin(a) * this.def.spd * spdMul * dt); this.moving = true; this.walkPhase += dt * 8; }
        else if (dToP > 300) { chase(); }
        this.dir = facingFrom(Math.cos(a), Math.sin(a));
        if (this.attackCd <= 0) {
          this.attackCd = rand(1.6, 2.4); this.attackT = 0;
          const sk = { dmg: this.def.atk, speed: 300, radius: 9, color: this.def.projColor || "#c86aff", element: 'dark' };
          G.spawnProjectile(this.x, this.y - 20, a, sk, 'enemy');
          Audio.play('cast', 0.35);
        }
      }
    } else if (beh === 'brute') {
      if (dToP < aggro) {
        if (this.telegraph > 0) {
          this.telegraph -= dt;
          if (this.telegraph <= 0) {
            // slam
            const a = angleTo(this.x, this.y, p.x, p.y);
            this.chargeVX = Math.cos(a) * 360; this.chargeVY = Math.sin(a) * 360; this.charging = 0.28; this.attackT = 0;
            Audio.play('swing', 0.5, 0.7);
          }
        } else if (this.charging > 0) {
          this.charging -= dt;
          World.move(G.map, this, this.chargeVX * dt, this.chargeVY * dt);
          this.moving = true; this.walkPhase += dt * 10;
          if (dToP < 40 && this.attackT >= 0) { this._contactDmg(G, p, dToP, 1.4); }
        } else if (this.attackCd <= 0 && dToP < 120) {
          this.telegraph = 0.6; this.attackCd = rand(1.8, 2.6);
        } else if (dToP > 44) chase();
      }
    }
    if (this.attackT >= 0) { this.attackT += dt * 3; if (this.attackT >= 1) this.attackT = -1; }
  }

  _meleeSwing(dt, G, p, dToP) {
    this.dir = facingFrom(p.x - this.x, p.y - this.y);
    if (this.attackCd <= 0) {
      this.attackT = 0; this.attackCd = rand(0.9, 1.5); this.hasHit = false;
    }
    if (this.attackT >= 0 && this.attackT > 0.3 && !this.hasHit && dToP < 46) {
      this.hasHit = true;
      p.takeDamage(this.def.atk, G, this.x, this.y);
    }
  }
  _contactDmg(G, p, dToP, mult = 1) {
    if (dToP < this.r + p.r + 4 && p.invuln <= 0) {
      p.takeDamage(this.def.atk * mult, G, this.x, this.y);
    }
  }

  /* ---- BOSS AI ---- */
  _boss(dt, G, p, dToP) {
    this.animT += 0; this.walkPhase += dt * 4;
    const hpr = this.hp / this.maxHp;
    this.phase = hpr < 0.34 ? 3 : hpr < 0.66 ? 2 : 1;
    this.actionCd -= dt;
    if (this.attackT >= 0) { this.attackT += dt * 1.6; if (this.attackT >= 1) this.attackT = -1; }

    if (this.telegraph > 0) {
      this.telegraph -= dt;
      Particles.spawn({ x: this.x + rand(-30, 30), y: this.y - 40 + rand(-30, 30), vx: 0, vy: -40, life: 0.3, size: 6, color: "#ff3a6a", glow: true });
      if (this.telegraph <= 0) {
        const a = angleTo(this.x, this.y, p.x, p.y);
        this.chargeVX = Math.cos(a) * 520; this.chargeVY = Math.sin(a) * 520; this.charging = 0.4;
        Audio.play('roar', 0.6);
      }
      return;
    }
    if (this.charging > 0) {
      this.charging -= dt;
      World.move(G.map, this, this.chargeVX * dt, this.chargeVY * dt);
      Particles.burst(this.x, this.y - 20, 3, { color: ["#b23cff", "#ff3a6a"], glow: true, spMax: 60 });
      if (dToP < this.r + p.r + 10 && p.invuln <= 0) p.takeDamage(this.def.atk * 1.2, G, this.x, this.y);
      return;
    }

    // pick action
    if (this.actionCd <= 0) {
      const roll = Math.random();
      const speed = this.phase === 3 ? 1.0 : this.phase === 2 ? 0.8 : 0.6;
      if (roll < 0.32) {
        // charge telegraph
        this.telegraph = this.phase === 3 ? 0.5 : 0.75; this.attackT = 0;
      } else if (roll < 0.66) {
        // projectile ring / spread
        this.attackT = 0;
        const n = this.phase === 3 ? 16 : this.phase === 2 ? 12 : 8;
        const base = angleTo(this.x, this.y, p.x, p.y);
        for (let i = 0; i < n; i++) {
          const a = this.phase >= 2 ? (i / n) * TAU : base + (i - n / 2) * 0.22;
          const sk = { dmg: this.def.atk * 0.8, speed: 240 + this.phase * 30, radius: 12, color: "#c04aff", element: 'dark' };
          G.spawnProjectile(this.x, this.y - 24, a, sk, 'enemy');
        }
        Audio.play('cast', 0.5, 0.7);
      } else if (this.phase === 3 && roll < 0.86) {
        // summon minions
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * TAU;
          G.spawnEnemy(pick(['bat', 'wraith']), this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 90);
        }
        Audio.play('roar', 0.6); FloatText.add(this.x, this.y - 110, "소환!", "#c86aff", 24, true);
      } else {
        // approach
        this.attackT = 0;
      }
      this.actionCd = (this.phase === 3 ? 1.6 : this.phase === 2 ? 2.1 : 2.6) / 1;
    } else {
      // slow approach toward player
      if (dToP > 70) {
        const a = angleTo(this.x, this.y, p.x, p.y);
        const sp = this.def.spd * (this.phase * 0.35) ;
        World.move(G.map, this, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt);
      } else if (dToP < this.r + p.r + 6 && p.invuln <= 0) {
        p.takeDamage(this.def.atk, G, this.x, this.y);
      }
    }
  }

  draw(ctx, G) {
    const sx = this.x - Camera.vx, sy = this.y - Camera.vy;
    if (this.spawnAnim > 0) { ctx.globalAlpha = 1 - this.spawnAnim / 0.4; }
    // telegraph ring
    if (this.telegraph > 0) {
      ctx.strokeStyle = rgba(255, 60, 100, 0.6); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy - this.def.h * 0.3, this.r + 20 + Math.sin(nowMs() / 60) * 4, 0, TAU); ctx.stroke();
    }
    const fn = Sprites[this.type] || Sprites.goblin;
    fn(ctx, sx, sy, { palette: this.palette, animT: this.animT, moving: this.moving,
      walkPhase: this.walkPhase, attackT: this.attackT >= 0 ? clamp(this.attackT, 0, 1) : -1,
      hurt: Math.max(0, this.hurtFlash) });
    ctx.globalAlpha = 1;
    // hp bar
    if (!this.boss && this.hp < this.maxHp) {
      const w = this.def.h * 0.9, hh = this.def.h + 14;
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx - w / 2 - 1, sy - hh - 1, w + 2, 6);
      ctx.fillStyle = "#e04a4a"; ctx.fillRect(sx - w / 2, sy - hh, w * (this.hp / this.maxHp), 4);
    }
  }
}

/* ================================================================== */
/* PROJECTILE                                                         */
/* ================================================================== */
class Projectile {
  constructor(x, y, ang, sk, side) {
    this.x = x; this.y = y; this.side = side;
    this.vx = Math.cos(ang) * (sk.speed || 400);
    this.vy = Math.sin(ang) * (sk.speed || 400);
    this.dmg = sk.dmg; this.r = sk.radius || 9; this.color = sk.color || "#fff";
    this.life = sk.life || 2.2; this.t = 0; this.dead = false;
    this.pierce = sk.pierce || 0; this.hitSet = new Set();
    this.element = sk.element; this.ang = ang;
  }
  update(dt, G) {
    this.t += dt; if (this.t >= this.life) { this.dead = true; return; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    Particles.spawn({ x: this.x, y: this.y, vx: rand(-20, 20), vy: rand(-20, 20), life: 0.3, size: this.r * 0.7, color: this.color, glow: true, shape: 'circle', drag: 0.85 });
    if (World.solidAt(G.map, this.x, this.y)) { this._impact(G); return; }
    if (this.side === 'player') {
      for (const e of G.enemies) {
        if (e.dead || this.hitSet.has(e)) continue;
        if (dist(this.x, this.y, e.x, e.y - 12) < this.r + e.r) {
          const crit = chance(0.12);
          e.takeDamage(this.dmg * (crit ? 1.7 : 1) * rand(0.9, 1.1), G, this.x - this.vx * 0.01, this.y - this.vy * 0.01, 180, crit, this.element);
          this.hitSet.add(e);
          Camera.shake(4); Audio.play('hit', 0.4);
          if (this.pierce > 0) { this.pierce--; } else { this._impact(G); return; }
        }
      }
    } else {
      const p = G.player;
      if (!p.dead && p.invuln <= 0 && dist(this.x, this.y, p.x, p.y - 12) < this.r + p.r) {
        p.takeDamage(this.dmg, G, this.x, this.y); this._impact(G); return;
      }
    }
  }
  _impact(G) {
    this.dead = true;
    Particles.burst(this.x, this.y, 12, { color: [this.color, "#ffffff"], glow: true, spMax: 160 });
    if (this.element === 'fire' || this.dmg > 20) { Audio.play('explode', 0.4); Camera.shake(4); }
  }
  draw(ctx) {
    const sx = this.x - Camera.vx, sy = this.y - Camera.vy;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ell(ctx, sx, sy, this.r * 3.2, this.r * 3.2, rgba(255, 255, 255, 0.12));
    ctx.fillStyle = this.color; ell(ctx, sx, sy, this.r * 2, this.r * 2, this.color);
    ctx.fillStyle = "#ffffff"; ell(ctx, sx, sy, this.r, this.r, "#ffffff");
    ctx.restore();
  }
}

/* ================================================================== */
/* GROUND ITEM (coin / drops)                                         */
/* ================================================================== */
class GroundItem {
  constructor(x, y, kind, amount = 1) {
    this.x = x; this.y = y; this.kind = kind; this.amount = amount;
    this.z = 18; this.vz = rand(120, 200); this.vx = rand(-60, 60); this.vy = rand(-60, 60);
    this.t = 0; this.dead = false; this.r = 12; this.magnet = false;
  }
  update(dt, G) {
    this.t += dt;
    const p = G.player;
    const d = dist(this.x, this.y, p.x, p.y);
    if (this.t > 0.3 && d < 90) this.magnet = true;
    if (this.magnet) {
      const a = angleTo(this.x, this.y, p.x, p.y);
      this.x += Math.cos(a) * 320 * dt; this.y += Math.sin(a) * 320 * dt;
    } else {
      this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= 0.9; this.vy *= 0.9;
    }
    this.z += this.vz * dt; this.vz -= 520 * dt; if (this.z < 0) { this.z = 0; this.vz *= -0.4; }
    if (this.t > 0.3 && d < p.r + 10) { this._pickup(G); }
    if (this.t > 30) this.dead = true;
  }
  _pickup(G) {
    this.dead = true; const p = G.player;
    if (this.kind === 'coin') { p.gold += this.amount; Audio.play('coin', 0.4); FloatText.add(p.x, p.y - 44, "+" + this.amount + "G", "#ffd24a", 18); }
    else { p.addItem(this.kind, this.amount); Audio.play('pickup', 0.5);
      FloatText.add(p.x, p.y - 44, ITEMS[this.kind] ? ITEMS[this.kind].name : this.kind, itemColor(this.kind), 18);
      G.notify('획득: ' + (ITEMS[this.kind] ? ITEMS[this.kind].name : this.kind), itemColor(this.kind)); }
    Particles.burst(this.x, this.y - this.z, 6, { color: ["#fff"], glow: true });
  }
  draw(ctx) {
    const sx = this.x - Camera.vx, sy = this.y - Camera.vy - this.z;
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ell(ctx, sx, this.y - Camera.vy, 16, 7, "rgba(0,0,0,0.3)");
    const bob = Math.sin(this.t * 5) * 2;
    if (this.kind === 'coin') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ell(ctx, sx, sy + bob, 20, 20, rgba(255, 210, 80, 0.25)); ctx.restore();
      const im = Assets.img['i_coin']; if (im) ctx.drawImage(im, sx - 12, sy - 12 + bob, 24, 24);
      else { ctx.fillStyle = "#ffd24a"; ell(ctx, sx, sy + bob, 16, 16, "#ffd24a"); }
    } else {
      const it = ITEMS[this.kind]; const im = it && Assets.img[it.icon];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ell(ctx, sx, sy + bob, 22, 22, rgba(255, 255, 255, 0.15)); ctx.restore();
      if (im) ctx.drawImage(im, sx - 14, sy - 14 + bob, 28, 28);
    }
  }
}

/* ================================================================== */
/* NPC (static, talkable)                                             */
/* ================================================================== */
class Npc {
  constructor(def) { Object.assign(this, def); this.idleT = rand(0, 10); this.r = 16; }
  update(dt) { this.idleT += dt; }
  draw(ctx) {
    if (this.invisible) return;
    const sx = this.x - Camera.vx, sy = this.y - Camera.vy;
    const fn = Sprites[this.type]; if (fn) fn(ctx, sx, sy, { idleT: this.idleT });
    // name floats when near handled by game; small "!" if quest? skip
  }
}
