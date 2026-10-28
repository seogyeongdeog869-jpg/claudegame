#!/usr/bin/env node
/* UB.Sprites test suite (Playwright + headless Chromium, no install).
 * Usage: node tests/sprites-test.js [port=8101]     (dev server must be running: node tools/serve.js 8101)
 * Checks: API surface, content coverage vs DESIGN.md, error-free drawing of every id/size/option/fx bit,
 * ctx state restoration, anchor/size contract, DPR scaling, flip mirroring, hit-flash, distinctness at 40 px,
 * portraits/icons/dataURLs, caching, fallbacks, Node-safe loading, and the 54+250 benchmark. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const PORT = +(process.argv[2] || 8101);

const UNITS = ['archer', 'bomber', 'frost', 'hammer', 'luckycat', 'crossbow', 'pyro', 'witch', 'knight', 'gambler', 'sniper', 'cannon',
  'blizzard', 'thunder', 'toad', 'windarcher', 'meteor', 'icequeen', 'stormlord', 'fortune', 'dragon', 'chrono', 'zeus', 'assassin',
  'casinoking', 'plague', 'paladin', 'voidmage'];
const MONSTERS = ['slime', 'bat', 'goblin', 'turtle', 'ghost', 'mushroom', 'sporeling', 'imp', 'golemite', 'skeleton', 'goldgoblin',
  'mimic', 'luckydragon', 'kingslime', 'stonegolem', 'vampire', 'lich', 'demonlord', 'dicegod'];
const ICONS = ['coin', 'stone', 'sword', 'summon', 'gamble', 'upgrade', 'myth', 'hunt', 'speed', 'pause', 'skull', 'crown', 'clock', 'heart', 'gift', 'box'];

let pass = 0, fail = 0;
function check(name, ok, info) {
  if (ok) { pass++; console.log('  ok   ' + name + (info ? '  — ' + info : '')); }
  else { fail++; console.log('  FAIL ' + name + (info ? '  — ' + info : '')); }
}

(async () => {
  // Node-safe load (no DOM): must not throw, must expose the API.
  try {
    delete globalThis.UB;
    require(path.join(__dirname, '../js/boot.js'));
    require(path.join(__dirname, '../js/art/sprites.js'));
    check('loads in Node without DOM', !!(globalThis.UB && UB.Sprites && UB.Sprites.drawUnit));
    UB.Sprites.drawUnit(null, 'archer', 0, 0, 40, {});
    check('no-DOM calls are safe no-ops', UB.Sprites.portrait('archer', 64) === null);
  } catch (e) { check('loads in Node without DOM', false, e.message); }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`http://localhost:${PORT}/dev/sprites-gallery.html?t=0.5`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__galleryReady === true, null, { timeout: 120000 });

  // cross-check against the real content tables when CORE's data.js is present (DOM-free, safe to inject)
  const fs = require('fs');
  if (fs.existsSync(path.join(__dirname, '../js/core/data.js'))) {
    await page.addScriptTag({ url: '/js/core/util.js' }).catch(() => {});
    await page.addScriptTag({ url: '/js/core/data.js' }).catch(() => {});
  }
  const r = await page.evaluate(({ UNITS, MONSTERS, ICONS }) => {
    const S = UB.Sprites, out = {};
    S.setBuildBudget(1e9);
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    out.api = ['init', 'drawUnit', 'drawMonster', 'portrait', 'portraitURL', 'icon', 'iconURL', 'monsterPortraitURL', 'monsterPortrait', 'warm', 'warmAsync', 'stats', 'clearCache', 'monsterHalfWidth']
      .filter((f) => typeof S[f] !== 'function');
    out.missingUnits = UNITS.filter((id) => !S.has(id));
    out.missingMonsters = MONSTERS.filter((id) => !S.hasMonster(id));
    out.missingIcons = ICONS.filter((n) => !S.hasIcon(n));
    out.dataMatch = (UB.Data && UB.Data.UNIT_LIST) ? UB.Data.UNIT_LIST.map((u) => u.id || u).filter((id) => !S.has(id)) : 'no-data';
    out.dataMonMatch = (UB.Data && UB.Data.MONSTERS) ? Object.keys(UB.Data.MONSTERS).filter((id) => !S.hasMonster(id)) : 'no-data';

    // draw everything, every option
    const cv = mk(300, 300), x = cv.getContext('2d');
    const errs0 = UB.errors.length;
    let draws = 0;
    UNITS.forEach((id) => [24, 32, 44, 64, 120].forEach((s) => [{}, { flip: true, atk: 0.7, t: 1.3 }, { sel: true, t: 2 }, { alpha: 0.5, atk: 1 }].forEach((o) => { S.drawUnit(x, id, 150, 150, s, o); draws++; })));
    MONSTERS.forEach((id) => [20, 36, 60, 110].forEach((s) => ['r', 'l', 'u', 'd'].forEach((d, di) => [0, 1, 2, 4, 8, 16, 32, 64, 128, 255].forEach((fx) => { S.drawMonster(x, id, 150, 150, s, { t: 0.37 * di, dir: d, fx: fx, flash: di === 2 ? 1 : 0.3, id: di }); draws++; }))));
    out.draws = draws;
    out.drawErrors = UB.errors.slice(errs0).map((e) => e.where + ': ' + e.msg.split('\n')[0]);

    // ctx state restoration
    x.setTransform(2, 0, 0, 2, 13, 7); x.globalAlpha = 0.8; x.globalCompositeOperation = 'source-over';
    S.drawUnit(x, 'dragon', 50, 50, 40, { t: 1, atk: 0.5, sel: true });
    S.drawMonster(x, 'stonegolem', 50, 50, 60, { t: 1, fx: 255, flash: 0.5 });
    const m = x.getTransform();
    out.stateOk = m.a === 2 && m.d === 2 && m.e === 13 && m.f === 7 && Math.abs(x.globalAlpha - 0.8) < 1e-6 && x.globalCompositeOperation === 'source-over';
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;

    // painted bbox helper (device px)
    const bbox = (c) => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; y1 = yy; }
      return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
    // anchor & size contract: feet ≈ y + size/2 (ring centre), character height ≈ size
    const a1 = mk(300, 300), ax = a1.getContext('2d', { willReadFrequently: true });
    S.drawUnit(ax, 'archer', 150, 150, 100, { t: 0 });
    out.unitBox = bbox(a1);
    const a2 = mk(300, 300), ax2 = a2.getContext('2d', { willReadFrequently: true });
    S.drawMonster(ax2, 'goblin', 150, 150, 100, { t: 0, dir: 'r' });
    out.monBox = bbox(a2);

    // DPR: same CSS size on a ×2 pre-scaled ctx → twice the device pixels, crisp (bucket at device size)
    const d1 = mk(200, 200), dx1 = d1.getContext('2d', { willReadFrequently: true });
    const d2 = mk(400, 400), dx2 = d2.getContext('2d', { willReadFrequently: true });
    dx2.setTransform(2, 0, 0, 2, 0, 0);
    S.drawUnit(dx1, 'knight', 100, 100, 44, {}); S.drawUnit(dx2, 'knight', 100, 100, 44, {});
    out.dprRatio = +(bbox(d2).h / bbox(d1).h).toFixed(3);

    // flip mirrors the body
    const f1 = mk(120, 120), fx1 = f1.getContext('2d', { willReadFrequently: true });
    const f2 = mk(120, 120), fx2 = f2.getContext('2d', { willReadFrequently: true });
    S.drawUnit(fx1, 'crossbow', 60, 60, 80, { t: 0 }); S.drawUnit(fx2, 'crossbow', 60, 60, 80, { t: 0, flip: true });
    const p1 = fx1.getImageData(0, 0, 120, 120).data, p2 = fx2.getImageData(0, 0, 120, 120).data;
    let diff = 0, tot = 0;
    for (let yy = 0; yy < 120; yy++) for (let xx = 0; xx < 120; xx++) { const i = (yy * 120 + xx) * 4 + 3, j = (yy * 120 + (119 - xx)) * 4 + 3; diff += Math.abs(p1[i] - p2[j]); tot += p1[i]; }
    out.flipMirrorErr = +(diff / tot).toFixed(3);

    // hit flash whitens
    const lum = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { s += d[i] + d[i + 1] + d[i + 2]; n++; } return s / n / 3; };
    const h1 = mk(100, 100), hx1 = h1.getContext('2d', { willReadFrequently: true }); S.drawMonster(hx1, 'imp', 50, 50, 70, { t: 0 });
    const h2 = mk(100, 100), hx2 = h2.getContext('2d', { willReadFrequently: true }); S.drawMonster(hx2, 'imp', 50, 50, 70, { t: 0, flash: 1 });
    out.flashLum = [Math.round(lum(h1)), Math.round(lum(h2))];

    // distinctness at 40 px: min pairwise mean abs RGB difference over the union of opaque pixels
    const shot = (fn) => { const c = mk(64, 72), g = c.getContext('2d', { willReadFrequently: true }); fn(g); return g.getImageData(0, 0, 64, 72).data; };
    const dist = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 30 && b[i + 3] < 30) continue; n++; s += (Math.abs(a[i] * a[i + 3] - b[i] * b[i + 3]) + Math.abs(a[i + 1] * a[i + 3] - b[i + 1] * b[i + 3]) + Math.abs(a[i + 2] * a[i + 3] - b[i + 2] * b[i + 3])) / 255 / 3; } return s / n; };
    const pairMin = (ids, fn) => {
      const imgs = ids.map((id) => shot((g) => fn(g, id))); let best = 1e9, pair = '';
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const d = dist(imgs[i], imgs[j]); if (d < best) { best = d; pair = ids[i] + '/' + ids[j]; } }
      return { min: +best.toFixed(1), pair };
    };
    out.distinctUnits = pairMin(UNITS, (g, id) => S.drawUnit(g, id, 32, 34, 40, { t: 0 }));
    out.distinctMonsters = pairMin(MONSTERS.filter((m) => !S.MONSTERS[m].boss), (g, id) => S.drawMonster(g, id, 32, 34, 40, { t: 0, dir: 'r', id: 1 }));

    // portraits / icons
    const p = S.portrait('dragon', 96);
    out.portraitSize = p && [p.width, p.height];
    out.portraitURL = String(S.portraitURL('archer', 72)).slice(0, 22);
    out.portraitCached = S.portraitURL('archer', 72) === S.portraitURL('archer', 72);
    out.silhouetteURL = String(S.portraitURL('archer', 72, { silhouette: true })).slice(0, 22);
    out.monsterPortrait = String(S.monsterPortraitURL('lich', 80)).slice(0, 22);
    out.iconSizes = ICONS.map((n) => { const c = S.icon(n, 48); return c.width === 48 && c.height === 48 ? 1 : 0; }).reduce((a, b) => a + b, 0);
    out.iconsNonEmpty = ICONS.map((n) => { const c = S.icon(n, 40), g = mk(40, 40).getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, 40, 40).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) k++; return k / 1600; }).map((v) => +v.toFixed(2));
    out.iconURL = String(S.iconURL('coin', 32)).slice(0, 22);

    // caching: repeated draws do not rebuild
    const b0 = S.stats().builds; for (let i = 0; i < 50; i++) S.drawUnit(x, 'archer', 100, 100, 44, { t: i }); out.rebuilds = S.stats().builds - b0;

    // fallbacks
    let threw = false;
    try { S.drawUnit(x, 'nope', 50, 50, 40, {}); S.drawMonster(x, 'nope', 50, 50, 40, {}); S.icon('nope', 32); S.portrait('nope', 64); S.drawUnit(x, 'archer', 0, 0, 0, {}); S.drawUnit(x, 'archer', 0, 0, NaN, {}); } catch (e) { threw = e.message; }
    out.fallbackThrew = threw;
    out.hwUnknown = S.monsterHalfWidth('nope');
    S.setBuildBudget(6);
    return out;
  }, { UNITS, MONSTERS, ICONS });

  console.log('\nUB.Sprites tests');
  check('API surface (DESIGN §6.1 + extras)', r.api.length === 0, r.api.join(','));
  check('all 28 units have art', r.missingUnits.length === 0, r.missingUnits.join(','));
  check('all 19 monsters have art', r.missingMonsters.length === 0, r.missingMonsters.join(','));
  check('all 16 icons exist', r.missingIcons.length === 0, r.missingIcons.join(','));
  check('UB.Data.UNIT_LIST fully covered', r.dataMatch === 'no-data' || r.dataMatch.length === 0, r.dataMatch === 'no-data' ? 'data.js absent' : 'missing: ' + (r.dataMatch.join(',') || 'none'));
  check('UB.Data.MONSTERS fully covered', r.dataMonMatch === 'no-data' || r.dataMonMatch.length === 0, r.dataMonMatch === 'no-data' ? 'data.js absent' : 'missing: ' + (r.dataMonMatch.join(',') || 'none'));
  check('every id/size/option/fx bit draws without error', r.drawErrors.length === 0, r.draws + ' draws ' + r.drawErrors.slice(0, 3).join(' | '));
  check('ctx transform/alpha/composite restored', r.stateOk);
  const ub = r.unitBox, mb = r.monBox;
  check('unit anchor: feet ≈ y + size/2', Math.abs(ub.y1 - 200) <= 12, JSON.stringify(ub));
  check('unit height ≈ size (+ hat tip above, pedestal ring below)', ub.h >= 88 && ub.h <= 135 && ub.y0 >= 150 - 70, 'h=' + ub.h);
  check('monster anchor: ground ≈ y + size/2', Math.abs(mb.y1 - 200) <= 14, JSON.stringify(mb));
  check('monster height ≈ size', mb.h >= 70 && mb.h <= 115, 'h=' + mb.h);
  check('DPR ×2 ctx → ×2 device pixels', Math.abs(r.dprRatio - 2) < 0.12, 'ratio ' + r.dprRatio);
  check('flip mirrors the sprite', r.flipMirrorErr < 0.12, 'err ' + r.flipMirrorErr);
  check('hit flash whitens', r.flashLum[1] > r.flashLum[0] + 60, r.flashLum.join(' → '));
  check('units distinct at 40 px', r.distinctUnits.min > 12, 'min diff ' + r.distinctUnits.min + ' (' + r.distinctUnits.pair + ')');
  check('monsters distinct at 40 px', r.distinctMonsters.min > 12, 'min diff ' + r.distinctMonsters.min + ' (' + r.distinctMonsters.pair + ')');
  check('portrait(id, px) is px×px', r.portraitSize && r.portraitSize[0] === 96 && r.portraitSize[1] === 96);
  check('portraitURL / silhouette / monsterPortraitURL / iconURL are PNG data URLs', [r.portraitURL, r.silhouetteURL, r.monsterPortrait, r.iconURL].every((u) => u === 'data:image/png;base64,'));
  check('portraitURL cached', r.portraitCached);
  check('icon(name, 48) is 48×48', r.iconSizes === ICONS.length, r.iconSizes + '/' + ICONS.length);
  check('icons have substance', r.iconsNonEmpty.every((v) => v > 0.12), r.iconsNonEmpty.join(' '));
  check('repeated draws hit the cache', r.rebuilds === 0, 'rebuilds ' + r.rebuilds);
  check('unknown ids / bad sizes never throw', r.fallbackThrew === false, String(r.fallbackThrew));

  // monsterHalfWidth(t) (the renderer keeps bosses inside the visible field with it): re-measure the real horizontal
  // reach of every monster — small + large size (outline is relatively thicker when small), both facings, gait /
  // part animation over time, shield + enrage + freeze overlays — and require the declared value to bound it closely
  const reach = await page.evaluate((MONSTERS) => {
    const S = UB.Sprites, out = [];
    S.setBuildBudget(1e9);
    for (const id of MONSTERS) {
      let best = 0;
      for (const size of [64, 180]) {
        const W = Math.ceil(size * 2.2), cv = document.createElement('canvas'); cv.width = W; cv.height = W;
        const g = cv.getContext('2d', { willReadFrequently: true }), X = W / 2;
        for (const fx of [0, 64, 128 | 32]) for (let k = 0; k < 14; k++) for (const dir of ['r', 'l']) {
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W);
          S.drawMonster(g, id, X, W * 0.55, size, { t: k * 0.43, dir, fx, id: k });
          const d = g.getImageData(0, 0, W, W).data;
          let x0 = W, x1 = -1;
          for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
          if (x1 >= 0) best = Math.max(best, (X - x0) / size, (x1 + 1 - X) / size);
        }
      }
      out.push({ id, measured: +best.toFixed(3), declared: S.monsterHalfWidth(id) });
    }
    S.setBuildBudget(6);
    return out;
  }, MONSTERS);
  const over = reach.filter((q) => q.measured > q.declared + 0.012), loose = reach.filter((q) => q.declared - q.measured > 0.05);
  check('monsterHalfWidth bounds the drawn art (every monster, size, facing, pose, status overlay)', over.length === 0,
    over.map((q) => `${q.id}: drawn ${q.measured} > declared ${q.declared} → raise its hw`).join('; ') || reach.map((q) => `${q.id} ${q.measured}/${q.declared}`).join(' '));
  check('monsterHalfWidth is tight (≤ 0.05 × size of slack)', loose.length === 0, loose.map((q) => `${q.id}: declared ${q.declared}, drawn ${q.measured}`).join('; '));
  check('monsterHalfWidth: unknown type → a sane default', r.hwUnknown > 0.3 && r.hwUnknown < 1, String(r.hwUnknown));

  // best of 3 runs: the first one also builds the lazily cached rotated part copies, and the sandbox is shared
  const bench = await page.evaluate(() => { let best = null; for (let i = 0; i < 3; i++) { const b = window.__runBench(180); if (!best || b.avgJsMs < best.avgJsMs) best = b; } return best; });
  check('benchmark 54 units + 250 monsters: draw calls < 4 ms (avg)', bench.avgJsMs < 4, `js avg ${bench.avgJsMs} ms, p95 ${bench.p95JsMs} ms; incl. raster flush avg ${bench.avgTotalMs} ms, p95 ${bench.p95TotalMs} ms`);
  check('no console errors / warnings / page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
