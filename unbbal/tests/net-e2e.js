#!/usr/bin/env node
/* NET end-to-end test (Playwright, two pages in one browser context, real transports).
 *   'local' + 'manual': connect → lobby/start handshake → 20 s of cmds/snaps (order checked) → 200 KB both ways
 *                       → RTT → remote page closed → version mismatch → silent link (heartbeat timeout)
 *   'peer'            : PeerJS cloud is unreachable in the sandbox → must fail gracefully with Korean errors ≤ 15 s
 * Usage: node unbbal/tests/net-e2e.js [--only local|manual|peer] [--game-ms 20000]
 * Starts tools/serve.js on PORT (default 8104) if nothing is listening there. */
'use strict';
const path = require('path');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..');
const PORT = +(process.env.PORT || 8104);
const URL = 'http://localhost:' + PORT + '/dev/net-test.html';
const argv = process.argv.slice(2);
const ONLY = argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : null;
const GAME_MS = argv.includes('--game-ms') ? +argv[argv.indexOf('--game-ms') + 1] : 20000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const consoleErrors = [];
let server = null;

function check(cond, label, value) {
  results.push({ ok: !!cond, label, value });
  console.log((cond ? '  ok   ' : '  FAIL ') + label + (value !== undefined ? '  → ' + value : ''));
  return !!cond;
}
async function ensureServer() {
  try { const r = await fetch(URL); if (r.ok) return; } catch (e) { /* start it */ }
  server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    await sleep(100);
    try { const r = await fetch(URL); if (r.ok) return; } catch (e) { /* retry */ }
  }
  throw new Error('dev server did not start on ' + PORT);
}
const NETWORK_NOISE = /WebSocket connection to|net::ERR_|Failed to load resource|0\.peerjs\.com|ERR_TUNNEL|ERR_PROXY|ERR_NAME/;
async function openPage(ctx, name, allowNetworkNoise, setup) {
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (allowNetworkNoise && NETWORK_NOISE.test(t)) return;
    consoleErrors.push(name + ': ' + t);
  });
  page.on('pageerror', (e) => consoleErrors.push(name + ' pageerror: ' + e.message));
  await page.goto(URL);
  await page.waitForFunction(() => window.NetHarness && window.UB && UB.Net);
  if (setup) await setup(page);
  return page;
}
const P0 = 'NetHarness.panels[0]';
const ev = (page, body, arg) => page.evaluate(new Function('arg', 'return (async () => { const P = ' + P0 + '; ' + body + ' })()'), arg);
const summary = (page) => page.evaluate(() => NetHarness.panels[0].summary());
async function waitFor(fn, ms, label) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('timeout (' + ms + ' ms) waiting for ' + label);
    await sleep(50);
  }
}

async function connect(method, A, B, opts) {
  opts = opts || {};
  const t0 = Date.now();
  await ev(A, 'P.el.querySelector(".name").value = "방장님";');
  await ev(B, 'P.el.querySelector(".name").value = "손님";');
  const code = await ev(A, 'return P.host(arg);', method);
  if (opts.guestVersion) await ev(B, 'P.el.querySelector(".ver").value = arg;', opts.guestVersion);
  const r = await ev(B, 'return P.join(arg[0], arg[1]);', [method, code]);
  if (method === 'manual') {
    if (opts.acceptDelay) await sleep(opts.acceptDelay);
    await ev(A, 'return P.acceptAnswer(arg);', r.answer);
  }
  return { code, answer: r.answer, t0 };
}
async function lobbyBoth(A, B, ms) {
  try {
    await waitFor(async () => (await summary(A)).state === 'lobby' && (await summary(B)).state === 'lobby', ms || 15000, 'both in lobby');
  } catch (e) {
    const brief = (x) => JSON.stringify({ state: x.state, statuses: x.rec.statuses.map((s) => s.msg), errors: x.rec.errors, close: x.rec.close });
    throw new Error(e.message + '\n    host: ' + brief(await summary(A)) + '\n    guest: ' + brief(await summary(B)));
  }
}

