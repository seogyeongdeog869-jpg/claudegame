#!/usr/bin/env node
/* e2e — screenshots of every key moment through index.html + HUD band checks on 5 viewports.
 *   390×844@2 and 1280×800@1: title, difficulty, lobby, solo early, solo busy, boss, myth craft banner, myth sheet
 *   re-fit, co-op host + guest (local P2P), result.
 *   360×640, 390×844, 430×932, 844×390, 1280×800: the renderer's reserved bands equal the DOM HUD/dock, the field
 *   (and co-op plates) sit inside them, nothing overflows horizontally.
 *   node unbbal/tests/e2e-shots.js [--shots=DIR] [--only bands|scenes] */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-shots');
const DIR = H.shotsDir('shots');
const argv = process.argv.slice(2);
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const VIEWS = [[390, 844, 2], [1280, 800, 1]];
const BANDS = [[360, 640, 2], [390, 844, 2], [430, 932, 3], [844, 390, 2], [1280, 800, 1]];
const STRONG = ['windarcher', 'meteor', 'icequeen', 'stormlord', 'sniper', 'cannon', 'blizzard', 'thunder', 'toad', 'knight', 'pyro', 'witch'];

async function shot(page, name) { await page.screenshot({ path: DIR + '/' + name + '.png' }); }
async function bandsCheck(page, tag) {
  const r = await page.evaluate(() => {
    const res = UB.UI.reserved(), L = UB.Render.layout(), vw = innerWidth, vh = innerHeight;
    const hud = document.querySelector('.hud').getBoundingClientRect(), dock = document.querySelector('.dock-tray').getBoundingClientRect();
    const sum = document.querySelector('.dk-summon').getBoundingClientRect();
    const over = Array.from(document.querySelectorAll('#ui .gl .hud *, #ui .gl .dock *')).filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > vw + 1 || b.left < -1); }).length;
    const gl = document.querySelector('#ui .gl'), side = !!(gl && gl.classList.contains('dock-side'));   // landscape: dock rail on the right
    return { res, rr: L.reserved, hudB: Math.round(hud.bottom), dockT: Math.round(Math.min(dock.top, sum.top)), dockL: Math.round(Math.min(dock.left, sum.left)), side, vh, vw, over,
      fields: L.fields.map((f) => ({ top: Math.round(f.plate ? f.plate.y : f.y), bot: Math.round(f.y + f.h), l: Math.round(f.x), r: Math.round(f.x + f.w) })) };
  });
  S.check(r.res.top === r.rr.top && r.res.bottom === r.rr.bottom, tag + ' renderer bands = UI bands', r.res);
  if (r.side) {
    S.check(Math.abs(r.res.top - r.hudB) <= 1 && r.fields.every((f) => f.r <= r.dockL + 1), tag + ' bands match the HUD; field clear of the side dock', { hudBottom: r.hudB, dockLeft: r.dockL, fields: r.fields });
  } else {
    S.check(Math.abs(r.res.top - r.hudB) <= 1 && Math.abs(r.vh - r.res.bottom - r.dockT) <= 1, tag + ' bands match the real HUD / dock edges', { hudBottom: r.hudB, dockTop: r.dockT });
  }
  S.check(r.fields.every((f) => f.top >= r.res.top - 1 && f.bot <= r.vh - r.res.bottom + 1 && f.l >= -1 && f.r <= r.vw + 1), tag + ' fields inside the free band', r.fields);
  S.check(r.over === 0, tag + ' no HUD/dock element overflows horizontally', r.over);
}

