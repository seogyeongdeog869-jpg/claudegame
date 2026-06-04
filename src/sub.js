/* ============================================================================
 * 심연 · ABYSS — sub.js
 * The player submarine plus the meta-progression: upgrade definitions, the
 * saved profile, derived stats, physics, oxygen / pressure / energy management,
 * the steerable floodlight and the sonar pulse. The sub talks back to the game
 * through callbacks (damageHull, collect, kill, …).
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const M = SD.M;

  /* -------------------------------------------------- upgrade definitions */
  const UPGRADES = [
    { key: "air",       name: "산소 탱크",  sub: "OXYGEN",    icon: "O₂", max: 8, base: 55, grow: 1.55, desc: "최대 산소량 증가" },
    { key: "hull",      name: "선체 강화",  sub: "HULL",      icon: "▣",  max: 8, base: 65, grow: 1.55, desc: "최대 선체 내구도 증가" },
    { key: "pressure",  name: "압력 보정기", sub: "PRESSURE",  icon: "≣",  max: 8, base: 80, grow: 1.6,  desc: "압력 한계 심도 +130m" },
    { key: "engine",    name: "추진 엔진",  sub: "THRUST",    icon: "➤",  max: 8, base: 55, grow: 1.5,  desc: "추진력·최고 속도 증가" },
    { key: "light",     name: "탐조등",     sub: "FLOODLIGHT", icon: "✦",  max: 7, base: 48, grow: 1.5,  desc: "전조등 범위 확대" },
    { key: "sonar",     name: "소나",       sub: "SONAR",     icon: "◎",  max: 7, base: 52, grow: 1.5,  desc: "소나 범위 확대·재사용 단축" },
    { key: "collector", name: "수집기",     sub: "COLLECTOR", icon: "❖",  max: 7, base: 52, grow: 1.5,  desc: "보물 흡인 반경 확대" },
    { key: "energy",    name: "동력 전지",  sub: "BATTERY",   icon: "⚡", max: 7, base: 48, grow: 1.5,  desc: "에너지 용량·회복 증가" },
  ];

  function upgradeCost(def, level) {
    if (level >= def.max) return null;
    return Math.round(def.base * Math.pow(def.grow, level));
  }

  function defaultProfile() {
    const up = {};
    for (const u of UPGRADES) up[u.key] = 0;
    return {
      v: 2,
      credits: 0,
      upgrades: up,
      best: { depth: 0, haul: 0 },
      stats: { dives: 0, deaths: 0, surfaced: 0, totalHaul: 0, deepest: 0 },
      muted: false,
      seen: false,
    };
  }

  function loadProfile() {
    const raw = SD.store.load();
    const p = defaultProfile();
    if (raw && raw.upgrades) {
      p.credits = raw.credits | 0;
      for (const u of UPGRADES) p.upgrades[u.key] = M.clamp(raw.upgrades[u.key] | 0, 0, u.max);
      Object.assign(p.best, raw.best || {});
      Object.assign(p.stats, raw.stats || {});
      p.muted = !!raw.muted;
      p.seen = !!raw.seen;
    }
    return p;
  }

  function computeStats(up) {
    return {
      maxAir: 100 + up.air * 30,
      maxHull: 100 + up.hull * 32,
      maxEnergy: 100 + up.energy * 28,
      energyRegen: 15 + up.energy * 4.5,
      thrust: 950 + up.engine * 190,
      maxSpeed: 235 + up.engine * 40,
      boostMul: 1.9,
      boostDrain: 30,
      lightRadius: 240 + up.light * 56,
      lightSpread: 0.62 + up.light * 0.02,
      sonarRange: 250 + up.sonar * 78,
      sonarCost: 24,
      sonarCd: Math.max(1.1, 3.2 - up.sonar * 0.34),
      collectR: 48 + up.collector * 24,
      safeDepth: 300 + up.pressure * 130 + up.hull * 18,
      pressureResist: 1 + up.hull * 0.12 + up.pressure * 0.05,
      airBase: 1.5,
      airDepthFactor: 0.0011,
    };
  }

  /* ------------------------------------------------------------ submarine */
  class Submarine {
    constructor() {
      this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
      this.aim = 0; this.facing = 1; this.tilt = 0;
      this.propeller = 0; this.pulses = [];
      this.dmgFlash = 0; this.pressWarn = 0; this._crackleT = 0;
    }

    configure(stats) {
      this.s = stats;
      this.maxAir = stats.maxAir; this.maxHull = stats.maxHull; this.maxEnergy = stats.maxEnergy;
      this.collectR = stats.collectR;
    }

    spawnAtSurface(world) {
      this.x = world.centerX(10); this.y = 12;
      this.vx = 0; this.vy = 0;
      this.air = this.maxAir; this.hull = this.maxHull; this.energy = this.maxEnergy;
      this.r = 17; this.sonarCd = 0; this.pulses.length = 0;
      this.dmgFlash = 0; this.pressWarn = 0; this.boosting = false; this.thrustAmt = 0;
    }

    get depth() { return Math.max(0, this.y / SD.PX_PER_M); }

    update(dt, game) {
      const s = this.s, world = game.world, input = game.input, cam = game.cam;
      this.sonarCd -= dt; this.dmgFlash = Math.max(0, this.dmgFlash - dt * 2.4);

      /* ---- desired thrust direction (keyboard, else touch-drag) */
      let ax = 0, ay = 0;
      if (input.down("w", "ArrowUp")) ay -= 1;
      if (input.down("s", "ArrowDown")) ay += 1;
      if (input.down("a", "ArrowLeft")) ax -= 1;
      if (input.down("d", "ArrowRight")) ax += 1;
      const aimWX = cam.x + input.mouse.x, aimWY = cam.y + input.mouse.y;
      const usingKeys = ax !== 0 || ay !== 0;
      if (!usingKeys && input.mouse.down && !game.touchUI) {
        const d = M.dist(this.x, this.y, aimWX, aimWY);
        if (d > 28) { ax = (aimWX - this.x) / d; ay = (aimWY - this.y) / d; }
      }
      if (ax || ay) { const l = Math.hypot(ax, ay); ax /= l; ay /= l; }

      // aim the floodlight toward the pointer (always on desktop)
      const aimTarget = M.ang(this.x, this.y, aimWX, aimWY);
      this.aim = M.lerpAngle(this.aim, aimTarget, 0.25);
      if (Math.abs(Math.cos(this.aim)) > 0.1) this.facing = Math.cos(this.aim) < 0 ? -1 : 1;

      /* ---- boost */
      this.boosting = input.down("shift", "Shift") && this.energy > 1 && (ax || ay);
      let thrust = s.thrust, maxSpd = s.maxSpeed;
      if (this.boosting) { thrust *= s.boostMul; maxSpd *= 1.32; this.energy = Math.max(0, this.energy - s.boostDrain * dt); }
      else this.energy = Math.min(this.maxEnergy, this.energy + s.energyRegen * dt);

      /* ---- physics: thrust, buoyancy, drag */
      this.vx += ax * thrust * dt;
      this.vy += ay * thrust * dt;
      this.vy -= 26 * dt;                          // gentle buoyancy
      const drag = this.boosting ? 1.7 : 2.2;
      this.vx -= this.vx * drag * dt;
      this.vy -= this.vy * drag * dt;
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > maxSpd) { const k = maxSpd / sp; this.vx *= k; this.vy *= k; }

      this.x += this.vx * dt; this.y += this.vy * dt;

      /* ---- collisions with terrain */
      const col = world.collide(this.x, this.y, this.r);
      if (col.hit > 0) {
        this.x += col.px; this.y += col.py;
        const along = this.vx * col.nx + this.vy * col.ny;     // velocity into surface
        if (along < 0) { this.vx -= col.nx * along * 1.4; this.vy -= col.ny * along * 1.4; }
        const impact = col.hit * sp;
        if (impact > 70 && this._wallCd <= 0) {
          game.damageHull(M.clamp(impact * 0.045, 3, 26), null, true);
          this._wallCd = 0.35;
        }
      }
      this._wallCd = Math.max(0, (this._wallCd || 0) - dt);

      // surface ceiling
      if (this.y < 6) { this.y = 6; if (this.vy < 0) this.vy = 0; }

      /* ---- thruster feedback (bubbles + sound) */
      this.thrustAmt = M.clamp01((ax || ay ? 0.5 : 0) + sp / maxSpd);
      this.propeller += (0.4 + this.thrustAmt * 2.4) * dt * 20;
      if ((ax || ay) && Math.random() < (this.boosting ? 0.9 : 0.45)) {
        const bx = this.x - ax * this.r - this.facing * 4;
        const by = this.y - ay * this.r;
        world.emitBubbles(bx, by, this.boosting ? 2 : 1, 8);
      }
      SD.audio.setThrust(this.thrustAmt * (this.boosting ? 1 : 0.7));

      /* ---- sonar pulse */
      if (input.hit(" ", "Spacebar") || game._sonarRequest) {
        game._sonarRequest = false;
        this.firePulse(game);
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i]; p.t += dt;
        if (p.t >= p.life) this.pulses.splice(i, 1);
      }

      /* ---- oxygen */
      const depth = this.depth;
      if (depth < 4) {
        this.air = Math.min(this.maxAir, this.air + 60 * dt);   // refill at the surface
      } else {
        let use = s.airBase * (1 + depth * s.airDepthFactor);
        if (this.boosting) use += 0.8;
        this.air -= use * dt;
      }

      /* ---- pressure damage below the safe depth */
      this.pressWarn = M.clamp01((depth - (s.safeDepth - 120)) / 200);
      if (depth > s.safeDepth) {
        const over = depth - s.safeDepth;
        const dmg = (over * 0.022) / s.pressureResist;
        this.hull -= dmg * dt;
        this._crackleT -= dt;
        if (this._crackleT <= 0) { SD.audio.crackle(); game.shake(over * 0.01); this._crackleT = M.clamp(1.4 - over * 0.001, 0.25, 1.4); }
      }

      /* ---- death checks */
      if (this.air <= 0) { this.air = 0; game.kill("air"); }
      if (this.hull <= 0) { this.hull = 0; game.kill("hull"); }
    }

    firePulse(game) {
      if (this.sonarCd > 0 || this.energy < this.s.sonarCost) { SD.audio.deny(); return; }
      this.energy -= this.s.sonarCost;
      this.sonarCd = this.s.sonarCd;
      this.pulses.push({ x: this.x, y: this.y, t: 0, life: 0.7, max: this.s.sonarRange });
      game.ents.sonar(this.x, this.y, this.s.sonarRange, game);
      SD.audio.ping();
      game.shake(2);
    }

    /* lights pushed into the global light list each frame */
    collectLights(lights) {
      lights.push({ x: this.x, y: this.y, r: this.s.lightRadius, power: 1, type: "cone", ang: this.aim, spread: this.s.lightSpread, color: [205, 235, 255] });
      lights.push({ x: this.x, y: this.y, r: 84, power: 0.7, color: [180, 220, 255] });           // near glow
      for (const p of this.pulses) {
        const k = p.t / p.life;
        lights.push({ x: p.x, y: p.y, r: p.max * M.easeOut(k), power: (1 - k) * 0.5, color: [150, 220, 255] });
      }
    }

    draw(ctx, cam) {
      const sx = this.x - cam.x, sy = this.y - cam.y;
      const tilt = M.clamp(this.vy * 0.0016, -0.4, 0.4) * this.facing;
      ctx.save();
      ctx.translate(sx, sy);

      // sonar rings
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const p of this.pulses) {
        const k = p.t / p.life;
        ctx.strokeStyle = SD.C.rgba(150, 220, 255, (1 - k) * 0.5);
        ctx.lineWidth = 3 * (1 - k);
        ctx.beginPath(); ctx.arc(0, 0, p.max * M.easeOut(k), 0, M.TAU); ctx.stroke();
      }
      ctx.restore();

      ctx.rotate(tilt);
      ctx.scale(this.facing, 1);

      // propeller wash
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = "rgba(200,235,255,0.5)";
      ctx.lineWidth = 1.5;
      const blur = 8 + this.thrustAmt * 10;
      ctx.beginPath(); ctx.ellipse(-26, 0, 4, blur, 0, 0, M.TAU); ctx.stroke();
      ctx.restore();

      // tail fin
      ctx.fillStyle = "#d8a23a";
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-30, -12); ctx.lineTo(-26, 0); ctx.lineTo(-30, 12); ctx.closePath(); ctx.fill();

      // hull
      const g = ctx.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, "#ffd864"); g.addColorStop(0.5, "#f0a93a"); g.addColorStop(1, "#9c6418");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, M.TAU); ctx.fill();
      ctx.strokeStyle = "#5e3a10"; ctx.lineWidth = 1.5; ctx.stroke();

      // conning tower
      ctx.fillStyle = "#e8b84a";
      ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(8, -11); ctx.lineTo(5, -20); ctx.lineTo(-3, -20); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5e3a10"; ctx.stroke();

      // window glow
      ctx.fillStyle = "#bfeeff";
      ctx.beginPath(); ctx.arc(13, 0, 5, 0, M.TAU); ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(150,220,255,0.6)";
      ctx.beginPath(); ctx.arc(13, 0, 7, 0, M.TAU); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#9fd9ff";
      ctx.beginPath(); ctx.arc(2, -2, 3, 0, M.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(-7, -2, 3, 0, M.TAU); ctx.fill();

      // headlight housing (faces aim)
      ctx.fillStyle = "#3a2a12";
      ctx.beginPath(); ctx.arc(20, 0, 6, -1.0, 1.0); ctx.fill();
      ctx.fillStyle = "#fff6cf";
      ctx.beginPath(); ctx.arc(21, 0, 3.4, 0, M.TAU); ctx.fill();

      // hull damage flash
      if (this.dmgFlash > 0.01) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = SD.C.rgba(255, 60, 60, this.dmgFlash * 0.5);
        ctx.beginPath(); ctx.ellipse(0, 0, 26, 15, 0, 0, M.TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  SD.UPGRADES = UPGRADES;
  SD.upgradeCost = upgradeCost;
  SD.defaultProfile = defaultProfile;
  SD.loadProfile = loadProfile;
  SD.computeStats = computeStats;
  SD.Submarine = Submarine;
})();
