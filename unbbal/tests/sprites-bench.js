#!/usr/bin/env node
/* Sprites benchmark: 54 units + 250 monsters (+1 boss) per frame on a 760×460 field canvas at 1x DPR.
 * Usage: node tests/sprites-bench.js [port=8101] [frames=240]
 * Prints JSON: avg/p50/p95 ms of the draw calls (JS) and including a forced raster flush, plus cold-build costs. */
'use strict';
const { chromium } = require('playwright');
const PORT = +(process.argv[2] || 8101);
const FRAMES = +(process.argv[3] || 240);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`http://localhost:${PORT}/dev/sprites-gallery.html?t=0`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__galleryReady === true, null, { timeout: 90000 });
  // cold build costs at in-game sizes (fresh cache)
  const cold = await page.evaluate(() => {
    const S = UB.Sprites; S.clearCache(); S.setBuildBudget(1e9);
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 200; const x = cv.getContext('2d');
    const out = {};
    const time = (fn) => { const t0 = performance.now(); fn(); return performance.now() - t0; };
    out.units40 = time(() => S.UNIT_IDS.forEach((id) => S.drawUnit(x, id, 100, 100, 40, { t: 0 })));
    out.monsters34 = time(() => S.MONSTER_IDS.filter((m) => !S.MONSTERS[m].boss).forEach((id) => S.drawMonster(x, id, 100, 100, 34, { t: 0 })));
    out.bosses100 = time(() => S.MONSTER_IDS.filter((m) => S.MONSTERS[m].boss).forEach((id) => S.drawMonster(x, id, 100, 100, 100, { t: 0 })));
    out.mythMaxMs = Math.max.apply(null, ['dragon', 'chrono', 'zeus', 'assassin', 'casinoking', 'plague', 'paladin', 'voidmage'].map((id) => time(() => S.drawUnit(x, id, 100, 100, 64, { t: 0 }))));
    S.setBuildBudget(6);
    Object.keys(out).forEach((k) => { out[k] = Math.round(out[k] * 10) / 10; });
    return out;
  });
  const res = await page.evaluate((f) => window.__runBench(f), FRAMES);
  // worst case: every unit a myth
  const worst = await page.evaluate(() => {
    const S = UB.Sprites; const cv = document.createElement('canvas'); cv.width = 760; cv.height = 460; const x = cv.getContext('2d');
    const myth = ['dragon', 'chrono', 'zeus', 'assassin', 'casinoking', 'plague', 'paladin', 'voidmage'];
    const pos = []; for (let s = 0; s < 18; s++) for (let k = 0; k < 3; k++) pos.push([130 + (s % 6) * 100 + (k - 1) * 22, 130 + Math.floor(s / 6) * 100 + (k ? 16 : -16), myth[(s * 3 + k) % 8]]);
    for (let i = 0; i < 20; i++) pos.forEach((p) => S.drawUnit(x, p[2], p[0], p[1], 40, { t: i / 60 }));
    const ts = []; for (let f = 0; f < 120; f++) { const t0 = performance.now(); pos.forEach((p) => S.drawUnit(x, p[2], p[0], p[1], 40, { t: f / 60, atk: (f % 20) / 20 })); x.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b);
    return { allMyth54_avgMs: +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(3), allMyth54_p95Ms: +ts[Math.floor(ts.length * 0.95)].toFixed(3) };
  });
  console.log(JSON.stringify({ errors, cold, bench: res, worst }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
