#!/usr/bin/env node
/* Real-game visual review shots (index.html, not the harness): RENDER art-direction rounds.
 * Usage: node tests/render-game-shots.js [port=8122] [outDir] [filter] [--low]
 * For phone 390×844@2 and desktop 1280×800@1, solo and AI co-op: early game, busy mid game, every boss (+ its
 * 보스 집중 phase), a myth craft, the 100-monster danger state; writes <outDir>/<vp>-<mode>-<scene>.png and prints
 * render stats + console errors. Adaptive quality is pinned off ('high' paths) unless --low. */
'use strict';
const path = require('path');
const fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const PORT = +(args[0] || 8122);
const OUT = path.resolve(args[1] || path.join(__dirname, 'render-game-shots'));
const FILTER = args[2] || '';
const LOW = process.argv.includes('--low');
const VPS = [{ name: 'phone', w: 390, h: 844, dpr: 2 }, { name: 'desk', w: 1280, h: 800, dpr: 1 }];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// each scene: steps run in the page (strings), then wait ms, then shot
const BOSSES = [10, 20, 30, 40, 50, 60];
const SCENES = [
  { id: 'early', steps: ["UB.debug.coins(400)", "for (let i = 0; i < 9; i++) UB.debug.cmd({c:'summon'})"], wait: 5000 },
  { id: 'mid', steps: ["UB.debug.wave(14)", "UB.debug.coins(3000)", "for (let i = 0; i < 16; i++) UB.debug.cmd({c:'summon'})",
    "['windarcher','meteor','icequeen'].forEach((u) => UB.debug.give(u))", "UB.debug.spawn('goblin', 30)"], wait: 4500 },
  { id: 'myth', steps: ["UB.debug.wave(12)", "UB.debug.coins(2000)", "for (let i = 0; i < 8; i++) UB.debug.cmd({c:'summon'})",
    "UB.Data.RECIPES.dragon.forEach((u) => { const g = UB.debug.game(); if (!g.players[UB.debug.myIdx()].slots.some((s) => s.u === u)) UB.debug.give(u); })",
    "setTimeout(() => UB.debug.cmd({c:'myth', id:'dragon'}), 900)"], wait: 1750 },
  { id: 'danger', steps: ["UB.debug.wave(22)", "UB.debug.coins(3000)", "for (let i = 0; i < 14; i++) UB.debug.cmd({c:'summon'})",
    "UB.debug.spawn('turtle', 50)", "UB.debug.spawn('imp', 28)"], wait: 2500 },
  ...BOSSES.map((n) => ({ id: 'boss' + n, steps: [`UB.debug.wave(${n - 1})`, "UB.debug.coins(4000)", "for (let i = 0; i < 14; i++) UB.debug.cmd({c:'summon'})",
    "['windarcher','stormlord','fortune'].forEach((u) => UB.debug.give(u))", `UB.debug.wave(${n})`], wait: 4200 })),
  ...BOSSES.map((n) => ({ id: 'focus' + n, steps: [`UB.debug.wave(${n - 1})`, "UB.debug.coins(4000)", "for (let i = 0; i < 14; i++) UB.debug.cmd({c:'summon'})",
    "['zeus','dragon','windarcher'].forEach((u) => UB.debug.give(u))", `UB.debug.wave(${n})`,
    "setTimeout(() => { const g = UB.debug.game(); g.players.forEach((P) => P.mons.forEach((m) => { if (m.boss) { m.mhp *= 30; m.hp = m.mhp; } })); }, 300)",
    "setTimeout(() => { UB.debug.game().wave.t = 15.4; }, 2600)"], wait: 3600 })),
  { id: 'sheet', steps: ["UB.debug.coins(3000)", "for (let i = 0; i < 12; i++) UB.debug.cmd({c:'summon'})", "setTimeout(() => UB.UI.panel('upgrade'), 1200)"], wait: 2400 },
  { id: 'unitsheet', steps: ["UB.debug.coins(3000)", "for (let i = 0; i < 12; i++) UB.debug.cmd({c:'summon'})",
    "setTimeout(() => { const g = UB.debug.game(), s = g.players[UB.debug.myIdx()].slots.findIndex((x) => x.u); UB.UI.select({ p: UB.debug.myIdx(), slot: s }); }, 1200)"], wait: 2400 },
  { id: 'flood', steps: ["UB.Data.BAL.MONSTER_LIMIT = 100000", "UB.debug.wave(26)", "UB.debug.coins(5000)", "for (let i = 0; i < 16; i++) UB.debug.cmd({c:'summon'})",
    "['dragon','zeus','plague','paladin'].forEach((u) => UB.debug.give(u))", "UB.debug.spawn('slime', 120)", "UB.debug.spawn('bat', 100)"], wait: 3500 }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  for (const vp of VPS) {
    for (const mode of ['solo', 'ai']) {
      for (const sc of SCENES) {
        const id = `${vp.name}-${mode}-${sc.id}`;
        if (FILTER && !id.includes(FILTER)) continue;
        const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dpr });
        // returning player: no first-play coach marks over the board
        await ctx.addInitScript(() => { try { if (!localStorage.getItem('ubzm.v1')) localStorage.setItem('ubzm.v1', JSON.stringify({ v: 1, stats: { games: 3 } })); } catch (e) { /* ignore */ } });
        const page = await ctx.newPage();
        page.on('console', (m) => { if (m.type() === 'error') errors.push(id + ': ' + m.text().slice(0, 300)); });
        page.on('pageerror', (e) => errors.push(id + ' pageerror: ' + e.message));
        await page.goto(`http://localhost:${PORT}/index.html?debug=1&mute=1`);
        await page.waitForFunction(() => window.UB && UB.App && UB.UI && document.querySelector('.scr.on'), null, { timeout: 15000 });
        await page.evaluate(() => document.fonts && document.fonts.ready);
        await page.click(mode === 'ai' ? '[data-act="title-ai"]' : '[data-act="title-solo"]');
        await page.waitForFunction(() => UB.UI.current() === 'difficulty');
        await page.click('[data-act="diff-start"]');
        await page.waitForFunction(() => UB.App.state() === 'game' && UB.App.game() && UB.App.game().phase === 'playing', null, { timeout: 15000 });
        await page.evaluate((low) => { const s = UB.Render.settings; s.autoQuality = false; if (low) s.quality = 'low'; }, LOW);
        for (const st of sc.steps) { await page.evaluate(st).catch((e) => errors.push(id + ' step: ' + e.message)); await sleep(60); }
        const t0 = Date.now();
        while (Date.now() - t0 < sc.wait) { await sleep(250); await page.evaluate((low) => { const s = UB.Render.settings; s.autoQuality = false; if (low) s.quality = 'low'; }, LOW); }
        await page.screenshot({ path: path.join(OUT, id + '.png') });
        const st = await page.evaluate(() => { const s = UB.Render.stats(), g = UB.App.game(); return { ms: s.ms, fx: s.effects, part: s.particles, num: s.floaters, q: s.quality, lay: s.layout, mons: g.players.map((P) => P.mons.length).join('/'), wave: g.wave.n, phase: g.phase }; });
        console.log(id.padEnd(26), JSON.stringify(st));
        await ctx.close();
      }
    }
  }
  console.log(JSON.stringify({ errors }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
