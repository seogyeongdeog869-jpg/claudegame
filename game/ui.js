/* =====================================================================
   ETHERGARD — UI: HUD, minimap, dialogue, menu, shop, notifications,
   title / pause / gameover / victory screens
   ===================================================================== */
"use strict";

const UI = {
  notifs: [],
  hover: null,

  /* ---- shared drawing helpers ---- */
  panel(ctx, x, y, w, h, alpha = 0.9) {
    ctx.save();
    roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = rgba(18, 16, 28, alpha); ctx.fill();
    const im = Assets.img['panel'];
    if (im) { ctx.save(); roundRect(ctx, x, y, w, h, 12); ctx.clip();
      ctx.globalAlpha = 0.12 * alpha; ctx.drawImage(im, x, y, w, h); ctx.restore(); }
    ctx.lineWidth = 3; ctx.strokeStyle = "#c8a24a"; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = rgba(200, 162, 74, 0.4); roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9); ctx.stroke();
    ctx.restore();
  },
  bar(ctx, x, y, w, h, ratio, col, col2) {
    ctx.fillStyle = "rgba(0,0,0,0.55)"; roundRect(ctx, x - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
    ctx.fillStyle = "#241f30"; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ratio = clamp(ratio, 0, 1);
    if (ratio > 0) {
      ctx.save(); roundRect(ctx, x, y, w, h, h / 2); ctx.clip();
      const grd = ctx.createLinearGradient(x, y, x, y + h);
      grd.addColorStop(0, col2 || col); grd.addColorStop(1, col);
      ctx.fillStyle = grd; ctx.fillRect(x, y, w * ratio, h);
      ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x, y, w * ratio, h * 0.4);
      ctx.restore();
    }
  },
  text(ctx, t, x, y, size, col, align = 'left', weight = '700', shadow = true) {
    ctx.font = `${weight} ${size}px 'Segoe UI', system-ui, sans-serif`;
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    if (shadow) { ctx.fillStyle = "rgba(0,0,0,0.75)"; ctx.fillText(t, x + 1.5, y + 1.5); }
    ctx.fillStyle = col; ctx.fillText(t, x, y);
  },

  notify(msg, col = "#fff") { this.notifs.push({ msg, col, t: 0, life: 3 }); if (this.notifs.length > 5) this.notifs.shift(); },

  updateNotifs(dt) { for (let i = this.notifs.length - 1; i >= 0; i--) { this.notifs[i].t += dt; if (this.notifs[i].t >= this.notifs[i].life) this.notifs.splice(i, 1); } },
  drawNotifs(ctx) {
    let y = 120;
    for (const n of this.notifs) {
      const k = n.t < 0.3 ? n.t / 0.3 : n.t > n.life - 0.5 ? (n.life - n.t) / 0.5 : 1;
      ctx.globalAlpha = clamp(k, 0, 1);
      const w = ctx.measureText ? 0 : 0;
      this.text(ctx, n.msg, VIEW_W / 2, y, 22, n.col, 'center', '800');
      y += 30; ctx.globalAlpha = 1;
    }
  },

  /* ================= HUD ================= */
  drawHUD(ctx, G) {
    const p = G.player;
    // top-left frame
    this.panel(ctx, 14, 14, 320, 96, 0.82);
    // portrait
    ctx.save(); roundRect(ctx, 26, 26, 64, 64, 10); ctx.clip();
    ctx.fillStyle = "#243"; ctx.fillRect(26, 26, 64, 64);
    Sprites.heroFace(ctx, 58, 60, 46); ctx.restore();
    ctx.strokeStyle = "#c8a24a"; ctx.lineWidth = 2; roundRect(ctx, 26, 26, 64, 64, 10); ctx.stroke();
    this.text(ctx, "Lv " + p.level, 58, 104, 15, "#ffd24a", 'center', '900');
    // bars
    const bx = 102, bw = 218;
    this.bar(ctx, bx, 30, bw, 15, p.hp / p.maxHp, "#c0392b", "#e74c3c");
    this.text(ctx, `${Math.ceil(p.hp)} / ${p.maxHp}`, bx + bw / 2, 42, 12, "#fff", 'center', '700');
    this.bar(ctx, bx, 52, bw, 12, p.mp / p.maxMp, "#2471c0", "#3a9ae0");
    this.text(ctx, `${Math.ceil(p.mp)} / ${p.maxMp}`, bx + bw / 2, 62, 11, "#fff", 'center', '700');
    this.bar(ctx, bx, 70, bw, 7, p.xp / p.xpNext, "#c8a24a", "#ffe06a");
    // gold
    const im = Assets.img['i_coin']; if (im) ctx.drawImage(im, bx, 82, 20, 20);
    this.text(ctx, p.gold + " G", bx + 24, 98, 15, "#ffd24a", 'left', '800');

    // skill box (bottom-left)
    const skId = p.unlockedSkills[p.skill] || p.unlockedSkills[0];
    const sk = SKILLS[skId];
    if (sk) {
      this.panel(ctx, 14, VIEW_H - 78, 208, 62, 0.8);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ell(ctx, 44, VIEW_H - 47, 34, 34, rgba(...(hexToRgb(sk.color)), 0.35)); ctx.restore();
      ctx.fillStyle = sk.color; ell(ctx, 44, VIEW_H - 47, 20, 20, sk.color);
      ctx.fillStyle = "#fff"; ell(ctx, 44, VIEW_H - 47, 8, 8, "#fff");
      const cd = p.skillCd[skId];
      if (cd > 0) { ctx.fillStyle = "rgba(0,0,0,0.55)"; ell(ctx, 44, VIEW_H - 47, 22, 22, "rgba(0,0,0,0.55)"); }
      this.text(ctx, sk.name, 68, VIEW_H - 52, 16, "#fff", 'left', '800');
      this.text(ctx, "MP " + sk.mp + (cd > 0 ? "  (재충전)" : ""), 68, VIEW_H - 34, 13, cd > 0 ? "#888" : "#8ab0ff", 'left', '700');
      this.text(ctx, "[Q/E 전환]", 68, VIEW_H - 20, 11, "#bbb", 'left', '600');
    }

    // quest tracker (top-right under minimap)
    const q = G.currentQuest();
    if (q) {
      const qw = 300;
      this.panel(ctx, VIEW_W - qw - 14, 176, qw, 62, 0.78);
      this.text(ctx, "◈ " + q.title, VIEW_W - qw - 2, 200, 16, "#ffd24a", 'left', '800');
      this.text(ctx, q.objectiveText, VIEW_W - qw - 2, 222, 13, "#e8e8ee", 'left', '600');
    }

    // controls hint (bottom-right)
    this.text(ctx, "이동 WASD · 공격 J/좌클릭 · 대시 K/Shift · 마법 L/우클릭 · 상호작용 E · 메뉴 I · 물약 1·2", VIEW_W / 2, VIEW_H - 12, 13, "rgba(255,255,255,0.5)", 'center', '600');

    this.drawMinimap(ctx, G);
    this.drawNotifs(ctx);
  },

  drawMinimap(ctx, G) {
    const map = G.map, S = 4;
    const mw = map.w * S, mh = map.h * S;
    const x = VIEW_W - mw - 20, y = 20;
    this.panel(ctx, x - 6, y - 6, mw + 12, mh + 12, 0.7);
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const def = TILE_DEF[map.grid[ty][tx]] || {};
      let c;
      if (!def.tex) c = "#0a0810";
      else if (def.liquid) c = "#2f6aa0";
      else if (def.solid) c = "#3a3648";
      else if (def.tex === 't_path' || def.tex === 't_dirt' || def.tex === 't_stone') c = "#6a5a44";
      else if (def.tex === 't_dfloor' || def.tex === 't_cave') c = "#4a4658";
      else c = "#3f6a3a";
      ctx.fillStyle = c; ctx.fillRect(x + tx * S, y + ty * S, S, S);
    }
    // portals
    for (const pt of map.portals) { ctx.fillStyle = "#ffd24a"; ctx.fillRect(x + pt.tx * S, y + pt.ty * S, S, S); }
    // enemies
    for (const e of G.enemies) if (!e.dead) { ctx.fillStyle = e.boss ? "#ff3a6a" : "#e05050"; ctx.fillRect(x + (e.x / TILE) * S - 1, y + (e.y / TILE) * S - 1, 3, 3); }
    // player
    ctx.fillStyle = "#6ad0ff"; const pxp = x + (G.player.x / TILE) * S, pyp = y + (G.player.y / TILE) * S;
    ctx.fillRect(pxp - 2, pyp - 2, 4, 4);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(pxp - 2, pyp - 2, 4, 4);
    // title
    this.text(ctx, map.name, x + mw / 2, y - 10, 12, "#ffd24a", 'center', '700');
  },

  /* ================= DIALOGUE ================= */
  dialogue: {
    active: false, lines: [], i: 0, charT: 0, onEnd: null, shownName: null,
    start(lines, onEnd) { this.active = true; this.lines = lines; this.i = 0; this.charT = 0; this.onEnd = onEnd || null; Audio.play('talk', 0.4); },
    _full() { return (this.lines[this.i] || {}).text || ''; },
    advance() {
      const full = this._full();
      const shown = Math.floor(this.charT * 42);
      if (shown < full.length) { this.charT = full.length / 42 + 1; return; } // reveal all
      this.i++;
      if (this.i >= this.lines.length) { this.active = false; const cb = this.onEnd; this.onEnd = null; if (cb) cb(); }
      else { this.charT = 0; Audio.play('talk', 0.35, 1 + rand(-0.1, 0.1)); }
    },
    update(dt) { if (this.active) { const prev = Math.floor(this.charT * 42); this.charT += dt;
      const full = this._full(); const cur = Math.min(Math.floor(this.charT * 42), full.length);
      if (cur > prev && cur < full.length && cur % 2 === 0) Audio.play('talk', 0.15, 1 + rand(-0.15, 0.15)); } },
    draw(ctx) {
      if (!this.active) return;
      const line = this.lines[this.i] || {};
      const bx = 40, by = VIEW_H - 190, bw = VIEW_W - 80, bh = 150;
      UI.panel(ctx, bx, by, bw, bh, 0.94);
      // portrait
      Sprites.portrait(ctx, line.portrait || 'villager', bx + 18, by + 18, 114);
      // name plate
      UI.panel(ctx, bx + 146, by - 4, 220, 36, 0.95);
      UI.text(ctx, line.name || '', bx + 160, by + 20, 20, "#ffd24a", 'left', '900');
      // text (typewriter, word wrapped)
      const full = line.text || '';
      const shown = full.slice(0, Math.floor(this.charT * 42));
      ctx.font = "600 21px 'Segoe UI', sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const maxW = bw - 190; let words = shown.split(' '); let lineStr = ''; let ty = by + 62;
      ctx.fillStyle = "#f0ede6";
      for (const wd of words) {
        const test = lineStr + wd + ' ';
        if (ctx.measureText(test).width > maxW) { ctx.fillText(lineStr, bx + 160, ty); ty += 30; lineStr = wd + ' '; }
        else lineStr = test;
      }
      ctx.fillText(lineStr, bx + 160, ty);
      // advance indicator
      if (Math.floor(this.charT * 42) >= full.length) {
        const b = Math.sin(nowMs() / 200) * 4;
        UI.text(ctx, "▼", bx + bw - 34, by + bh - 20 + b, 20, "#ffd24a", 'center', '900');
      }
      UI.text(ctx, "[Space / E]", bx + bw - 100, by + bh - 14, 12, "rgba(255,255,255,0.5)", 'left', '600');
    },
  },

  /* ================= MENU (inventory/equip/quests) ================= */
  menu: {
    open: false, tab: 0, sel: 0, rects: [],
    toggle() { this.open = !this.open; this.sel = 0; if (this.open) Audio.play('select', 0.4); else Audio.play('menu', 0.3); },
    draw(ctx, G) {
      if (!this.open) return;
      ctx.fillStyle = "rgba(4,3,10,0.72)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const x = 120, y = 70, w = VIEW_W - 240, h = VIEW_H - 140;
      UI.panel(ctx, x, y, w, h, 0.96);
      UI.text(ctx, "메뉴", x + w / 2, y + 42, 30, "#ffd24a", 'center', '900');
      // tabs
      const tabs = ["인벤토리", "장비 · 능력치", "퀘스트"];
      this.rects = [];
      tabs.forEach((t, i) => {
        const tx = x + 40 + i * 190, tw = 176, ty = y + 60, th = 40;
        const active = this.tab === i;
        const hov = UI._hit(tx, ty, tw, th);
        UI.panel(ctx, tx, ty, tw, th, active ? 0.95 : 0.5);
        UI.text(ctx, t, tx + tw / 2, ty + 26, 17, active ? "#ffd24a" : hov ? "#fff" : "#bbb", 'center', '800');
        this.rects.push({ x: tx, y: ty, w: tw, h: th, act: () => { this.tab = i; Audio.play('menu', 0.3); } });
      });
      const cy = y + 120;
      if (this.tab === 0) this._drawInv(ctx, G, x + 40, cy, w - 80, h - 160);
      else if (this.tab === 1) this._drawEquip(ctx, G, x + 40, cy, w - 80, h - 160);
      else this._drawQuests(ctx, G, x + 40, cy, w - 80, h - 160);
      UI.text(ctx, "[I / ESC 닫기]  ·  클릭으로 사용/장착", x + w / 2, y + h - 18, 14, "rgba(255,255,255,0.6)", 'center', '600');
    },
    _drawInv(ctx, G, x, y, w, h) {
      const p = G.player;
      const cols = 6, cell = 78, gap = 10;
      UI.text(ctx, "소지품", x, y - 6, 18, "#e8e8ee", 'left', '800');
      let hovId = null, hovX = 0, hovY = 0;
      p.inv.forEach((slot, i) => {
        const cx = x + (i % cols) * (cell + gap), cyy = y + 12 + Math.floor(i / cols) * (cell + gap);
        const it = ITEMS[slot.id]; const hov = UI._hit(cx, cyy, cell, cell);
        UI.panel(ctx, cx, cyy, cell, cell, hov ? 0.95 : 0.7);
        ctx.strokeStyle = itemColor(slot.id); ctx.lineWidth = 2; roundRect(ctx, cx + 3, cyy + 3, cell - 6, cell - 6, 8); ctx.stroke();
        const im = it && Assets.img[it.icon]; if (im) ctx.drawImage(im, cx + cell / 2 - 24, cyy + 10, 48, 48);
        if (slot.count > 1) UI.text(ctx, "x" + slot.count, cx + cell - 8, cyy + cell - 8, 14, "#fff", 'right', '800');
        // equipped marker
        if (Object.values(p.equip).includes(slot.id)) UI.text(ctx, "E", cx + 10, cyy + 20, 13, "#8fffa8", 'left', '900');
        if (hov) { hovId = slot.id; hovX = cx + cell + 12; hovY = cyy; }
        this.rects.push({ x: cx, y: cyy, w: cell, h: cell, act: () => G.useInvItem(slot.id) });
      });
      // tooltip
      if (hovId) this._tooltip(ctx, hovId, hovX, hovY);
    },
    _drawEquip(ctx, G, x, y, w, h) {
      const p = G.player;
      const slots = [['weapon', '무기'], ['armor', '갑옷'], ['shield', '방패'], ['acc', '장신구']];
      slots.forEach((s, i) => {
        const cx = x, cyy = y + 10 + i * 70;
        UI.text(ctx, s[1], cx, cyy + 30, 16, "#bbb", 'left', '700');
        const bx = cx + 90;
        UI.panel(ctx, bx, cyy, 58, 58, 0.7);
        const id = p.equip[s[0]]; const it = id && ITEMS[id];
        const im = it && Assets.img[it.icon]; if (im) ctx.drawImage(im, bx + 7, cyy + 7, 44, 44);
        UI.text(ctx, it ? it.name : "없음", bx + 70, cyy + 34, 17, it ? itemColor(id) : "#777", 'left', '800');
      });
      // stats
      const sx = x + w - 320, sy = y;
      UI.panel(ctx, sx, sy, 320, 300, 0.6);
      UI.text(ctx, "능력치", sx + 20, sy + 34, 20, "#ffd24a", 'left', '900');
      const stats = [
        ["레벨", p.level], ["경험치", `${p.xp} / ${p.xpNext}`],
        ["체력", `${Math.ceil(p.hp)} / ${p.maxHp}`], ["마나", `${Math.ceil(p.mp)} / ${p.maxMp}`],
        ["공격력", Math.round(p.atk)], ["방어력", Math.round(p.def)], ["이동속도", Math.round(p.spd)],
        ["소지금", p.gold + " G"],
      ];
      stats.forEach((s, i) => { const yy = sy + 70 + i * 28;
        UI.text(ctx, s[0], sx + 24, yy, 16, "#cfcfda", 'left', '600');
        UI.text(ctx, "" + s[1], sx + 296, yy, 16, "#fff", 'right', '800'); });
    },
    _drawQuests(ctx, G, x, y, w, h) {
      UI.text(ctx, "퀘스트 일지", x, y + 4, 20, "#ffd24a", 'left', '900');
      let yy = y + 40;
      let any = false;
      for (const qid of QUEST_ORDER) {
        const st = G.questState[qid];
        if (!st || st === 'locked') continue;
        any = true;
        const q = QUESTS[qid]; const done = st === 'done';
        UI.text(ctx, (done ? "✔ " : "◈ ") + q.title, x + 10, yy, 18, done ? "#8fffa8" : "#ffd24a", 'left', '800');
        UI.text(ctx, done ? "완료" : G.questObjectiveText(qid), x + 30, yy + 24, 15, done ? "#88a" : "#e8e8ee", 'left', '600');
        yy += 60;
      }
      if (!any) UI.text(ctx, "진행 중인 퀘스트가 없습니다.", x + 10, yy, 16, "#aaa", 'left', '600');
    },
    _tooltip(ctx, id, x, y) {
      const it = ITEMS[id]; if (!it) return;
      const w = 240, h = 128;
      const tx = Math.min(x, VIEW_W - w - 30);
      UI.panel(ctx, tx, y, w, h, 0.97);
      UI.text(ctx, it.name, tx + 16, y + 30, 18, itemColor(id), 'left', '900');
      const kind = { weapon: '무기', armor: '갑옷', shield: '방패', acc: '장신구', consumable: '소모품', key: '중요' }[it.type];
      UI.text(ctx, kind, tx + w - 16, y + 30, 13, "#aaa", 'right', '700');
      let yy = y + 56;
      const b = [];
      if (it.atk) b.push("공격 +" + it.atk); if (it.def) b.push("방어 +" + it.def);
      if (it.hp) b.push("체력 +" + it.hp); if (it.mp) b.push("마나 +" + it.mp); if (it.spd) b.push("속도 +" + it.spd);
      if (it.heal) b.push("체력 회복 " + it.heal); if (it.mp && it.type === 'consumable') b.push("마나 회복 " + it.mp);
      UI.text(ctx, b.join("  "), tx + 16, yy, 14, "#8fffa8", 'left', '700'); yy += 24;
      // desc wrap
      ctx.font = "600 13px 'Segoe UI',sans-serif"; ctx.fillStyle = "#cfcfda"; ctx.textAlign = 'left';
      const words = (it.desc || '').split(' '); let ls = '';
      for (const wd of words) { if (ctx.measureText(ls + wd + ' ').width > w - 32) { ctx.fillText(ls, tx + 16, yy); yy += 18; ls = wd + ' '; } else ls += wd + ' '; }
      ctx.fillText(ls, tx + 16, yy);
    },
  },

  /* ================= SHOP ================= */
  shop: {
    open: false, sel: 0, rects: [], stock: [],
    start(stock) { this.open = true; this.stock = stock; Audio.play('select', 0.4); },
    draw(ctx, G) {
      if (!this.open) return;
      ctx.fillStyle = "rgba(4,3,10,0.72)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const x = 180, y = 60, w = VIEW_W - 360, h = VIEW_H - 120;
      UI.panel(ctx, x, y, w, h, 0.96);
      UI.text(ctx, "보로의 상점", x + w / 2, y + 44, 28, "#ffd24a", 'center', '900');
      const im = Assets.img['i_coin']; if (im) ctx.drawImage(im, x + w - 130, y + 22, 24, 24);
      UI.text(ctx, G.player.gold + " G", x + w - 100, y + 42, 20, "#ffd24a", 'left', '900');
      this.rects = [];
      const listX = x + 40, listY = y + 80, rowH = 56;
      this.stock.forEach((id, i) => {
        const it = ITEMS[id]; const ry = listY + i * rowH;
        const hov = UI._hit(listX, ry, w - 80, rowH - 8);
        UI.panel(ctx, listX, ry, w - 80, rowH - 8, hov ? 0.9 : 0.55);
        const im2 = Assets.img[it.icon]; if (im2) ctx.drawImage(im2, listX + 10, ry + 6, 36, 36);
        UI.text(ctx, it.name, listX + 56, ry + 24, 18, itemColor(id), 'left', '800');
        UI.text(ctx, it.desc, listX + 56, ry + 42, 12, "#bbb", 'left', '600');
        const afford = G.player.gold >= it.price;
        UI.text(ctx, it.price + " G", listX + w - 110, ry + 30, 18, afford ? "#ffd24a" : "#a55", 'right', '900');
        this.rects.push({ x: listX, y: ry, w: w - 80, h: rowH - 8, act: () => G.buyItem(id) });
      });
      UI.text(ctx, "클릭하여 구매  ·  [ESC 나가기]", x + w / 2, y + h - 20, 15, "rgba(255,255,255,0.6)", 'center', '600');
    },
  },

  /* click helpers */
  _hit(x, y, w, h) { const m = Input.mouse; return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h; },

  /* ================= TITLE ================= */
  titleT: 0,
  drawTitle(ctx, G, hasSave) {
    this.titleT += 1 / 60;
    const bg = Assets.img['title_bg'];
    if (bg) ctx.drawImage(bg, 0, 0, VIEW_W, VIEW_H);
    else { ctx.fillStyle = "#0a0a1a"; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
    // darken
    ctx.fillStyle = "rgba(6,4,16,0.28)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // title
    ctx.textAlign = 'center';
    const ty = 220 + Math.sin(this.titleT * 1.2) * 6;
    ctx.save();
    ctx.shadowColor = "rgba(120,80,220,0.8)"; ctx.shadowBlur = 40;
    ctx.font = "900 108px Georgia, 'Times New Roman', serif";
    const grd = ctx.createLinearGradient(0, ty - 90, 0, ty + 10);
    grd.addColorStop(0, "#ffe9a8"); grd.addColorStop(0.5, "#f5c24a"); grd.addColorStop(1, "#c07a2a");
    ctx.fillStyle = grd; ctx.fillText("ETHERGARD", VIEW_W / 2, ty);
    ctx.restore();
    ctx.strokeStyle = "rgba(60,30,10,0.6)"; ctx.lineWidth = 2;
    ctx.font = "900 108px Georgia, serif"; ctx.strokeText("ETHERGARD", VIEW_W / 2, ty);
    this.text(ctx, "잊혀진 왕국", VIEW_W / 2, ty + 54, 34, "#e8e0ff", 'center', '700');

    // menu buttons
    this.rects = [];
    const opts = hasSave ? ["이어하기", "새 게임"] : ["새 게임"];
    const by = 430;
    opts.forEach((o, i) => {
      const bw = 300, bx = VIEW_W / 2 - bw / 2, byy = by + i * 68, bh = 54;
      const hov = this._hit(bx, byy, bw, bh);
      UI.panel(ctx, bx, byy, bw, bh, hov ? 0.95 : 0.7);
      this.text(ctx, o, VIEW_W / 2, byy + 36, 24, hov ? "#ffd24a" : "#fff", 'center', '800');
      this.rects.push({ x: bx, y: byy, w: bw, h: bh, label: o });
    });
    this.text(ctx, "탑다운 액션 RPG  ·  화면을 클릭하여 시작", VIEW_W / 2, VIEW_H - 80, 16, "rgba(255,255,255,0.7)", 'center', '600');
    this.text(ctx, "© ETHERGARD — 절차적 생성 음악 & 아트", VIEW_W / 2, VIEW_H - 40, 13, "rgba(255,255,255,0.4)", 'center', '600');
  },

  /* ================= PAUSE ================= */
  pauseRects: [],
  drawPause(ctx, G) {
    ctx.fillStyle = "rgba(4,3,10,0.7)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    UI.panel(ctx, VIEW_W / 2 - 180, 200, 360, 320, 0.95);
    this.text(ctx, "일시정지", VIEW_W / 2, 260, 34, "#ffd24a", 'center', '900');
    const opts = [["계속하기", 'resume'], ["저장하기", 'save'], [Audio.muted ? "소리 켜기" : "소리 끄기", 'mute'], ["타이틀로", 'title']];
    this.pauseRects = [];
    opts.forEach((o, i) => {
      const bw = 280, bx = VIEW_W / 2 - bw / 2, byy = 300 + i * 54, bh = 44;
      const hov = this._hit(bx, byy, bw, bh);
      UI.panel(ctx, bx, byy, bw, bh, hov ? 0.9 : 0.5);
      this.text(ctx, o[0], VIEW_W / 2, byy + 30, 20, hov ? "#ffd24a" : "#fff", 'center', '800');
      this.pauseRects.push({ x: bx, y: byy, w: bw, h: bh, act: o[1] });
    });
  },

  /* ================= GAME OVER ================= */
  goT: 0,
  drawGameOver(ctx, G) {
    this.goT += 1 / 60;
    ctx.fillStyle = `rgba(20,2,6,${Math.min(0.85, this.goT)})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (this.goT < 0.5) return;
    this.text(ctx, "쓰러졌다...", VIEW_W / 2, 300, 64, "#e04a4a", 'center', '900');
    this.text(ctx, "에테르가드의 희망이 스러졌다.", VIEW_W / 2, 350, 22, "#e8c0c0", 'center', '600');
    this.rects = [];
    const opts = [["마지막 저장에서 다시", 'load'], ["타이틀로", 'title']];
    opts.forEach((o, i) => {
      const bw = 340, bx = VIEW_W / 2 - bw / 2, byy = 420 + i * 64, bh = 52;
      const hov = this._hit(bx, byy, bw, bh);
      UI.panel(ctx, bx, byy, bw, bh, hov ? 0.9 : 0.6);
      this.text(ctx, o[0], VIEW_W / 2, byy + 34, 22, hov ? "#ffd24a" : "#fff", 'center', '800');
      this.rects.push({ x: bx, y: byy, w: bw, h: bh, act: o[1] });
    });
  },

  /* ================= VICTORY ================= */
  vicT: 0,
  drawVictory(ctx, G) {
    this.vicT += 1 / 60;
    ctx.fillStyle = "rgba(6,4,16,0.6)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // rays
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + this.vicT * 0.2;
      ctx.fillStyle = rgba(255, 220, 120, 0.05);
      ctx.beginPath(); ctx.moveTo(VIEW_W / 2, 260);
      ctx.lineTo(VIEW_W / 2 + Math.cos(a) * 900, 260 + Math.sin(a) * 900);
      ctx.lineTo(VIEW_W / 2 + Math.cos(a + 0.2) * 900, 260 + Math.sin(a + 0.2) * 900); ctx.fill(); }
    ctx.restore();
    this.text(ctx, "승 리", VIEW_W / 2, 260, 80, "#ffe06a", 'center', '900');
    this.text(ctx, "심연의 군주가 봉인되었다. 왕국에 새벽이 밝아온다.", VIEW_W / 2, 320, 22, "#fff", 'center', '600');
    this.rects = [];
    const bw = 300, bx = VIEW_W / 2 - bw / 2, byy = 420, bh = 54;
    const hov = this._hit(bx, byy, bw, bh);
    UI.panel(ctx, bx, byy, bw, bh, hov ? 0.9 : 0.6);
    this.text(ctx, "타이틀로", VIEW_W / 2, byy + 36, 24, hov ? "#ffd24a" : "#fff", 'center', '800');
    this.rects.push({ x: bx, y: byy, w: bw, h: bh, act: 'title' });
  },
};

/* small helpers */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
