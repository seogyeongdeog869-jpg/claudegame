#!/usr/bin/env node
/* Screenshot helper for the sprites gallery (visual review).
 * Usage: node tests/sprites-shot.js [port=8101] [outDir=tests/sprites-shots] [dpr=2] [t=1.3]
 * Writes: gallery-full.png, units-*.png (crops), mons.png, bosses.png, status.png, portraits.png, icons.png, bench.png */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const PORT = +(process.argv[2] || 8101);
const OUT = path.resolve(process.argv[3] || path.join(__dirname, 'sprites-shots'));
const DPR = +(process.argv[4] || 2);
const T = process.argv[5] || '1.3';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1320, height: 900 }, deviceScaleFactor: DPR });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`http://localhost:${PORT}/dev/sprites-gallery.html?t=${T}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__galleryReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, 'gallery-full.png'), fullPage: true });
  const cards = await page.$$('#units .card');
  for (let i = 0; i < cards.length; i += 6) {
    const a = await cards[i].boundingBox();
    const b = await cards[Math.min(cards.length - 1, i + 5)].boundingBox();
    const y0 = a.y, y1 = b.y + b.height;
    await page.screenshot({ path: path.join(OUT, `units-${String(i / 6).padStart(2, '0')}.png`), clip: { x: 0, y: y0 - 4, width: 1320, height: y1 - y0 + 8 }, fullPage: true });
  }
  for (const [sel, name] of [['#lineup', 'lineup'], ['#closeup', 'closeup'], ['#mcloseup', 'mcloseup'], ['#anim', 'anim'], ['#mons', 'mons'], ['#bosses', 'bosses'], ['#status', 'status'], ['#portraits', 'portraits'], ['#mportraits', 'mportraits'], ['.icons', 'icons'], ['#bench', 'bench']]) {
    const el = await page.$(sel);
    const bb = el && await el.boundingBox();
    if (bb && bb.width > 2 && bb.height > 2) await el.screenshot({ path: path.join(OUT, name + '.png') });
  }
  console.log(JSON.stringify({ errors, stats: await page.evaluate(() => UB.Sprites.stats()) }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
