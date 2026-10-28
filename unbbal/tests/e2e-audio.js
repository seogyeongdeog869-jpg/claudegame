#!/usr/bin/env node
/* e2e — audio inside the REAL game (index.html, audio unlocked, not muted).
 *  · every sim event type reaches UB.Audio.onEvent and routes to a sound (or is deliberately silent)
 *  · music per app state: title (menu) → countdown/game → boss → game → pause (muffled) → 나가기 (menu, un-muffled)
 *    → victory / defeat stingers → result → 메인 (menu); hidden tab suspends the context, visible resumes it
 *  · danger layers follow MY field's monster count (a partner flood does not raise them)
 *  · partner-field events play on the attenuated partner bus
 *  · 3x late co-op (W35, both boards 18 × 3 legends/myths, ~2 × 85 monsters topped up, 20 s): UB.Audio.stats() is
 *    sampled every 0.5 s — voices ≤ hard cap, nodes bounded and not growing, audio clock in real time
 *  · a 신화 강림 in that storm ducks the combat buses (and the music) and both recover afterwards
 *   node unbbal/tests/e2e-audio.js [--secs 20]            (PORT env, default 8110) */
'use strict';
const { Suite, H, sleep, chromium } = require('./e2e-lib');
const S = Suite('e2e-audio');
const SECS = process.argv.includes('--secs') ? +process.argv[process.argv.indexOf('--secs') + 1] : 20;

const ALL = ['atk', 'chain', 'hit', 'aoe', 'kill', 'spawn', 'summon', 'merge', 'myth', 'sell', 'move', 'gamble', 'upgrade', 'gift', 'wave',
  'bossWarn', 'bossFocus', 'ready', 'skill', 'bossSkill', 'coin', 'stone', 'hunt', 'box', 'emote', 'speed', 'pause', 'warn', 'end', 'err'];

