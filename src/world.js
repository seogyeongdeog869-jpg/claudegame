/* ============================================================================
 * 심연 · ABYSS — world.js
 * Procedural ocean: an undulating cave channel carved by value-noise, scattered
 * rock obstacles, hydrothermal vents, swaying kelp, depth-graded water colour,
 * darkness, and the drifting environment particles (marine snow, plankton,
 * bubbles) that sell the sense of descent. All deterministic from a run seed.
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const M = SD.M;

  const PX = SD.PX_PER_M;
  const MAX_DEPTH = 3600;                 // metres to the trench floor
  const BOTTOM_Y = MAX_DEPTH * PX;
  const BAND = 560;                       // vertical chunk size for caching

  // depth(m) -> water colour ramp (smooth across all zones)
  const WATER = [
    [0,    [54, 160, 206]],
    [120,  [34, 130, 188]],
    [220,  [20, 92, 150]],
    [600,  [9, 44, 92]],
    [1500, [4, 18, 44]],
    [3000, [2, 8, 20]],
    [3600, [1, 3, 9]],
  ];
  const DARK = [
    [0, 0.0], [110, 0.08], [240, 0.42], [620, 0.74],
    [1500, 0.9], [3000, 0.965], [3600, 0.985],
  ];
  const SNOW = [[0, 0.35], [220, 0.7], [600, 1.0], [1800, 0.7], [3600, 0.45]];
  const BIO = [[0, 0.0], [260, 0.12], [620, 0.45], [1500, 0.8], [3600, 1.0]];

  // named depth zones (for UI + spawn tables in creatures.js)
  const ZONES = [
    { i: 0, key: "sun", name: "햇빛대", sub: "SUNLIGHT", top: 0 },
    { i: 1, key: "twi", name: "황혼대", sub: "TWILIGHT", top: 220 },
    { i: 2, key: "mid", name: "자정대", sub: "MIDNIGHT", top: 620 },
    { i: 3, key: "aby", name: "심해저", sub: "ABYSS", top: 1500 },
    { i: 4, key: "tre", name: "해구", sub: "THE TRENCH", top: 3000 },
  ];

  function rampAt(stops, depth) {
    if (depth <= stops[0][0]) return stops[0][1];
    const last = stops[stops.length - 1];
    if (depth >= last[0]) return last[1];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i], b = stops[i + 1];
      if (depth >= a[0] && depth <= b[0]) {
        const t = (depth - a[0]) / (b[0] - a[0]);
        return Array.isArray(a[1]) ? SD.C.lerp(a[1], b[1], t) : M.lerp(a[1], b[1], t);
      }
    }
    return last[1];
  }

  class World {
    constructor() {
      this.reset(1);
      this._initParticles();
    }

    reset(seed) {
      this.seed = seed >>> 0;
      this.noise = SD.makeNoise(this.seed);
      this.bands = new Map();
      this.t = 0;
    }

    /* ---------------------------------------------------------- depth maths */
    depthAt(y) { return Math.max(0, y / PX); }
    waterColor(depth) { return rampAt(WATER, depth); }
    ambientDark(depth) { return rampAt(DARK, depth); }
    snowDensity(depth) { return rampAt(SNOW, depth); }
    bioDensity(depth) { return rampAt(BIO, depth); }
    get maxDepth() { return MAX_DEPTH; }
    get bottomY() { return BOTTOM_Y; }

    zoneAt(depth) {
      let z = ZONES[0];
      for (let i = 0; i < ZONES.length; i++) if (depth >= ZONES[i].top) z = ZONES[i];
      const next = ZONES[z.i + 1];
      const t = next ? M.clamp01((depth - z.top) / (next.top - z.top)) : 1;
      return { zone: z, next, t, index: z.i };
    }

    /* ----------------------------------------------------- cave channel geom */
    centerX(y) {
      const d = this.depthAt(y);
      const amp = 70 + Math.min(150, d * 0.06);
      return this.noise.fbm1(y * 0.00052 + 4.2, 4) * amp;
    }
    halfWidth(y) {
      let w = 252 + 84 * this.noise.fbm1(y * 0.0012 + 13, 3);
      const c = this.noise.fbm1(y * 0.0006 + 77, 2);          // caverns / pinches
      w += c > 0 ? c * 130 : c * 96;
      // gentle funnel near the very top so you always start in open water
      const d = this.depthAt(y);
      if (d < 90) w = M.lerp(420, w, M.clamp01(d / 90));
      return M.clamp(w, 132, 430);
    }
    leftX(y) { return this.centerX(y) - this.halfWidth(y) - this._edge(y, 0); }
    rightX(y) { return this.centerX(y) + this.halfWidth(y) + this._edge(y, 1); }
    _edge(y, side) { return 16 * (this.noise.fbm1(y * 0.02 + side * 991, 3) * 0.5 + 0.5); }

    /* ------------------------------------------------------- band content */
    _band(b) {
      let band = this.bands.get(b);
      if (band) return band;
      const rng = SD.makeRNG((this.seed ^ (b * 2654435761)) >>> 0);
      const y0 = b * BAND;
      const rocks = [], vents = [], kelp = [];
      const depth0 = this.depthAt(y0);

      // rock obstacles (skip the first two bands so the launch is clear)
      if (b >= 2 && y0 < BOTTOM_Y - 80) {
        const n = rng.int(0, depth0 > 400 ? 3 : 2);
        for (let i = 0; i < n; i++) {
          const y = y0 + rng() * BAND;
          const half = this.halfWidth(y), cx = this.centerX(y);
          const r = rng.range(26, 30 + Math.min(56, depth0 * 0.02));
          if (half < r + 70) continue;                 // keep a passage
          const x = cx + rng.range(-1, 1) * (half - r - 34);
          rocks.push(this._rock(x, y, r, rng));
        }
      }
      // hydrothermal vents in the deep
      if (depth0 > 900 && rng.chance(0.4)) {
        const y = y0 + rng() * BAND;
        const side = rng.sign();
        const x = (side < 0 ? this.leftX(y) + 16 : this.rightX(y) - 16);
        vents.push({ x, y, side, t: rng() * 10, heat: rng.range(0.7, 1.1) });
      }
      // swaying kelp in the sunlit shallows
      if (depth0 < 220) {
        const n = rng.int(0, 3);
        for (let i = 0; i < n; i++) {
          const y = y0 + rng() * BAND;
          const side = rng.sign();
          const baseX = (side < 0 ? this.leftX(y) : this.rightX(y));
          kelp.push({ x: baseX, y, h: rng.range(80, 190), side, sway: rng() * 6, hue: rng.range(90, 140) });
        }
      }
      band = { rocks, vents, kelp };
      this.bands.set(b, band);
      if (this.bands.size > 80) {                       // trim distant cache
        const keep = b;
        for (const k of this.bands.keys()) if (Math.abs(k - keep) > 28) this.bands.delete(k);
      }
      return band;
    }
    _rock(x, y, r, rng) {
      const pts = [], n = rng.int(9, 13);
      const squash = rng.range(0.7, 1.15);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * M.TAU;
        const rr = r * (0.74 + 0.34 * (rng() * 0.5 + 0.5));
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr * squash]);
      }
      return { x, y, r: r * 0.84, pts, shade: rng.range(0, 1) };
    }
    _bandsInView(cam, view) {
      const b0 = Math.floor((cam.y - BAND) / BAND);
      const b1 = Math.floor((cam.y + view.h + BAND) / BAND);
      const out = [];
      for (let b = b0; b <= b1; b++) out.push(this._band(b));
      return out;
    }

    /* ---------------------------------------------------------- collision */
    // returns aggregated push and the strongest impact normal/intensity
    collide(x, y, r) {
      const res = { hit: 0, px: 0, py: 0, nx: 0, ny: 0, kind: null };
      const lx = this.leftX(y), rx = this.rightX(y);
      if (x - r < lx) { const pen = lx - (x - r); res.px += pen; res.nx = 1; this._impact(res, pen, "wall"); }
      if (x + r > rx) { const pen = (x + r) - rx; res.px -= pen; res.nx = -1; this._impact(res, pen, "wall"); }
      if (y + r > BOTTOM_Y) { const pen = (y + r) - BOTTOM_Y; res.py -= pen; res.ny = -1; this._impact(res, pen, "floor"); }

      const b = Math.floor(y / BAND);
      for (let bb = b - 1; bb <= b + 1; bb++) {
        const band = this._band(bb);
        for (const rock of band.rocks) {
          const dx = x - rock.x, dy = y - rock.y;
          const d = Math.hypot(dx, dy), min = r + rock.r;
          if (d < min) {
            const pen = min - d, inv = d > 0.001 ? 1 / d : 0;
            const nx = dx * inv, ny = dy * inv;
            res.px += nx * pen; res.py += ny * pen;
            res.nx = nx; res.ny = ny;
            this._impact(res, pen, "rock");
          }
        }
      }
      return res;
    }
    _impact(res, pen, kind) {
      const inten = M.clamp01(pen / 26);
      if (inten >= res.hit) { res.hit = inten; res.kind = kind; }
    }

    /* ============================================================ PARTICLES */
    _initParticles() {
      this.snow = [];
      this.plk = [];
      this.bub = [];
      this.extraBub = [];   // transient bubbles from thrust / vents
      for (let i = 0; i < 200; i++) this.snow.push(this._mkSnow());
      for (let i = 0; i < 90; i++) this.plk.push(this._mkPlk(i));
      for (let i = 0; i < 90; i++) this.bub.push(this._mkBub());
      this._pInit = false;
    }
    _mkSnow() {
      return { x: 0, y: 0, vy: SD.rand.range(8, 22), drift: SD.rand.range(6, 16),
        ph: SD.rand() * M.TAU, sz: SD.rand.range(0.6, 2.1), a: SD.rand.range(0.2, 0.7), seeded: false };
    }
    _mkPlk(i) {
      return { x: 0, y: 0, vy: SD.rand.range(-4, 4), drift: SD.rand.range(4, 12),
        ph: SD.rand() * M.TAU, sz: SD.rand.range(0.8, 2.4), a: SD.rand.range(0.3, 0.8),
        glow: i % 5 === 0, hue: SD.rand.range(160, 200), seeded: false };
    }
    _mkBub() {
      return { x: 0, y: 0, vy: -SD.rand.range(26, 64), r: SD.rand.range(1.2, 4.2),
        wob: SD.rand.range(8, 22), ph: SD.rand() * M.TAU, a: SD.rand.range(0.2, 0.55), seeded: false };
    }
    _seed(p, cam, view, edgeTop) {
      p.x = cam.x + SD.rand() * (view.w + 200) - 100;
      p.y = edgeTop ? cam.y - SD.rand() * 60 - 10 : cam.y + view.h + SD.rand() * 60 + 10;
      p.seeded = true;
    }
    emitBubbles(x, y, n, spread) {
      spread = spread || 8;
      for (let i = 0; i < n; i++) {
        if (this.extraBub.length > 260) break;
        this.extraBub.push({
          x: x + (SD.rand() - 0.5) * spread, y: y + (SD.rand() - 0.5) * spread,
          vy: -SD.rand.range(40, 110), vx: (SD.rand() - 0.5) * 26,
          r: SD.rand.range(1.2, 4.0), life: SD.rand.range(0.8, 1.8), age: 0,
          wob: SD.rand.range(10, 26), ph: SD.rand() * M.TAU,
        });
      }
    }

    update(dt, cam, view) {
      this.t += dt;
      const pad = 80;
      const top = cam.y - pad, bot = cam.y + view.h + pad;
      const left = cam.x - pad, right = cam.x + view.w + pad;

      // marine snow falls; plankton drifts; both recycle around the camera
      for (const p of this.snow) {
        if (!p.seeded) this._seed(p, cam, view, false);
        p.y += p.vy * dt;
        p.x += Math.sin(this.t * 0.7 + p.ph) * p.drift * dt;
        if (p.y > bot) { this._seed(p, cam, view, true); }
        else if (p.x < left) p.x = right; else if (p.x > right) p.x = left;
      }
      for (const p of this.plk) {
        if (!p.seeded) this._seed(p, cam, view, SD.rand() < 0.5);
        p.y += p.vy * dt;
        p.x += Math.sin(this.t * 0.5 + p.ph) * p.drift * dt;
        if (p.y > bot) p.y = top; else if (p.y < top) p.y = bot;
        if (p.x < left) p.x = right; else if (p.x > right) p.x = left;
      }
      for (const p of this.bub) {
        if (!p.seeded) this._seed(p, cam, view, false);
        p.y += p.vy * dt;
        p.x += Math.sin(this.t * 1.6 + p.ph) * p.wob * dt;
        if (p.y < top) { this._seed(p, cam, view, false); }
        else if (p.x < left) p.x = right; else if (p.x > right) p.x = left;
      }
      // transient bubbles
      for (let i = this.extraBub.length - 1; i >= 0; i--) {
        const p = this.extraBub[i];
        p.age += dt;
        p.y += p.vy * dt; p.x += p.vx * dt + Math.sin(this.t * 3 + p.ph) * p.wob * dt;
        p.vy *= 0.985;
        if (p.age >= p.life) this.extraBub.splice(i, 1);
      }
      // vents puff bubbles
      for (const band of this._bandsInView(cam, view)) {
        for (const v of band.vents) {
          v.t += dt;
          if (Math.sin(v.t * 3) > 0.92 && this.extraBub.length < 200)
            this.emitBubbles(v.x, v.y, 1, 10);
        }
      }
    }

    /* contribute vent & glowing-plankton lights to the global light list */
    collectLights(cam, view, lights) {
      for (const band of this._bandsInView(cam, view)) {
        for (const v of band.vents)
          lights.push({ x: v.x, y: v.y, r: 120 * v.heat, power: 0.5, color: [255, 150, 70] });
      }
      const d = this.bioDensity(this.depthAt(cam.y + view.h * 0.5));
      if (d > 0.1) {
        for (const p of this.plk) {
          if (p.glow) lights.push({ x: p.x, y: p.y, r: 26, power: 0.22 * d, color: [120, 220, 255] });
        }
      }
    }

    /* =============================================================== DRAW */
    // background gradient + surface, drawn in screen space
    drawBackground(ctx, cam, view) {
      const dTop = this.depthAt(cam.y), dBot = this.depthAt(cam.y + view.h);
      const g = ctx.createLinearGradient(0, 0, 0, view.h);
      g.addColorStop(0, SD.C.str(this.waterColor(dTop)));
      g.addColorStop(1, SD.C.str(this.waterColor(dBot)));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, view.w, view.h);

      // sunlit god-rays near the surface
      const surfaceScreenY = 0 - cam.y;
      if (cam.y < 700) {
        const fade = M.clamp01(1 - dTop / 320);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < 6; i++) {
          const x = ((i * 173.1 + this.t * 6) % (view.w + 200)) - 100;
          const w = 50 + 30 * Math.sin(this.t * 0.3 + i);
          const rg = ctx.createLinearGradient(x, Math.max(0, surfaceScreenY), x + 80, view.h * 0.7);
          rg.addColorStop(0, SD.C.rgba(150, 220, 255, 0.10 * fade));
          rg.addColorStop(1, SD.C.rgba(150, 220, 255, 0));
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(x, Math.max(0, surfaceScreenY));
          ctx.lineTo(x + w, Math.max(0, surfaceScreenY));
          ctx.lineTo(x + w + 120, view.h);
          ctx.lineTo(x - 40, view.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // the water surface itself (the way home)
      if (surfaceScreenY > -40 && surfaceScreenY < view.h + 40) {
        this._drawSurface(ctx, view, surfaceScreenY);
      }
    }
    _drawSurface(ctx, view, sy) {
      ctx.save();
      // bright sky glow above the water line
      const sky = ctx.createLinearGradient(0, sy - 220, 0, sy + 10);
      sky.addColorStop(0, SD.C.rgba(180, 235, 255, 0.0));
      sky.addColorStop(0.7, SD.C.rgba(150, 220, 255, 0.5));
      sky.addColorStop(1, SD.C.rgba(220, 245, 255, 0.85));
      ctx.fillStyle = sky;
      ctx.fillRect(0, sy - 220, view.w, 230);
      // wavy line
      ctx.strokeStyle = SD.C.rgba(235, 250, 255, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= view.w; x += 8) {
        const yy = sy + Math.sin(x * 0.05 + this.t * 2.2) * 4 + Math.sin(x * 0.13 + this.t) * 2;
        x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // far parallax haze + drifting snow/plankton (behind entities)
    drawEnv(ctx, cam, view) {
      const depthMid = this.depthAt(cam.y + view.h * 0.5);
      const snowK = this.snowDensity(depthMid);
      const dark = this.ambientDark(depthMid);

      ctx.save();
      for (const p of this.snow) {
        const sx = p.x - cam.x, sy = p.y - cam.y;
        ctx.globalAlpha = p.a * snowK * (1 - dark * 0.4);
        ctx.fillStyle = "#cfe9ff";
        ctx.fillRect(sx, sy, p.sz, p.sz);
      }
      ctx.globalAlpha = 1;
      for (const p of this.plk) {
        const sx = p.x - cam.x, sy = p.y - cam.y;
        if (p.glow) {
          ctx.globalAlpha = p.a * (0.4 + this.bioDensity(depthMid) * 0.6);
          ctx.fillStyle = SD.C.rgba(140, 230, 255, 0.9);
        } else {
          ctx.globalAlpha = p.a * 0.5;
          ctx.fillStyle = "#9fd0ee";
        }
        ctx.beginPath();
        ctx.arc(sx, sy, p.sz, 0, M.TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // cave walls, rocks, vents, kelp
    drawTerrain(ctx, cam, view) {
      const step = 12;
      const yTop = cam.y - 24, yBot = cam.y + view.h + 24;
      const depthMid = this.depthAt(cam.y + view.h * 0.5);
      const base = this.waterColor(depthMid);
      const rockCol = SD.C.lerp(base, [12, 14, 20], 0.62);
      const rockEdge = SD.C.lerp(base, [40, 60, 80], 0.5);

      // ---- left & right walls as filled polygons
      const drawWall = (isLeft) => {
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(-60, yTop - cam.y);
          for (let y = yTop; y <= yBot; y += step) ctx.lineTo(this.leftX(y) - cam.x, y - cam.y);
          ctx.lineTo(-60, yBot - cam.y);
        } else {
          ctx.moveTo(view.w + 60, yTop - cam.y);
          for (let y = yTop; y <= yBot; y += step) ctx.lineTo(this.rightX(y) - cam.x, y - cam.y);
          ctx.lineTo(view.w + 60, yBot - cam.y);
        }
        ctx.closePath();
        const gx = isLeft ? 0 : view.w;
        const g = ctx.createLinearGradient(gx, 0, gx + (isLeft ? 120 : -120), 0);
        g.addColorStop(0, SD.C.str(SD.C.lerp(rockCol, [4, 6, 10], 0.4)));
        g.addColorStop(1, SD.C.str(rockCol));
        ctx.fillStyle = g;
        ctx.fill();
        // bright rim along the cave edge
        ctx.beginPath();
        for (let y = yTop; y <= yBot; y += step) {
          const x = (isLeft ? this.leftX(y) : this.rightX(y)) - cam.x;
          y === yTop ? ctx.moveTo(x, y - cam.y) : ctx.lineTo(x, y - cam.y);
        }
        ctx.strokeStyle = SD.C.str(rockEdge, 0.5);
        ctx.lineWidth = 2.5;
        ctx.stroke();
      };
      drawWall(true);
      drawWall(false);

      // ---- trench floor
      const floorY = BOTTOM_Y - cam.y;
      if (floorY < view.h + 60) {
        ctx.fillStyle = SD.C.str(SD.C.lerp(rockCol, [2, 3, 6], 0.5));
        ctx.fillRect(0, floorY, view.w, view.h);
        ctx.strokeStyle = SD.C.str(rockEdge, 0.4);
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x <= view.w; x += 10) {
          const yy = floorY + this.noise.fbm1((x + cam.x) * 0.01, 3) * 14;
          x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }

      // ---- kelp (behind rocks), rocks, vent glows
      for (const band of this._bandsInView(cam, view)) {
        for (const k of band.kelp) this._drawKelp(ctx, k, cam);
      }
      for (const band of this._bandsInView(cam, view)) {
        for (const rock of band.rocks) this._drawRock(ctx, rock, cam, rockCol, rockEdge);
        for (const v of band.vents) this._drawVent(ctx, v, cam);
      }
    }
    _drawRock(ctx, rock, cam, rockCol, rockEdge) {
      const sx = rock.x - cam.x, sy = rock.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      const p = rock.pts;
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
      const g = ctx.createRadialGradient(-rock.r * 0.3, -rock.r * 0.3, rock.r * 0.2, 0, 0, rock.r * 1.3);
      g.addColorStop(0, SD.C.str(SD.C.lerp(rockCol, [60, 70, 86], 0.3 + rock.shade * 0.2)));
      g.addColorStop(1, SD.C.str(SD.C.lerp(rockCol, [2, 3, 6], 0.5)));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = SD.C.str(rockEdge, 0.35);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    _drawVent(ctx, v, cam) {
      const sx = v.x - cam.x, sy = v.y - cam.y;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 46 * v.heat);
      g.addColorStop(0, SD.C.rgba(255, 170, 90, 0.5));
      g.addColorStop(1, SD.C.rgba(255, 90, 40, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 46 * v.heat, 0, M.TAU);
      ctx.fill();
      ctx.restore();
      // chimney
      ctx.fillStyle = "#16100c";
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy + 24);
      ctx.lineTo(sx + 10, sy + 24);
      ctx.lineTo(sx + 5, sy - 6);
      ctx.lineTo(sx - 5, sy - 6);
      ctx.closePath();
      ctx.fill();
    }
    _drawKelp(ctx, k, cam) {
      const sx = k.x - cam.x, sy = k.y - cam.y;
      ctx.save();
      ctx.strokeStyle = SD.C.rgba(60, 160, 110, 0.55);
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      const seg = 6;
      for (let i = 1; i <= seg; i++) {
        const t = i / seg;
        const wob = Math.sin(this.t * 1.4 + k.sway + t * 3) * 16 * t * k.side;
        ctx.lineTo(sx + wob, sy - k.h * t);
      }
      ctx.stroke();
      ctx.restore();
    }

    // foreground bubbles (drawn over entities for depth)
    drawBubbles(ctx, cam, view) {
      ctx.save();
      ctx.strokeStyle = "rgba(200,235,255,0.5)";
      for (const p of this.bub) {
        const sx = p.x - cam.x, sy = p.y - cam.y;
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, M.TAU);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(210,240,255,0.6)";
      for (const p of this.extraBub) {
        const sx = p.x - cam.x, sy = p.y - cam.y;
        ctx.globalAlpha = M.clamp01(1 - p.age / p.life) * 0.6;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, M.TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  SD.ZONES = ZONES;
  SD.World = World;
})();