S.run(async () => {
  if (!ONLY || ONLY === 'bands') {
    for (const vp of BANDS) {
      const tag = vp[0] + '×' + vp[1];
      for (const mode of ['solo', 'ai']) {
        const page = await S.page(tag + ' ' + mode, '?debug=1&mute=1', { vp, touch: vp[0] < 900 });
        await H.startFromTitle(page, mode, 'normal');
        await sleep(900);                                  // HUD entry animation done
        await bandsCheck(page, tag + ' ' + mode);
        await page.evaluate((st) => { UB.debug.coins(2000); st.forEach((u) => UB.debug.give(u)); }, STRONG.slice(0, 8));
        await sleep(3200);
        await shot(page, 'band-' + mode + '-' + vp[0] + 'x' + vp[1]);
        if (mode === 'solo') {
          const base = await page.evaluate(() => UB.Render.fieldRect(0).scale);
          await page.click('[data-act="dk"][data-arg="upgrade"]');
          await sleep(700);
          const fit = await page.evaluate(() => {
            const f = UB.Render.fieldRect(0), sh = document.querySelector('.sheet'), b = sh.getBoundingClientRect(), side = sh.classList.contains('side');
            return { side, fieldB: Math.round(f.y + f.h), fieldR: Math.round(f.x + f.w), sheetT: Math.round(b.top), sheetL: Math.round(b.left), scale: +f.scale.toFixed(3) };
          });
          // fully clear of the sheet, or shrunk to the 62 % floor (then the sheet may cover the far edge by design)
          const ok = (fit.side ? fit.fieldR <= fit.sheetL + 4 : fit.fieldB <= fit.sheetT + 4) || fit.scale <= base * 0.62 + 1e-3;
          fit.base = +base.toFixed(3);
          S.check(ok, tag + ' 강화 sheet: field re-fit into the free area', fit);
          await shot(page, 'band-sheet-' + vp[0] + 'x' + vp[1]);
        }
        await page._ctx.close();
      }
    }
  }
  if (!ONLY || ONLY === 'scenes') {
    for (const vp of VIEWS) {
      const sz = vp[0] + 'x' + vp[1];
      const page = await S.page('scenes ' + sz, '?debug=1&mute=1', { vp });
      await sleep(1200);
      await shot(page, 'title-' + sz);
      await page.click('[data-act="title-solo"]');
      await sleep(700);
      await shot(page, 'difficulty-' + sz);
      await page.click('[data-act="back"]');
      await page.click('[data-act="title-p2p"]');
      await page.click('[data-act="lb-method"][data-arg="local"]');
      await page.click('[data-act="lb-host"]');
      await H.waitFor(page, () => !!UB.UI.lobby().code, null, 10000);
      await sleep(600);
      await shot(page, 'lobby-' + sz);
      await page.click('.scr-lobby [data-act="lb-leave"]');
      await page.click('.scr-lobby [data-act="back"]');
      await H.startFromTitle(page, 'solo', 'normal');
      await sleep(1100);
      await shot(page, 'countdown-' + sz);
      await sleep(2600);
      await page.evaluate(() => { UB.debug.coins(300); });
      for (let i = 0; i < 6; i++) { await page.click('.dk-summon'); await sleep(120); }
      await sleep(5000);
      await shot(page, 'solo-early-' + sz);
      // busy: strong board + a steady stream of monsters
      await page.evaluate((st) => {
        UB.debug.wave(15); UB.debug.coins(5000); UB.debug.stones(30);
        st.forEach((u) => UB.debug.give(u)); ['archer', 'archer', 'crossbow', 'crossbow', 'gambler', 'luckycat'].forEach((u) => UB.debug.give(u));
        UB.debug.speed(3);
        const T = ['slime', 'goblin', 'bat', 'turtle', 'ghost', 'mushroom'];
        window.__spawn = setInterval(() => { const g = UB.App.game(); if (g && g.phase === 'playing' && g.players[0].mons.length < 60) UB.debug.spawn(T[(Math.random() * T.length) | 0], 8); }, 250);
      }, STRONG);
      await sleep(6000);
      await shot(page, 'solo-busy-' + sz);
      await page.evaluate(() => clearInterval(window.__spawn));
      // myth craft
      await page.evaluate(() => { const P = UB.App.game().players[0]; ['crossbow', 'sniper', 'windarcher', 'archer'].forEach((u) => { if (!P.slots.some((x) => x.u === u)) UB.debug.give(u); }); });
      await sleep(300);
      await page.click('[data-act="dk"][data-arg="myth"]');
      await sleep(800);
      await shot(page, 'myth-sheet-' + sz);
      await page.click('[data-act="myth"][data-arg="assassin"]');
      await sleep(1400);
      await shot(page, 'myth-banner-' + sz);
      await sleep(2500);
      await page.evaluate(() => UB.debug.win());
      await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
      await sleep(1600);
      await shot(page, 'result-win-' + sz);
      // boss on a fresh, modest board
      await page.click('[data-act="rs-restart"]');
      await H.waitFor(page, () => UB.App.game() && UB.App.game().phase === 'ready', null, 5000);
      await sleep(3600);
      await page.evaluate(() => { UB.debug.coins(200); ['archer', 'bomber', 'frost', 'crossbow', 'pyro'].forEach((u) => UB.debug.give(u)); UB.debug.wave(20); });
      await sleep(1300);
      await shot(page, 'boss-banner-' + sz);
      await sleep(3500);
      await shot(page, 'boss-' + sz);
      await page.evaluate(() => UB.debug.lose());
      await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
      await sleep(1600);
      await shot(page, 'result-lose-' + sz);
      await page._ctx.close();
      // co-op (local P2P): host + guest
      const ctx = await S.browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: vp[2] });
      const A = await S.page('coop-host ' + sz, '?debug=1&mute=1', { ctx });
      await A.click('[data-act="title-p2p"]');
      await A.click('[data-act="lb-method"][data-arg="local"]');
      await A.click('[data-act="lb-host"]');
      await H.waitFor(A, () => !!UB.debug.net().code, null, 10000);
      const code = await A.evaluate(() => UB.debug.net().code);
      const B = await S.page('coop-guest ' + sz, '?debug=1&mute=1&join=' + code + '&m=local', { ctx });
      await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 10000);
      await sleep(500);
      await shot(B, 'lobby-guest-' + sz);
      await B.click('.scr-lobby [data-act="lb-main"]');
      await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 5000);
      await shot(A, 'lobby-ready-' + sz);
      await A.click('.scr-lobby [data-act="lb-main"]');
      await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 10000);
      await sleep(3600);
      await A.evaluate((st) => {
        UB.debug.wave(12); UB.debug.speed(3);
        for (const p of [0, 1]) { UB.debug.coins(2000, p); st.slice(0, 9).forEach((u) => UB.debug.give(u, 1, p)); UB.debug.spawn('goblin', 20, p); UB.debug.spawn('slime', 20, p); }
      }, STRONG);
      for (let i = 0; i < 3; i++) { await B.click('.dk-summon'); await sleep(150); }
      await B.click('[data-act="dk-emote"]'); await sleep(200); await B.click('.em-b[data-arg="0"]');
      await sleep(1500);
      await shot(A, 'coop-host-' + sz);
      await shot(B, 'coop-guest-' + sz);
      await ctx.close();
    }
  }
  console.log('screenshots: ' + DIR);
});
