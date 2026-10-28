#!/usr/bin/env node
/* e2e — robustness of the integrated app (index.html, Playwright).
 *  · restart / rematch loops ×N (solo, ai, p2p local): DOM/window listeners, live intervals, UB.bus handlers, rAF rate,
 *    net connections, audio tracks/voices and the JS heap (after gc) must not grow between loop 2 and loop N
 *  · hidden tab auto-pauses solo / ai (and stays paused when back)
 *  · resize / orientation storm in a running game: no errors, renderer bands = UI bands, field inside, canvas = viewport
 *  · ?join= deep links: unknown room, malformed code, garbage manual blob, unreachable PeerJS cloud → friendly errors
 *  · guest → host command spam + junk / forged messages: flood guard, no host errors, game keeps running
 *  · host leaves mid-game (나가기), guest leaves in the lobby (room reopens for a new guest) and during the countdown
 *    (bot takes over), protocol mismatch
 *   node unbbal/tests/e2e-robust.js [--loops 10]          (PORT env, default 8110) */
'use strict';
const { Suite, H, sleep, chromium, BASE } = require('./e2e-lib');
const S = Suite('e2e-robust');
const LOOPS = process.argv.includes('--loops') ? +process.argv[process.argv.indexOf('--loops') + 1] : 10;

// counts live listeners / intervals / bus handlers from the very first script on
const INIT = () => {
  const L = new WeakMap(), T = { listeners: 0, intervals: new Set(), raf: 0, bus: 0, busTypes: {} };
  window.__rb = T;
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  const key = (type, o) => type + ((o === true || (o && o.capture)) ? '#c' : '');
  EventTarget.prototype.addEventListener = function (type, fn, o) {
    if (fn) { let m = L.get(this); if (!m) L.set(this, (m = new Map())); const k = key(type, o); let s = m.get(k); if (!s) m.set(k, (s = new Set())); if (!s.has(fn)) { s.add(fn); T.listeners++; } }
    return add.call(this, type, fn, o);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, o) {
    const m = L.get(this), s = m && m.get(key(type, o));
    if (s && s.delete(fn)) T.listeners--;
    return rem.call(this, type, fn, o);
  };
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function () { const id = si.apply(this, arguments); T.intervals.add(id); return id; };
  window.clearInterval = function (id) { T.intervals.delete(id); return ci.call(this, id); };
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (f) { T.raf++; return raf.call(this, f); };
  const ub = window.UB = window.UB || {};
  let bus = null;
  Object.defineProperty(ub, 'bus', {
    configurable: true, get() { return bus; },
    set(v) {
      bus = v;
      const on = v.on, off = v.off, reg = new Set();
      v.on = function (type, fn) { const k = type; if (!reg.has(fn)) { reg.add(fn); T.bus++; T.busTypes[k] = (T.busTypes[k] || 0) + 1; } const u = on.call(this, type, fn); return function () { if (reg.delete(fn)) { T.bus--; T.busTypes[k]--; } return u(); }; };
      v.off = function (type, fn) { if (reg.delete(fn)) { T.bus--; T.busTypes[type]--; } return off.call(this, type, fn); };
    }
  });
};
async function probe(page) {
  return page.evaluate(async () => {
    const T = window.__rb, r0 = T.raf;
    await new Promise((r) => setTimeout(r, 1000));
    if (window.gc) { window.gc(); window.gc(); }
    const a = UB.Audio && UB.Audio.stats ? UB.Audio.stats() : {};
    return {
      listeners: T.listeners, intervals: T.intervals.size, bus: T.bus, rafPerS: T.raf - r0,
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : 0,
      conns: UB.Net && UB.Net.connections ? UB.Net.connections().length : 0, tracks: a.tracks || 0, liveVoices: a.liveVoices || 0,
      domNodes: document.getElementsByTagName('*').length, errors: UB.errors.length
    };
  });
}
function noGrowth(label, a, b, heapSlack) {
  // rAF/s: main's loop (60) + the title's lineup animation (60) at most — never a second main loop
  const ok = b.listeners <= a.listeners + 2 && b.intervals <= a.intervals && b.bus <= a.bus && (b.rafPerS <= a.rafPerS + 10 || b.rafPerS <= 125) && b.conns <= a.conns &&
    b.tracks <= Math.max(2, a.tracks) && b.heapMB <= a.heapMB + heapSlack && b.domNodes <= a.domNodes + 40 && b.errors === 0;
  S.check(ok, label + ': no leaks after ' + LOOPS + ' loops (loop 2 → loop ' + LOOPS + ')', { first: a, last: b });
}
async function waitPlaying(page) { await H.waitFor(page, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().phase === 'playing', null, 10000); }

