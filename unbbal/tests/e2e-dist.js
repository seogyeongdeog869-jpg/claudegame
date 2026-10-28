#!/usr/bin/env node
/* e2e — the single-file build (dist/unbbal.html): rebuild it, then
 *   · open it straight from file:// → solo game starts, plays 12 s at 3x, result screen, zero console errors;
 *   · open it from the dev server (/dist/unbbal.html) → AI co-op game runs;
 *   · two file:// pages connect with the 같은 기기 (local) method and start a co-op game.
 *   node unbbal/tests/e2e-dist.js */
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const { Suite, H, BASE, ROOT, sleep } = require('./e2e-lib');
const S = Suite('e2e-dist');
const DIST = path.join(ROOT, 'dist', 'unbbal.html');
const FILE = 'file://' + DIST;

async function playSolo(page, tag) {
  await H.startFromTitle(page, 'solo', 'easy');
  await page.click('[data-act="hud-speed"]'); await page.click('[data-act="hud-speed"]');
  await sleep(3500);
  await page.evaluate(() => UB.debug.coins(300));
  for (let i = 0; i < 6; i++) { await page.click('.dk-summon'); await sleep(120); }
  await sleep(9000);
  const st = await page.evaluate(() => { const g = UB.App.game(); return { phase: g.phase, wave: g.wave.n, kills: g.players[0].stats.kills, units: g.players[0].slots.filter((s) => s.u).length, sprites: !!(UB.Sprites && UB.Sprites.ready), r: UB.Render.stats().fields }; });
  S.check(st.phase === 'playing' && st.wave >= 3 && st.kills > 10 && st.units >= 4 && st.r === 1, tag + ' solo game runs', st);
  await page.evaluate(() => UB.debug.lose());
  await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
  S.check(true, tag + ' result screen');
}

S.run(async () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools/build.js')], { encoding: 'utf8' }).trim();
  S.check(/built .*unbbal\.html/.test(out), 'build.js', out);
  const html = require('fs').readFileSync(DIST, 'utf8');
  S.check(!/<script\s+src="js\//.test(html) && !/href="css\//.test(html), 'no local file references left');
  // file://
  const p1 = await S.page('file', FILE + '?debug=1&mute=1', { vp: [390, 844, 2] });
  S.check(await p1.evaluate(() => location.protocol) === 'file:' && await H.screen(p1) === 'title', 'file:// opens on the title');
  await p1.screenshot({ path: H.shotsDir('dist') + '/dist-file-title.png' });
  await playSolo(p1, 'file://');
  S.check(await p1.evaluate(() => UB.Save.data.best.easy.plays) >= 1, 'file:// localStorage save works');
  await p1._ctx.close();
  // dev server
  const p2 = await S.page('served', BASE + 'dist/unbbal.html?debug=1&mute=1', { vp: [1280, 800, 1] });
  await H.startFromTitle(p2, 'ai', 'normal');
  await sleep(9000);
  const st = await p2.evaluate(() => { const g = UB.App.game(); return { mode: g.mode, phase: g.phase, wave: g.wave.n, s1: g.players[1].stats.summons }; });
  S.check(st.mode === 'ai' && st.phase === 'playing' && st.wave >= 1 && st.s1 > 0, 'served dist: AI co-op runs', st);
  await p2._ctx.close();
  // two file:// pages, local P2P
  const ctx = await S.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const A = await S.page('file-host', FILE + '?debug=1&mute=1', { ctx });
  await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="local"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => !!UB.debug.net().code, null, 10000);
  const code = await A.evaluate(() => UB.debug.net().code);
  const B = await S.page('file-guest', FILE + '?debug=1&mute=1&join=' + code + '&m=local', { ctx });
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 5000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 10000);
  await sleep(4000);
  await B.click('.dk-summon');
  await sleep(800);
  S.check(await A.evaluate(() => UB.App.game().players[1].stats.summons) >= 1, 'file:// local P2P: guest command reaches the host');
  await ctx.close();
});
