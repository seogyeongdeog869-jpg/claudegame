/* ============================================================================
 * 심연 · ABYSS — game.js
 * The conductor: the main loop and state machine, the camera, the dynamic
 * lighting compositor (darkness + holes punched by the floodlight, sonar and
 * bioluminescence), and the glue methods (collect / damageHull / kill /
 * surface / buyUpgrade …) that the other systems call back into. Boots itself
 * once the DOM is ready.
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const M = SD.M;
  const TAU = M.TAU;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.view = { w: 960, h: 600 };
      this.dpr = 1;
      this.lightCanvas = document.createElement("canvas");
      this.lctx = this.lightCanvas.getContext("2d");

      this.input = new SD.Input(canvas);
      this.world = new SD.World();
      this.ents = new SD.Entities(this.world);
      this.sub = new SD.Submarine();
      this.ui = new SD.UI();

      this.profile = SD.loadProfile();
      SD.audio.setMuted(this.profile.muted);

      this.lights = [];
      this.floats = [];
      this.cam = { x: 0, y: 0 };
      this.menuCam = { x: 0, y: 200 };
      this.time = 0; this.menuT = 0;
      this.state = "title";
      this.shakeAmt = 0; this.flashT = 0;
      this.haul = 0; this.runItems = 0; this.runStart = 0; this.maxDepthRun = 0; this.hasDived = false;
      this.deathCause = null;
      this.lastRun = { depth: 0, haul: 0, items: 0, time: 0 };
      this.lastZone = 0;
      this.touchUI = false;
      this._sonarRequest = false;
      this.started = false;

      // seed the menu backdrop so the title screen is alive
      this.world.reset((Math.random() * 1e9) >>> 0);

      addEventListener("resize", () => this.resize());
      this.resize();
    }

    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.view.w = w; this.view.h = h;
      this.lightCanvas.width = w; this.lightCanvas.height = h;
    }

    /* ----------------------------------------------------- state transitions */
    go(state) {
      if (this.state === "diving" && state !== "diving") SD.audio.setThrust(0);
      this.state = state;
    }

    startDive() {
      SD.audio.init(); SD.audio.resume();
      this.stats = SD.computeStats(this.profile.upgrades);
      this.sub.configure(this.stats);
      const seed = (Math.random() * 1e9) >>> 0;
      this.world.reset(seed);
      this.ents.reset(seed);
      this.sub.spawnAtSurface(this.world);
      this.cam.x = this.sub.x - this.view.w / 2;
      this.cam.y = this.sub.y - this.view.h * 0.44;
      this.haul = 0; this.runItems = 0; this.runStart = this.time;
      this.maxDepthRun = 0; this.hasDived = false; this.deathCause = null;
      this.floats.length = 0; this.lastZone = 0;
      this.profile.stats.dives++; this.saveProfile();
      this.ui.tip = 7;
      this.go("diving");
      SD.audio.dive();
      this.ui.banner("햇빛대", "SUNLIGHT ZONE");
    }

    kill(cause) {
      if (this.state !== "diving") return;
      this.deathCause = cause;
      this.profile.stats.deaths++;
      const newBestDepth = this.maxDepthRun > this.profile.best.depth;
      if (newBestDepth) this.profile.best.depth = Math.round(this.maxDepthRun);
      if (this.maxDepthRun > this.profile.stats.deepest) this.profile.stats.deepest = Math.round(this.maxDepthRun);
      this.lastRun = { depth: this.maxDepthRun, haul: this.haul, items: this.runItems, time: this.time - this.runStart, newBestDepth, newBestHaul: false };
      this.saveProfile();
      // implosion
      this.ents.addSpark(this.sub.x, this.sub.y, [180, 220, 255], 30);
      this.world.emitBubbles(this.sub.x, this.sub.y, 40, 30);
      this.shake(26); SD.audio.setThrust(0); SD.audio.gameover();
      this.go("dead");
    }

    surface() {
      const newBestDepth = this.maxDepthRun > this.profile.best.depth;
      const newBestHaul = this.haul > this.profile.best.haul;
      this.profile.credits += this.haul;
      this.profile.stats.surfaced++;
      this.profile.stats.totalHaul += this.haul;
      if (newBestDepth) this.profile.best.depth = Math.round(this.maxDepthRun);
      if (newBestHaul) this.profile.best.haul = this.haul;
      if (this.maxDepthRun > this.profile.stats.deepest) this.profile.stats.deepest = Math.round(this.maxDepthRun);
      this.lastRun = { depth: this.maxDepthRun, haul: this.haul, items: this.runItems, time: this.time - this.runStart, newBestDepth, newBestHaul };
      this.saveProfile();
      SD.audio.setThrust(0); SD.audio.surface();
      this.go("surface");
    }

    /* --------------------------------------------------------- gameplay glue */
    collect(value, tier, x, y, label) {
      this.haul += value; this.runItems++;
      const cols = [[230, 245, 255], [255, 214, 96], [180, 130, 255], [255, 210, 120]];
      this.addFloat(x, y, "◆ " + SD.fmt.int(value), cols[tier] || cols[1], 16 + tier * 2);
      if (label && tier >= 2) this.addFloat(x, y - 18, label, cols[tier] || cols[1], 12);
      SD.audio.collect(tier);
      if (tier >= 2) this.shake(3 + tier);
    }
    refillAir(a) { this.sub.air = Math.min(this.sub.maxAir, this.sub.air + a); }
    damageHull(amount, push, wall) {
      this.sub.hull -= amount;
      this.sub.dmgFlash = Math.min(1, this.sub.dmgFlash + amount / 26);
      this.flashT = Math.min(0.55, this.flashT + amount / 70);
      this.shake(amount * 0.5);
      if (push) { this.sub.vx += push.x; this.sub.vy += push.y; }
      SD.audio.hit(amount / 28);
    }
    shake(a) { this.shakeAmt = Math.min(34, this.shakeAmt + a); }
    addFloat(x, y, text, color, fs) { this.floats.push({ x, y, text, color, fs: fs || 15, t: 0, life: 1.2 }); }

    buyUpgrade(key) {
      const def = SD.UPGRADES.find((u) => u.key === key);
      const lvl = this.profile.upgrades[key];
      const cost = SD.upgradeCost(def, lvl);
      if (cost == null || this.profile.credits < cost) { SD.audio.deny(); return; }
      this.profile.credits -= cost;
      this.profile.upgrades[key]++;
      SD.audio.buy();
      this.saveProfile();
    }
    saveProfile() { SD.store.save(this.profile); }

    /* =============================================================== UPDATE */
    update(dt) {
      this.time += dt;
      this.shakeAmt *= Math.exp(-dt * 6);
      this.flashT = Math.max(0, this.flashT - dt * 2);
      this.ui.bannerT = Math.max(0, this.ui.bannerT - dt);

      if (this.state === "diving") this.updateDive(dt);
      else this.updateMenu(dt);
      // NOTE: input.endFrame() is intentionally called by the main loop AFTER
      // render(), because UI buttons consume clicks during render. Clearing the
      // click queue here (before render) would swallow every menu click.
    }

    updateDive(dt) {
      const sub = this.sub, view = this.view;
      sub.update(dt, this);
      if (this.state !== "diving") return; // sub may have triggered death

      this.ents.update(dt, this, this.cam, view);
      this.world.update(dt, this.cam, view);

      // camera follow with velocity look-ahead
      const tx = sub.x - view.w / 2;
      const ty = sub.y - view.h * 0.44 + M.clamp(sub.vy * 0.18, -110, 110);
      const k = 1 - Math.exp(-dt * 6);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
      if (this.cam.y < -view.h * 0.5) this.cam.y = -view.h * 0.5;

      // depth bookkeeping + zone banner
      const depth = sub.depth;
      if (depth > this.maxDepthRun) this.maxDepthRun = depth;
      if (depth > 45) this.hasDived = true;
      const zi = this.world.zoneAt(depth).index;
      if (zi !== this.lastZone) {
        const z = SD.ZONES[zi];
        this.ui.banner(z.name, z.sub);
        if (zi > this.lastZone) SD.audio.ping();
        this.lastZone = zi;
      }
      SD.audio.setDepth(M.clamp01(depth / this.world.maxDepth));

      // floating combat text
      this.updateFloats(dt);

      // low-oxygen alarm
      if (sub.air / sub.maxAir < 0.22) {
        this._warnT = (this._warnT || 0) - dt;
        if (this._warnT <= 0) { SD.audio.warn(); this._warnT = 0.6; }
      }

      // hint fade
      this.ui.tip = Math.max(0, this.ui.tip - dt);

      // returned to the surface with a dive under the belt → bank it
      if (this.hasDived && depth <= 2) this.surface();
    }

    updateMenu(dt) {
      this.menuT += dt;
      const view = this.view, w = this.world;
      const d = 130 + (Math.sin(this.menuT * 0.06) * 0.5 + 0.5) * 1500;
      this.menuCam.y = d * SD.PX_PER_M - view.h * 0.5;
      this.menuCam.x = w.centerX(this.menuCam.y + view.h * 0.5) - view.w / 2 + Math.sin(this.menuT * 0.08) * 80;
      w.update(dt, this.menuCam, view);
      this.ents.tickFX(dt);       // let any lingering implosion sparks fade out
      this.updateFloats(dt);
    }

    updateFloats(dt) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i]; f.t += dt; f.y -= 26 * dt;
        if (f.t >= f.life) this.floats.splice(i, 1);
      }
    }

    /* =============================================================== RENDER */
    render() {
      const ctx = this.ctx, view = this.view;
      ctx.clearRect(0, 0, view.w, view.h);
      this.ui.beginFrame(this);

      if (this.state === "diving" || this.state === "dead" || this.state === "surface") {
        this.renderScene(this.cam, 1);
      } else {
        this.renderMenuBackdrop();
      }

      // foreground UI per state
      switch (this.state) {
        case "diving": this.ui.drawHUD(ctx, this); break;
        case "dead": this.ui.drawHUD(ctx, this); this.ui.drawDead(ctx, this); break;
        case "surface": this.ui.drawHUD(ctx, this); this.ui.drawSurface(ctx, this); break;
        case "title": this.ui.drawTitle(ctx, this); break;
        case "shop": this.ui.drawShop(ctx, this); break;
        case "help": this.ui.drawHelp(ctx, this); break;
      }
    }

    renderScene(cam, darkMul) {
      const ctx = this.ctx, view = this.view;
      const sx = (Math.random() - 0.5) * this.shakeAmt;
      const sy = (Math.random() - 0.5) * this.shakeAmt;
      ctx.save();
      ctx.translate(sx, sy);

      this.world.drawBackground(ctx, cam, view);
      this.world.drawEnv(ctx, cam, view);
      this.world.drawTerrain(ctx, cam, view);
      this.ents.draw(ctx, cam);
      if (this.state === "diving") this.sub.draw(ctx, cam);
      this.drawFloats(ctx, cam);
      this.world.drawBubbles(ctx, cam, view);

      // assemble lights and composite darkness
      this.lights.length = 0;
      this.world.collectLights(cam, view, this.lights);
      this.ents.collectLights(cam, view, this.lights);
      if (this.state === "diving") this.sub.collectLights(this.lights);
      this.lightPass(cam, darkMul);
      ctx.drawImage(this.lightCanvas, 0, 0, view.w, view.h);

      ctx.restore();
      this.vignette();
    }

    renderMenuBackdrop() {
      const ctx = this.ctx, view = this.view, cam = this.menuCam;
      this.world.drawBackground(ctx, cam, view);
      this.world.drawEnv(ctx, cam, view);
      this.world.drawTerrain(ctx, cam, view);
      this.world.drawBubbles(ctx, cam, view);
      // readable dim + vignette
      const depthMid = this.world.depthAt(cam.y + view.h * 0.5);
      const a = M.clamp(0.32 + this.world.ambientDark(depthMid) * 0.45, 0.32, 0.62);
      ctx.fillStyle = SD.C.rgba(3, 9, 18, a);
      ctx.fillRect(0, 0, view.w, view.h);
      this.vignette();
    }

    drawFloats(ctx, cam) {
      ctx.save();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const f of this.floats) {
        const a = M.clamp01(1 - f.t / f.life);
        ctx.globalAlpha = a;
        ctx.font = `700 ${f.fs}px -apple-system, "Noto Sans KR", sans-serif`;
        ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeText(f.text, f.x - cam.x, f.y - cam.y);
        ctx.fillStyle = SD.C.str(f.color);
        ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    vignette() {
      const ctx = this.ctx, view = this.view;
      const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.4, view.w / 2, view.h / 2, view.h * 0.85);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(0,0,0,0.45)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, view.w, view.h);
    }

    // builds the darkness overlay on the offscreen canvas, punching light holes
    lightPass(cam, darkMul) {
      const lx = this.lctx, view = this.view;
      lx.setTransform(1, 0, 0, 1, 0, 0);
      lx.clearRect(0, 0, view.w, view.h);
      const dTop = this.world.depthAt(cam.y), dBot = this.world.depthAt(cam.y + view.h);
      const aTop = this.world.ambientDark(dTop) * darkMul, aBot = this.world.ambientDark(dBot) * darkMul;
      const g = lx.createLinearGradient(0, 0, 0, view.h);
      g.addColorStop(0, `rgba(3,9,18,${aTop})`);
      g.addColorStop(1, `rgba(2,6,13,${aBot})`);
      lx.fillStyle = g;
      lx.fillRect(0, 0, view.w, view.h);

      lx.globalCompositeOperation = "destination-out";
      for (const L of this.lights) {
        const x = L.x - cam.x, y = L.y - cam.y, r = L.r;
        if (x < -r - 40 || x > view.w + r + 40 || y < -r - 40 || y > view.h + r + 40) continue;
        if (L.type === "cone") {
          lx.save();
          lx.beginPath();
          lx.moveTo(x, y);
          lx.arc(x, y, r, L.ang - L.spread, L.ang + L.spread);
          lx.closePath();
          lx.clip();
          const rg = lx.createRadialGradient(x, y, 4, x, y, r);
          rg.addColorStop(0, `rgba(255,255,255,${L.power})`);
          rg.addColorStop(0.6, `rgba(255,255,255,${L.power * 0.7})`);
          rg.addColorStop(1, "rgba(255,255,255,0)");
          lx.fillStyle = rg;
          lx.fillRect(x - r, y - r, r * 2, r * 2);
          lx.restore();
        } else {
          const rg = lx.createRadialGradient(x, y, 1, x, y, r);
          rg.addColorStop(0, `rgba(255,255,255,${L.power})`);
          rg.addColorStop(1, "rgba(255,255,255,0)");
          lx.fillStyle = rg;
          lx.beginPath(); lx.arc(x, y, r, 0, TAU); lx.fill();
        }
      }
      lx.globalCompositeOperation = "source-over";
    }
  }

  /* ================================================================ BOOT */
  function boot() {
    const canvas = document.getElementById("game");
    const hint = document.getElementById("hint");
    const game = new Game(canvas);
    window.__abyss = game;

    const wake = () => {
      SD.audio.init(); SD.audio.resume();
      if (hint && !game.started) { hint.classList.add("hidden"); }
      game.started = true;
      game.profile.seen = true; game.saveProfile();
    };
    addEventListener("pointerdown", wake, { passive: true });
    addEventListener("keydown", wake);
    addEventListener("touchstart", () => { game.touchUI = true; }, { passive: true });

    let last = performance.now();
    function frame(now) {
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.05) dt = 0.05;   // clamp big gaps (tab switches)
      if (dt < 0) dt = 0;
      game.update(dt);
      game.render();
      game.input.endFrame();   // clear edges/clicks only after UI has read them
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", boot);
  else boot();
})();
