/* ============================================================================
 * 심연 · ABYSS — ui.js
 * All on-canvas interface: the in-dive HUD (oxygen / hull / energy gauges, the
 * depth ribbon, sonar scope, warnings) and the menu screens (title, drydock /
 * upgrade shop, help, death and surface summaries). Immediate-mode buttons
 * consume a single click per frame so nothing double-fires.
 * ========================================================================== */
(function () {
  "use strict";
  const SD = window.SD;
  const M = SD.M;

  const TH = {
    panel: "rgba(6,18,34,0.86)",
    edge: "rgba(120,200,255,0.30)",
    text: "#dceeff",
    dim: "#7fb6dd",
    gold: "#ffd36a",
    o2: [90, 200, 255],
    hull: [120, 232, 162],
    energy: [255, 206, 92],
    danger: [255, 86, 96],
  };

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  class UI {
    constructor() { this.click = null; this.bannerT = 0; this.banText = ""; this.banSub = ""; this.hoverId = null; this._lastHover = null; this.tip = 1; }

    beginFrame(game) {
      this.click = game.input.takeClick();
      this.hoverId = null;
      this.g = game;
    }
    scale(view) { return M.clamp(Math.min(view.w / 940, view.h / 640), 0.66, 1.35); }

    /* immediate-mode button; returns true on click */
    button(ctx, x, y, w, h, label, opts) {
      opts = opts || {};
      const m = this.g.input.mouse;
      const hover = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
      const disabled = opts.disabled;
      const id = label + x + y;
      if (hover && !disabled) {
        this.hoverId = id;
        if (this._lastHover !== id) { this._lastHover = id; SD.audio.hover(); }
      }
      const accent = opts.accent || [90, 200, 255];
      ctx.save();
      rr(ctx, x, y, w, h, opts.r || 12);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      if (disabled) { g.addColorStop(0, "rgba(40,55,70,0.5)"); g.addColorStop(1, "rgba(20,30,42,0.5)"); }
      else if (hover) { g.addColorStop(0, SD.C.rgba(accent[0], accent[1], accent[2], 0.4)); g.addColorStop(1, SD.C.rgba(accent[0], accent[1], accent[2], 0.16)); }
      else { g.addColorStop(0, "rgba(20,40,62,0.85)"); g.addColorStop(1, "rgba(10,24,40,0.85)"); }
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = hover && !disabled ? 2 : 1.2;
      ctx.strokeStyle = disabled ? "rgba(90,110,130,0.4)" : SD.C.rgba(accent[0], accent[1], accent[2], hover ? 0.9 : 0.5);
      ctx.stroke();
      ctx.fillStyle = disabled ? "rgba(150,170,190,0.5)" : TH.text;
      ctx.font = `${opts.fs || 18}px -apple-system, "Segoe UI", "Noto Sans KR", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, x + w / 2, y + h / 2 + 1);
      if (opts.sub) {
        ctx.font = `11px -apple-system, sans-serif`; ctx.fillStyle = TH.dim;
        ctx.fillText(opts.sub, x + w / 2, y + h - 9);
      }
      ctx.restore();
      let clicked = false;
      if (this.click && !disabled && this.click.x >= x && this.click.x <= x + w && this.click.y >= y && this.click.y <= y + h) {
        clicked = true; this.click = null; SD.audio.click();
      }
      return clicked;
    }

    bar(ctx, x, y, w, h, frac, col, icon, val, warn) {
      frac = M.clamp01(frac);
      ctx.save();
      rr(ctx, x, y, w, h, h / 2);
      ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fill();
      ctx.strokeStyle = "rgba(120,200,255,0.18)"; ctx.lineWidth = 1; ctx.stroke();
      if (frac > 0.001) {
        ctx.save();
        rr(ctx, x, y, w, h, h / 2); ctx.clip();
        const pulse = warn ? 0.6 + 0.4 * Math.sin(this.g.time * 8) : 1;
        const g = ctx.createLinearGradient(x, 0, x + w, 0);
        g.addColorStop(0, SD.C.str(SD.C.lerp(col, [10, 20, 30], 0.4)));
        g.addColorStop(1, SD.C.str(col, pulse));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w * frac, h);
        // sheen
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fillRect(x, y, w * frac, h * 0.4);
        ctx.restore();
      }
      ctx.fillStyle = TH.text; ctx.textBaseline = "middle";
      ctx.font = "bold 11px -apple-system, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(icon, x + 9, y + h / 2 + 0.5);
      if (val != null) { ctx.textAlign = "right"; ctx.font = "11px -apple-system, sans-serif"; ctx.fillText(val, x + w - 9, y + h / 2 + 0.5); }
      ctx.restore();
    }

    banner(text, sub) { this.banText = text; this.banSub = sub || ""; this.bannerT = 3.2; }

    /* =============================================================== HUD */
    drawHUD(ctx, game) {
      const view = game.view, sub = game.sub, su = this.scale(view);
      const pad = 16 * su;

      // ---- gauges (top-left)
      const bw = 196 * su, bh = 17 * su, gap = 8 * su;
      let gy = pad;
      this.bar(ctx, pad, gy, bw, bh, sub.air / sub.maxAir, TH.o2, "산소", Math.round(sub.air) + " / " + Math.round(sub.maxAir), sub.air / sub.maxAir < 0.25);
      gy += bh + gap;
      this.bar(ctx, pad, gy, bw, bh, sub.hull / sub.maxHull, TH.hull, "선체", Math.round(sub.hull) + " / " + Math.round(sub.maxHull), sub.hull / sub.maxHull < 0.25);
      gy += bh + gap;
      this.bar(ctx, pad, gy, bw, bh, sub.energy / sub.maxEnergy, TH.energy, "동력", Math.round(sub.energy) + "", false);

      // ---- depth + zone + credits (top-right)
      const zi = game.world.zoneAt(sub.depth);
      ctx.textAlign = "right";
      ctx.fillStyle = TH.text;
      ctx.font = `800 ${34 * su}px -apple-system, "Segoe UI", sans-serif`;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(SD.fmt.depth(sub.depth) + " m", view.w - pad, pad + 30 * su);
      ctx.font = `${13 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillStyle = TH.dim;
      ctx.fillText(zi.zone.name + " · " + zi.zone.sub, view.w - pad, pad + 48 * su);
      ctx.fillStyle = TH.gold;
      ctx.font = `${14 * su}px -apple-system, sans-serif`;
      ctx.fillText("◆ " + SD.fmt.int(game.profile.credits) + "  (보유)", view.w - pad, pad + 70 * su);

      // ---- depth ribbon (right edge)
      this.drawDepthRibbon(ctx, game, su);

      // ---- haul (bottom-center)
      const hx = view.w / 2, hy = view.h - 30 * su;
      ctx.textAlign = "center";
      ctx.font = `800 ${22 * su}px -apple-system, sans-serif`;
      ctx.fillStyle = TH.gold;
      ctx.fillText("◆ " + SD.fmt.int(game.haul), hx, hy);
      ctx.font = `${11 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillStyle = TH.dim;
      ctx.fillText("미회수 수확물 — 부상하면 안전하게 회수", hx, hy + 15 * su);

      // ---- sonar / boost status (bottom-left)
      this.drawStatus(ctx, game, su);

      // ---- sonar scope (bottom-right)
      this.drawScope(ctx, game, su);

      // ---- touch sonar button
      if (game.touchUI) {
        const bs = 64 * su;
        const bx = view.w - pad - bs, by = view.h - pad - bs - 80 * su;
        if (this.button(ctx, bx, by, bs, bs, "◎", { fs: 26 * su, r: bs / 2, accent: [120, 220, 255] })) game._sonarRequest = true;
      }

      this.drawBanner(ctx, game, su);
      this.drawControlHint(ctx, game, su);
      this.drawOverlays(ctx, game);
    }

    drawDepthRibbon(ctx, game, su) {
      const view = game.view, sub = game.sub;
      const x = view.w - 30 * su, top = 96 * su, h = view.h - 200 * su;
      const maxD = game.world.maxDepth;
      const w = 8 * su;
      ctx.save();
      // zone segments
      for (let i = 0; i < SD.ZONES.length; i++) {
        const z = SD.ZONES[i], nz = SD.ZONES[i + 1];
        const d0 = z.top, d1 = nz ? nz.top : maxD;
        const y0 = top + h * (d0 / maxD), y1 = top + h * (d1 / maxD);
        const c = game.world.waterColor((d0 + d1) / 2);
        ctx.fillStyle = SD.C.str(c, 0.85);
        rr(ctx, x, y0, w, y1 - y0, 0); ctx.fill();
      }
      ctx.strokeStyle = "rgba(120,200,255,0.3)"; ctx.lineWidth = 1;
      rr(ctx, x, top, w, h, 3); ctx.stroke();
      // best-depth line
      if (game.profile.best.depth > 0) {
        const by = top + h * M.clamp01(game.profile.best.depth / maxD);
        ctx.strokeStyle = TH.gold; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x - 6, by); ctx.lineTo(x + w + 6, by); ctx.stroke();
        ctx.setLineDash([]);
      }
      // current marker
      const cy = top + h * M.clamp01(sub.depth / maxD);
      ctx.fillStyle = TH.text;
      ctx.beginPath();
      ctx.moveTo(x - 9, cy); ctx.lineTo(x - 2, cy - 5); ctx.lineTo(x - 2, cy + 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    drawStatus(ctx, game, su) {
      const view = game.view, sub = game.sub, pad = 16 * su;
      const y = view.h - 40 * su;
      ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.font = `${12 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      const ready = sub.sonarCd <= 0 && sub.energy >= sub.s.sonarCost;
      ctx.fillStyle = ready ? SD.C.str([120, 220, 255]) : "rgba(120,160,190,0.6)";
      ctx.fillText(ready ? "◎ 소나 준비됨 [Space]" : "◎ 소나 충전 " + Math.ceil(Math.max(0, sub.sonarCd)) + "s", pad, y);
      ctx.fillStyle = sub.boosting ? TH.gold : "rgba(120,160,190,0.6)";
      ctx.fillText("➤ 부스트 [Shift]", pad, y + 16 * su);
    }

    drawScope(ctx, game, su) {
      const view = game.view, sub = game.sub;
      const R = 52 * su, cx = view.w - 30 * su - R, cy = view.h - 30 * su - R;
      const range = sub.s.sonarRange * 1.15;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, M.TAU);
      ctx.fillStyle = "rgba(2,12,22,0.7)"; ctx.fill();
      ctx.strokeStyle = "rgba(120,220,255,0.35)"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.save(); ctx.clip();
      // grid
      ctx.strokeStyle = "rgba(120,220,255,0.12)";
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.5, 0, M.TAU); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
      // sweep
      const sweep = (game.time * 1.6) % M.TAU;
      const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      sg.addColorStop(0, "rgba(120,255,200,0.0)"); sg.addColorStop(1, "rgba(120,255,200,0.18)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, sweep - 0.5, sweep); ctx.closePath(); ctx.fill();
      // blips
      const plot = (e, col) => {
        const dx = e.x - sub.x, dy = e.y - sub.y;
        const d = Math.hypot(dx, dy);
        if (d > range) return;
        const px = cx + (dx / range) * R, py = cy + (dy / range) * R;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(px, py, 2.2, 0, M.TAU); ctx.fill();
      };
      for (const e of game.ents.items) plot(e, e.kind === "air" ? "#7fe9ff" : "#ffd36a");
      for (const e of game.ents.mobs) {
        const hostile = e.kind === "predator" || e.kind === "angler" || e.kind === "leviathan";
        if (hostile) plot(e, "#ff6a6a");
      }
      ctx.restore();
      // sub dot
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, M.TAU); ctx.fill();
      ctx.restore();
    }

    drawBanner(ctx, game, su) {
      if (this.bannerT <= 0) return;
      const view = game.view;
      const a = M.clamp01(Math.min(this.bannerT, 3.2 - this.bannerT) * 1.6);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.fillStyle = TH.text;
      ctx.font = `800 ${40 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText(this.banText, view.w / 2, view.h * 0.26);
      ctx.fillStyle = TH.dim;
      ctx.font = `${15 * su}px -apple-system, sans-serif`;
      ctx.fillText(this.banSub, view.w / 2, view.h * 0.26 + 26 * su);
      ctx.restore();
    }

    drawControlHint(ctx, game, su) {
      if (this.tip <= 0) return;
      const view = game.view;
      ctx.save();
      ctx.globalAlpha = M.clamp01(this.tip) * 0.8;
      ctx.textAlign = "center"; ctx.fillStyle = TH.dim;
      ctx.font = `${13 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText("이동 WASD/방향키 · 조준 마우스 · 부스트 Shift · 소나 Space", view.w / 2, view.h * 0.5 + 90 * su);
      ctx.restore();
    }

    // damage flash, low-oxygen + pressure vignettes
    drawOverlays(ctx, game) {
      const view = game.view, sub = game.sub;
      if (game.flashT > 0) {
        ctx.save(); ctx.globalAlpha = M.clamp01(game.flashT) * 0.5;
        ctx.fillStyle = SD.C.str(TH.danger); ctx.fillRect(0, 0, view.w, view.h); ctx.restore();
      }
      const o2 = sub.air / sub.maxAir;
      if (o2 < 0.28) {
        const p = (0.28 - o2) / 0.28;
        const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.25, view.w / 2, view.h / 2, view.h * 0.7);
        g.addColorStop(0, "rgba(120,0,0,0)");
        g.addColorStop(1, SD.C.rgba(150, 0, 0, 0.5 * p * (0.6 + 0.4 * Math.sin(game.time * 7))));
        ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
        ctx.save(); ctx.textAlign = "center"; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(game.time * 7);
        ctx.fillStyle = "#ff9a9a"; ctx.font = "700 18px -apple-system, 'Noto Sans KR', sans-serif";
        ctx.fillText("⚠ 산소 부족 — 부상하라", view.w / 2, 110); ctx.restore();
      }
      if (sub.pressWarn > 0.02) {
        const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.3, view.w / 2, view.h / 2, view.h * 0.75);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, SD.C.rgba(10, 20, 40, 0.7 * sub.pressWarn));
        ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
        if (sub.depth > sub.s.safeDepth) {
          ctx.save(); ctx.textAlign = "center";
          ctx.fillStyle = SD.C.rgba(150, 200, 255, 0.6 + 0.4 * Math.sin(game.time * 6));
          ctx.font = "700 15px -apple-system, 'Noto Sans KR', sans-serif";
          ctx.fillText("⚠ 압력 한계 초과 — 선체 손상 중", view.w / 2, 132); ctx.restore();
        }
      }
    }

    /* ============================================================= TITLE */
    drawTitle(ctx, game) {
      const view = game.view, su = this.scale(view);
      ctx.save();
      ctx.textAlign = "center";
      // title
      const ty = view.h * 0.3;
      ctx.fillStyle = TH.text;
      ctx.font = `800 ${78 * su}px -apple-system, "Segoe UI", sans-serif`;
      ctx.shadowColor = "rgba(80,200,255,0.6)"; ctx.shadowBlur = 30 * su;
      ctx.fillText("심연", view.w / 2, ty + Math.sin(game.time) * 4 * su);
      ctx.shadowBlur = 0;
      ctx.fillStyle = TH.dim;
      ctx.font = `${20 * su}px "Segoe UI", sans-serif`;
      ctx.fillText("A B Y S S", view.w / 2, ty + 34 * su);
      ctx.font = `${14 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillStyle = "rgba(140,180,210,0.7)";
      ctx.fillText("심해 잠수 로그라이크 — 산소가 다하기 전에 돌아오라", view.w / 2, ty + 60 * su);

      const bw = 260 * su, bh = 52 * su, bx = view.w / 2 - bw / 2;
      let by = view.h * 0.5;
      if (this.button(ctx, bx, by, bw, bh, "잠항 시작", { fs: 20 * su, accent: [90, 200, 255] })) game.startDive();
      by += bh + 12 * su;
      if (this.button(ctx, bx, by, bw, bh, "정비소", { fs: 18 * su, sub: "DRYDOCK · 업그레이드", accent: [120, 230, 162] })) game.go("shop");
      by += bh + 12 * su;
      if (this.button(ctx, bx, by, bw, bh, "조작법", { fs: 18 * su, accent: [180, 130, 255] })) game.go("help");

      // best stats
      const b = game.profile.best, s = game.profile.stats;
      ctx.fillStyle = TH.dim; ctx.font = `${13 * su}px -apple-system, sans-serif`;
      ctx.fillText(`최고 심도 ${SD.fmt.depth(b.depth)}m   ·   최고 수확 ◆${SD.fmt.int(b.haul)}   ·   잠항 ${s.dives}회`, view.w / 2, view.h - 40 * su);

      // mute toggle (top-right)
      this.drawMute(ctx, game, su);
      ctx.restore();
    }

    drawMute(ctx, game, su) {
      const s = 34 * su, x = game.view.w - s - 14 * su, y = 14 * su;
      if (this.button(ctx, x, y, s, s, game.profile.muted ? "🔇" : "🔊", { fs: 16 * su, r: 9 * su })) {
        game.profile.muted = !game.profile.muted;
        SD.audio.setMuted(game.profile.muted);
        game.saveProfile();
      }
    }

    /* ============================================================== SHOP */
    drawShop(ctx, game) {
      const view = game.view, su = this.scale(view);
      ctx.save();
      ctx.textAlign = "center";
      ctx.fillStyle = TH.text; ctx.font = `800 ${34 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText("정비소", view.w / 2, 52 * su);
      ctx.fillStyle = TH.gold; ctx.font = `${18 * su}px -apple-system, sans-serif`;
      ctx.fillText("◆ " + SD.fmt.int(game.profile.credits), view.w / 2, 76 * su);

      const cols = view.w < 700 ? 1 : 2;
      const gw = Math.min(640 * su, view.w - 48 * su);
      const cw = (gw - (cols - 1) * 12 * su) / cols;
      const ch = 86 * su;
      const x0 = view.w / 2 - gw / 2;
      const y0 = 96 * su;
      for (let i = 0; i < SD.UPGRADES.length; i++) {
        const u = SD.UPGRADES[i];
        const col = i % cols, row = (i / cols) | 0;
        const x = x0 + col * (cw + 12 * su), y = y0 + row * (ch + 10 * su);
        this.drawUpgradeCard(ctx, game, u, x, y, cw, ch, su);
      }

      const totalRows = Math.ceil(SD.UPGRADES.length / cols);
      let by = y0 + totalRows * (ch + 10 * su) + 8 * su;
      const bw = Math.min(300 * su, gw), bx = view.w / 2 - bw / 2;
      if (this.button(ctx, bx, by, bw, 50 * su, "잠항 시작", { fs: 20 * su, accent: [90, 200, 255] })) game.startDive();
      by += 50 * su + 10 * su;
      if (this.button(ctx, bx, by, bw, 40 * su, "타이틀로", { fs: 16 * su })) game.go("title");

      this.drawMute(ctx, game, su);
      ctx.restore();
    }

    drawUpgradeCard(ctx, game, u, x, y, w, h, su) {
      const lvl = game.profile.upgrades[u.key];
      const cost = SD.upgradeCost(u, lvl);
      const maxed = cost === null;
      const afford = !maxed && game.profile.credits >= cost;
      const m = game.input.mouse;
      const hover = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;

      ctx.save();
      rr(ctx, x, y, w, h, 12);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, hover ? "rgba(22,46,70,0.92)" : "rgba(12,30,48,0.85)");
      g.addColorStop(1, "rgba(8,20,34,0.85)");
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = maxed ? TH.gold : (hover ? "rgba(120,220,255,0.8)" : "rgba(120,200,255,0.28)");
      ctx.lineWidth = 1.4; ctx.stroke();

      // icon
      ctx.fillStyle = "rgba(120,220,255,0.9)";
      ctx.font = `${26 * su}px -apple-system, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(u.icon, x + 14 * su, y + 26 * su);
      // name + desc
      ctx.fillStyle = TH.text; ctx.font = `700 ${16 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText(u.name, x + 44 * su, y + 20 * su);
      ctx.fillStyle = TH.dim; ctx.font = `${11 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText(u.desc, x + 44 * su, y + 38 * su);
      // level pips
      const pipY = y + 56 * su; let px = x + 14 * su;
      for (let k = 0; k < u.max; k++) {
        ctx.fillStyle = k < lvl ? "rgba(120,220,255,0.95)" : "rgba(120,200,255,0.18)";
        rr(ctx, px, pipY, (w - 28 * su) / u.max - 3 * su, 6 * su, 3 * su); ctx.fill();
        px += (w - 28 * su) / u.max;
      }
      // buy button area
      const bbw = 92 * su, bbh = 30 * su, bbx = x + w - bbw - 10 * su, bby = y + h - bbh - 9 * su;
      ctx.textAlign = "left"; ctx.fillStyle = TH.dim; ctx.font = `${11 * su}px -apple-system, sans-serif`;
      ctx.fillText("Lv " + lvl + " / " + u.max, x + 14 * su, bby + bbh / 2);
      const label = maxed ? "최대" : "◆ " + SD.fmt.int(cost);
      if (this.button(ctx, bbx, bby, bbw, bbh, label, { fs: 13 * su, r: 8 * su, disabled: maxed || !afford, accent: [120, 230, 162] })) {
        game.buyUpgrade(u.key);
      }
      ctx.restore();
    }

    /* ============================================================== HELP */
    drawHelp(ctx, game) {
      const view = game.view, su = this.scale(view);
      ctx.save(); ctx.textAlign = "center";
      ctx.fillStyle = TH.text; ctx.font = `800 ${32 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText("조작 & 생존 지침", view.w / 2, 56 * su);

      const lines = [
        ["이동", "WASD 또는 방향키로 잠수정을 추진한다"],
        ["조준", "마우스 방향으로 탐조등이 비춘다"],
        ["부스트", "Shift — 빠르게 이동하지만 동력을 소모한다"],
        ["소나", "Space — 주변을 밝히고 보물을 표시하며 포식자를 밀어낸다"],
        ["산소", "깊을수록 빨리 닳는다. 산소 주머니로 보충하라"],
        ["압력", "한계 심도를 넘으면 선체가 손상된다. 압력 보정기를 강화하라"],
        ["수확", "보물을 모아 부상하면 ◆로 환산된다. 사망 시 이번 수확물은 소실"],
        ["심해", "깊이 갈수록 위험하지만 보상도 크다. 거대 생물은 소나로 스캔하라"],
      ];
      const x = view.w / 2, y0 = 96 * su;
      ctx.font = `${14 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      for (let i = 0; i < lines.length; i++) {
        const y = y0 + i * 30 * su;
        ctx.textAlign = "right"; ctx.fillStyle = SD.C.str([120, 220, 255]);
        ctx.fillText(lines[i][0], x - 14 * su, y);
        ctx.textAlign = "left"; ctx.fillStyle = TH.dim;
        ctx.fillText(lines[i][1], x + 14 * su, y);
      }
      const bw = 240 * su, bx = view.w / 2 - bw / 2;
      if (this.button(ctx, bx, view.h - 70 * su, bw, 46 * su, "돌아가기", { fs: 18 * su })) game.go("title");
      ctx.restore();
    }

    /* ============================================================== DEAD */
    drawDead(ctx, game) {
      const view = game.view, su = this.scale(view);
      ctx.save();
      ctx.fillStyle = "rgba(2,6,14,0.55)"; ctx.fillRect(0, 0, view.w, view.h);
      ctx.textAlign = "center";
      ctx.fillStyle = TH.danger; ctx.font = `800 ${44 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText(game.deathCause === "air" ? "산소 고갈" : "선체 파손", view.w / 2, view.h * 0.3);
      ctx.fillStyle = TH.dim; ctx.font = `${15 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText(game.deathCause === "air"
        ? "어둠 속에서 숨이 멎었다…"
        : "압력에 잠수정이 무너졌다…", view.w / 2, view.h * 0.3 + 30 * su);

      this.summaryStats(ctx, game, su, true);

      const bw = 260 * su, bx = view.w / 2 - bw / 2;
      let by = view.h * 0.72;
      if (this.button(ctx, bx, by, bw, 50 * su, "다시 잠항", { fs: 20 * su, accent: [90, 200, 255] })) game.startDive();
      by += 60 * su;
      if (this.button(ctx, bx, by, bw, 42 * su, "정비소로", { fs: 16 * su, accent: [120, 230, 162] })) game.go("shop");
      ctx.restore();
    }

    /* =========================================================== SURFACE */
    drawSurface(ctx, game) {
      const view = game.view, su = this.scale(view);
      ctx.save();
      ctx.fillStyle = "rgba(2,10,20,0.45)"; ctx.fillRect(0, 0, view.w, view.h);
      ctx.textAlign = "center";
      ctx.fillStyle = TH.gold; ctx.font = `800 ${44 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText("귀환 성공", view.w / 2, view.h * 0.3);
      ctx.fillStyle = TH.dim; ctx.font = `${15 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      ctx.fillText("수확물을 안전하게 회수했다", view.w / 2, view.h * 0.3 + 30 * su);

      this.summaryStats(ctx, game, su, false);

      const bw = 260 * su, bx = view.w / 2 - bw / 2;
      let by = view.h * 0.72;
      if (this.button(ctx, bx, by, bw, 50 * su, "다시 잠항", { fs: 20 * su, accent: [90, 200, 255] })) game.startDive();
      by += 60 * su;
      if (this.button(ctx, bx, by, bw, 42 * su, "정비소로", { fs: 16 * su, accent: [120, 230, 162] })) game.go("shop");
      ctx.restore();
    }

    summaryStats(ctx, game, su, lost) {
      const view = game.view, r = game.lastRun;
      const cx = view.w / 2, y0 = view.h * 0.42;
      const rows = [
        ["도달 심도", SD.fmt.depth(r.depth) + " m"],
        [lost ? "잃은 수확물" : "회수한 수확물", "◆ " + SD.fmt.int(r.haul)],
        ["수집한 보물", r.items + " 점"],
        ["잠항 시간", SD.fmt.time(r.time)],
      ];
      ctx.font = `${16 * su}px -apple-system, "Noto Sans KR", sans-serif`;
      for (let i = 0; i < rows.length; i++) {
        const y = y0 + i * 26 * su;
        ctx.textAlign = "right"; ctx.fillStyle = TH.dim; ctx.fillText(rows[i][0], cx - 12 * su, y);
        ctx.textAlign = "left"; ctx.fillStyle = (i === 1 && lost) ? TH.danger : TH.text;
        ctx.fillText(rows[i][1], cx + 12 * su, y);
      }
      if (r.newBestDepth || r.newBestHaul) {
        ctx.textAlign = "center"; ctx.fillStyle = TH.gold;
        ctx.font = `700 ${15 * su}px -apple-system, "Noto Sans KR", sans-serif`;
        ctx.fillText("✦ 신기록!", cx, y0 + rows.length * 26 * su + 6 * su);
      }
    }
  }

  SD.UI = UI;
})();
