#!/usr/bin/env node
/* e2e — P2P co-op through index.html with two pages (Playwright, real transports).
 *   local  : host makes a room (같은 기기), guest opens the ?join=CODE&m=local deep link, full lobby (difficulty, ready,
 *            start), room lock (3rd page refused), version mismatch message, ~60 s of play where the GUEST issues
 *            summon / merge / sell / move / gift / emote / speed commands that take effect on the host and render on
 *            both, rematch (result → 대기실로 → ready → start), guest page closed → host continues with the AI (+toast),
 *            host page closed → guest dialog → title.
 *   manual : same lobby + commands over a real RTCPeerConnection with copy-pasted offer / answer blobs.
 *   node unbbal/tests/e2e-p2p.js [--only local|manual] [--secs 60] [--shots=DIR] */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-p2p');
const argv = process.argv.slice(2);
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const SECS = argv.includes('--secs') ? +argv[argv.indexOf('--secs') + 1] : 60;
const SHOTS = H.shotsDir('p2p');

async function openHost(ctx, method, tag) {
  const A = await S.page('host' + tag, '?debug=1&mute=1', { ctx });
  await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="' + method + '"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => UB.debug.net().code && UB.UI.lobby().code, null, 15000);
  return A;
}
async function pairLocal(ctx, tag) {
  const A = await openHost(ctx, 'local', tag);
  const code = await A.evaluate(() => UB.debug.net().code);
  S.check(/^[A-Z2-9]{5}$/.test(code), tag + ' local room code shown', code);
  const B = await S.page('guest' + tag, '?debug=1&mute=1&join=' + code + '&m=local', { ctx });     // deep link
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  await H.waitFor(A, () => UB.UI.lobby().peer, null, 10000);
  S.check(true, tag + ' ?join=CODE&m=local deep link auto-joins');
  return { A, B, code };
}
async function pairManual(ctx, tag) {
  const A = await openHost(ctx, 'manual', tag);
  const offer = await A.evaluate(() => document.querySelector('.scr-lobby [data-ref="offer"]').value);
  S.check(/^UBZ1/.test(offer), tag + ' manual offer blob shown', offer.length + ' chars');
  const B = await S.page('guest' + tag, '?debug=1&mute=1', { ctx });
  await B.click('[data-act="title-p2p"]');
  await B.click('[data-act="lb-method"][data-arg="manual"]');
  await B.fill('.scr-lobby [data-ref="joinBlob"]', offer);
  await B.click('.lb-join-blob [data-act="lb-join"]');
  await H.waitFor(B, () => (document.querySelector('.scr-lobby [data-ref="answer"]').value || '').length > 40, null, 20000);
  const answer = await B.evaluate(() => document.querySelector('.scr-lobby [data-ref="answer"]').value);
  S.check(/^UBZ1/.test(answer), tag + ' guest answer blob shown', answer.length + ' chars');
  await A.fill('.scr-lobby [data-ref="answerIn"]', answer);
  await A.click('[data-act="lb-accept"]');
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 20000);
  await H.waitFor(A, () => UB.UI.lobby().peer, null, 10000);
  S.check(true, tag + ' manual offer/answer connected');
  return { A, B };
}
async function lobbyAndStart(A, B, tag, diff) {
  await A.click('[data-act="lb-diff"][data-arg="' + diff + '"]');
  await H.waitFor(B, (d) => UB.UI.lobby().diff === d, diff, 5000);
  S.check(true, tag + ' host difficulty → guest lobby (' + diff + ')');
  S.check(await A.evaluate(() => document.querySelector('.scr-lobby [data-ref="mainBtn"]').disabled), tag + ' start disabled until the guest is ready');
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest && !document.querySelector('.scr-lobby [data-ref="mainBtn"]').disabled, null, 5000);
  S.check(true, tag + ' guest ready → host can start');
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 10000);
  await H.waitFor(A, () => UB.App.state() === 'game', null, 5000);
  const st = await Promise.all([A.evaluate(() => ({ mode: UB.App.game().mode, diff: UB.App.game().diff, guest: UB.App.isGuest() })),
    B.evaluate(() => ({ mode: UB.App.game().mode, diff: UB.App.game().diff, guest: UB.App.isGuest(), my: UB.App.myIdx() }))]);
  S.check(st[0].mode === 'p2p' && !st[0].guest && st[1].guest && st[1].my === 1 && st[1].diff === diff, tag + ' both in the p2p game (guest = player 1, view only)', st);
}
const hostP1 = (A, expr) => A.evaluate(new Function('return (function (P) { return ' + expr + '; })(UB.App.game().players[1])'));

