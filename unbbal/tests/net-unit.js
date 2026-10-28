#!/usr/bin/env node
/* NET unit tests (Node, no browser): blob codec + JS inflate, framing/chunking/heartbeat over fake pipes,
 * session protocol + malformed-input fuzz, 'local' transport over Node's BroadcastChannel.
 * Usage: node unbbal/tests/net-unit.js */
'use strict';
const path = require('path');
const zlib = require('zlib');
const assert = require('assert');
const ROOT = path.resolve(__dirname, '..');
require(path.join(ROOT, 'js/boot.js'));
require(path.join(ROOT, 'js/net/transport.js'));
require(path.join(ROOT, 'js/net/session.js'));
const UB = globalThis.UB;
const Net = UB.Net;
UB.reportError = (e, where) => { errors.push(where + ': ' + (e && e.message || e)); };
const errors = [];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
async function test(name, fn) {
  const t0 = Date.now();
  try {
    const info = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, info });
    console.log('  ok   ' + name + (info ? '  — ' + info : '') + '  (' + (Date.now() - t0) + ' ms)');
  } catch (e) {
    results.push({ name, ok: false, err: e });
    console.log('  FAIL ' + name + '\n       ' + (e && e.stack || e));
  }
}
async function rejectsWith(p, code) {
  try { await p; } catch (e) {
    assert.strictEqual(e.code, code, 'expected code ' + code + ' got ' + e.code + ' (' + e.message + ')');
    assert.ok(/[가-힣]/.test(e.message), 'message should be Korean: ' + e.message);
    return e.message;
  }
  throw new Error('expected rejection ' + code);
}

// Fake pipe pair: optional latency, PeerJS-json frame size check, optional chunk limit.
function pipePair(opts) {
  opts = opts || {};
  const lat = opts.latency || 0;
  const maxWire = { v: 0 };
  function mk() {
    const p = {
      maxChunk: opts.maxChunk || 0, json: !!opts.json, other: null, closed: false, frames: 0,
      send(f) {
        if (p.closed) throw new Error('closed');
        if (opts.maxChunk) {
          const wire = Buffer.byteLength(opts.json ? JSON.stringify(f) : f);
          maxWire.v = Math.max(maxWire.v, wire);
          if (wire >= 16300) throw new Error('frame too big for PeerJS json: ' + wire);
        }
        p.frames++;
        const o = p.other;
        const go = () => { if (!o.closed && o.onrecv) o.onrecv(f); };
        setTimeout(go, lat); // macrotask delivery, like real data channels / BroadcastChannel
      },
      close() {
        if (p.closed) return;
        p.closed = true;
        const o = p.other;
        setTimeout(() => { if (p.onend) p.onend('closed'); }, 0);
        setTimeout(() => { if (!o.closed && o.onend) o.onend('closed'); }, lat);
      },
      buffered() { return 0; }
    };
    return p;
  }
  const a = mk(), b = mk();
  a.other = b; b.other = a;
  return { a, b, maxWire };
}
async function connPair(opts) {
  const pp = pipePair(opts);
  const guest = Net._makeConn(pp.b, 'guest', 'fake');
  const host = Net._makeConn(pp.a, 'host', 'fake');
  const g = await guest.ready;
  return { host: host.conn, guest: g, pp };
}
function nextMsg(conn, pred) {
  return new Promise((res) => {
    const off = conn.onMessage((m) => { if (!pred || pred(m)) { off(); res(m); } });
  });
}
function waitFor(fn, ms, label) {
  return new Promise((res, rej) => {
    const t0 = Date.now();
    (function poll() {
      let v; try { v = fn(); } catch (e) { v = false; }
      if (v) return res(v);
      if (Date.now() - t0 > ms) return rej(new Error('timeout waiting for ' + (label || 'condition')));
      setTimeout(poll, 10);
    })();
  });
}
function nastyString(n) {
  // ASCII, JSON-escaped chars, control chars, Korean, emoji (surrogate pairs)
  const pieces = ['abc', '"', '\\', '\n', '\t', '\u0001', '운빨', '존망', '🎲', '🐉', '€', '{"x":[1,2]}', ' '];
  let s = '', i = 0;
  while (s.length < n) s += pieces[(i++ * 7919) % pieces.length];
  return s.slice(0, n - 1) + 'Z';
}