async function scenario(browser, method, sopts) {
  sopts = sopts || {};
  const L = sopts.label || method;
  const gameMs = sopts.gameMs || GAME_MS;
  const open = (ctx, name) => openPage(ctx, name, false, sopts.setup);
  console.log('\n── ' + L + ' ──');
  const ctx = await browser.newContext();
  const A = await open(ctx, L + ':A(host)');
  const B = await open(ctx, L + ':B(guest)');

  // 1) connect + handshake
  const c = await connect(method, A, B);
  await lobbyBoth(A, B);
  const tConnect = Date.now() - c.t0;
  let a = await summary(A), b = await summary(B);
  check(a.peerName === '손님' && b.peerName === '방장님', L + ': hello/welcome names exchanged', a.peerName + ' ↔ ' + b.peerName);
  check(true, L + ': connected + handshake', tConnect + ' ms' + (method === 'manual' ? ' (incl. 2× ICE gathering, blob ' + c.code.length + '/' + c.answer.length + ' chars)' : ' (code ' + c.code + ')'));

  // 2) lobby sync + start
  await ev(A, 'P.session.setDiff("hard");');
  await waitFor(async () => (await summary(B)).lobby.diff === 'hard', 3000, 'diff sync');
  await ev(B, 'P.session.setReady(true);');
  await waitFor(async () => (await summary(A)).lobby.ready.guest === true, 3000, 'ready sync');
  const startInfo = await ev(A, 'return P.startGame(777);');
  await waitFor(async () => (await summary(B)).rec.start, 3000, 'guest start');
  b = await summary(B);
  check(b.rec.start.seed === 777 && b.rec.start.diff === 'hard' && startInfo.seed === 777 && b.state === 'game',
    L + ': lobby diff/ready sync + start{seed,diff,names}', JSON.stringify(b.rec.start));

  // 3) 20 s game: host streams 20 Hz snapshots (200 monsters), guest sends a cmd every 100 ms
  await ev(B, 'P.autoCmd(100);');
  const rtts = [];
  const tg = Date.now();
  while (Date.now() - tg < gameMs) {
    await sleep(2000);
    const [sa, sb] = [await summary(A), await summary(B)];
    rtts.push([sa.rtt, sb.rtt]);
  }
  await ev(B, 'clearInterval(P.autoTimer);');
  await sleep(400);
  const hostEv = await ev(A, 'clearInterval(P.simTimer); P.session.flush(P.fake, true); return { evI: P.fake.evI, snaps: P.session.stats.snapsSent, deferred: P.session.stats.snapsDeferred };');
  await sleep(500);
  a = await summary(A); b = await summary(B);
  const secs = gameMs / 1000;
  check(b.rec.snaps >= secs * 20 * 0.9 && b.rec.snapGaps === 0 && b.rec.snaps === hostEv.snaps,
    L + ': snapshots received in order, no gaps', b.rec.snaps + ' snaps in ' + secs + ' s (host sent ' + hostEv.snaps + ', ' + b.rec.snapHz + ' Hz, ~' + (b.rec.snapBytes / 1024).toFixed(1) + ' KB each, deferred ' + hostEv.deferred + ')');
  check(b.rec.evOrderOk && b.rec.evCount === hostEv.evI, L + ': batched events complete + ordered', b.rec.evCount + '/' + hostEv.evI);
  check(a.rec.cmdOrderOk && a.rec.cmdsRecv === b.rec.cmdK && a.rec.cmdsRecv >= secs * 10 * 0.85,
    L + ': guest cmds complete + ordered', a.rec.cmdsRecv + '/' + b.rec.cmdK);
  check(b.rec.alphaN > 100 && b.rec.alphaMin >= 0 && b.rec.alphaMax <= 1, L + ': interpolation alpha sane',
    'min ' + b.rec.alphaMin.toFixed(2) + ' avg ' + (b.rec.alphaAvg || 0).toFixed(2) + ' max ' + b.rec.alphaMax.toFixed(2) + ' over ' + b.rec.alphaN + ' frames');
  const rttA = rtts.map((r) => r[0]), rttB = rtts.map((r) => r[1]);
  check(a.rtt > 0 && b.rtt > 0 && a.rtt < 1000 && b.rtt < 1000, L + ': RTT reported (smoothed)',
    'host ' + a.rtt + ' ms, guest ' + b.rtt + ' ms; samples host [' + rttA.join(',') + '] guest [' + rttB.join(',') + ']');

  // 4) 200 KB both directions
  const bl1 = await ev(A, 'return P.blast(200);');
  const bl2 = await ev(B, 'return P.blast(200);');
  b = await summary(B); a = await summary(A);
  const inB = b.rec.blasts.find((x) => x.dir === 'in'), inA = a.rec.blasts.find((x) => x.dir === 'in');
  check(bl1.ok && bl2.ok && inB && inB.ok && inA && inA.ok, L + ': 200 KB message intact both ways',
    'A→B ' + bl1.ms + ' ms RTT, B→A ' + bl2.ms + ' ms RTT (' + (a.connStats.chunkedOut) + ' chunked msgs out of host)');

  // 5) remote close: guest page closed → host notices
  const tClose = Date.now();
  await B.close();
  await waitFor(async () => (await summary(A)).rec.close, 12000, 'host notices closed page');
  a = await summary(A);
  const dClose = a.rec.close.at - tClose;
  check(dClose <= 9000 && a.rec.close.remote, L + ': remote page close detected', dClose + ' ms, reason "' + a.rec.close.reason + '" — "' + a.rec.close.msg + '"');
  check(a.unhandled.length === 0 && a.ubErrors.length === 0, L + ': host page: no unhandled rejections / UB errors', JSON.stringify(a.unhandled.concat(a.ubErrors)));
  await A.close();

  // 6) version mismatch
  const C = await open(ctx, L + ':C(host)');
  const D = await open(ctx, L + ':D(guest v0.9.9)');
  const tv = Date.now();
  await connect(method, C, D, { guestVersion: '0.9.9' });
  await waitFor(async () => (await summary(C)).rec.close && (await summary(D)).rec.close, 15000, 'version close');
  const sc = await summary(C), sd = await summary(D);
  check(sc.rec.sessErr && sc.rec.sessErr.code === 'version' && sd.rec.sessErr && sd.rec.sessErr.code === 'version' &&
    sc.rec.close.reason === 'version' && sd.rec.close.reason === 'version' && /버전/.test(sd.rec.sessErr.msg),
    L + ': version mismatch → friendly error + close on both sides', (Date.now() - tv) + ' ms — guest sees "' + sd.rec.sessErr.msg + '"');
  await C.close(); await D.close();

  // 7) silent link (frames dropped both ways) → heartbeat timeout on both sides
  const E = await open(ctx, L + ':E(host)');
  const F = await open(ctx, L + ':F(guest)');
  const delay = method === 'manual' ? 20000 : 0;
  await connect(method, E, F, { acceptDelay: delay });
  await lobbyBoth(E, F, 20000);
  if (delay) check(true, L + ': answer pasted 20 s after it was produced still connects', 'ok');
  await ev(F, 'P.session.setReady(true);');
  await waitFor(async () => (await summary(E)).lobby.ready.guest, 3000, 'ready');
  await ev(E, 'P.startGame(1);');
  await sleep(1500);
  const tMute = Date.now();
  await ev(F, 'P.conn._mute(true);');
  await waitFor(async () => (await summary(E)).rec.close && (await summary(F)).rec.close, 15000, 'timeouts');
  const se = await summary(E), sf = await summary(F);
  const dE = se.rec.close.at - tMute, dF = sf.rec.close.at - tMute;
  check(se.rec.close.reason === 'timeout' && sf.rec.close.reason === 'timeout' && dE >= 7000 && dE <= 9500 && dF <= 9500 && se.rec.close.inGame,
    L + ': dead link → heartbeat timeout both sides', 'host ' + dE + ' ms ("' + se.rec.close.msg + '"), guest ' + dF + ' ms ("' + sf.rec.close.msg + '")');
  for (const pg of [E, F]) {
    const s = await summary(pg);
    if (s.unhandled.length || s.ubErrors.length) check(false, L + ': no unhandled rejections / UB errors', JSON.stringify(s.unhandled.concat(s.ubErrors)));
  }
  await ctx.close();
}

