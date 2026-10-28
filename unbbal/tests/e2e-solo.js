#!/usr/bin/env node
/* e2e — solo game through the real index.html with real clicks (Playwright).
 * title → difficulty (normal) → 3-2-1 countdown → ~90 s at 3x: summon spam, merge / sell from the unit panel, drag move,
 * upgrade, gamble, hunt, myth craft (debug-given ingredients), speed 1→2→3, pause/resume, keyboard → forced loss →
 * result → 다시하기 → pause menu 나가기 → title. Also checks the sheet re-fit (field stays visible above the myth sheet).
 *   node unbbal/tests/e2e-solo.js [--secs 90]          (PORT env, default 8110) */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-solo');
const SECS = process.argv.includes('--secs') ? +process.argv[process.argv.indexOf('--secs') + 1] : 90;

S.run(async () => {
  const page = await S.page('solo', '?debug=1', { vp: [390, 844, 2] });
  await H.record(page);
  S.check(await H.screen(page) === 'title', 'title screen first');
  await H.startFromTitle(page, 'solo', 'normal');
  const g0 = await page.evaluate(() => ({ mode: UB.App.game().mode, diff: UB.App.game().diff, phase: UB.App.game().phase, n: UB.App.game().players.length }));
  S.check(g0.mode === 'solo' && g0.diff === 'normal' && g0.n === 1, 'solo game created (normal)', g0);
  S.check(g0.phase === 'ready', 'starts in the ready countdown');
  const res = await page.evaluate(() => ({ ui: UB.UI.reserved(), r: UB.Render.layout().reserved, f: UB.Render.layout().fields[0] }));
  S.check(res.ui.top === res.r.top && res.ui.bottom === res.r.bottom, 'renderer reserved bands = UI bands', res.ui);
  S.check(res.f.y >= res.ui.top && res.f.y + res.f.h <= 844 - res.ui.bottom, 'field inside the free band', [Math.round(res.f.y), Math.round(res.f.y + res.f.h)]);

  // speed button cycles 1 → 2 → 3
  const sp = [];
  for (let i = 0; i < 2; i++) { await page.click('[data-act="hud-speed"]'); await sleep(80); sp.push(await page.evaluate(() => UB.App.game().speed)); }
  S.check(sp.join() === '2,3', 'speed button 1→2→3', sp);
  await H.waitFor(page, () => UB.App.game().phase === 'playing', null, 8000);
  const seen0 = await H.seen(page);
  S.check(seen0.banners.filter((b) => /bn-countdown/.test(b)).length >= 3, 'countdown banners 3-2-1-GO shown', seen0.banners.filter((b) => /countdown/.test(b)).length);

  // summon spam (real clicks) + keyboard
  await page.evaluate(() => UB.debug.coins(600));
  for (let i = 0; i < 8; i++) { await page.click('.dk-summon'); await sleep(90); }
  await page.keyboard.press('Space');
  await sleep(300);
  const sum = await page.evaluate(() => UB.App.game().players[0].stats.summons);
  S.check(sum >= 9, 'summons via button + Space', sum);

  // merge from the unit panel
  await page.evaluate(() => UB.debug.give('archer', 3));
  await sleep(250);
  let s3 = await H.findSlot(page, 0, 'archer', 3);
  S.check(s3 >= 0, 'debug-given 3× 꼬마 궁수 stack', s3);
  await H.tapSlot(page, 0, s3);
  await H.waitFor(page, () => UB.UI.panelOpen() === 'unit', null, 3000);
  S.check(true, 'tap on a slot opens the unit panel');
  const m0 = await page.evaluate(() => UB.App.game().players[0].stats.merges);
  await page.click('[data-act="un-merge"]');
  await sleep(500);
  const m1 = await page.evaluate(() => UB.App.game().players[0].stats.merges);
  S.check(m1 === m0 + 1, '합성 from the unit panel', m1);
  if (await page.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await page.keyboard.press('Escape');
  await sleep(250);

  // sell from the unit panel
  const sellSlot = await H.findSlot(page, 0, null, 1);
  await H.tapSlot(page, 0, sellSlot);
  await H.waitFor(page, () => UB.UI.panelOpen() === 'unit', null, 3000);
  const before = await page.evaluate((s) => { const P = UB.App.game().players[0]; return { n: P.slots[s].n, c: P.coins, st: P.stones }; }, sellSlot);
  await page.click('[data-act="un-sell"]');
  await sleep(300);
  const after = await page.evaluate((s) => { const P = UB.App.game().players[0]; return { n: P.slots[s].n, c: P.coins, st: P.stones }; }, sellSlot);
  S.check(after.n === before.n - 1 && (after.c > before.c || after.st > before.st), '판매 from the unit panel', [before, after]);
  if (await page.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await page.keyboard.press('Escape');
  await sleep(200);

  // drag to move
  const from = await H.findSlot(page, 0, null, 1), to = await H.emptySlot(page, 0);
  const uFrom = await page.evaluate((s) => UB.App.game().players[0].slots[s].u, from);
  await H.dragSlot(page, 0, from, to);
  await sleep(300);
  const uTo = await page.evaluate((s) => UB.App.game().players[0].slots[s].u, to);
  S.check(uTo === uFrom, 'drag a unit onto an empty slot = move', [from, to, uTo]);
  if (await page.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await page.keyboard.press('Escape');   // (Esc on an empty HUD pauses)

  // upgrade
  await page.click('[data-act="dk"][data-arg="upgrade"]');
  await H.waitFor(page, () => UB.UI.panelOpen() === 'upgrade', null, 3000);
  await page.click('[data-act="upgrade"][data-arg="basic"]');
  await sleep(300);
  S.check(await page.evaluate(() => UB.App.game().players[0].up.basic) === 1, '강화 basic → level 1');

  // gamble
  await page.evaluate(() => UB.debug.stones(6));
  await page.click('[data-act="dk"][data-arg="gamble"]');
  await H.waitFor(page, () => UB.UI.panelOpen() === 'gamble', null, 3000);
  await page.click('[data-act="gamble"][data-arg="epic"]');
  await sleep(1500);
  S.check(await page.evaluate(() => UB.App.game().players[0].stats.gambles) === 1, '영웅 도박 (reel + result)');

  // hunt
  await page.click('[data-act="dk"][data-arg="hunt"]');
  await H.waitFor(page, () => UB.UI.panelOpen() === 'hunt', null, 3000);
  await page.click('[data-act="hunt"][data-arg="0"]');
  await sleep(300);
  S.check(await page.evaluate(() => !!UB.App.game().players[0].hunt.active || UB.App.game().players[0].hunt.cd[0] > 0), '사냥 tier 0 started');
  await page.click('.sh-x');
  await sleep(300);

  // myth craft with debug-given ingredients
  await page.evaluate(() => { ['meteor', 'cannon', 'pyro', 'bomber'].forEach((u) => UB.debug.give(u)); });
  await sleep(300);
  const pre = await page.evaluate(() => { const f = UB.Render.fieldRect(0); return { y: Math.round(f.y), s: f.scale }; });   // un-focused spot
  await page.click('[data-act="dk"][data-arg="myth"]');
  await H.waitFor(page, () => UB.UI.panelOpen() === 'myth', null, 3000);
  await sleep(600);                                                          // sheet open + field re-fit animation
  const fit = await page.evaluate(() => { const f = UB.Render.fieldRect(0), sh = document.querySelector('.sheet').getBoundingClientRect(); return { fb: Math.round(f.y + f.h), st: Math.round(sh.top), ft: Math.round(f.y) }; });
  S.check(fit.fb <= fit.st + 2 && fit.ft >= 100, 'field re-fits above the myth sheet', fit);
  await page.click('[data-act="myth"][data-arg="dragon"]');
  await sleep(800);
  S.check(await H.findSlot(page, 0, 'dragon') >= 0, '신화 조합 드래곤 로드 on the board');
  await sleep(1200);
  const seen1 = await H.seen(page);
  S.check(seen1.banners.some((b) => /bn-myth/.test(b) && /드래곤/.test(b)), 'myth craft banner', seen1.banners.filter((b) => /myth/.test(b)).slice(0, 1));
  const back = await page.evaluate(() => { const f = UB.Render.fieldRect(0); return { y: Math.round(f.y), s: f.scale, base: UB.Render.layout().fields[0].scale }; });
  S.check(await page.evaluate(() => UB.UI.panelOpen()) === null, 'myth cinematic closed the sheet');

  // pause / resume
  await page.click('[data-act="hud-pause"]');
  await sleep(300);
  S.check(await page.evaluate(() => UB.App.game().paused) && await H.visible(page, '.overlay.pause'), 'pause button pauses + menu');
  const tP = await page.evaluate(() => UB.App.game().tick);
  await sleep(500);
  S.check(await page.evaluate(() => UB.App.game().tick) === tP, 'sim frozen while paused');
  await page.click('[data-act="pz-resume"]');
  await sleep(300);
  S.check(!(await page.evaluate(() => UB.App.game().paused)), '계속하기 resumes');
  S.check(Math.abs(back.y - pre.y) <= 2 && Math.abs(back.s - pre.s) < 0.005 && Math.abs(back.s - back.base) < 0.005, 'field restored to its un-focused spot after the sheet closed', { pre, back });

  // tab hidden → auto-pause (solo); visible again → stays paused with the menu until 계속하기
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(200);
  S.check(await page.evaluate(() => UB.App.game().paused), 'hidden tab auto-pauses the solo game');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(300);
  S.check(await page.evaluate(() => UB.App.game().paused) && await H.visible(page, '.overlay.pause'), 'back on the tab: pause menu waits for the player');
  await page.click('[data-act="pz-resume"]');
  await sleep(200);

  // keep playing at 3x with periodic real summon clicks
  const t0 = Date.now(), simT0 = await page.evaluate(() => UB.App.game().time);
  while (Date.now() - t0 < SECS * 1000) {
    await page.evaluate(() => { const P = UB.App.game().players[0]; if (P.coins < 60) UB.debug.coins(80); });
    await page.click('.dk-summon');
    await sleep(1500);
    const st = await page.evaluate(() => UB.App.game().phase);
    if (st !== 'playing') break;
  }
  const mid = await page.evaluate(() => { const g = UB.App.game(); return { phase: g.phase, wave: g.wave.n, t: Math.round(g.time), kills: g.players[0].stats.kills, fps: UB.Render.stats().ms }; });
  S.check(mid.phase === 'playing' && mid.t - simT0 > SECS * 1.5, 'played ' + SECS + ' s real at 3x (sim time advanced)', mid);
  S.check(mid.kills > 50, 'monsters were killed', mid.kills);

  // forced loss → result → 다시하기
  await page.evaluate(() => UB.debug.lose());
  await H.waitFor(page, () => UB.UI.current() === 'result', null, 5000);
  S.check(true, 'result screen after the loss');
  const rs = await page.evaluate(() => ({ t: document.querySelector('.rs-card h2, .rs-card .rs-title') ? document.querySelector('.rs-card h2, .rs-card .rs-title').textContent : document.querySelector('.scr-result').textContent.slice(0, 40), plays: UB.Save.data.best.normal.plays, app: UB.App.state() }));
  S.check(/패배/.test(rs.t) && rs.plays >= 1 && rs.app === 'result', 'result shows 패배, best record saved', rs);
  const oldSeed = await page.evaluate(() => UB.App.game().seed);
  await sleep(600);
  await page.click('[data-act="rs-restart"]');
  await H.waitFor(page, () => UB.UI.current() === 'game' && UB.App.game().phase === 'ready', null, 5000);
  S.check(await page.evaluate((s) => UB.App.game().seed !== s && UB.App.game().players[0].stats.summons === 0, oldSeed), '다시하기 starts a fresh game');

  // pause menu → 나가기 → title
  await sleep(500);
  await page.click('[data-act="hud-pause"]');
  await page.click('[data-act="pz-quit"]');
  await page.click('[data-act="md-ok"]');
  await H.waitFor(page, () => UB.UI.current() === 'title' && UB.App.state() === 'menu' && !UB.App.game(), null, 5000);
  S.check(true, '나가기 → title, game torn down');
  const errs = await page.evaluate(() => UB.errors.length);
  S.check(errs === 0, 'UB.errors empty', errs);
});