(async () => {
  console.log('NET unit tests (node ' + process.version + ')');

  // ── blob codec ──
  const SDP = 'v=0\r\no=- 1060499820015831966 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\na=group:BUNDLE 0\r\na=extmap-allow-mixed\r\n' +
    'a=msid-semantic: WMS\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n' +
    'a=candidate:751463430 1 udp 2113937151 00571d36-77d3-4767-affa-0b5df2add011.local 43641 typ host generation 0 network-cost 999\r\n' +
    'a=ice-ufrag:3b+S\r\na=ice-pwd:I+GPF66oI3La8y9IXg7GvO/K\r\na=ice-options:trickle\r\n' +
    'a=fingerprint:sha-256 8B:A2:AA:2F:BA:12:67:F6:AF:CE:A1:55:CC:7E:9D:49:6E:F7:DB:4A:EB:FF:06:B1:B6:62:21:03:0F:09:5C:04\r\n' +
    'a=setup:actpass\r\na=mid:0\r\na=sctp-port:5000\r\na=max-message-size:262144\r\n';

  await test('blob: encode/decode round trip (deflate-raw)', async () => {
    const min = Net._minSdp(SDP);
    assert.ok(!/extmap-allow-mixed|msid-semantic|generation|network-cost/.test(min));
    const blob = await Net.encodeBlob({ k: 'o', v: 1, s: min });
    assert.ok(blob.startsWith('UBZ1.'), blob.slice(0, 8));
    const obj = await Net.decodeBlob(blob);
    assert.strictEqual(obj.k, 'o'); assert.strictEqual(obj.s, min);
    return 'SDP ' + SDP.length + ' chars → blob ' + blob.length + ' chars';
  });
  await test('blob: tolerant decoding (line breaks, spaces, zero-width, surrounding text, std base64)', async () => {
    const blob = await Net.encodeBlob({ k: 'a', v: 1, s: SDP });
    const wrapped = '내 답변 코드야:\n  ' + blob.replace(/(.{37})/g, '$1\r\n \u200b') + '  \n고마워!';
    assert.strictEqual((await Net.decodeBlob(wrapped)).s, SDP);
    const std = blob.replace(/-/g, '+').replace(/_/g, '/') + '==';
    assert.strictEqual((await Net.decodeBlob(std)).k, 'a');
  });
  await test('blob: plain fallback (UBZ1P.) decodes', async () => {
    const plain = 'UBZ1P.' + Net._b64.encode(new TextEncoder().encode(JSON.stringify({ k: 'o', v: 1, s: SDP })));
    assert.strictEqual((await Net.decodeBlob(plain)).s, SDP);
  });
  await test('blob: garbage / truncated / room code → friendly errors', async () => {
    const blob = await Net.encodeBlob({ k: 'o', v: 1, s: SDP });
    const msgs = [];
    msgs.push(await rejectsWith(Net.decodeBlob('hello world'), 'bad-blob'));
    await rejectsWith(Net.decodeBlob(''), 'bad-blob');
    await rejectsWith(Net.decodeBlob(null), 'bad-blob');
    await rejectsWith(Net.decodeBlob('UBZ1.'), 'bad-blob');
    await rejectsWith(Net.decodeBlob('UBZ1.@@@@@@@@@@@@'), 'bad-blob');
    await rejectsWith(Net.decodeBlob(blob.slice(0, Math.floor(blob.length * 0.6))), 'bad-blob');
    await rejectsWith(Net.decodeBlob(blob.slice(0, 5) + 'A' + blob.slice(6)), 'bad-blob');
    await rejectsWith(Net.decodeBlob('UBZ1P.' + Net._b64.encode(new TextEncoder().encode('{"k":"z"}'))), 'bad-blob');
    msgs.push(await rejectsWith(Net.decodeBlob('ab cde'), 'blob-is-code'));
    return msgs.join(' / ');
  });
  await test('inflate (JS fallback) matches zlib for stored/fixed/dynamic blocks', async () => {
    const samples = [Buffer.from(SDP), Buffer.from(nastyString(70000)), Buffer.alloc(0), Buffer.from('a')];
    const rnd = Buffer.alloc(50000); for (let i = 0; i < rnd.length; i++) rnd[i] = (i * 2654435761 >>> 13) & 255;
    samples.push(rnd);
    let n = 0;
    for (const s of samples) {
      for (const level of [0, 1, 6, 9]) {
        for (const strategy of [zlib.constants.Z_DEFAULT_STRATEGY, zlib.constants.Z_FIXED, zlib.constants.Z_HUFFMAN_ONLY]) {
          const z = zlib.deflateRawSync(s, { level, strategy });
          const out = Net._inflateRawJS(new Uint8Array(z));
          assert.ok(Buffer.from(out).equals(s), 'mismatch level ' + level);
          n++;
        }
      }
    }
    assert.throws(() => Net._inflateRawJS(new Uint8Array([0xff, 0xff, 0xff])));
    assert.throws(() => Net._inflateRawJS(new Uint8Array(zlib.deflateRawSync(Buffer.from(SDP))).subarray(0, 40)));
    return n + ' streams';
  });
  await test('room code normalisation', async () => {
    assert.strictEqual(Net.normalizeCode(' ab cde '), 'ABCDE');
    assert.strictEqual(Net.normalizeCode('ubzm-XYZ23'), 'XYZ23');
    assert.strictEqual(Net.normalizeCode('https://x.y/unbbal/?join=k7m2q&x=1'), 'K7M2Q');
    assert.strictEqual(Net.normalizeCode('ABCD'), null);
    assert.strictEqual(Net.normalizeCode('ABCD0'), null); // 0 not in alphabet
    assert.strictEqual(Net.normalizeCode(null), null);
    for (let i = 0; i < 200; i++) assert.ok(Net.normalizeCode(Net.randomCode()));
  });

  // ── framing / chunking / heartbeat ──
  await test('conn: accept handshake, ordered JSON messages', async () => {
    const { host, guest } = await connPair();
    assert.ok(host.open && guest.open);
    const got = [];
    guest.onMessage((m) => got.push(m.i));
    for (let i = 0; i < 500; i++) host.send({ i, pad: 'x'.repeat(i % 50) });
    await waitFor(() => got.length === 500, 2000, '500 msgs');
    for (let i = 0; i < 500; i++) assert.strictEqual(got[i], i);
    host.close(); await sleep(20);
  });
  await test('conn: messages queued until the first onMessage handler', async () => {
    const { host, guest } = await connPair();
    host.send({ a: 1 }); host.send({ a: 2 });
    await sleep(30);
    const got = [];
    guest.onMessage((m) => got.push(m.a));
    assert.strictEqual(got.length, 0, 'flush is async');
    await sleep(5);
    assert.deepStrictEqual(got, [1, 2]);
    host.close(); await sleep(20);
  });
  for (const json of [true, false]) await test('conn: 200 KB nasty payload chunked ≤ 16300 wire bytes and reassembled intact (' + (json ? 'PeerJS json' : 'raw data channel') + ')', async () => {
    const { host, guest, pp } = await connPair({ maxChunk: Net.config.CHUNK_BYTES, latency: 2, json });
    const big = nastyString(200 * 1024);
    const order = [];
    guest.onMessage((m) => order.push(m));
    host.send({ t: 'small', i: 0 });
    host.send({ t: 'blast', data: big, arr: [big.slice(0, 1000)] });
    host.send({ t: 'small', i: 1 });
    guest.send({ t: 'blast', data: big });
    const back = await nextMsg(host, (m) => m.t === 'blast');
    await waitFor(() => order.length === 3, 3000, 'blast');
    assert.strictEqual(order[0].i, 0); assert.strictEqual(order[2].i, 1);
    assert.strictEqual(order[1].data, big); assert.strictEqual(back.data, big);
    assert.ok(host.stats.chunkedOut >= 1 && guest.stats.chunkedIn >= 1);
    host.close(); await sleep(20);
    return 'max wire frame ' + pp.maxWire.v + ' B, ' + pp.a.frames + ' frames';
  });
  await test('conn: RTT measured and smoothed (simulated 25 ms one-way)', async () => {
    const { host, guest } = await connPair({ latency: 25 });
    await waitFor(() => host.rtt > 0 && guest.rtt > 0, 3000, 'rtt');
    assert.ok(host.rtt >= 45 && host.rtt < 120, 'host rtt ' + host.rtt);
    assert.ok(guest.rtt >= 45 && guest.rtt < 120, 'guest rtt ' + guest.rtt);
    const r = 'host ' + host.rtt + ' ms, guest ' + guest.rtt + ' ms';
    host.close(); await sleep(60);
    return r;
  });
  await test('conn: close → remote "bye", onClose exactly once, send after close is a no-op', async () => {
    const { host, guest } = await connPair();
    let hc = [], gc = [];
    host.onClose((r) => hc.push(r)); host.onClose((r) => hc.push('2:' + r));
    guest.onClose((r) => gc.push(r));
    guest.close();
    guest.close(); guest.close('again');
    await sleep(50);
    assert.deepStrictEqual(gc, ['local']);
    assert.deepStrictEqual(hc, ['bye', '2:bye']);
    assert.strictEqual(host.send({ x: 1 }), false);
    assert.strictEqual(guest.send({ x: 1 }), false);
    let late = null; host.onClose((r) => { late = r; });
    await sleep(5);
    assert.strictEqual(late, 'bye', 'late onClose still fires once');
    assert.strictEqual(host.closeReason, 'bye');
  });
  await test('conn: underlying channel drop → "closed"; garbage frames ignored', async () => {
    const { host, guest, pp } = await connPair();
    let r = null; host.onClose((x) => { r = x; });
    pp.a.onrecv('zzz'); pp.a.onrecv(''); pp.a.onrecv(null); pp.a.onrecv('m{not json'); pp.a.onrecv('c1,5,2|x'); pp.a.onrecv('cfoo|x');
    assert.ok(host.open);
    assert.ok(host.stats.bad >= 5, 'bad=' + host.stats.bad);
    pp.b.close();
    await waitFor(() => r, 500, 'close');
    assert.strictEqual(r, 'closed');
  });
  await test('conn: silent link → timeout close on both ends (TIMEOUT_MS shortened to 1.5 s for the unit test)', async () => {
    const saved = Net.config.TIMEOUT_MS, savedPing = Net.config.PING_MS;
    Net.config.TIMEOUT_MS = 1500; Net.config.PING_MS = 250;
    try {
      const { host, guest } = await connPair();
      let hr = null, gr = null, t0 = Date.now(), th = 0;
      host.onClose((x) => { hr = x; th = Date.now() - t0; });
      guest.onClose((x) => { gr = x; });
      guest._mute(true);
      await waitFor(() => hr && gr, 4000, 'timeouts');
      assert.strictEqual(hr, 'timeout'); assert.strictEqual(gr, 'timeout');
      assert.ok(th >= 1400 && th < 2200, 'detected after ' + th);
      return 'detected after ' + th + ' ms';
    } finally { Net.config.TIMEOUT_MS = saved; Net.config.PING_MS = savedPing; }
  });
  await test('conn: host reject (x frame) → guest ready rejects with friendly error', async () => {
    const pp = pipePair();
    const g = Net._makeConn(pp.b, 'guest', 'fake');
    pp.a.onrecv = () => {};
    pp.a.send('xfull');
    return rejectsWith(g.ready, 'full');
  });

  // ── session protocol ──
  async function sessionPair(hostOpts, guestOpts, pipeOpts) {
    const { host, guest } = await connPair(pipeOpts);
    const H = Net.Session(host, Object.assign({ role: 'host', name: '호스트짱' }, hostOpts));
    const G = new Net.Session(guest, Object.assign({ role: 'guest', name: '게스트' }, guestOpts));
    return { H, G, host, guest };
  }
  await test('session: hello/welcome/lobby/ready/start', async () => {
    const { H, G } = await sessionPair({ diff: 'easy' });
    const hEv = [], gEv = [];
    H.on('peer', (p) => hEv.push('peer:' + p.name));
    G.on('peer', (p) => gEv.push('peer:' + p.name));
    G.on('lobby', (L) => gEv.push('lobby:' + L.diff + ':' + L.ready.guest));
    H.on('lobby', (L) => hEv.push('lobby:' + L.diff + ':' + L.ready.guest));
    let started = null; G.on('start', (s) => { started = s; });
    await waitFor(() => H.state === 'lobby' && G.state === 'lobby', 1000, 'lobby');
    assert.strictEqual(H.peerName, '게스트'); assert.strictEqual(G.peerName, '호스트짱');
    await waitFor(() => G.lobby.diff === 'easy', 500, 'diff sync');
    assert.strictEqual(H.canStart(), false);
    assert.strictEqual(H.start(), null, 'cannot start before guest ready');
    H.setDiff('hard');
    await waitFor(() => G.lobby.diff === 'hard', 500, 'diff change');
    G.setReady(true);
    await waitFor(() => H.lobby.ready.guest, 500, 'ready');
    assert.ok(H.canStart());
    H.setDiff('hell');
    assert.strictEqual(H.lobby.ready.guest, false, 'diff change resets guest ready');
    G.setReady(true);
    await waitFor(() => H.canStart(), 500, 'ready again');
    const info = H.start({ seed: 12345 });
    assert.deepStrictEqual(info, { seed: 12345, diff: 'hell', names: ['호스트짱', '게스트'] });
    await waitFor(() => started, 500, 'start');
    assert.deepStrictEqual(started, info);
    assert.strictEqual(G.state, 'game'); assert.strictEqual(H.state, 'game');
    H.leave(); await sleep(30);
    return 'host saw [' + hEv.join(', ') + ']';
  });
  await test('session: cmds/snaps ordered, 20 Hz rate limit, event batching, end, rematch', async () => {
    const fake = { tick: 0 };
    const { H, G } = await sessionPair({ snapshot: (g) => ({ tick: g.tick }) }, {}, { latency: 3 });
    await waitFor(() => H.state === 'lobby', 1000);
    G.setReady(true); await waitFor(() => H.canStart(), 500);
    H.start();
    await waitFor(() => G.state === 'game', 500);
    const cmds = [], snaps = [], evs = [];
    H.on('cmd', (c, meta) => cmds.push([c.k, meta.n]));
    G.on('snap', (s, ev, meta) => { snaps.push([s.tick, meta.n]); for (const e of ev) evs.push(e.i); });
    let evI = 0, sent = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 1000) {
      fake.tick++;
      const ev = [{ t: 'atk', i: evI++ }, { t: 'kill', i: evI++ }];
      if (H.hostFrame(fake, ev)) sent++;
      if (fake.tick % 8 === 0) G.sendCmd({ c: 'summon', k: fake.tick }); // ~25/s, under the flood guard
      await sleep(4);
    }
    H.flush(fake, true);
    await sleep(50);
    assert.ok(sent >= 17 && sent <= 22, 'snaps sent in 1 s: ' + sent);
    for (let i = 1; i < snaps.length; i++) assert.strictEqual(snaps[i][1], snaps[i - 1][1] + 1, 'snap seq');
    assert.strictEqual(evs.length, evI, 'all events delivered');
    for (let i = 0; i < evs.length; i++) assert.strictEqual(evs[i], i, 'event order');
    for (let i = 1; i < cmds.length; i++) assert.ok(cmds[i][1] === cmds[i - 1][1] + 1, 'cmd order');
    assert.ok(G.alpha() >= 0 && G.alpha() <= 1);
    assert.ok(G.snaps.prev && G.snaps.cur && G.snaps.cur.at >= G.snaps.prev.at);
    let ended = null; G.on('end', (r) => { ended = r; });
    H.end({ win: true, wave: 40 }, fake);
    await waitFor(() => ended, 500, 'end');
    assert.deepStrictEqual(ended, { win: true, wave: 40 });
    assert.strictEqual(G.sendCmd({ c: 'summon' }), false, 'no cmds after end');
    H.toLobby();
    await waitFor(() => G.state === 'lobby', 500, 'rematch lobby');
    assert.strictEqual(G.lobby.ready.guest, false);
    H.leave(); await sleep(30);
    return sent + ' snaps/s, ' + cmds.length + ' cmds, ' + evs.length + ' events in order';
  });
  await test('session: cmd flood guard + emote passthrough', async () => {
    const { H, G } = await sessionPair();
    await waitFor(() => H.state === 'lobby', 1000);
    G.setReady(true); await waitFor(() => H.canStart(), 500); H.start();
    await waitFor(() => G.state === 'game', 500);
    let n = 0; H.on('cmd', () => n++);
    for (let i = 0; i < 500; i++) G.sendCmd({ c: 'summon' });
    await sleep(50);
    assert.ok(n >= 55 && n <= 70, 'accepted ' + n);
    let emo = null; G.on('emote', (e) => { emo = e; });
    H.emote(3);
    await waitFor(() => emo, 500, 'emote');
    assert.deepStrictEqual(emo, { e: 3, p: 0 });
    H.leave(); await sleep(30);
    return n + '/500 accepted, ' + H.stats.cmdsDropped + ' dropped';
  });
  await test('session: every snap acks the last guest command handled (run, refused, malformed or flood-dropped)', async () => {
    const { H, G } = await sessionPair({ snapshot: (g) => ({ tick: g.tick }) });
    await waitFor(() => H.state === 'lobby', 1000);
    G.setReady(true); await waitFor(() => H.canStart(), 500); H.start();
    await waitFor(() => G.state === 'game', 500);
    const acks = [];
    G.on('snap', (s, ev, meta) => acks.push(meta.a));
    assert.strictEqual(G.cmdN, 0, 'cmdN starts at 0 each game');
    H.flush({ tick: 1 }, true);
    await waitFor(() => acks.length === 1, 500, 'snap 1');
    assert.strictEqual(acks[0], 0, 'nothing sent yet → ack 0');
    G.sendCmd({ c: 'summon' }); G.sendCmd({ c: 'box' });
    assert.strictEqual(G.cmdN, 2);
    await waitFor(() => H._lastCmdN === 2, 500, 'host saw 2 cmds');
    H.flush({ tick: 2 }, true);
    await waitFor(() => acks.length === 2, 500, 'snap 2');
    assert.strictEqual(acks[1], 2, 'ack covers both commands');
    assert.strictEqual(G.snaps.cur.a, 2, 'snaps.cur keeps the ack');
    for (let i = 0; i < 200; i++) G.sendCmd({ c: 'summon' });             // flood: most are dropped, still acked
    await waitFor(() => H._lastCmdN === 202, 1000, 'flood seen');
    H.flush({ tick: 3 }, true);
    await waitFor(() => acks.length === 3, 500, 'snap 3');
    assert.strictEqual(acks[2], 202, 'flood-dropped commands are acked too');
    assert.ok(H.stats.cmdsDropped > 100, 'dropped ' + H.stats.cmdsDropped);
    H.leave(); await sleep(30);
    return 'acks ' + acks.join(' → ') + ', ' + H.stats.cmdsDropped + ' dropped';
  });
  await test('session: same nickname on both sides (one browser profile) → host labels the guest "<name> 2P"', async () => {
    const { H, G } = await sessionPair({ name: '운빨러1234' }, { name: '운빨러1234' });
    let started = null; G.on('start', (s) => { started = s; });
    await waitFor(() => H.state === 'lobby' && G.state === 'lobby', 1000, 'lobby');
    assert.strictEqual(H.peerName, '운빨러1234 2P');
    assert.strictEqual(H.lobby.names.guest, '운빨러1234 2P');
    await waitFor(() => G.lobby.names.guest === '운빨러1234 2P', 500, 'guest learns its label');
    assert.strictEqual(G.name, '운빨러1234', 'guest keeps its own nickname');
    G.setReady(true); await waitFor(() => H.canStart(), 500);
    const info = H.start({ seed: 7 });
    assert.deepStrictEqual(info.names, ['운빨러1234', '운빨러1234 2P']);
    await waitFor(() => started, 500, 'start');
    assert.deepStrictEqual(started.names, info.names);
    H.leave(); await sleep(30);
    // a 12-char name is shortened so the label stays within NAME_MAX; different names are untouched
    const p2 = await sessionPair({ name: '가나다라마바사아자차카타' }, { name: '가나다라마바사아자차카타' });
    await waitFor(() => p2.H.state === 'lobby', 1000);
    assert.strictEqual(p2.H.peerName, '가나다라마바사아자 2P');
    assert.ok(Array.from(p2.H.peerName).length <= Net.sessionConfig.NAME_MAX);
    p2.H.leave(); await sleep(30);
    const p3 = await sessionPair({ name: '민수' }, { name: '지수' });
    await waitFor(() => p3.H.state === 'lobby', 1000);
    assert.strictEqual(p3.H.peerName, '지수');
    p3.H.leave(); await sleep(30);
    return info.names.join(' / ');
  });
  await test('session: version mismatch → friendly error + close on both sides', async () => {
    const { H, G } = await sessionPair({}, { version: '0.9.0' });
    const he = [], ge = [], hc = [], gc = [];
    H.on('error', (e) => he.push(e)); G.on('error', (e) => ge.push(e));
    H.on('close', (e) => hc.push(e)); G.on('close', (e) => gc.push(e));
    await waitFor(() => hc.length && gc.length, 1500, 'closes');
    assert.strictEqual(he[0].code, 'version'); assert.strictEqual(ge[0].code, 'version');
    assert.strictEqual(gc[0].reason, 'version'); assert.strictEqual(hc[0].reason, 'version');
    assert.ok(/버전/.test(ge[0].msg) && /0\.9\.0|1\.0\.0/.test(ge[0].msg));
    assert.strictEqual(gc.length, 1); assert.strictEqual(hc.length, 1);
    return ge[0].msg;
  });
  await test('session: protocol mismatch (proto) detected', async () => {
    const { H, G } = await sessionPair({}, { protocol: 99 });
    const ge = [];
    G.on('error', (e) => ge.push(e));
    await waitFor(() => ge.length && G.state === 'closed' && H.state === 'closed', 1500);
    assert.strictEqual(ge[0].code, 'version');
  });
  await test('session: malformed message fuzz never throws, sessions stay usable', async () => {
    const { H, G, host, guest } = await sessionPair({ snapshot: () => ({ ok: 1 }) });
    await waitFor(() => H.state === 'lobby', 1000);
    const junk = [null, 1, 'str', [], [1, 2], {}, { t: 5 }, { t: '' }, { t: '__proto__' }, { t: 'constructor' }, { t: 'hasOwnProperty' },
      { t: 'toString' }, { t: 'hello' }, { t: 'hello', ver: {}, proto: 'x' }, { t: 'welcome' }, { t: 'lobby', ready: 'x', names: 5, diff: {} },
      { t: 'lobby', diff: 'nightmare' }, { t: 'start', seed: 'x' }, { t: 'start', seed: NaN, diff: 'easy' }, { t: 'snap' }, { t: 'snap', s: [], n: 'x' },
      { t: 'snap', s: null, n: 1 }, { t: 'cmd' }, { t: 'cmd', cmd: 'summon' }, { t: 'cmd', cmd: { c: 5 } }, { t: 'cmd', cmd: { c: 'x'.repeat(99) } },
      { t: 'emote', e: 'x' }, { t: 'emote', e: 1.5 }, { t: 'emote', e: 1e9 }, { t: 'end', r: 'x' }, { t: 'ready', v: 'yes' },
      { t: 'reject', code: {} }, { t: 'x'.repeat(10000) }];
    for (const j of junk.filter((j) => !(j && (j.t === 'reject')))) { host.send(j); guest.send(j); }
    for (let i = 0; i < 300; i++) {
      const o = { t: ['snap', 'cmd', 'lobby', 'start', 'ready', 'emote', 'end'][i % 7] };
      for (const k of ['s', 'ev', 'n', 'cmd', 'diff', 'ready', 'names', 'seed', 'v', 'e', 'r']) {
        if ((i * 31 + k.length) % 3 === 0) o[k] = [null, 0, -1, 'x', [], {}, [{}], { c: 'summon' }, 1e308, true][(i + k.length) % 10];
      }
      host.send(o); guest.send(o);
    }
    await sleep(80);
    assert.strictEqual(H.state === 'lobby' || H.state === 'game', true, 'host state ' + H.state);
    assert.ok(G.state !== 'closed', 'guest state ' + G.state);
    const sessErrors = errors.filter((e) => /net:session:(?!on)/.test(e));
    assert.deepStrictEqual(sessErrors, [], 'no internal exceptions');
    // still works afterwards
    if (H.state === 'lobby') {
      G.setReady(true); await waitFor(() => H.canStart(), 500); H.start();
    }
    await waitFor(() => G.state === 'game', 500, 'game');
    let got = 0; G.on('snap', () => got++);
    H.flush({}, true);
    await waitFor(() => got === 1, 500, 'snap after fuzz');
    H.leave(); await sleep(30);
    return 'bad counted: host ' + H.stats.bad + ', guest ' + G.stats.bad;
  });
  await test('session: handshake timeout when the guest never says hello', async () => {
    const saved = Net.sessionConfig.HANDSHAKE_MS; Net.sessionConfig.HANDSHAKE_MS = 300;
    try {
      const { host } = await connPair();
      const H = Net.Session(host, { role: 'host' });
      let c = null; H.on('close', (e) => { c = e; });
      await waitFor(() => c, 1500, 'handshake close');
      assert.strictEqual(c.reason, 'handshake');
    } finally { Net.sessionConfig.HANDSHAKE_MS = saved; }
  });
  await test('session: host/guest disconnect messages', async () => {
    const { H, G } = await sessionPair();
    await waitFor(() => H.state === 'lobby', 1000);
    let hc = null, gc = null;
    H.on('close', (e) => { hc = e; }); G.on('close', (e) => { gc = e; });
    H.leave();
    await waitFor(() => hc && gc, 500);
    assert.strictEqual(hc.reason, 'local'); assert.strictEqual(hc.remote, false);
    assert.strictEqual(gc.reason, 'bye'); assert.strictEqual(gc.remote, true);
    return 'guest sees "' + gc.msg + '"';
  });

  // ── 'local' transport in Node (BroadcastChannel) ──
  await test('local: host/join/handshake, third parties ignored, second guest refused, missing room', async () => {
    assert.ok(Net.available('local'));
    const statuses = [];
    const host = await Net.host('local', { onStatus: (m, s) => statuses.push(s + ':' + m) });
    assert.ok(Net.normalizeCode(host.code));
    let hostConn = null; host.onConnection((c) => { hostConn = c; });
    // rogue tab on the same channel spamming junk
    const rogue = new BroadcastChannel('ubzm-' + host.code);
    const spam = setInterval(() => {
      rogue.postMessage({ z: 'ubzm', k: 'f', from: 'evil', to: 'nobody', f: 'm{"t":"cmd"}' });
      rogue.postMessage('junk'); rogue.postMessage({ z: 'ubzm', k: 'f', from: 'evil', f: 'bbye' });
    }, 20);
    const j = await Net.join('local', host.code.toLowerCase(), {});
    const g = await j.conn;
    await waitFor(() => hostConn && hostConn.open, 500, 'host conn');
    const H = Net.Session(hostConn, { role: 'host', name: 'A' });
    const G = Net.Session(g, { role: 'guest', name: 'B' });
    await waitFor(() => H.state === 'lobby' && G.state === 'lobby', 1000, 'lobby');
    // second guest → refused
    const j2 = await Net.join('local', host.code, {});
    const fullMsg = await rejectsWith(j2.conn, 'full');
    assert.ok(H.open && G.open, 'first pair unaffected');
    await sleep(1200);
    assert.ok(g.rtt > 0 && hostConn.rtt > 0, 'rtt ' + g.rtt + '/' + hostConn.rtt);
    clearInterval(spam); rogue.close();
    // host leaves → guest sees bye
    let gc = null; G.on('close', (e) => { gc = e; });
    host.close();
    await waitFor(() => gc, 1000, 'guest close');
    assert.strictEqual(gc.reason, 'bye');
    const missing = await Net.join('local', 'ZZZZZ', {});
    const t0 = Date.now();
    const nf = await rejectsWith(missing.conn, 'not-found');
    const tn = Date.now() - t0;
    await rejectsWith(Net.join('local', '12', {}), 'bad-code');
    return 'rtt ' + g.rtt + ' ms; 2nd guest: "' + fullMsg + '"; missing room after ' + tn + ' ms: "' + nf + '"';
  });
  await test('local: cancel join before a host answers', async () => {
    const j = await Net.join('local', 'QQQQQ', {});
    setTimeout(() => j.close(), 50);
    await rejectsWith(j.conn, 'cancelled');
  });
  await test('link simulator: in-order delay line with jitter + loss (head-of-line blocking)', async () => {
    const saved = Net.simLink();
    try {
      assert.deepStrictEqual(Net.simLink({ lag: 80, jitter: 30, loss: 5 }), { lag: 80, jitter: 30, loss: 0.05 });
      const got = [], sentAt = [];
      const line = Net._delayLine((f) => got.push({ f, at: Date.now() }));
      for (let i = 0; i < 120; i++) { sentAt.push(Date.now()); line(i); if (i % 10 === 9) await sleep(5); }
      await waitFor(() => got.length === 120, 3000, 'all delivered');
      got.forEach((g, i) => assert.strictEqual(g.f, i, 'order'));
      const delays = got.map((g, i) => g.at - sentAt[i]), avg = delays.reduce((a, b) => a + b, 0) / delays.length;
      assert.ok(Math.min.apply(null, delays) >= 38, 'min delay ≥ lag/2: ' + Math.min.apply(null, delays));
      assert.ok(avg > 50 && avg < 400, 'avg delay ' + avg);
      Net.simLink(null);
      const g2 = []; const l2 = Net._delayLine((f) => g2.push(f));
      l2('x'); assert.deepStrictEqual(g2, ['x'], 'pass-through when off');
      return 'avg one-way delay ' + Math.round(avg) + ' ms, max ' + Math.max.apply(null, delays) + ' ms, 120/120 in order';
    } finally { Net.simLink(saved); }
  });
  await test('link simulator: local transport RTT + session messages under lag/jitter', async () => {
    const saved = Net.simLink();
    Net.simLink({ lag: 60, jitter: 20 });
    try {
      const host = await Net.host('local', {});
      let hostConn = null; host.onConnection((c) => { hostConn = c; });
      const j = await Net.join('local', host.code, {});
      const g = await j.conn;
      await waitFor(() => hostConn && hostConn.open, 1500, 'host conn');
      const H = Net.Session(hostConn, { role: 'host', name: 'A' });
      const G = Net.Session(g, { role: 'guest', name: 'B' });
      await waitFor(() => H.state === 'lobby' && G.state === 'lobby', 3000, 'lobby');
      await sleep(2600);
      const rtt = g.rtt;
      // both endpoints run in this process → 4 simulated hops per ping: 2·lag + 2·jitter on average
      assert.ok(rtt > 110 && rtt < 260, 'rtt ' + rtt);
      let gc = null; G.on('close', (e) => { gc = e; });
      host.close();
      await waitFor(() => gc, 3000, 'guest close');
      assert.strictEqual(gc.reason, 'bye', 'bye survives the simulated delay');
      return 'rtt ' + rtt + ' ms (expected ≈ 160), bye delivered';
    } finally { Net.simLink(saved); }
  });
  await test('peer/manual unavailable in Node → graceful rejection', async () => {
    assert.strictEqual(Net.available('peer'), false);
    assert.strictEqual(Net.available('manual'), false);
    await rejectsWith(Net.host('peer', {}), 'unsupported');
    await rejectsWith(Net.join('manual', 'UBZ1.xxxx', {}), 'unsupported');
    await rejectsWith(Net.host('carrier-pigeon', {}), 'unsupported');
  });

  await sleep(400);
  const failed = results.filter((r) => !r.ok);
  const stray = errors.filter((e) => !/net:session:on/.test(e));
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' passed' + (stray.length ? '; reported errors: ' + JSON.stringify(stray) : ''));
  process.exit(failed.length ? 1 : 0);
})();
