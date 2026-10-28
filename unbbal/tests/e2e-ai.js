#!/usr/bin/env node
/* e2e — AI co-op (index.html, real clicks): title → AI와 협동 → 60 s at 3x. Both fields must be active (the bot summons,
 * merges and kills on its own field), gift a unit to the partner from the unit panel, emote, tap the partner's slot for
 * the read-only panel, partner name plate (no duplicate HUD chip), forced win → result (team line) → 메인.
 *   node unbbal/tests/e2e-ai.js [--secs 60] */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-ai');
const SECS = process.argv.includes('--secs') ? +process.argv[process.argv.indexOf('--secs') + 1] : 60;

S.run(async () => {
  for (const vp of [[390, 844, 2], [1280, 800, 1]]) {
    const tag = vp[0] + '×' + vp[1];
    const page = await S.page('ai ' + tag, '?debug=1&mute=1', { vp });
    await H.record(page);
    await H.startFromTitle(page, 'ai', 'normal');
    const g = await page.evaluate(() => ({ mode: UB.App.game().mode, n: UB.App.game().players.length, p1: UB.App.game().players[1].name }));
    S.check(g.mode === 'ai' && g.n === 2, tag + ' AI co-op game with two fields', g);
    const L = await page.evaluate(() => UB.Render.layout());
    S.check(L.fields.length === 2 && L.fields.every((f) => f.plate), tag + ' both fields laid out with name plates', L.mode);
    S.check(!(await H.visible(page, '.hud-r3')), tag + ' no duplicate partner chip in the HUD');
    const band = await page.evaluate(() => { const r = UB.UI.reserved(), L = UB.Render.layout(); return L.fields.map((f) => [Math.round(f.plate.y - r.top), Math.round(innerHeight - r.bottom - (f.y + f.h))]); });
    S.check(band.every((b) => b[0] >= -1 && b[1] >= -1), tag + ' plates + fields inside the HUD bands', band);
    await page.click('[data-act="hud-speed"]'); await page.click('[data-act="hud-speed"]');
    S.check(await page.evaluate(() => UB.App.game().speed) === 3, tag + ' 3x');
    await page.evaluate(() => UB.debug.coins(400));
    for (let i = 0; i < 6; i++) { await page.click('.dk-summon'); await sleep(100); }
    // gift from the unit panel
    await sleep(600);
    const gs = await H.findSlot(page, 0, null, 1);
    const giftU = await page.evaluate((s) => UB.App.game().players[0].slots[s].u, gs);
    const ownedBefore = await page.evaluate((u) => UB.App.game().players[1].slots.reduce((a, s) => a + (s.u === u ? s.n : 0), 0), giftU);
    await H.tapSlot(page, 0, gs);
    await H.waitFor(page, () => UB.UI.panelOpen() === 'unit', null, 3000);
    await page.click('[data-act="un-gift"]');
    await sleep(400);
    const ownedAfter = await page.evaluate((u) => UB.App.game().players[1].slots.reduce((a, s) => a + (s.u === u ? s.n : 0), 0), giftU);
    S.check(ownedAfter >= ownedBefore + 1 || (await H.seen(page)).toasts.some((t) => /선물을 보냈어요/.test(t)), tag + ' 선물 → unit arrives on the partner board', [giftU, ownedBefore, ownedAfter]);
    if (await page.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await page.keyboard.press('Escape');
    // emote
    await page.click('[data-act="dk-emote"]');
    await sleep(200);
    await page.click('.em-b[data-arg="2"]');
    await sleep(300);
    S.check(await page.evaluate(() => !!UB.App.game().players[0].emote), tag + ' emote bubble on my field');
    // partner slot → read-only panel
    await sleep(1500);
    const ps = await H.findSlot(page, 1, null, 1);
    if (ps >= 0) {
      await H.tapSlot(page, 1, ps);
      await sleep(400);
      const ro = await page.evaluate(() => ({ panel: UB.UI.panelOpen(), sel: UB.UI.selection() }));
      S.check(ro.panel === 'unit' && ro.sel && ro.sel.p === 1, tag + ' partner slot opens the read-only unit panel', ro);
      await page.keyboard.press('Escape');
    }
    // play
    const t0 = Date.now();
    while (Date.now() - t0 < SECS * 1000) {
      await page.evaluate(() => { const P = UB.App.game().players[0]; if (P.coins < 60) UB.debug.coins(80); });
      await page.click('.dk-summon');
      await sleep(1500);
      if ((await page.evaluate(() => UB.App.game().phase)) !== 'playing') break;
    }
    const st = await page.evaluate(() => { const gm = UB.App.game(); return { phase: gm.phase, wave: gm.wave.n, k0: gm.players[0].stats.kills, k1: gm.players[1].stats.kills, s1: gm.players[1].stats.summons, u1: gm.players[1].slots.filter((s) => s.u).length, m: gm.players.map((p) => p.mons.length), e1: gm.players[1].stats.merges }; });
    S.check(st.phase === 'playing' && st.wave >= Math.max(2, Math.floor(SECS * 3 / 20) - 1), tag + ' ' + SECS + ' s at 3x, still alive', st);
    S.check(st.k0 > 30 && st.k1 > 30, tag + ' both fields kill monsters', [st.k0, st.k1]);
    S.check(st.s1 >= 8 && st.u1 >= 4, tag + ' AI partner summons and keeps a board', [st.s1, st.u1, st.e1]);
    const seen = await H.seen(page);
    S.check(seen.banners.some((b) => /bn-wave/.test(b)), tag + ' wave banners');
    // forced win → result → 메인
    await page.evaluate(() => UB.debug.win());
    await H.waitFor(page, () => UB.UI.current() === 'result', null, 5000);
    const rs = await page.evaluate(() => ({ title: document.querySelector('.rs-title').textContent, team: document.querySelector('.scr-result').textContent.indexOf('AI 냥이') >= 0, again: document.querySelector('[data-act="rs-restart"]').textContent }));
    S.check(/승리/.test(rs.title) && rs.team && /다시하기/.test(rs.again), tag + ' result: 승리 + team line + 다시하기', rs);
    await sleep(500);
    await page.click('[data-act="rs-menu"]');
    await H.waitFor(page, () => UB.UI.current() === 'title' && UB.App.state() === 'menu' && !UB.App.game(), null, 4000);
    S.check(true, tag + ' 메인 → title, game torn down');
    S.check(await page.evaluate(() => UB.errors.length) === 0, tag + ' UB.errors empty');
    await page._ctx.close();
  }
});
