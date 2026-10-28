#!/usr/bin/env node
/* e2e — P2P co-op connection-state / lobby / rematch regressions, through index.html with two pages of ONE browser
 * profile ('같은 기기', local transport; the guest runs ?lag=120&jitter=40, RTT ≈ 160 ms).
 *   · both tabs share one saved nickname → the host shows the guest as "<name> 2P" (lobby plates + game names)
 *   · guest "연결이 불안정해요" hint: not before the first snapshot is 1.5 s late, still shown when snapshots really stop,
 *     never after the game ended (result screen) and the badge clears
 *   · guest double taps on the lucky box / a hunt card while the first command is in flight → one result, no error
 *   · guest back in the lobby first → its status follows when the host comes back
 *   · guest 메인 on the result → fresh lobby; it rejoins while the host is still on the result → host 대기실로 keeps it
 *   · host 메인 on the result, host pause 나가기, guest host-lost dialog → every lobby starts fresh (no dead code)
 *   · guest dropped → AI takes over → the host can pause, a hidden tab auto-pauses (also when it drops while hidden)
 *   node unbbal/tests/e2e-coop.js [--shots=DIR]      PORT env (default 8110) */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-coop');
const SHOTS = H.shotsDir('coop');
const LAG = '&lag=120&jitter=40';
const UNSTABLE = /연결이 불안정해요/;

async function page(ctx, label, url) {
  const p = await S.page(label, url, { ctx });
  p.setDefaultTimeout(8000);
  return p;
}
async function hostRoom(A) {
  if (await A.evaluate(() => UB.UI.current() !== 'lobby')) await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="local"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => UB.debug.net().code && UB.UI.lobby().code, null, 15000);
  return A.evaluate(() => UB.debug.net().code);
}
async function joinTyped(B, code) {
  if (await B.evaluate(() => UB.UI.current() !== 'lobby')) await B.click('[data-act="title-p2p"]');
  await B.click('[data-act="lb-method"][data-arg="local"]');
  await B.fill('.scr-lobby [data-ref="joinCode"]', code);
  await B.click('.lb-join-code [data-act="lb-join"]');
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
}
async function readyAndStart(A, B, held) {
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest && !document.querySelector('.scr-lobby [data-ref="mainBtn"]').disabled, null, 8000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  // held: the host defers its snapshots, so the guest's view stays empty for now
  await H.waitFor(B, (held) => UB.App.state() === 'game' && UB.App.game() && (held || UB.App.game().players.length === 2), held, 10000);
  await H.waitFor(A, () => UB.App.state() === 'game', null, 5000);
}
/** guest page: log every Render.setNet call + the time the game screen opened */
async function spyNet(B) {
  await B.evaluate(() => {
    if (window.__net) return;
    window.__net = [];
    const orig = UB.Render.setNet;
    UB.Render.setNet = function (o) {
      window.__net.push({ t: performance.now(), u: o ? o.unstable : null, app: UB.App.state(), st: UB.debug.net().state });
      return orig.apply(this, arguments);
    };
    UB.bus.on('ui:screen', (n) => { if (n === 'game') window.__gameAt = performance.now(); });
  });
}
const lobbyModel = (P) => P.evaluate(() => { const L = UB.UI.lobby(); return { role: L.role, peer: L.peer, code: L.code, status: L.status, net: UB.debug.net().role }; });
const fresh = (m) => !m.role && !m.peer && !m.code && !m.net;
async function lose(A, B) {
  await A.evaluate(() => UB.debug.lose());
  await H.waitFor(A, () => UB.UI.current() === 'result', null, 6000);
  await H.waitFor(B, () => UB.UI.current() === 'result', null, 6000);
}
async function hostLostToTitle(B) {
  await H.waitFor(B, () => !document.querySelector('.modal').classList.contains('hide'), null, 15000);
  const dlg = await B.evaluate(() => document.querySelector('.modal').textContent);
  await B.click('[data-act="md-ok"]');
  await H.waitFor(B, () => UB.UI.current() === 'title' && !UB.App.game(), null, 5000);
  return dlg;
}
const setHidden = (P, v) => P.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);