S.run(async () => {
  await S.browser.close();
  S.browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await S.page('audio', '?debug=1', { vp: [390, 844, 1] });
  const A = (fn, arg) => page.evaluate(fn, arg);
  await A(() => {
    window.__aev = {}; window.__asample = {};
    const orig = UB.Audio.onEvent;
    UB.Audio.onEvent = function (ev, me) {
      if (ev && ev.t) { window.__aev[ev.t] = (window.__aev[ev.t] || 0) + 1; if (!window.__asample[ev.t]) window.__asample[ev.t] = JSON.parse(JSON.stringify(ev)); }
      return orig.apply(this, arguments);
    };
  });
  await page.mouse.click(5, 5);                                // first gesture unlocks the context
  await H.waitFor(page, () => UB.Audio.isReady(), null, 5000);
  const m0 = await A(() => UB.Audio.currentMusic());
  S.check(m0 === 'menu', 'title: menu music', m0);

  // ── AI co-op, easy ──
  await H.startFromTitle(page, 'ai', 'easy');
  const mReady = await A(() => ({ m: UB.Audio.currentMusic(), ph: UB.App.game().phase }));
  S.check(mReady.m === 'game' && mReady.ph === 'ready', 'countdown: game music', mReady);
  await H.waitFor(page, () => UB.App.game().phase === 'playing', null, 8000);
  // monster flood on the partner field, then on MY (still empty) field → warn; the danger layers follow MY count
  await A(() => UB.debug.spawn('golemite', 80, 1));
  await sleep(700);
  const iPartner = await A(() => ({ i: UB.Audio.stats().intensity, mine: UB.Sim.monsterCount(UB.App.game(), 0), theirs: UB.Sim.monsterCount(UB.App.game(), 1) }));
  await A(() => UB.debug.spawn('golemite', 80, 0));
  await sleep(700);
  const iMine = await A(() => ({ i: UB.Audio.stats().intensity, mine: UB.Sim.monsterCount(UB.App.game(), 0) }));
  S.check(iPartner.theirs >= 60 && iPartner.i < 0.45 && iMine.i > 0.6, 'danger layers follow MY field (partner flood ignored)', { partnerFlood: iPartner, myFlood: iMine });
  await A(() => { const g = UB.debug.game(); g.players.forEach((P) => { P.mons.length = 0; }); });
  // gameplay commands on my field (+ the bot plays the partner field)
  await A(() => {
    const D = UB.debug, g = D.game();
    D.coins(3000); D.stones(30);
    for (let i = 0; i < 4; i++) D.cmd({ c: 'summon' });
    D.give('crossbow', 3); const ms = g.players[0].slots.findIndex((s) => s.u === 'crossbow' && s.n === 3); D.cmd({ c: 'merge', s: ms });
    ['meteor', 'cannon', 'pyro', 'bomber'].forEach((id) => D.give(id));
    D.cmd({ c: 'myth', id: 'dragon' });
    ['thunder', 'voidmage', 'casinoking', 'stormlord', 'chrono'].forEach((id) => D.give(id));
    const ss = g.players[0].slots.findIndex((s) => s.u && s.u !== 'dragon'); D.cmd({ c: 'sell', s: ss });
    const fr = g.players[0].slots.findIndex((s) => s.u), to = g.players[0].slots.findIndex((s) => !s.u); D.cmd({ c: 'move', from: fr, to });
    D.cmd({ c: 'gamble', tier: 'epic' }); D.cmd({ c: 'gamble', tier: 'epic' });
    D.cmd({ c: 'upgrade', k: 'basic' }); D.cmd({ c: 'upgrade', k: 'luck' });
    D.cmd({ c: 'hunt', tier: 0 });
    const gs = g.players[0].slots.findIndex((s) => s.u && s.u !== 'dragon' && s.u !== 'voidmage'); D.cmd({ c: 'gift', s: gs });
    D.cmd({ c: 'emote', e: 2 });
    D.cmd({ c: 'speed', v: 3 });
  });
  await sleep(1500);
  // lucky box on the next wave, then open it
  await A(() => { const g = UB.debug.game(); g.nextBoxIn = 1; UB.debug.wave(4); });
  await sleep(300);
  await A(() => UB.debug.cmd({ c: 'box' }));
  await H.waitFor(page, () => window.__aev.skill > 0 && window.__aev.chain > 0 && window.__aev.coin > 0, null, 12000);   // myth actives fire
  await A(() => { UB.debug.cmd({ c: 'summon' }); const g = UB.debug.game(); g.players[0].coins = 0; UB.debug.cmd({ c: 'summon' }); });   // err
  // boss: warning → boss wave (boss music) → 보스 집중 → next normal wave (game music)
  // (boards cleared so the boss survives until 보스 집중)
  await A(() => { const g = UB.debug.game(); g.players.forEach((P) => { P.mons.length = 0; P.slots.forEach((sl) => { sl.u = null; sl.n = 0; }); }); UB.debug.bot(1, false); UB.debug.wave(9); g.wave.t = 3.6; });
  await H.waitFor(page, () => window.__aev.bossWarn > 0, null, 8000);
  await H.waitFor(page, () => UB.App.game().wave.boss, null, 8000);
  await sleep(1200);
  const mBoss = await A(() => UB.Audio.currentMusic());
  S.check(mBoss === 'boss', 'boss wave: boss music', mBoss);
  await A(() => { UB.debug.game().wave.t = 15.6; });
  await H.waitFor(page, () => window.__aev.bossFocus > 0, null, 8000);
  await A(() => UB.debug.give('dragon', 3));                   // now hurt the boss: 킹슬라임 splits at 50 %, then dies
  await H.waitFor(page, () => window.__aev.bossSkill > 0, null, 10000);
  await sleep(1500);
  await A(() => { UB.debug.bot(1, true); UB.debug.wave(11); });
  await sleep(2500);
  const mBack = await A(() => UB.Audio.currentMusic());
  S.check(mBack === 'game', 'next normal wave: back to game music', mBack);
  // pause muffles the music; resume
  await A(() => UB.debug.cmd({ c: 'pause', v: true }));
  await sleep(200);
  const pz = await A(() => ({ p: UB.Audio.stats().paused, m: UB.Audio.currentMusic() }));
  await A(() => UB.debug.cmd({ c: 'pause', v: false }));
  await sleep(200);
  const upz = await A(() => UB.Audio.stats().paused);
  S.check(pz.p === true && pz.m === 'game' && upz === false, 'pause muffles the music, resume restores it', [pz, upz]);
  // hidden tab: context suspended (game auto-pauses), visible: running again
  await A(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(400);
  const hid = await A(() => ({ ctx: UB.Audio.stats().state, paused: UB.App.game().paused }));
  await A(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(400);
  const vis = await A(() => UB.Audio.stats().state);
  S.check(hid.ctx === 'suspended' && hid.paused && vis === 'running', 'hidden tab: audio suspended + game paused; visible: audio running', [hid, vis]);
  await A(() => UB.debug.cmd({ c: 'pause', v: false }));
  await sleep(2500);                                           // let skills / chains / boss skills / coins happen

  // pause menu → 나가기 = quit: no defeat stinger, back to the menu theme, never muffled
  if (await A(() => !!(UB.UI.selection() || UB.UI.panelOpen()))) await page.keyboard.press('Escape');
  await page.click('[data-act="hud-pause"]');
  await sleep(200);
  await page.click('[data-act="pz-quit"]');
  await page.click('[data-act="md-ok"]');
  await H.waitFor(page, () => UB.App.state() === 'menu', null, 6000);
  await sleep(600);
  const mq = await A(() => ({ m: UB.Audio.currentMusic(), p: UB.Audio.stats().paused, end: window.__aev.end || 0, sample: window.__asample.end }));
  S.check(mq.m === 'menu' && mq.p === false && mq.sample && mq.sample.reason === 'quit', '나가기 while paused → menu music, un-muffled (quit end is silent)', mq);
  // every event type reached UB.Audio.onEvent and routes to sound
  const cov = await A((all) => {
    const T = UB.Audio._test, seen = window.__aev, sm = window.__asample, out = { missing: [], silent: [], partner: [] };
    for (const t of all) {
      if (!seen[t]) { out.missing.push(t); continue; }
      if (t === 'end') continue;                                // checked below
      const r = T.route(sm[t], 0);
      if (!r.length && !(sm[t].p === 1 && (t === 'spawn' || t === 'err' || t === 'move' || t === 'box'))) out.silent.push(t + ':' + JSON.stringify(sm[t]).slice(0, 80));
    }
    for (const t of ['atk', 'hit', 'kill', 'summon', 'merge', 'sell', 'chain', 'aoe']) {
      const ev = Object.assign({}, sm[t] || { t }, { p: 1 }), r = T.route(ev, 0);
      if (r.some((x) => !x.partner)) out.partner.push(t);
    }
    out.counts = seen;
    return out;
  }, ALL);
  S.check(cov.missing.length === 0, 'every sim event type reached UB.Audio.onEvent (' + ALL.length + ' types)', cov.missing.length ? 'missing: ' + cov.missing.join(',') : cov.counts);
  S.check(cov.silent.length === 0, 'every received event type routes to a sound', cov.silent.join(' | '));
  S.check(cov.partner.length === 0, 'partner-field events use the attenuated partner bus', cov.partner.join(','));

  // victory + defeat stingers, result → 메인 → menu theme
  await H.startFromTitle(page, 'solo', 'easy');
  await H.waitFor(page, () => UB.App.game().phase === 'playing', null, 8000);
  await A(() => UB.debug.win());
  await sleep(700);
  const mWin = await A(() => UB.Audio.currentMusic());
  await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
  await page.click('[data-act="rs-restart"]');
  await H.waitFor(page, () => UB.App.state() === 'game' && UB.App.game().phase === 'ready', null, 6000);
  await sleep(300);
  const mRe = await A(() => UB.Audio.currentMusic());
  await H.waitFor(page, () => UB.App.game().phase === 'playing', null, 8000);
  await A(() => UB.debug.lose());
  await sleep(700);
  const mLose = await A(() => UB.Audio.currentMusic());
  await H.waitFor(page, () => UB.UI.current() === 'result', null, 6000);
  const menuBtn = await page.$('[data-act="rs-menu"]');
  if (menuBtn) await menuBtn.click();
  await H.waitFor(page, () => UB.UI.current() === 'title', null, 6000);
  await sleep(300);
  const mMenu = await A(() => UB.Audio.currentMusic());
  S.check(mWin === 'victory' && mRe === 'game' && mLose === 'defeat' && mMenu === 'menu', 'victory → 다시하기 (game) → defeat → 메인 (menu)', [mWin, mRe, mLose, mMenu]);

  // ── 3x late co-op storm: voice / node accounting ──
  await H.startFromTitle(page, 'ai', 'normal');
  await H.waitFor(page, () => UB.App.game().phase === 'playing', null, 8000);
  await A(() => {
    const D = UB.debug;
    D.wave(35);
    const ids = ['windarcher', 'meteor', 'icequeen', 'stormlord', 'fortune', 'dragon', 'zeus', 'assassin', 'casinoking', 'plague',
      'paladin', 'voidmage', 'meteor', 'windarcher', 'icequeen', 'stormlord', 'dragon', 'zeus'];   // (no 시간술사: its time-stop ducks every 8 s)
    for (const p of [0, 1]) for (const id of ids) D.give(id, 3, p);
    D.speed(3);
    UB.Audio._test.resetStats();
  });
  const samples = [], t0 = Date.now();
  const clock0 = await A(() => ({ c: UB.Audio._test.ctx().currentTime, w: performance.now() }));
  let duckRow = null;
  while (Date.now() - t0 < SECS * 1000) {
    await A(() => { const g = UB.App.game(); for (const p of [0, 1]) { const n = 85 - UB.Sim.monsterCount(g, p); if (n > 0) UB.debug.spawn('slime', n, p); } });
    samples.push(await A(() => { const s = UB.Audio.stats(); return { v: s.voices, lv: s.liveVoices, n: s.nodes, held: s.heldNodes, tr: s.tracks, played: s.played, dropped: s.dropped, partner: s.partnerPlayed, i: s.intensity }; }));
    if (!duckRow && Date.now() - t0 > SECS * 500) {           // halfway: a 신화 강림 in the middle of the storm
      duckRow = await A(async () => {
        const D = UB.debug, g = D.game(), P = g.players[0], w = (ms) => new Promise((r) => setTimeout(r, ms));
        for (const id of ['icequeen', 'fortune', 'plague', 'paladin']) { const s = P.slots.findIndex((x) => x.u === id); for (let k = 0; k < 3; k++) D.cmd({ c: 'sell', s }); }
        ['windarcher', 'sniper', 'crossbow', 'archer'].forEach((id) => D.give(id));
        const before = UB.Audio.stats();
        const r = D.cmd({ c: 'myth', id: 'assassin' });
        await w(250);
        const during = UB.Audio.stats();
        await w(4200);
        const after = UB.Audio.stats();
        return { ok: r && r.ok, before: [before.combatDuck, before.musicDuck], during: [during.combatDuck, during.musicDuck], after: [after.combatDuck, after.musicDuck] };
      });
    }
    await sleep(500);
  }
  const clock1 = await A(() => ({ c: UB.Audio._test.ctx().currentTime, w: performance.now() }));
  const ratio = (clock1.c - clock0.c) / ((clock1.w - clock0.w) / 1000);
  const maxV = Math.max(...samples.map((s) => s.v)), maxN = Math.max(...samples.map((s) => s.n)), last = samples[samples.length - 1];
  const half = Math.floor(samples.length / 2), avgN1 = samples.slice(2, half).reduce((a, s) => a + s.held, 0) / Math.max(1, half - 2), avgN2 = samples.slice(half).reduce((a, s) => a + s.held, 0) / Math.max(1, samples.length - half);
  console.log('  stats samples (voices/held nodes): ' + samples.map((s) => s.v + '/' + s.held).join(' '));
  console.log('  storm totals: played ' + last.played + ', dropped ' + last.dropped + ', partner-bus voices ' + last.partner + ', clock x' + ratio.toFixed(3));
  S.check(maxV <= 40 && samples.every((s) => s.lv <= 60), '3x late co-op: voices within the hard cap', { maxVoices: maxV, maxLive: Math.max(...samples.map((s) => s.lv)) });
  const steady = Math.max(...samples.slice(6).map((s) => s.n));   // after the 108-summon setup burst
  S.check(maxN < 2400 && steady < 1100 && avgN2 < avgN1 * 1.5 + 60, '3x late co-op: audio nodes bounded (budget), steady, not growing',
    { maxActive: maxN, steadyMax: steady, heldFirstHalf: Math.round(avgN1), heldSecondHalf: Math.round(avgN2) });
  S.check(ratio > 0.95 && last.partner > 0 && last.played > 200, '3x late co-op: audio clock real time, partner bus in use', { clock: +ratio.toFixed(3), played: last.played, partner: last.partner });
  S.check(duckRow && duckRow.ok && duckRow.during[0] < 0.35 && duckRow.during[1] < 0.35 && duckRow.after[0] > 0.9 && duckRow.after[1] > 0.9,
    '신화 강림 in the storm ducks combat + music, both recover', duckRow);
  // tidy: quit to the title
  await A(() => UB.debug.cmd({ c: 'pause', v: true }));
});
