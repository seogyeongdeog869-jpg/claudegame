#!/usr/bin/env node
/* Render screenshots for visual review (art direction rounds).
 * Usage: node tests/render-shots.js [port=8102] [outDir] [filter]
 * For each viewport (phone 390×844 @2, desktop 1280×800 @1) × scene, loads dev/render-test.html?scene=…&clean,
 * waits for the moment of interest and writes <outDir>/<vp>-<scene>.png. Prints console errors (should be none). */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const PORT = +(process.argv[2] || 8102);
const OUT = path.resolve(process.argv[3] || path.join(__dirname, 'render-shots'));
const FILTER = process.argv[4] || '';

const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844, dpr: 2 },
  { name: 'desk', width: 1280, height: 800, dpr: 1 }
];
// scene, mode, wait ms (real time after load), extra query, optional page action before the wait
const SHOTS = [
  { id: 'early-solo', scene: 'early', mode: 'solo', wait: 1800 },
  { id: 'early', scene: 'early', mode: 'ai', wait: 1800 },
  { id: 'mid', scene: 'mid', mode: 'ai', wait: 2500 },
  { id: 'late', scene: 'late', mode: 'ai', wait: 2500 },
  { id: 'boss', scene: 'boss', mode: 'ai', wait: 900 },
  { id: 'boss-fight', scene: 'boss', mode: 'ai', wait: 4200 },
  { id: 'myth', scene: 'myth', mode: 'ai', wait: 0, until: "__rt.evAge('myth') > 0.42", speed: 1 },
  { id: 'myth-burst', scene: 'myth', mode: 'ai', wait: 0, until: "__rt.evAge('myth') > 0.78", speed: 1 },
  { id: 'timestop', scene: 'timestop', mode: 'ai', wait: 0, until: "__rt.evAge('skilltimestop') > 0.2", speed: 2 },
  { id: 'blackhole', scene: 'blackhole', mode: 'ai', wait: 0, until: "__rt.evAge('skillblackhole') > 0.12", speed: 2 },
  { id: 'summon-legend', scene: 'early', mode: 'solo', wait: 0, act: "__rt.give(0, 'windarcher')", until: "__rt.evAge('summon') > 0.3", speed: 1 },
  { id: 'gift', scene: 'mid', mode: 'ai', wait: 0, act: "__rt.cmd(0, {c:'gift', s: __rt.game().players[0].slots.findIndex(x => x.u)})", until: "__rt.evAge('gift') > 0.45", speed: 1 },
  { id: 'merge', scene: 'early', mode: 'ai', wait: 0, act: "(() => { __rt.setBots(false); const s = __rt.give(0,'frost'); __rt.give(0,'frost'); __rt.give(0,'frost'); setTimeout(() => __rt.cmd(0,{c:'merge',s:s}), 500); })()", until: "__rt.evAge('merge') > 0.22", speed: 1 },
  { id: 'bossin', scene: 'boss', mode: 'ai', wait: 0, until: "__rt.evAge('wave') > 0.3", speed: 1 },
  { id: 'danger', scene: 'mid', mode: 'ai', wait: 900, act: "UB.Sim.debug.spawn(__rt.game(), 0, 'turtle', Math.max(0, 93 - __rt.game().players[0].mons.length))", speed: 1 },
  { id: 'flood', scene: 'flood', mode: 'ai', wait: 1500 },
  { id: 'showcase', scene: 'showcase', mode: 'ai', wait: 2300, speed: 1 }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr });
    for (const s of SHOTS) {
      const id = vp.name + '-' + s.id;
      if (FILTER && !id.includes(FILTER)) continue;
      const page = await ctx.newPage();
      page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(id + ' ' + m.type() + ': ' + m.text()); });
      page.on('pageerror', (e) => errors.push(id + ' pageerror: ' + e.message));
      const q = `scene=${s.scene}&mode=${s.mode}&speed=${s.speed || 2}&clean=1&aq=0${s.q || ''}`;
      await page.goto(`http://localhost:${PORT}/dev/render-test.html?${q}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__rtReady === true, null, { timeout: 30000 });
      await page.evaluate(() => document.fonts && document.fonts.ready);
      if (s.act) await page.evaluate(s.act);
      if (s.until) await page.waitForFunction(s.until, null, { timeout: 20000, polling: 16 }).catch(() => console.log(id, 'until timed out'));
      if (s.wait) await page.waitForTimeout(s.wait);
      await page.screenshot({ path: path.join(OUT, id + '.png') });
      const st = await page.evaluate(() => UB.Render.stats());
      console.log(id, JSON.stringify({ ms: st.ms, fx: st.effects, part: st.particles, num: st.floaters }));
      await page.close();
    }
    await ctx.close();
  }
  console.log(JSON.stringify({ errors }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
