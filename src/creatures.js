/* ============================================================================
 * 심연 · ABYSS — creatures.js
 * Sea life and loot. Each entity owns its behaviour (update), its look (draw),
 * optional light emission and an optional sonar response. The Entities manager
 * is a spawn director that keeps the area around the submarine populated
 * according to depth, and routes collisions / collection / sonar to the sub.
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const M = SD.M;

  /* ----------------------------------------------------- loot definitions */
  const LOOT = {
    pearl:    { tier: 0, col: [230, 245, 255], min: 8,   max: 16,  r: 7,  name: "진주" },
    gold:     { tier: 1, col: [255, 214, 96],  min: 22,  max: 46,  r: 8,  name: "사금" },
    crystal:  { tier: 1, col: [140, 230, 255], min: 44,  max: 92,  r: 9,  name: "수정" },
    specimen: { tier: 2, col: [180, 130, 255], min: 70,  max: 170, r: 10, name: "희귀 표본" },
    relic:    { tier: 2, col: [120, 255, 200], min: 110, max: 240, r: 11, name: "고대 유물" },
  };

  /* ============================================================ TREASURE */
  class Treasure {
    constructor(x, y, kind, depth) {
      const d = LOOT[kind];
      this.kind = "treasure"; this.lkind = kind; this.def = d;
      this.x = x; this.y = y; this.r = d.r;
      this.tier = d.tier;
      const mult = 1 + depth / 760;
      this.value = Math.round(SD.rand.range(d.min, d.max) * mult);
      this.bob = SD.rand() * M.TAU; this.spin = SD.rand.range(-1, 1);
      this.scanned = false; this.dead = false; this.pull = 0;
    }
    update(dt, game) {
      this.bob += dt * 1.6;
      const s = game.sub;
      const dist = M.dist(this.x, this.y, s.x, s.y);
      if (dist < s.collectR) {                       // magnet
        const k = 1 - dist / s.collectR;
        const a = M.ang(this.x, this.y, s.x, s.y);
        this.x += Math.cos(a) * 220 * k * k * dt;
        this.y += Math.sin(a) * 220 * k * k * dt;
        this.pull = k;
      } else this.pull *= 0.9;
      if (dist < s.r + 6) {
        game.collect(this.value, this.tier, this.x, this.y, this.def.name);
        game.ents.addSpark(this.x, this.y, this.def.col, 12);
        this.dead = true;
      }
    }
    light(lights) {
      const p = this.scanned ? 0.5 : 0.16;
      lights.push({ x: this.x, y: this.y, r: 34 + (this.scanned ? 22 : 0), power: p, color: this.def.col });
    }
    onSonar() { this.scanned = true; }
    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y + Math.sin(this.bob) * 3;
      const c = this.def.col;
      ctx.save();
      ctx.translate(sx, sy);
      // glow
      ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, this.r * (this.scanned ? 3.4 : 2.2));
      gr.addColorStop(0, SD.C.rgba(c[0], c[1], c[2], this.scanned ? 0.6 : 0.32));
      gr.addColorStop(1, SD.C.rgba(c[0], c[1], c[2], 0));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, this.r * (this.scanned ? 3.4 : 2.2), 0, M.TAU); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      // body — a faceted gem
      ctx.rotate(this.bob * 0.2 * this.spin);
      ctx.beginPath();
      const v = this.tier + 4;
      for (let i = 0; i < v; i++) {
        const a = (i / v) * M.TAU - Math.PI / 2;
        const rr = this.r * (i % 2 ? 0.7 : 1);
        i === 0 ? ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g2 = ctx.createLinearGradient(-this.r, -this.r, this.r, this.r);
      g2.addColorStop(0, SD.C.str(SD.C.lerp(c, [255, 255, 255], 0.5)));
      g2.addColorStop(1, SD.C.str(SD.C.lerp(c, [10, 20, 40], 0.4)));
      ctx.fillStyle = g2; ctx.fill();
      ctx.strokeStyle = SD.C.rgba(255, 255, 255, 0.6); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
  }

  /* ============================================================== CHEST */
  class Chest {
    constructor(x, y, depth) {
      this.kind = "chest"; this.x = x; this.y = y; this.r = 18;
      this.tier = 3; this.value = Math.round(SD.rand.range(260, 560) * (1 + depth / 700));
      this.bob = SD.rand() * M.TAU; this.scanned = false; this.dead = false;
    }
    update(dt, game) {
      this.bob += dt * 1.2;
      const s = game.sub;
      if (M.dist(this.x, this.y, s.x, s.y) < s.r + this.r) {
        game.collect(this.value, this.tier, this.x, this.y, "유물 상자");
        game.ents.addSpark(this.x, this.y, [255, 220, 120], 28);
        game.ents.addRing(this.x, this.y, [255, 220, 120]);
        this.dead = true;
      }
    }
    light(lights) { lights.push({ x: this.x, y: this.y, r: 50, power: this.scanned ? 0.5 : 0.2, color: [255, 210, 120] }); }
    onSonar() { this.scanned = true; }
    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y + Math.sin(this.bob) * 2;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, 52);
      gr.addColorStop(0, "rgba(255,200,110,0.4)");
      gr.addColorStop(1, "rgba(255,200,110,0)");
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 52, 0, M.TAU); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "#6a4a24"; ctx.fillRect(-18, -8, 36, 22);
      ctx.fillStyle = "#8a6230"; ctx.beginPath();
      ctx.moveTo(-18, -8); ctx.quadraticCurveTo(0, -24, 18, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#caa15a"; ctx.fillRect(-18, -2, 36, 4);
      ctx.fillStyle = "#ffe39a"; ctx.fillRect(-3, -2, 6, 12);
      ctx.restore();
    }
  }

  /* =========================================================== AIR POCKET */
  class AirPocket {
    constructor(x, y) {
      this.kind = "air"; this.x = x; this.y = y; this.r = 16;
      this.amount = SD.rand.range(22, 40); this.ph = SD.rand() * M.TAU; this.dead = false; this.t = 0;
    }
    update(dt, game) {
      this.t += dt;
      if (Math.sin(this.t * 4 + this.ph) > 0.8) game.world.emitBubbles(this.x, this.y, 1, 18);
      const s = game.sub;
      if (M.dist(this.x, this.y, s.x, s.y) < s.r + this.r) {
        game.refillAir(this.amount);
        game.addFloat(this.x, this.y, "+산소", [150, 240, 255]);
        game.world.emitBubbles(this.x, this.y, 16, 22);
        SD.audio.air();
        this.dead = true;
      }
    }
    light(lights) { lights.push({ x: this.x, y: this.y, r: 40, power: 0.32, color: [150, 240, 255] }); }
    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 5; i++) {
        const a = this.ph + i * 1.3 + this.t;
        const px = Math.cos(a) * 8, py = Math.sin(a * 1.3) * 8;
        const rr = 5 + 2 * Math.sin(this.t * 3 + i);
        const g = ctx.createRadialGradient(px, py, 0, px, py, rr * 2);
        g.addColorStop(0, "rgba(180,245,255,0.55)");
        g.addColorStop(1, "rgba(150,235,255,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr * 2, 0, M.TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ============================================================ FISH SCHOOL */
  class School {
    constructor(x, y, depth) {
      this.kind = "school"; this.x = x; this.y = y; this.r = 60;
      this.n = SD.rand.int(7, 14);
      this.fish = [];
      this.hue = depth > 600 ? SD.rand.range(180, 210) : SD.rand.range(40, 200);
      for (let i = 0; i < this.n; i++)
        this.fish.push({ x: x + SD.rand.range(-40, 40), y: y + SD.rand.range(-30, 30), vx: SD.rand.range(-20, 20), vy: SD.rand.range(-10, 10), ph: SD.rand() * M.TAU });
      this.dir = SD.rand.sign(); this.dead = false; this.wt = 0;
    }
    update(dt, game) {
      this.wt += dt;
      const s = game.sub;
      this.x += this.dir * 18 * dt + Math.sin(this.wt * 0.5) * 6 * dt;
      const flee = M.dist(this.x, this.y, s.x, s.y) < 130;
      let cx = 0, cy = 0;
      for (const f of this.fish) { cx += f.x; cy += f.y; }
      cx /= this.n; cy /= this.n;
      for (const f of this.fish) {
        f.vx += (this.x - cx) * 0.01 + (this.x - f.x) * 0.6 * dt;
        f.vy += (this.y - cy) * 0.01 + (this.y - f.y) * 0.6 * dt;
        if (flee) {
          const a = M.ang(s.x, s.y, f.x, f.y);
          f.vx += Math.cos(a) * 140 * dt; f.vy += Math.sin(a) * 140 * dt;
        }
        f.vx *= 0.94; f.vy *= 0.94;
        f.x += f.vx * dt * 6; f.y += f.vy * dt * 6;
      }
    }
    draw(ctx, cam) {
      const bio = M.clamp01((this.hue - 170) / 40);
      for (const f of this.fish) {
        const sx = f.x - cam.x, sy = f.y - cam.y;
        const a = Math.atan2(f.vy, f.vx);
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(a);
        ctx.fillStyle = bio > 0 ? `hsla(${this.hue},90%,70%,0.9)` : `hsla(${this.hue},45%,72%,0.85)`;
        ctx.beginPath();
        ctx.moveTo(5, 0); ctx.lineTo(-4, -3); ctx.lineTo(-2, 0); ctx.lineTo(-4, 3);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  /* ============================================================= JELLYFISH */
  class Jelly {
    constructor(x, y, depth) {
      this.kind = "jelly"; this.x = x; this.y = y; this.r = SD.rand.range(16, 26);
      this.ph = SD.rand() * M.TAU; this.hue = SD.rand.range(280, 330);
      this.driftY = SD.rand.range(-14, 6); this.baseX = x; this.hitCd = 0; this.dead = false; this.t = 0;
    }
    update(dt, game) {
      this.t += dt; this.hitCd -= dt;
      this.y += this.driftY * dt + Math.sin(this.t * 1.2 + this.ph) * 10 * dt;
      this.x = this.baseX + Math.sin(this.t * 0.6 + this.ph) * 24;
      const s = game.sub;
      if (this.hitCd <= 0 && M.dist(this.x, this.y, s.x, s.y) < s.r + this.r * 0.8) {
        const a = M.ang(this.x, this.y, s.x, s.y);
        game.damageHull(5, { x: Math.cos(a) * 140, y: Math.sin(a) * 140 });
        game.addFloat(this.x, this.y, "쏘임!", [220, 150, 255]);
        this.hitCd = 1.0;
      }
    }
    light(lights) { lights.push({ x: this.x, y: this.y, r: this.r * 3, power: 0.28, color: this._col() }); }
    _col() { return [200, 120, 255]; }
    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y;
      const pulse = 0.85 + 0.15 * Math.sin(this.t * 2 + this.ph);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, this.r * 3);
      gr.addColorStop(0, `hsla(${this.hue},90%,70%,0.4)`);
      gr.addColorStop(1, `hsla(${this.hue},90%,60%,0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, this.r * 3, 0, M.TAU); ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      // tentacles
      ctx.strokeStyle = `hsla(${this.hue},85%,72%,0.6)`; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 4, this.r * 0.4 * pulse);
        for (let s2 = 1; s2 <= 5; s2++) {
          const yy = this.r * 0.4 + s2 * this.r * 0.5;
          ctx.lineTo(i * 4 + Math.sin(this.t * 3 + s2 + i) * 5, yy);
        }
        ctx.stroke();
      }
      // bell
      ctx.beginPath();
      ctx.ellipse(0, 0, this.r, this.r * pulse, 0, Math.PI, M.TAU);
      const g2 = ctx.createLinearGradient(0, -this.r, 0, this.r);
      g2.addColorStop(0, `hsla(${this.hue},90%,80%,0.85)`);
      g2.addColorStop(1, `hsla(${this.hue},80%,55%,0.45)`);
      ctx.fillStyle = g2; ctx.fill();
      ctx.restore();
    }
  }

  /* ============================================================ ANGLERFISH */
  class Angler {
    constructor(x, y, depth) {
      this.kind = "angler"; this.x = x; this.y = y; this.r = 20;
      this.face = SD.rand.sign(); this.state = "lurk"; this.t = SD.rand() * 5;
      this.vx = 0; this.vy = 0; this.cd = 0; this.hitCd = 0; this.dead = false; this.scared = 0;
      this.lure = SD.rand() * M.TAU;
    }
    update(dt, game) {
      this.t += dt; this.lure += dt * 2; this.cd -= dt; this.hitCd -= dt; this.scared -= dt;
      const s = game.sub;
      const dist = M.dist(this.x, this.y, s.x, s.y);
      if (this.scared > 0) {
        const a = M.ang(s.x, s.y, this.x, this.y);
        this.vx += Math.cos(a) * 200 * dt; this.vy += Math.sin(a) * 200 * dt;
      } else if (this.state === "lurk") {
        this.vx += Math.sin(this.t * 0.7) * 12 * dt;
        this.vy += Math.cos(this.t * 0.5) * 10 * dt;
        if (dist < 230 && this.cd <= 0) {
          this.state = "lunge"; this.lungeT = 0;
          const a = M.ang(this.x, this.y, s.x, s.y);
          this.vx = Math.cos(a) * 320; this.vy = Math.sin(a) * 320;
          this.face = this.vx < 0 ? -1 : 1;
          SD.audio.creature(false);
        }
      } else if (this.state === "lunge") {
        this.lungeT += dt;
        if (this.lungeT > 0.45) { this.state = "recover"; this.cd = 2.2; }
      } else { this.vx *= 0.9; this.vy *= 0.9; if (this.cd <= 1.6) this.state = "lurk"; }

      this.vx *= 0.92; this.vy *= 0.92;
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (Math.abs(this.vx) > 6) this.face = this.vx < 0 ? -1 : 1;

      const col = game.world.collide(this.x, this.y, this.r);
      this.x += col.px; this.y += col.py;

      if (this.hitCd <= 0 && dist < s.r + this.r) {
        const a = M.ang(this.x, this.y, s.x, s.y);
        game.damageHull(13, { x: Math.cos(a) * 200, y: Math.sin(a) * 200 });
        this.hitCd = 1.2; this.state = "recover"; this.cd = 2.2;
      }
    }
    repel() { this.scared = 2.5; this.state = "lurk"; this.cd = 1.5; }
    onSonar() { this.repel(); }
    light(lights) {
      const lx = this.x + this.face * 26, ly = this.y - 16;
      lights.push({ x: lx, y: ly, r: 60, power: 0.45, color: [120, 255, 220] });
    }
    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy); ctx.scale(this.face, 1);
      // body
      ctx.fillStyle = "#12161c";
      ctx.beginPath();
      ctx.ellipse(0, 0, this.r * 1.2, this.r, 0, 0, M.TAU);
      ctx.fill();
      // mouth + teeth
      ctx.fillStyle = "#05070a";
      ctx.beginPath(); ctx.moveTo(this.r * 0.4, -2); ctx.lineTo(this.r * 1.4, -8); ctx.lineTo(this.r * 1.4, 10); ctx.lineTo(this.r * 0.4, 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#e8f6ff"; ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) { const tx = this.r * (0.6 + i * 0.22); ctx.beginPath(); ctx.moveTo(tx, -6); ctx.lineTo(tx + 2, -1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(tx, 8); ctx.lineTo(tx + 2, 3); ctx.stroke(); }
      // eye
      ctx.fillStyle = (this.state === "lunge") ? "#ff5555" : "#cfe9ff";
      ctx.beginPath(); ctx.arc(this.r * 0.2, -this.r * 0.4, 3, 0, M.TAU); ctx.fill();
      // lure stalk + bulb
      ctx.strokeStyle = "#1b2026"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -this.r * 0.6); ctx.quadraticCurveTo(this.r * 0.6, -this.r * 1.6, this.r * 1.1, -this.r * 0.8); ctx.stroke();
      const bx = this.r * 1.1, by = -this.r * 0.8 + Math.sin(this.lure) * 2;
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 12);
      g.addColorStop(0, "rgba(160,255,220,0.95)"); g.addColorStop(1, "rgba(120,255,210,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, 12, 0, M.TAU); ctx.fill();
      ctx.restore();
    }
  }

  /* ============================================================= PREDATOR */
  class Predator {
    constructor(x, y, depth) {
      this.kind = "predator"; this.x = x; this.y = y; this.r = 18;
      this.ang = SD.rand() * M.TAU; this.spd = 0; this.wt = SD.rand() * 10;
      this.seg = []; const L = 8;
      for (let i = 0; i < L; i++) this.seg.push({ x, y });
      this.hitCd = 0; this.scared = 0; this.dead = false; this.aggro = false;
    }
    update(dt, game) {
      this.wt += dt; this.hitCd -= dt; this.scared -= dt;
      const s = game.sub;
      const dist = M.dist(this.x, this.y, s.x, s.y);
      let target;
      if (this.scared > 0) {
        target = M.ang(s.x, s.y, this.x, this.y); this.spd = M.approach(this.spd, 240, 600 * dt);
      } else if (dist < 300) {
        this.aggro = true; target = M.ang(this.x, this.y, s.x, s.y); this.spd = M.approach(this.spd, 200, 300 * dt);
      } else {
        this.aggro = false; target = this.ang + Math.sin(this.wt * 0.6) * 0.5; this.spd = M.approach(this.spd, 70, 200 * dt);
      }
      this.ang = M.lerpAngle(this.ang, target, (this.scared > 0 ? 0.12 : this.aggro ? 0.06 : 0.03));
      this.ang += Math.sin(this.wt * 6) * 0.04; // sinuous wiggle
      this.x += Math.cos(this.ang) * this.spd * dt;
      this.y += Math.sin(this.ang) * this.spd * dt;

      const col = game.world.collide(this.x, this.y, this.r);
      if (col.hit > 0) { this.x += col.px; this.y += col.py; this.ang += Math.PI * 0.5; }

      // body follows head
      let px = this.x, py = this.y;
      for (const sgmt of this.seg) {
        const a = M.ang(sgmt.x, sgmt.y, px, py);
        const d = M.dist(sgmt.x, sgmt.y, px, py);
        const want = 9;
        if (d > want) { sgmt.x += Math.cos(a) * (d - want); sgmt.y += Math.sin(a) * (d - want); }
        px = sgmt.x; py = sgmt.y;
      }

      if (this.hitCd <= 0 && dist < s.r + this.r) {
        const a = M.ang(this.x, this.y, s.x, s.y);
        game.damageHull(20, { x: Math.cos(a) * 260, y: Math.sin(a) * 260 });
        this.hitCd = 1.0;
        this.spd = 60;
      }
    }
    repel() { this.scared = 2.8; SD.audio.creature(false); }
    onSonar() { this.repel(); }
    light(lights) { if (this.aggro || this.scared > 0) lights.push({ x: this.x, y: this.y, r: 30, power: 0.18, color: [255, 90, 90] }); }
    draw(ctx, cam) {
      ctx.save();
      // tail to head
      ctx.lineCap = "round";
      for (let i = this.seg.length - 1; i >= 0; i--) {
        const sgmt = this.seg[i];
        const sx = sgmt.x - cam.x, sy = sgmt.y - cam.y;
        const w = M.lerp(3, this.r, 1 - i / this.seg.length);
        ctx.fillStyle = this.aggro ? "#3a1418" : "#15212b";
        ctx.beginPath(); ctx.arc(sx, sy, w, 0, M.TAU); ctx.fill();
      }
      // head
      const hx = this.x - cam.x, hy = this.y - cam.y;
      ctx.translate(hx, hy); ctx.rotate(this.ang);
      ctx.fillStyle = this.aggro ? "#4a181c" : "#1b2a36";
      ctx.beginPath(); ctx.moveTo(this.r, 0); ctx.lineTo(-this.r * 0.6, -this.r * 0.7); ctx.lineTo(-this.r * 0.6, this.r * 0.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = this.aggro || this.scared > 0 ? "#ff5252" : "#ffd36a";
      ctx.beginPath(); ctx.arc(this.r * 0.2, -3, 2.4, 0, M.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(this.r * 0.2, 3, 2.4, 0, M.TAU); ctx.fill();
      ctx.restore();
    }
  }

  /* ============================================================= LEVIATHAN */
  class Leviathan {
    constructor(x, y, depth) {
      this.kind = "leviathan"; this.x = x; this.y = y; this.r = 70;
      this.ang = SD.rand.sign() > 0 ? 0 : Math.PI; this.t = SD.rand() * 10;
      this.hitCd = 0; this.dead = false; this.scanned = false;
      this.bounty = Math.round(SD.rand.range(360, 760) * (1 + depth / 900));
      this.spots = [];
      for (let i = 0; i < 14; i++) this.spots.push({ x: SD.rand.range(-1, 0.6), y: SD.rand.range(-0.6, 0.6), ph: SD.rand() * M.TAU });
      this.seg = []; for (let i = 0; i < 10; i++) this.seg.push({ x, y });
    }
    update(dt, game) {
      this.t += dt; this.hitCd -= dt;
      this.ang += Math.sin(this.t * 0.2) * 0.2 * dt;
      const spd = 34 + Math.sin(this.t * 0.5) * 8;
      this.x += Math.cos(this.ang) * spd * dt;
      this.y += Math.sin(this.ang) * spd * dt + Math.sin(this.t * 0.4) * 10 * dt;
      let px = this.x, py = this.y;
      for (const sgmt of this.seg) {
        const a = M.ang(sgmt.x, sgmt.y, px, py), d = M.dist(sgmt.x, sgmt.y, px, py), want = 26;
        if (d > want) { sgmt.x += Math.cos(a) * (d - want); sgmt.y += Math.sin(a) * (d - want); }
        px = sgmt.x; py = sgmt.y;
      }
      const s = game.sub;
      if (this.hitCd <= 0 && M.dist(this.x, this.y, s.x, s.y) < s.r + this.r * 0.7) {
        const a = M.ang(this.x, this.y, s.x, s.y);
        game.damageHull(46, { x: Math.cos(a) * 360, y: Math.sin(a) * 360 });
        SD.audio.creature(true);
        this.hitCd = 1.6;
      }
    }
    onSonar(game) {
      if (this.scanned) return;
      this.scanned = true;
      game.collect(this.bounty, 3, this.x, this.y, "거대 생물 스캔!");
      game.ents.addRing(this.x, this.y, [120, 220, 255]);
      SD.audio.creature(true);
    }
    light(lights) {
      for (const sp of this.spots)
        lights.push({ x: this.x + sp.x * this.r, y: this.y + sp.y * this.r, r: 24, power: 0.3, color: [120, 200, 255] });
      lights.push({ x: this.x + Math.cos(this.ang) * this.r * 0.7, y: this.y + Math.sin(this.ang) * this.r * 0.7, r: 34, power: 0.4, color: [200, 160, 255] });
    }
    draw(ctx, cam) {
      ctx.save();
      for (let i = this.seg.length - 1; i >= 0; i--) {
        const sgmt = this.seg[i];
        const sx = sgmt.x - cam.x, sy = sgmt.y - cam.y;
        const w = M.lerp(8, this.r * 0.7, 1 - i / this.seg.length);
        ctx.fillStyle = SD.C.rgba(10, 16, 26, 0.92);
        ctx.beginPath(); ctx.arc(sx, sy, w, 0, M.TAU); ctx.fill();
      }
      const hx = this.x - cam.x, hy = this.y - cam.y;
      ctx.translate(hx, hy); ctx.rotate(this.ang);
      ctx.fillStyle = "#0a1018";
      ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r * 0.7, 0, 0, M.TAU); ctx.fill();
      ctx.fillStyle = "#070b12";
      ctx.beginPath(); ctx.moveTo(this.r * 0.5, 0); ctx.lineTo(this.r * 1.3, -this.r * 0.5); ctx.lineTo(this.r * 1.3, this.r * 0.5); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      const eg = ctx.createRadialGradient(this.r * 0.3, -this.r * 0.2, 0, this.r * 0.3, -this.r * 0.2, 14);
      eg.addColorStop(0, "rgba(200,160,255,0.95)"); eg.addColorStop(1, "rgba(160,120,255,0)");
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(this.r * 0.3, -this.r * 0.2, 14, 0, M.TAU); ctx.fill();
      // glowing spots
      for (const sp of this.spots) {
        const g = ctx.createRadialGradient(sp.x * this.r, sp.y * this.r, 0, sp.x * this.r, sp.y * this.r, 12);
        const a = 0.4 + 0.4 * Math.sin(this.t * 2 + sp.ph);
        g.addColorStop(0, `rgba(120,200,255,${a})`); g.addColorStop(1, "rgba(120,200,255,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sp.x * this.r, sp.y * this.r, 12, 0, M.TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ============================================================== MANAGER */
  const SPAWN = [
    // per zone index 0..4: weighted entity makers
    { mobs: [["school", 5], ["jelly", 2]], loot: [["pearl", 6], ["gold", 2]], air: 0.10, mobMax: 5, lootMax: 6 },
    { mobs: [["school", 3], ["jelly", 4], ["angler", 1], ["predator", 1]], loot: [["pearl", 3], ["gold", 4], ["crystal", 2]], air: 0.14, mobMax: 7, lootMax: 7 },
    { mobs: [["jelly", 3], ["angler", 3], ["predator", 3], ["school", 1]], loot: [["gold", 2], ["crystal", 4], ["specimen", 2], ["relic", 1], ["chest", 1]], air: 0.16, mobMax: 8, lootMax: 8 },
    { mobs: [["angler", 3], ["predator", 4], ["jelly", 2], ["leviathan", 1]], loot: [["crystal", 2], ["specimen", 3], ["relic", 3], ["chest", 2]], air: 0.18, mobMax: 9, lootMax: 8 },
    { mobs: [["predator", 5], ["angler", 2], ["leviathan", 2]], loot: [["specimen", 3], ["relic", 4], ["chest", 3]], air: 0.16, mobMax: 10, lootMax: 8 },
  ];

  function wpick(rng, table) {
    let tot = 0; for (const e of table) tot += e[1];
    let r = rng() * tot;
    for (const e of table) { r -= e[1]; if (r <= 0) return e[0]; }
    return table[0][0];
  }

  class Entities {
    constructor(world) { this.world = world; this.reset(1); }
    reset(seed) {
      this.mobs = []; this.items = []; this.fx = [];
      this.rng = SD.makeRNG((seed ^ 0x9e3779b1) >>> 0);
      this.levCount = 0;
    }

    spawn(game, cam, view) {
      const region = 760;
      const top = cam.y - region, bot = cam.y + view.h + region;
      const inRegion = (e) => e.y > top && e.y < bot;
      const mobN = this.mobs.filter(inRegion).length;
      const itemN = this.items.filter(inRegion).length;
      const depth = this.world.depthAt(cam.y + view.h * 0.5);
      const zi = this.world.zoneAt(depth).index;
      const tbl = SPAWN[zi];

      if (mobN < tbl.mobMax && this.rng.chance(0.6)) this._spawnMob(tbl, cam, view, depth);
      if (itemN < tbl.lootMax && this.rng.chance(0.55)) this._spawnLoot(tbl, cam, view, depth);
    }
    _spawnPos(cam, view) {
      for (let tries = 0; tries < 8; tries++) {
        const below = this.rng.chance(0.66);
        const y = below ? cam.y + view.h + this.rng.range(60, 620) : cam.y - this.rng.range(60, 460);
        const half = this.world.halfWidth(y), cx = this.world.centerX(y);
        const x = cx + this.rng.range(-1, 1) * (half - 50);
        if (this.world.collide(x, y, 26).hit === 0) return { x, y };
      }
      return null;
    }
    _spawnMob(tbl, cam, view, depth) {
      let kind = wpick(this.rng, tbl.mobs);
      if (kind === "leviathan" && this.levCount >= 1) kind = "predator";
      const p = this._spawnPos(cam, view); if (!p) return;
      let e;
      switch (kind) {
        case "school": e = new School(p.x, p.y, depth); break;
        case "jelly": e = new Jelly(p.x, p.y, depth); break;
        case "angler": e = new Angler(p.x, p.y, depth); break;
        case "predator": e = new Predator(p.x, p.y, depth); break;
        case "leviathan": e = new Leviathan(p.x, p.y, depth); this.levCount++; break;
      }
      if (e) this.mobs.push(e);
    }
    _spawnLoot(tbl, cam, view, depth) {
      const p = this._spawnPos(cam, view); if (!p) return;
      if (this.rng.chance(tbl.air)) { this.items.push(new AirPocket(p.x, p.y)); return; }
      const kind = wpick(this.rng, tbl.loot);
      if (kind === "chest") this.items.push(new Chest(p.x, p.y, depth));
      else this.items.push(new Treasure(p.x, p.y, kind, depth));
    }

    update(dt, game, cam, view) {
      this.spawn(game, cam, view);
      const top = cam.y - 1200, bot = cam.y + view.h + 1400;
      for (let i = this.mobs.length - 1; i >= 0; i--) {
        const e = this.mobs[i]; e.update(dt, game, this);
        if (e.dead || e.y < top || e.y > bot) { if (e.kind === "leviathan") this.levCount--; this.mobs.splice(i, 1); }
      }
      for (let i = this.items.length - 1; i >= 0; i--) {
        const e = this.items[i]; e.update(dt, game, this);
        if (e.dead || e.y < top || e.y > bot) this.items.splice(i, 1);
      }
      this.tickFX(dt);
    }

    // advance only the FX (sparks / rings) — also used on the end screens so
    // the implosion burst fades out instead of freezing
    tickFX(dt) {
      for (let i = this.fx.length - 1; i >= 0; i--) {
        const f = this.fx[i]; f.t += dt;
        if (f.kind === "spark") { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; f.vy += 60 * dt; }
        if (f.t >= f.life) this.fx.splice(i, 1);
      }
    }

    // sonar pulse: reveal+scan loot, repel/scan creatures within radius
    sonar(x, y, radius, game) {
      for (const e of this.items) if (M.dist(e.x, e.y, x, y) < radius && e.onSonar) { if (!e.scanned) { e.onSonar(game, this); this.addRing(e.x, e.y, e.def ? e.def.col : [150, 230, 255], 0.5); } }
      for (const e of this.mobs) if (M.dist(e.x, e.y, x, y) < radius && e.onSonar) e.onSonar(game, this);
    }

    collectLights(cam, view, lights) {
      for (const e of this.items) if (e.light) e.light(lights);
      for (const e of this.mobs) if (e.light) e.light(lights);
    }

    addSpark(x, y, col, n) {
      for (let i = 0; i < n; i++) {
        const a = SD.rand() * M.TAU, sp = SD.rand.range(40, 220);
        this.fx.push({ kind: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col, t: 0, life: SD.rand.range(0.4, 0.9), sz: SD.rand.range(1.5, 3.5) });
      }
    }
    addRing(x, y, col, scale) { this.fx.push({ kind: "ring", x, y, col, t: 0, life: 0.6, max: 70 * (scale || 1) }); }

    draw(ctx, cam) {
      for (const e of this.items) e.draw(ctx, cam);
      for (const e of this.mobs) e.draw(ctx, cam);
      // fx on top
      for (const f of this.fx) {
        const sx = f.x - cam.x, sy = f.y - cam.y;
        if (f.kind === "spark") {
          const a = M.clamp01(1 - f.t / f.life);
          ctx.fillStyle = SD.C.str(f.col, a);
          ctx.beginPath(); ctx.arc(sx, sy, f.sz * a, 0, M.TAU); ctx.fill();
        } else if (f.kind === "ring") {
          const k = f.t / f.life;
          ctx.strokeStyle = SD.C.str(f.col, (1 - k) * 0.8);
          ctx.lineWidth = 3 * (1 - k);
          ctx.beginPath(); ctx.arc(sx, sy, f.max * M.easeOut(k), 0, M.TAU); ctx.stroke();
        }
      }
    }
  }

  SD.Entities = Entities;
})();