async function soloLoops(ctx, mode) {
  const page = await S.page(mode, '?debug=1&mute=1', { ctx });
  await H.startFromTitle(page, mode, 'easy');
  let base = null;
  for (let i = 1; i <= LOOPS; i++) {
    await waitPlaying(page);
    await page.evaluate(() => { UB.debug.coins(400); for (let k = 0; k < 6; k++) UB.debug.cmd({ c: 'summon' }); UB.debug.give('meteor'); UB.debug.speed(3); });
    await sleep(500);
    await page.evaluate(() => { UB.debug.fastEnd = true; UB.debug.lose(); });
    await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
    if (i % 2) await page.click('[data-act="rs-restart"]');
    else {
      await page.click('[data-act="rs-menu"]');
      await H.waitFor(page, () => UB.UI.current() === 'title', null, 5000);
      if (i === 2) base = await probe(page);                  // both probes on the title screen (same rAF users)
      await H.startFromTitle(page, mode, 'easy');
    }
  }
  await waitPlaying(page);
  // pause menu → 나가기 → title, then once more in and out
  await page.click('[data-act="hud-pause"]'); await page.click('[data-act="pz-quit"]'); await page.click('[data-act="md-ok"]');
  await H.waitFor(page, () => UB.UI.current() === 'title' && !UB.App.game(), null, 5000);
  const last = await probe(page);
  noGrowth(mode, base, last, 12);
  return page;
}

async function hostRoom(ctx, tag) {
  const A = await S.page('host' + tag, '?debug=1&mute=1', { ctx });
  await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="local"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => UB.debug.net().code, null, 15000);
  return { A, code: await A.evaluate(() => UB.debug.net().code) };
}
async function joinRoom(ctx, code, tag, extra) {
  const B = await S.page('guest' + tag, '?debug=1&mute=1&join=' + code + '&m=local' + (extra || ''), { ctx });
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  return B;
}
async function startP2P(A, B) {
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 8000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 10000);
}