S.run(async () => {
  const ctx = await S.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const A = await page(ctx, 'host', '?debug=1&mute=1');
  await A.evaluate(() => UB.Save.save());                                   // the save exists → both tabs load one name
  const code = await hostRoom(A);
  const B = await page(ctx, 'guest', '?debug=1&mute=1&join=' + code + '&m=local' + LAG);
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  await H.waitFor(A, () => UB.UI.lobby().peer, null, 10000);

  // ── same nickname on both tabs → the host labels its guest "… 2P" ──
  const nm = await Promise.all([A.evaluate(() => UB.Save.data.name), B.evaluate(() => UB.Save.data.name)]);
  const plates = await A.evaluate(() => [document.querySelector('.scr-lobby [data-ref="plHostName"]').textContent, document.querySelector('.scr-lobby [data-ref="plGuestName"]').textContent]);
  S.check(nm[0] === nm[1] && plates[0] === nm[0] && plates[1] !== plates[0] && plates[1] === nm[0] + ' 2P', 'same device, one saved name → host lobby shows the guest as "name 2P"', { saved: nm, plates });
  await A.screenshot({ path: SHOTS + '/lobby-host-same-name.png' });

  // ── game 1: the host's first snapshots are held back 2.6 s ──
  await spyNet(B); await H.record(B); await H.record(A);
  await A.evaluate(() => { UB.Net.sessionConfig.BACKLOG_BYTES = -1; });   // every non-forced snapshot is deferred
  await readyAndStart(A, B, true);
  await sleep(2600);
  await A.evaluate(() => { UB.Net.sessionConfig.BACKLOG_BYTES = 256 * 1024; });
  await H.waitFor(B, () => UB.App.game().players.length === 2 && UB.debug.net().stats.snapsRecv > 3, null, 5000);
  await sleep(1300);
  const st = await B.evaluate(() => { const g = window.__gameAt, on = window.__net.filter((r) => r.u === true); return { first: on.length ? Math.round(on[0].t - g) : null, n: on.length, last: window.__net[window.__net.length - 1].u }; });
  S.check(st.first !== null && st.first >= 1450 && st.first <= 2700, 'no snapshot yet: "불안정" only once 1.5 s pass without one (not at once)', st);
  S.check(st.last === false, '… and it clears when snapshots flow again', st);
  S.check((await H.seen(B)).toasts.filter((t) => UNSTABLE.test(t)).length === 1, '… one "연결이 불안정해요" toast for that stall', (await H.seen(B)).toasts.filter((t) => UNSTABLE.test(t)));
  const gn = await Promise.all([A.evaluate(() => UB.App.game().players.map((p) => p.name)), B.evaluate(() => UB.App.game().players.map((p) => p.name))]);
  S.check(gn[0][0] !== gn[0][1] && gn[0][1] === nm[0] + ' 2P' && JSON.stringify(gn[0]) === JSON.stringify(gn[1]), 'in-game names distinct on both sides', gn);

  // ── guest double taps while the first command is in flight ──
  await H.waitFor(A, () => UB.App.game().phase === 'playing', null, 8000);
  await A.evaluate(() => { UB.debug.coins(500, 1); UB.debug.wave(2); UB.debug.game().nextBoxIn = 99; });   // no natural boxes
  await B.evaluate(() => { window.__sim = []; UB.bus.on('sim', (e) => { if (e.p === 1 && (e.t === 'box' || e.t === 'err' || e.t === 'hunt')) window.__sim.push(e.t + ':' + (e.st || e.msg)); }); });
  const boxRes = [];
  for (let trial = 0; trial < 3; trial++) {
    await B.evaluate(() => { window.__sim.length = 0; });
    const id = await A.evaluate((tr) => { const g = UB.debug.game(), P = g.players[1]; P.box = { id: g.nextId++, x: 730, y: 150 + tr * 60, t: 8 }; return P.box.id; }, trial);
    await H.waitFor(B, () => !!UB.App.game().players[1].box, null, 3000);
    await sleep(120);
    const c0 = await B.evaluate(() => UB.debug.net().stats.cmdsSent);
    const pos = await B.evaluate(() => { const b = UB.App.game().players[1].box, r = UB.Render.fieldRect(1), q = UB.Render.fieldToScreen(1, b.x, b.y); return { x: q.x, y: q.y - 18 * r.scale }; });
    await B.mouse.click(pos.x, pos.y); await sleep(150); await B.mouse.click(pos.x, pos.y);
    await sleep(1400);
    const ev = await B.evaluate(() => window.__sim.slice());
    boxRes.push({ ev, sent: (await B.evaluate(() => UB.debug.net().stats.cmdsSent)) - c0, left: await A.evaluate((id) => { const b = UB.debug.game().players[1].box; return !!b && b.id === id; }, id) });
  }
  S.check(boxRes.every((r) => r.ev.join() === 'box:open' && r.sent === 1 && !r.left), 'guest double tap on the lucky box → opened once (1 command sent), no "열 수 있는 상자가 없어요"', boxRes);
  await B.evaluate(() => { window.__seen.toasts.length = 0; window.__sim.length = 0; });
  await B.click('[data-act="dk"][data-arg="hunt"]');
  await H.waitFor(B, () => { const b = document.querySelector('[data-act="hunt"][data-arg="0"]'); return b && !b.disabled && b.getBoundingClientRect().width > 0; }, null, 4000);
  await B.click('[data-act="hunt"][data-arg="0"]'); await sleep(150); await B.click('[data-act="hunt"][data-arg="0"]', { force: true });
  await sleep(1500);
  const ht = (await H.seen(B)).toasts, hs = await A.evaluate(() => !!UB.debug.game().players[1].hunt.active), hev = await B.evaluate(() => window.__sim.slice());
  S.check(hev.join() === 'hunt:spawn' && ht.some((x) => /등장/.test(x)) && !ht.some((x) => /이미 사냥 중/.test(x)) && hs, 'guest double tap on a hunt card → one hunt, no "이미 사냥 중이에요!"', { hev, ht });
  await B.screenshot({ path: SHOTS + '/guest-hunt-double-tap.png' });
  if (await B.evaluate(() => !!UB.UI.panelOpen())) await B.keyboard.press('Escape');

  // ── game 1 ends: no false "불안정" on the result screen ──
  await B.evaluate(() => { window.__net.length = 0; window.__seen.toasts.length = 0; });
  await lose(A, B);
  await sleep(3500);
  const post = await B.evaluate(() => ({ on: window.__net.filter((r) => r.u === true).length, calls: window.__net.length, last: window.__net.length ? window.__net[window.__net.length - 1] : null, st: UB.debug.net().state }));
  S.check(post.on === 0 && post.last && post.last.u === false && post.st === 'ended', 'game over (session ended) → no "불안정" badge, cleared state pushed', post);
  S.check(!(await H.seen(B)).toasts.some((t) => UNSTABLE.test(t)), '… and no "연결이 불안정해요" toast on the result screen', (await H.seen(B)).toasts);
  await B.screenshot({ path: SHOTS + '/guest-result.png' });

  // ── guest goes back to the lobby first, then the host ──
  await B.click('[data-act="rs-restart"]');
  await H.waitFor(B, () => UB.UI.current() === 'lobby', null, 4000);
  const s1 = await B.evaluate(() => UB.UI.lobby().status);
  await A.click('[data-act="rs-restart"]');
  await H.waitFor(B, () => UB.debug.net().state === 'lobby', null, 5000);
  await sleep(300);
  const s2 = await B.evaluate(() => UB.UI.lobby().status);
  S.check(/돌아오기를 기다리는/.test(s1) && /돌아왔어요/.test(s2), 'guest waiting in the lobby → status follows the host coming back', [s1, s2]);
  await readyAndStart(A, B);

  // ── game 2: guest 메인 on the result → fresh lobby; rejoins while the host is still on the result ──
  await sleep(800);
  await lose(A, B);
  await B.click('[data-act="rs-menu"]');
  await H.waitFor(B, () => UB.UI.current() === 'title', null, 4000);
  await H.waitFor(A, () => !UB.UI.lobby().peer, null, 6000);            // host (on its result screen) saw the guest leave
  await B.click('[data-act="title-p2p"]');
  const gl = await lobbyModel(B);
  const tabs = await B.evaluate(() => Array.from(document.querySelectorAll('.scr-lobby [data-act="lb-method"]')).map((b) => b.disabled));
  S.check(fresh(gl) && !tabs.every(Boolean), 'guest 메인 on the result → 친구와 협동 opens a fresh lobby', { gl, tabs });
  await joinTyped(B, code);
  S.check(await A.evaluate(() => UB.App.state() === 'result' && UB.debug.net().state === 'lobby'), 'guest rejoined the same code while the host is on the result');
  await A.click('[data-act="rs-restart"]');
  await H.waitFor(A, () => UB.UI.current() === 'lobby', null, 4000);
  await sleep(300);
  const hl = await A.evaluate(() => { const L = UB.UI.lobby(); return { peer: L.peer, status: L.status, guestPlate: document.querySelector('.scr-lobby [data-ref="plGuestName"]').textContent }; });
  S.check(!!hl.peer && /들어왔어요/.test(hl.status) && hl.guestPlate === hl.peer, 'host 대기실로 keeps the guest that already rejoined', hl);
  await readyAndStart(A, B);
  S.check(true, '… and the next game starts');

  // ── game 3: host 메인 on the result → fresh lobby on both ──
  await sleep(800);
  await lose(A, B);
  await A.click('[data-act="rs-menu"]');
  await H.waitFor(A, () => UB.UI.current() === 'title', null, 4000);
  const dlg3 = await hostLostToTitle(B);
  await A.click('[data-act="title-p2p"]'); await B.click('[data-act="title-p2p"]');
  const l3 = await Promise.all([lobbyModel(A), lobbyModel(B)]);
  S.check(/호스트/.test(dlg3) && fresh(l3[0]) && fresh(l3[1]), 'host 메인 on the result → guest dialog; both lobbies open fresh', l3);
  await A.screenshot({ path: SHOTS + '/host-lobby-after-menu.png' });

  // ── game 4: host pause 나가기 mid-game → fresh lobby on both ──
  const code4 = await hostRoom(A);
  await B.click('[data-act="lb-method"][data-arg="local"]');
  await B.fill('.scr-lobby [data-ref="joinCode"]', code4);
  await B.click('.lb-join-code [data-act="lb-join"]');
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  await readyAndStart(A, B);
  await sleep(1200);
  await A.click('[data-act="hud-pause"]'); await A.click('[data-act="pz-quit"]'); await A.click('[data-act="md-ok"]');
  await H.waitFor(A, () => UB.UI.current() === 'title', null, 4000);
  await hostLostToTitle(B);
  await A.click('[data-act="title-p2p"]'); await B.click('[data-act="title-p2p"]');
  const l4 = await Promise.all([lobbyModel(A), lobbyModel(B)]);
  S.check(fresh(l4[0]) && fresh(l4[1]), 'host pause 나가기 / guest host-lost dialog → both lobbies open fresh', l4);

  // ── game 5: guest drops while the host tab is hidden → AI takes over, the run pauses ──
  const code5 = await hostRoom(A);
  await B.click('[data-act="lb-method"][data-arg="local"]');
  await B.fill('.scr-lobby [data-ref="joinCode"]', code5);
  await B.click('.lb-join-code [data-act="lb-join"]');
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 15000);
  await readyAndStart(A, B);
  await H.waitFor(A, () => UB.App.game().phase === 'playing', null, 8000);
  await setHidden(A, true);
  const k0 = await A.evaluate(() => UB.App.game().tick);
  await sleep(1200);
  const k1 = await A.evaluate(() => ({ t: UB.App.game().tick, paused: UB.App.game().paused }));
  S.check(k1.t > k0 + 20 && !k1.paused, 'hidden host with a guest keeps simulating', [k0, k1]);
  await B.close();
  await H.waitFor(A, () => UB.debug.net().takeover, null, 15000);
  await sleep(300);
  const k2 = await A.evaluate(() => ({ t: UB.App.game().tick, paused: UB.App.game().paused, offline: UB.App.game().offline }));
  await sleep(1500);
  const k3 = await A.evaluate(() => UB.App.game().tick);
  S.check(k2.paused && k2.offline && k3 === k2.t, 'guest dropped while hidden → AI takes over and the hidden run pauses', [k2, k3]);
  await setHidden(A, false);
  await sleep(300);
  S.check(await A.evaluate(() => UB.App.game().paused), 'back to the tab: still paused (like solo)');
  const r1 = await A.evaluate(() => UB.debug.cmd({ c: 'pause', v: false }));
  await sleep(600);
  const k4 = await A.evaluate(() => ({ t: UB.App.game().tick, paused: UB.App.game().paused }));
  const r2 = await A.evaluate(() => UB.debug.cmd({ c: 'pause', v: true }));
  const k5 = await A.evaluate(() => UB.App.game().paused);
  await A.screenshot({ path: SHOTS + '/host-takeover-paused.png' });
  await A.evaluate(() => UB.debug.cmd({ c: 'pause', v: false }));
  S.check(r1.ok && !k4.paused && k4.t > k3 && r2.ok && k5, 'after the takeover the host can pause / resume (sim accepts pause)', { r1, k4, r2, k5 });
  // the same through the real UI: the takeover game gets the solo pause card (not the online 메뉴), 계속하기 resumes,
  // ⏸ really pauses, P resumes; 다시 시작 stays hidden (it is still a p2p game)
  const pz = () => A.evaluate(() => {
    const o = document.querySelector('#ui .overlay.pause'), g = UB.App.game();
    return { on: !o.classList.contains('hide'), title: o.querySelector('[data-ref=pzTitle]').textContent,
      restart: !o.querySelector('[data-act=pz-restart]').classList.contains('hide'), paused: g.paused, t: g.tick };
  });
  await A.evaluate(() => UB.debug.cmd({ c: 'pause', v: true }));
  await sleep(300);
  const u0 = await pz();
  await A.click('[data-act="pz-resume"]'); await sleep(600);
  const u1 = await pz();
  await A.click('[data-act="hud-pause"]'); await sleep(300);
  const u2 = await pz();
  await sleep(500);
  const u2b = await pz();
  await A.keyboard.press('KeyP'); await sleep(500);
  const u3 = await pz();
  S.check(u0.on && u0.paused && u0.title === '일시정지' && !u0.restart && !u1.on && !u1.paused && u1.t > u0.t &&
    u2.on && u2.paused && u2b.t === u2.t && !u3.on && !u3.paused,
    'takeover game, real UI: solo pause card, 계속하기 resumes, ⏸ pauses for real, P resumes, no 다시 시작', { u0, u1, u2, u2b, u3 });
  await setHidden(A, true);
  await sleep(300);
  const k6 = await A.evaluate(() => ({ t: UB.App.game().tick, paused: UB.App.game().paused }));
  await sleep(1200);
  const k7 = await A.evaluate(() => UB.App.game().tick);
  await setHidden(A, false);
  S.check(k6.paused && k7 === k6.t, 'takeover game: a hidden tab auto-pauses like solo (no background timer)', [k6, k7]);
  await A.close();
  await ctx.close();
  console.log('screenshots: ' + SHOTS);
});