async function peerScenario(browser) {
  console.log('\n── peer (PeerJS cloud unreachable here) ──');
  const ctx = await browser.newContext();
  const G = await openPage(ctx, 'peer:G', true);
  const H = await openPage(ctx, 'peer:H', true);
  check(await G.evaluate(() => UB.Net.available('peer')), 'peer: available() with vendored PeerJS', true);
  const t0 = Date.now();
  const hostP = ev(G, 'try { await P.host("peer"); return { ok: true }; } catch (e) { return { ok: false, code: e.code, msg: e.message, t: Date.now() }; }');
  const joinP = ev(H, 'try { const r = await P.join("peer", "abcde"); await new Promise((res) => { const iv = setInterval(() => { if (P.rec.errors.length || P.conn) { clearInterval(iv); res(); } }, 50); }); ' +
    'return P.conn ? { ok: true } : { ok: false, code: P.rec.errors[0].code, msg: P.rec.errors[0].msg, t: P.rec.errors[0].at }; } catch (e) { return { ok: false, code: e.code, msg: e.message, t: Date.now() }; }');
  const [hr, jr] = await Promise.all([hostP, joinP]);
  const korean = (s) => /[가-힣]/.test(s || '');
  check(!hr.ok && korean(hr.msg) && hr.t - t0 <= 15000, 'peer: host fails gracefully', (hr.t - t0) + ' ms, code "' + hr.code + '" — "' + hr.msg + '"');
  check(!jr.ok && korean(jr.msg) && jr.t - t0 <= 15000, 'peer: join fails gracefully', (jr.t - t0) + ' ms, code "' + jr.code + '" — "' + jr.msg + '"');
  const badCode = await ev(H, 'try { await UB.Net.join("peer", "1O!"); return null; } catch (e) { return e.message; }');
  check(korean(badCode), 'peer: invalid room code rejected up front', badCode);
  await sleep(1500);
  const sg = await summary(G), sh = await summary(H);
  const st = sg.rec.statuses.map((s) => s.msg);
  check(sg.unhandled.length === 0 && sh.unhandled.length === 0 && sg.ubErrors.length === 0 && sh.ubErrors.length === 0,
    'peer: no unhandled rejections / page errors', JSON.stringify(sg.unhandled.concat(sh.unhandled, sg.ubErrors, sh.ubErrors)));
  check(st.length >= 2, 'peer: status trail shown to the user', st.join(' → '));
  await ctx.close();

  // Full 'peer' code path against a PeerJS-semantics mock (json 16300-byte limit, peer-unavailable, id clash)
  const mock = require('./net-peermock');
  await scenario(browser, 'peer', {
    label: 'peer(mock)', gameMs: 8000,
    setup: (page) => page.evaluate(mock.install, { takenFirst: 2 })
  });
  const mctx = await browser.newContext();
  const M = await openPage(mctx, 'peer(mock):M', false, (page) => page.evaluate(mock.install, { takenFirst: 2 }));
  const code = await ev(M, 'return P.host("peer");');
  const created = await M.evaluate(() => window.__mockPeerStats.created.length);
  check(/^[A-Z2-9]{5}$/.test(code) && created === 3, 'peer(mock): unavailable-id → retried with new codes', created + ' ids tried, final code ' + code);
  const N = await openPage(mctx, 'peer(mock):N', false, (page) => page.evaluate(mock.install, { lateOpen: true }));
  const nf = await ev(N, 'const j = await UB.Net.join("peer", "ZZZZZ"); try { await j.conn; return null; } catch (e) { return e.code + ": " + e.message; }');
  check(/^not-found: 방을 찾을 수 없어요/.test(nf || ''), 'peer(mock): unknown room → peer-unavailable mapped', nf);
  const blastWire = await (async () => {
    await ev(N, 'return P.join("peer", arg);', code);
    await waitFor(async () => (await summary(N)).state === 'lobby', 5000, 'mock lobby');
    const r = await ev(N, 'return P.blast(200);');
    const st = await N.evaluate(() => window.__mockPeerStats);
    return { ok: r.ok, maxWire: st.maxWire, frames: st.frames };
  })();
  check(blastWire.ok && blastWire.maxWire < 16300, 'peer(mock, late open): handshake + 200 KB through PeerJS json channel (chunks under the 16300 B limit)',
    'max wire frame ' + blastWire.maxWire + ' B, ' + blastWire.frames + ' frames sent');
  await mctx.close();

  // Hung signaling (no open, no error) → our own 12 s connect timeout
  const hctx = await browser.newContext();
  const Q = await openPage(hctx, 'peer(hang):Q', false, (page) => page.evaluate(mock.install, { hang: true }));
  const t1 = Date.now();
  const [qh, qj] = await Promise.all([
    ev(Q, 'try { await UB.Net.host("peer"); return null; } catch (e) { return { code: e.code, msg: e.message, t: Date.now() }; }'),
    ev(Q, 'const j = await UB.Net.join("peer", "ABCDE"); try { await j.conn; return null; } catch (e) { return { code: e.code, msg: e.message, t: Date.now() }; }')
  ]);
  check(qh && qh.code === 'server' && qh.t - t1 >= 11500 && qh.t - t1 <= 13500, 'peer(hang): host connect timeout', (qh && qh.t - t1) + ' ms — "' + (qh && qh.msg) + '"');
  check(qj && qj.code === 'server' && qj.t - t1 <= 13500, 'peer(hang): join connect timeout', (qj && qj.t - t1) + ' ms — "' + (qj && qj.msg) + '"');
  const qs = await summary(Q);
  check(qs.unhandled.length === 0 && qs.ubErrors.length === 0, 'peer(hang): no unhandled rejections', JSON.stringify(qs.unhandled));
  await hctx.close();
}

(async () => {
  await ensureServer();
  const browser = await chromium.launch();
  const t0 = Date.now();
  try {
    for (const m of ['local', 'manual']) {
      if (ONLY && ONLY !== m) continue;
      try { await scenario(browser, m); } catch (e) { check(false, m + ': scenario crashed', e.stack || String(e)); }
    }
    if (!ONLY || ONLY === 'peer') {
      try { await peerScenario(browser); } catch (e) { check(false, 'peer: scenario crashed', e.stack || String(e)); }
    }
  } finally {
    await browser.close();
    if (server) server.kill();
  }
  check(consoleErrors.length === 0, 'no console errors / page errors (network noise from the blocked PeerJS host excluded)', consoleErrors.length ? '\n    ' + consoleErrors.join('\n    ') : 0);
  const failed = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(failed.length ? 1 : 0);
})();