S.run(async () => {
  await S.browser.close();
  S.browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  const mkCtx = async (vp) => { const c = await S.browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: vp[2] || 1 }); await c.addInitScript(INIT); return c; };

  // ── restart loops: solo + ai ──
  const ctx1 = await mkCtx([390, 844, 1]);
  const solo = await soloLoops(ctx1, 'solo');
  await (await soloLoops(ctx1, 'ai')).close();

  // ── hidden tab → auto-pause (solo / ai) ──
  for (const mode of ['solo', 'ai']) {
    await H.startFromTitle(solo, mode, 'easy');
    await waitPlaying(solo);
    await solo.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(300);
    const k0 = await solo.evaluate(() => UB.App.game().tick);
    await sleep(600);
    await solo.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(400);
    const st = await solo.evaluate((k0) => ({ paused: UB.App.game().paused, frozen: UB.App.game().tick === k0, menu: !!document.querySelector('.overlay.pause:not(.hide)') }), k0);
    S.check(st.paused && st.frozen && st.menu, mode + ': hidden tab auto-pauses (still paused + menu when back)', st);
    await solo.click('[data-act="pz-quit"]'); await solo.click('[data-act="md-ok"]');
    await H.waitFor(solo, () => UB.UI.current() === 'title', null, 5000);
  }

  // ── resize / orientation storm in a running game ──
  await H.startFromTitle(solo, 'solo', 'normal');
  await waitPlaying(solo);
  await solo.evaluate(() => { UB.debug.coins(500); for (let k = 0; k < 8; k++) UB.debug.cmd({ c: 'summon' }); });
  const sizes = [[390, 844], [844, 390], [1280, 800], [360, 640], [430, 932], [800, 1280], [390, 844]];
  for (let i = 0; i < 42; i++) {
    const v = sizes[i % sizes.length];
    await solo.setViewportSize({ width: v[0], height: v[1] });
    if (i % 3 === 0) await solo.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    if (i % 5 === 0) await solo.evaluate(() => UB.UI.select && UB.UI.select({ p: 0, slot: 7 }));
    await sleep(i % 4 ? 15 : 60);
  }
  await solo.setViewportSize({ width: 390, height: 844 });
  await sleep(900);
  const lay = await solo.evaluate(() => {
    const L = UB.Render.layout(), u = UB.UI.reserved(), f = L.fields[0], c = document.getElementById('game');
    return { ui: u, r: L.reserved, f: [Math.round(f.y), Math.round(f.y + f.h)], canvas: [c.width, c.height], css: [innerWidth, innerHeight], dpr: L.dpr, errors: UB.errors.length, phase: UB.App.game().phase };
  });
  S.check(lay.errors === 0 && lay.ui.top === lay.r.top && lay.ui.bottom === lay.r.bottom && lay.f[0] >= lay.ui.top - 1 && lay.f[1] <= lay.css[1] - lay.ui.bottom + 1 &&
    lay.canvas[0] === Math.round(lay.css[0] * lay.dpr) && lay.canvas[1] === Math.round(lay.css[1] * lay.dpr),
    'resize / orientation storm (42 changes): bands, field and canvas consistent, no errors', lay);
  await solo.close();

  // ── deep links ──
  const ctx2 = await mkCtx([390, 844, 1]);
  const links = [
    ['?join=ZZZZZ&m=local', /방을 찾을 수 없어요/, 'unknown local room'],
    ['?join=%21%21&m=local', /올바르지 않아요/, 'malformed room code'],
    ['?join=hello-world&m=manual', /코드가 올바르지 않아요|자동 연결용/, 'garbage manual blob'],
    ['?join=ABCDE', /서버|연결|시간/, 'PeerJS cloud unreachable']
  ];
  for (const [q, re, label] of links) {
    const p = await S.page('deeplink', q + '&mute=1&debug=1', { ctx: ctx2, noise: true });
    await H.waitFor(p, () => UB.UI.current() === 'lobby' && !!UB.UI.lobby().error, null, 20000).catch(() => {});
    const e = await p.evaluate(() => ({ err: UB.UI.lobby().error, scr: UB.UI.current(), errors: UB.errors.length }));
    S.check(e.scr === 'lobby' && re.test(e.err || '') && e.errors === 0, 'deep link ' + label + ' → friendly lobby error', e);
    await p.close();
  }
  await ctx2.close();

  // ── p2p: rematch loops + spam + quits ──
  const ctx3 = await mkCtx([390, 700, 1]);
  const { A, code } = await hostRoom(ctx3, '');
  const B = await joinRoom(ctx3, code, '');
  await startP2P(A, B);
  let baseA = null, baseB = null;
  for (let i = 1; i <= LOOPS; i++) {
    await waitPlaying(A);
    await A.evaluate(() => { UB.debug.coins(300, 1); UB.debug.speed(3); });
    await B.evaluate(() => { for (let k = 0; k < 5; k++) UB.debug.cmd({ c: 'summon' }); });
    await sleep(700);
    await A.evaluate(() => { UB.debug.fastEnd = true; UB.debug.lose(); });
    await H.waitFor(A, () => UB.UI.current() === 'result', null, 6000);
    await H.waitFor(B, () => UB.UI.current() === 'result', null, 6000);
    await A.click('[data-act="rs-restart"]');
    await H.waitFor(B, () => UB.UI.current() === 'lobby' && UB.debug.net().state === 'lobby', null, 6000);
    if (i === 2) { baseA = await probe(A); baseB = await probe(B); }
    await startP2P(A, B);
  }
  const lastA = await probe(A), lastB = await probe(B);
  noGrowth('p2p host', baseA, lastA, 12);
  noGrowth('p2p guest', baseB, lastB, 12);

  // guest → host command spam + junk + forged host-only messages
  await waitPlaying(A);
  const g0 = await A.evaluate(() => ({ s: UB.App.game().players[1].stats.summons, drop: UB.debug.net().stats.cmdsDropped, bad: UB.debug.net().stats.bad }));
  await A.evaluate(() => UB.debug.coins(100000, 1));
  await B.evaluate(() => {
    const s = UB.Net.connections()[0];
    for (let i = 0; i < 600; i++) UB.debug.cmd({ c: 'summon' });
    for (let i = 0; i < 50; i++) UB.debug.cmd({ c: 'x'.repeat(30) });
    UB.debug.cmd({ c: 'move', from: 'a', to: {} }); UB.debug.cmd({ c: 'gift', s: 1e9 }); UB.debug.cmd({ c: 'myth', id: '__proto__' });
    UB.debug.cmd({ c: 'upgrade', k: 'constructor' }); UB.debug.cmd({ c: 'speed', v: 99 }); UB.debug.cmd({ c: 'pause', v: true });
    s.send({ t: 'cmd', cmd: 5 }); s.send({ t: 'cmd' }); s.send({ t: 'snap', n: 1e9, s: {}, ev: [] }); s.send({ t: 'start', seed: 1, diff: 'hell' });
    s.send({ t: 'lobby', diff: 'hell' }); s.send({ t: 'end', r: { win: true } }); s.send({ t: 'welcome', idx: 0 }); s.send({ t: 'emote', e: -1 });
    s.send({ t: 'cmd', cmd: { c: 'summon', pad: 'x'.repeat(200000) } });
  });
  await sleep(2500);
  const g1 = await A.evaluate(() => ({ s: UB.App.game().players[1].stats.summons, drop: UB.debug.net().stats.cmdsDropped, bad: UB.debug.net().stats.bad, ph: UB.App.game().phase, paused: UB.App.game().paused, speed: UB.App.game().speed, errors: UB.errors.length, state: UB.debug.net().state }));
  const gB = await B.evaluate(() => ({ state: UB.debug.net().state, errors: UB.errors.length }));
  await B.evaluate(() => UB.debug.cmd({ c: 'emote', e: 3 }));
  await sleep(800);
  const g2 = await A.evaluate(() => { const E = UB.App.game().players[1].emote; return E ? E.e : -1; });
  S.check(g1.drop > g0.drop + 400 && g1.s > g0.s && g1.s - g0.s <= 75 && g1.ph === 'playing' && !g1.paused && g1.speed <= 3 && g1.errors === 0 && g1.state === 'game' && gB.state === 'game' && gB.errors === 0 && g2 === 3,
    'guest command spam + junk: flood guard drops, host unharmed, link alive, commands work after', { before: g0, after: g1, guest: gB, afterSpam: g2 });

  // host leaves mid-game (pause menu 나가기) → guest dialog → title
  await A.click('[data-act="hud-pause"]'); await A.click('[data-act="pz-quit"]'); await A.click('[data-act="md-ok"]');
  await H.waitFor(B, () => !document.querySelector('.modal').classList.contains('hide'), null, 12000);
  const dlg = await B.evaluate(() => document.querySelector('.modal').textContent);
  await B.click('[data-act="md-ok"]');
  await H.waitFor(B, () => UB.UI.current() === 'title' && !UB.App.game(), null, 5000);
  S.check(/호스트/.test(dlg), 'host 나가기 mid-game → guest dialog → title', dlg.slice(0, 60));
  await A.close(); await B.close();

  // guest leaves in the lobby → room reopens → a new guest joins the same code
  const R = await hostRoom(ctx3, '[2]');
  const B2 = await joinRoom(ctx3, R.code, '[2]');
  await B2.click('[data-act="lb-leave"]');
  await H.waitFor(R.A, () => !UB.UI.lobby().peer, null, 8000);
  const B3 = await joinRoom(ctx3, R.code, '[3]');
  S.check(await R.A.evaluate(() => !!UB.UI.lobby().peer && UB.debug.net().state === 'lobby'), 'guest leaves the lobby → room reopens, a new guest joins the same code');
  // guest leaves during the 3-2-1 countdown → bot takes over
  await H.record(R.A);
  await startP2P(R.A, B3);
  const ph = await R.A.evaluate(() => UB.App.game().phase);
  await B3.close();
  await H.waitFor(R.A, () => UB.debug.net().takeover, null, 12000);
  await sleep(2500);
  const tk = await R.A.evaluate(() => ({ ph: UB.App.game().phase, s: UB.App.game().players[1].stats.summons, tick: UB.App.game().tick }));
  S.check(ph === 'ready' && tk.ph === 'playing' && (await H.seen(R.A)).toasts.some((t) => /AI가 대신/.test(t)), 'guest leaves during the countdown → bot takes over', { phaseAtLeave: ph, after: tk });
  await R.A.close();

  // protocol mismatch → friendly message on both sides
  const V = await hostRoom(ctx3, '[ver]');
  const W = await S.page('proto', '?debug=1&mute=1', { ctx: ctx3 });
  await W.evaluate(() => { UB.PROTOCOL = 99; });
  await W.click('[data-act="title-p2p"]');
  await W.click('[data-act="lb-method"][data-arg="local"]');
  await W.fill('.scr-lobby [data-ref="joinCode"]', V.code);
  await W.click('.lb-join-code [data-act="lb-join"]');
  await H.waitFor(W, () => !!UB.UI.lobby().error, null, 15000);
  const ve = await Promise.all([W.evaluate(() => UB.UI.lobby().error), V.A.evaluate(() => UB.UI.lobby().error || UB.UI.lobby().status)]);
  S.check(/버전/.test(ve[0]) && /p99/.test(ve[0]) && /버전/.test(ve[1] || ''), 'protocol mismatch → friendly message on both sides (names the protocol)', ve);
  await ctx3.close();
  await ctx1.close();
});