async function guestCommands(A, B, tag) {
  await H.record(A); await H.record(B);
  await H.waitFor(A, () => UB.App.game().phase === 'playing', null, 8000);
  await A.evaluate(() => UB.debug.coins(500, 1));
  await sleep(300);
  // summon (guest clicks)
  const s0 = await hostP1(A, 'P.stats.summons');
  for (let i = 0; i < 5; i++) { await B.click('.dk-summon'); await sleep(140); }
  await sleep(500);
  const s1 = await hostP1(A, 'P.stats.summons');
  S.check(s1 >= s0 + 4, tag + ' guest 소환 clicks run on the host (player 1)', [s0, s1]);
  const boards = await Promise.all([A.evaluate(() => JSON.stringify(UB.App.game().players[1].slots.map((s) => [s.u, s.n]))),
    B.evaluate(() => JSON.stringify(UB.App.game().players[1].slots.map((s) => [s.u, s.n])))]);
  S.check(boards[0] === boards[1], tag + ' guest view mirrors the host board');
  // merge (host gives a 3-stack to player 1, the guest merges from its unit panel)
  await A.evaluate(() => UB.debug.give('crossbow', 3, 1));
  await H.waitFor(B, () => UB.App.game().players[1].slots.some((s) => s.u === 'crossbow' && s.n === 3), null, 3000);
  const ms = await H.findSlot(B, 1, 'crossbow', 3);
  const m0 = await hostP1(A, 'P.stats.merges');
  await H.tapSlot(B, 1, ms);
  await H.waitFor(B, () => UB.UI.panelOpen() === 'unit', null, 3000);
  await B.click('[data-act="un-merge"]');
  await sleep(700);
  S.check(await hostP1(A, 'P.stats.merges') === m0 + 1, tag + ' guest 합성 → host merges');
  if (await B.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await B.keyboard.press('Escape');
  // sell
  const ss = await H.findSlot(B, 1, null, 1);
  const n0 = await A.evaluate((s) => UB.App.game().players[1].slots[s].n, ss);
  await H.tapSlot(B, 1, ss);
  await H.waitFor(B, () => UB.UI.panelOpen() === 'unit', null, 3000);
  await B.click('[data-act="un-sell"]');
  await sleep(600);
  S.check(await A.evaluate((s) => UB.App.game().players[1].slots[s].n, ss) === n0 - 1, tag + ' guest 판매 → host sells');
  if (await B.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await B.keyboard.press('Escape');
  // move (drag on the guest canvas)
  const mf = await H.findSlot(B, 1, null, 1), mt = await H.emptySlot(B, 1);
  const mu = await B.evaluate((s) => UB.App.game().players[1].slots[s].u, mf);
  await H.dragSlot(B, 1, mf, mt);
  await sleep(700);
  S.check(await A.evaluate((s) => UB.App.game().players[1].slots[s].u, mt) === mu, tag + ' guest drag → host moves', [mf, mt, mu]);
  if (await B.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await B.keyboard.press('Escape');
  // gift (guest → host)
  const gs = await H.findSlot(B, 1, null, 1);
  const gu = await B.evaluate((s) => UB.App.game().players[1].slots[s].u, gs);
  const h0 = await A.evaluate((u) => UB.App.game().players[0].slots.reduce((a, s) => a + (s.u === u ? s.n : 0), 0), gu);
  await H.tapSlot(B, 1, gs);
  await H.waitFor(B, () => UB.UI.panelOpen() === 'unit', null, 3000);
  await B.click('[data-act="un-gift"]');
  await sleep(700);
  const h1 = await A.evaluate((u) => UB.App.game().players[0].slots.reduce((a, s) => a + (s.u === u ? s.n : 0), 0), gu);
  S.check(h1 === h0 + 1, tag + ' guest 선물 → arrives on the host board', [gu, h0, h1]);
  S.check((await H.seen(A)).toasts.some((t) => /친구가 선물을 보냈어요/.test(t)), tag + ' host gets the gift toast');
  if (await B.evaluate(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await B.keyboard.press('Escape');
  // emote
  await B.click('[data-act="dk-emote"]');
  await sleep(250);
  await B.click('.em-b[data-arg="2"]');
  await sleep(700);
  S.check((await H.seen(A)).toasts.some((t) => /나이스!/.test(t)), tag + ' guest emote → host toast');
  S.check(await A.evaluate(() => !!UB.App.game().players[1].emote) && await B.evaluate(() => !!UB.App.game().players[1].emote), tag + ' emote bubble state on both');
  // speed (guest button → global)
  const sp0 = await A.evaluate(() => UB.App.game().speed);
  await B.click('[data-act="hud-speed"]');
  await sleep(600);
  const sp1 = await Promise.all([A.evaluate(() => UB.App.game().speed), B.evaluate(() => UB.App.game().speed)]);
  S.check(sp1[0] === (sp0 % 3) + 1 && sp1[1] === sp1[0], tag + ' guest ⏩ changes the shared speed', [sp0, sp1]);
  if (sp1[0] !== 3) { await B.click('[data-act="hud-speed"]'); await sleep(400); if ((await A.evaluate(() => UB.App.game().speed)) !== 3) { await B.click('[data-act="hud-speed"]'); await sleep(400); } }
  // pause is impossible in p2p (menu only)
  await B.click('[data-act="hud-pause"]');
  await sleep(300);
  const pz = await Promise.all([A.evaluate(() => UB.App.game().paused), B.evaluate(() => document.querySelector('.overlay.pause') && !document.querySelector('.overlay.pause').classList.contains('hide'))]);
  S.check(pz[0] === false && pz[1] === true, tag + ' guest ⏸ opens a non-pausing menu', pz);
  await B.click('[data-act="pz-resume"]');
}
async function playFor(A, B, tag, secs) {
  const t0 = Date.now(), k0 = await A.evaluate(() => UB.App.game().tick);
  while (Date.now() - t0 < secs * 1000) {
    await A.evaluate(() => { const P = UB.App.game().players[1]; if (P.coins < 60) UB.debug.coins(80, 1); const Q = UB.App.game().players[0]; if (Q.coins < 60) UB.debug.coins(80, 0); });
    await B.click('.dk-summon');
    await A.click('.dk-summon');
    await sleep(1500);
    if ((await A.evaluate(() => UB.App.game().phase)) !== 'playing') break;
  }
  const r = await Promise.all([A.evaluate(() => { const g = UB.App.game(); return { phase: g.phase, wave: g.wave.n, tick: g.tick, k: g.players.map((p) => p.stats.kills), bw: UB.debug.net().bw }; }),
    B.evaluate(() => { const g = UB.App.game(); return { wave: g.wave.n, tick: g.tick, k: g.players.map((p) => p.stats.kills), recv: UB.debug.net().stats.snapsRecv }; })]);
  S.check(r[0].phase === 'playing' && r[0].tick - k0 > secs * 30 * 2, tag + ' ' + secs + ' s of co-op play at 3x', { wave: r[0].wave, ticks: r[0].tick - k0 });
  S.check(Math.abs(r[0].tick - r[1].tick) < 45 && Math.abs(r[1].k[1] - r[0].k[1]) < 25, tag + ' guest view tracks the host (tick / kills)', [r[0].tick, r[1].tick, r[0].k, r[1].k, r[1].recv + ' snaps']);
  const avg = r[0].bw.hist.length ? Math.round(r[0].bw.hist.reduce((a, b) => a + b, 0) / r[0].bw.hist.length / 1024) : 0;
  S.check(r[0].bw.peak / 1024 < 120, tag + ' host→guest bandwidth (avg / peak KB/s)', avg + ' / ' + Math.round(r[0].bw.peak / 1024));
  return r;
}
async function rematch(A, B, tag) {
  await A.evaluate(() => UB.debug.lose());
  await H.waitFor(A, () => UB.UI.current() === 'result', null, 6000);
  await H.waitFor(B, () => UB.UI.current() === 'result', null, 6000);
  const lbl = await Promise.all([A.evaluate(() => document.querySelector('[data-act="rs-restart"]').textContent), B.evaluate(() => document.querySelector('.rs-title').textContent)]);
  S.check(/대기실로/.test(lbl[0]) && /패배/.test(lbl[1]), tag + ' both see the result (host button 대기실로)', lbl);
  await sleep(500);
  await A.click('[data-act="rs-restart"]');
  await H.waitFor(B, () => UB.UI.current() === 'lobby' && UB.App.state() === 'menu', null, 6000);
  await H.waitFor(A, () => UB.UI.current() === 'lobby', null, 3000);
  S.check(await A.evaluate(() => !UB.UI.lobby().ready.guest && UB.UI.lobby().peer), tag + ' rematch: both back in the lobby, ready cleared');
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 5000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2 && UB.App.game().phase !== 'lost', null, 8000);
  S.check(true, tag + ' rematch started');
  await sleep(3000);
}

S.run(async () => {
  // ── local ──
  if (!ONLY || ONLY === 'local') {
    const ctx = await S.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const tag = '[local]';
    const { A, B, code } = await pairLocal(ctx, tag);
    await A.screenshot({ path: SHOTS + '/lobby-host-390.png' });
    await lobbyAndStart(A, B, tag, 'easy');
    // room locked once the game started
    const C = await S.page('third' + tag, '?debug=1&mute=1&join=' + code + '&m=local', { ctx });
    await H.waitFor(C, () => !!UB.UI.lobby().error, null, 15000);
    const cErr = await C.evaluate(() => UB.UI.lobby().error);
    S.check(/이미/.test(cErr), tag + ' third player is refused (room locked / full)', cErr);
    await C.close();
    await guestCommands(A, B, tag);
    await A.screenshot({ path: SHOTS + '/coop-host-390.png' });
    await B.screenshot({ path: SHOTS + '/coop-guest-390.png' });
    await playFor(A, B, tag, SECS);
    // hidden host tab: the sim keeps running on a timer so the guest's game does not freeze
    await A.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const hk0 = await B.evaluate(() => UB.App.game().tick);
    await sleep(2500);
    const hk1 = await B.evaluate(() => UB.App.game().tick);
    await A.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    S.check(hk1 - hk0 > 60 && !(await A.evaluate(() => UB.App.game().paused)), tag + ' hidden host keeps simulating (no pause in P2P)', hk1 - hk0);
    await rematch(A, B, tag);
    // guest leaves mid-game → host continues with the AI
    await H.record(A);
    await B.close();
    await H.waitFor(A, () => UB.debug.net().takeover, null, 15000);
    const tk0 = await A.evaluate(() => ({ t: UB.App.game().tick, s: UB.App.game().players[1].stats.summons }));
    await sleep(5000);
    const tk1 = await A.evaluate(() => ({ t: UB.App.game().tick, s: UB.App.game().players[1].stats.summons, ph: UB.App.game().phase }));
    S.check((await H.seen(A)).toasts.some((t) => /친구 연결이 끊겨 AI가 대신합니다/.test(t)), tag + ' guest closed → host toast "AI가 대신합니다"');
    S.check(tk1.t > tk0.t + 60 && tk1.s > tk0.s && tk1.ph === 'playing', tag + ' host keeps playing, the bot drives player 1', [tk0, tk1]);
    await A.screenshot({ path: SHOTS + '/coop-host-takeover-390.png' });
    await A.close();
    // host leaves → guest dialog → title
    const P2 = await pairLocal(ctx, tag + '[2]');
    await lobbyAndStart(P2.A, P2.B, tag + '[2]', 'normal');
    await sleep(1500);
    await P2.A.close();
    await H.waitFor(P2.B, () => !document.querySelector('.modal').classList.contains('hide'), null, 15000);
    const dlg = await P2.B.evaluate(() => document.querySelector('.modal').textContent);
    S.check(/호스트/.test(dlg) && /메인/.test(dlg), tag + ' host closed → guest dialog', dlg);
    await P2.B.screenshot({ path: SHOTS + '/guest-host-lost-390.png' });
    await P2.B.click('[data-act="md-ok"]');
    await H.waitFor(P2.B, () => UB.UI.current() === 'title' && UB.App.state() === 'menu' && !UB.App.game(), null, 5000);
    S.check(true, tag + ' guest back on the title');
    await P2.B.close();
    // version mismatch → friendly message
    const V = await openHost(ctx, 'local', '[ver]');
    const vcode = await V.evaluate(() => UB.debug.net().code);
    const W = await S.page('oldver', '?debug=1&mute=1', { ctx });
    await W.evaluate(() => { UB.VERSION = '0.9.0'; });
    await W.click('[data-act="title-p2p"]');
    await W.click('[data-act="lb-method"][data-arg="local"]');
    await W.fill('.scr-lobby [data-ref="joinCode"]', vcode);
    await W.click('.lb-join-code [data-act="lb-join"]');
    await H.waitFor(W, () => !!UB.UI.lobby().error, null, 15000);
    const vErr = await Promise.all([W.evaluate(() => UB.UI.lobby().error), V.evaluate(() => UB.UI.lobby().error || UB.UI.lobby().status)]);
    S.check(/버전/.test(vErr[0]), tag + ' version mismatch → friendly message on the guest', vErr[0]);
    S.check(/버전/.test(vErr[1] || ''), tag + ' … and on the host', vErr[1]);
    await ctx.close();
  }
  // ── manual ──
  if (!ONLY || ONLY === 'manual') {
    const ctx = await S.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const tag = '[manual]';
    const { A, B } = await pairManual(ctx, tag);
    await A.screenshot({ path: SHOTS + '/lobby-host-manual-1280.png' });
    await lobbyAndStart(A, B, tag, 'normal');
    await guestCommands(A, B, tag);
    await A.screenshot({ path: SHOTS + '/coop-host-1280.png' });
    await B.screenshot({ path: SHOTS + '/coop-guest-1280.png' });
    await playFor(A, B, tag, Math.round(SECS / 2));
    await H.record(A);
    await B.close();
    await H.waitFor(A, () => UB.debug.net().takeover, null, 20000);
    S.check((await H.seen(A)).toasts.some((t) => /AI가 대신합니다/.test(t)), tag + ' guest closed → host continues with the AI');
    await ctx.close();
  }
  console.log('screenshots: ' + SHOTS);
});
