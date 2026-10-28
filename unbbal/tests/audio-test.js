#!/usr/bin/env node
/* UB.Audio test suite (Playwright + Node).
 *   node unbbal/tests/audio-test.js [--port 8105] [--keep-server]
 * Starts tools/serve.js on the port (or reuses one already listening), loads dev/audio-test.html in headless
 * Chromium and checks:
 *   1. Node load: audio.js is harmless without a DOM (no throw, API present, calls are no-ops)
 *   2. API surface (DESIGN §6.3) + song data validity
 *   3. Offline render of EVERY sfx case through the real master chain: no NaN, peak ≤ 0.98, audible loudness,
 *      sane length, click-free onset, fully decayed tail, no DC
 *   4. Offline render of every music state / section: no NaN, peak ≤ 0.98, no dropouts, intensity adds energy
 *   5. Event routing coverage for every DESIGN §5.6 event type and every unit/aoe fx key
 *   6. Live AudioContext: gesture unlock, idempotent unlock, crossfades, auto music, dedupe, mute/volumes,
 *      visibility suspend/resume, stress (300 atk/hit per second) + 3× full-game mix: voice/node caps,
 *      priority sounds never dropped, no leaks, audio clock keeps real time
 * Exit code 1 on any failure. */
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const argPort = process.argv.indexOf('--port');
const PORT = argPort > 0 ? +process.argv[argPort + 1] : 8105;
const KEEP = process.argv.includes('--keep-server');
const BASE = `http://localhost:${PORT}`;

const results = [];
function check(group, name, ok, detail) {
  results.push({ group, name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  if (!ok) console.log(`  ✗ [${group}] ${name} ${detail || ''}`);
}
function pad(s, n) { s = String(s); return s.length >= n ? s.slice(0, n) : s + ' '.repeat(n - s.length); }
function lpad(s, n) { s = String(s); return s.length >= n ? s : ' '.repeat(n - s.length) + s; }

// ── 1. Node load (no DOM) ──────────────────────────────────────
function nodeLoadTest() {
  const sandbox = { console: { log() {}, error() {}, warn() {}, info() {} }, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, Promise };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  let err = null;
  try {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/boot.js'), 'utf8'), sandbox, { filename: 'boot.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/audio/audio.js'), 'utf8'), sandbox, { filename: 'audio.js' });
    const A = sandbox.UB.Audio;
    A.unlock(); A.onEvent({ t: 'atk', p: 0, fx: 'arrow' }, 0); A.onEvent({ t: 'end', win: true }, 0); A.play('click');
    A.music('game'); A.setVolumes({ master: 0.3 }); A.setMuted(true); A.setIntensity(0.5); A.setQuality('low'); A.stats();
  } catch (e) { err = e; }
  check('node', 'loads + API callable without DOM', !err, err && err.message);
  check('node', 'UB.Audio defined', sandbox.UB && sandbox.UB.Audio && typeof sandbox.UB.Audio.onEvent === 'function');
}

// ── server ──
function ping() {
  return new Promise((res) => {
    const r = http.get(BASE + '/dev/audio-test.html', (resp) => { resp.resume(); res(resp.statusCode === 200); });
    r.on('error', () => res(false));
    r.setTimeout(1000, () => { r.destroy(); res(false); });
  });
}
async function startServer() {
  if (await ping()) return null;
  const proc = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: ['ignore', 'pipe', 'pipe'] });
  for (let i = 0; i < 50; i++) { if (await ping()) return proc; await new Promise((r) => setTimeout(r, 100)); }
  proc.kill();
  throw new Error('dev server did not start on ' + PORT);
}

const EVENT_TYPES = ['atk', 'chain', 'hit', 'aoe', 'kill', 'spawn', 'summon', 'merge', 'myth', 'sell', 'move', 'gamble', 'upgrade', 'gift',
  'wave', 'bossWarn', 'ready', 'skill', 'bossSkill', 'coin', 'stone', 'hunt', 'box', 'emote', 'speed', 'pause', 'warn', 'end', 'err'];
const FX = ['arrow', 'bomb', 'ice', 'hammer', 'coin', 'bolt', 'fire', 'frostorb', 'mace', 'card', 'snipe', 'cannon', 'frostnova', 'lightning',
  'poison', 'windarrow', 'fireball', 'meteor', 'icebeam', 'storm', 'star', 'dragonfire', 'clock', 'zeus', 'slash', 'dice', 'plague', 'holy', 'void'];
const AOE = ['explode', 'frostnova', 'freeze', 'meteor', 'poison', 'holy', 'blackhole', 'dice6', 'dragonfire', 'smite'];
const UI = ['click', 'open', 'close', 'error', 'coin', 'toggle', 'countdown', 'go', 'select', 'drop'];

(async () => {
  const t0 = Date.now();
  console.log('UB.Audio tests');
  nodeLoadTest();

  const server = await startServer();
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') consoleErrors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message));
  await page.goto(BASE + '/dev/audio-test.html');
  await page.waitForFunction(() => window.UB && UB.Audio && window.AUDIO_SAMPLES);

  // ── 2. API surface ──
  const api = await page.evaluate(() => {
    const A = UB.Audio, fns = ['unlock', 'onEvent', 'play', 'music', 'setVolumes', 'setMuted', 'setIntensity', 'setQuality', 'stats', 'list', 'isReady', 'getVolumes', 'isMuted', 'currentMusic'];
    const t = ['renderSfx', 'renderMusic', 'list', 'cases', 'analyze', 'route', 'stats'];
    return { missing: fns.filter((f) => typeof A[f] !== 'function'), missingT: t.filter((f) => typeof A._test[f] !== 'function'),
      list: A._test.list(), songs: A._test.songs(), bad: A._test.validateSongs(), reveal: A.REVEAL };
  });
  check('api', 'public functions present', api.missing.length === 0, api.missing.join(','));
  check('api', '_test hooks present', api.missingT.length === 0, api.missingT.join(','));
  check('api', 'songs: menu game boss victory defeat', ['menu', 'game', 'boss', 'victory', 'defeat'].every((s) => api.songs.includes(s)), api.songs.join(','));
  check('api', 'song data valid (bars sum to 16, refs resolve)', api.bad.length === 0, api.bad.join('; '));
  UI.forEach((n) => check('api', 'UI sound "' + n + '"', api.list.includes(n)));
  FX.forEach((fx) => check('api', 'atk sound for fx ' + fx, api.list.includes('atk_' + fx)));
  AOE.forEach((fx) => check('api', 'aoe sound for fx ' + fx, api.list.includes('aoe_' + fx)));

  // ── 3. offline SFX renders ──
  console.log('rendering ' + (await page.evaluate(() => UB.Audio._test.cases().length)) + ' sfx cases offline…');
  const sfx = await page.evaluate(async () => {
    const T = UB.Audio._test, out = [];
    for (const c of T.cases()) {
      try {
        const r = await T.renderSfx(c.name, c.opts); const a = T.analyze(r);
        out.push({ label: c.label, name: c.name, cat: c.cat, peak: a.peak, rms: a.rms, loud: a.loud, len: a.len, nan: a.nan, startAbs: a.startAbs, tail: a.tail, dc: a.dc, hot: a.hot, nodes: r.nodes, prio: T.info(c.name).prio });
      } catch (e) { out.push({ label: c.label, name: c.name, error: String(e) }); }
    }
    // partner bus must be clearly quieter + darker than the local bus
    const loc = T.analyze(await T.renderSfx('summon_2', {})), par = T.analyze(await T.renderSfx('summon_2', { partner: true }));
    return { rows: out, partnerRatio: par.loud / loc.loud };
  });
  for (const r of sfx.rows) {
    if (r.error) { check('sfx', r.label + ' renders', false, r.error); continue; }
    const tiny = r.cat === 'atk' || r.cat === 'hit' || r.name === 'spawn' || r.name === 'kill';
    const floor = tiny ? 0.015 : 0.04;
    r.ok = r.nan === 0 && r.peak <= 0.98 && r.loud >= floor && r.len >= 0.02 && r.len <= 7 && r.startAbs < 0.05 && r.tail < 0.003 && Math.abs(r.dc) < 0.01 && r.hot < 0.001;
    check('sfx', r.label, r.ok, `nan=${r.nan} peak=${r.peak.toFixed(3)} loud=${r.loud.toFixed(3)}(≥${floor}) len=${r.len.toFixed(2)} onset=${r.startAbs.toFixed(3)} tail=${r.tail.toFixed(4)} dc=${r.dc.toFixed(4)} hot=${r.hot.toFixed(4)}`);
  }
  check('sfx', 'partner bus ≥ 6 dB quieter', sfx.partnerRatio < 0.5, 'ratio ' + sfx.partnerRatio.toFixed(3));

  // signature moments, verified by autocorrelation pitch tracking (octave-folded)
  const sig = await page.evaluate(async () => {
    const T = UB.Audio._test;
    function midi(d, sr, t0, t1, fmin, fmax) {
      const a = Math.floor(t0 * sr), n = Math.floor((t1 - t0) * sr), x = d.subarray(a, a + n), lo = Math.floor(sr / fmax), hi = Math.floor(sr / fmin);
      let best = 0, bl = lo;
      for (let l = lo; l <= hi; l++) { let s = 0, e1 = 0, e2 = 0; for (let i = 0; i + l < n; i++) { s += x[i] * x[i + l]; e1 += x[i] * x[i]; e2 += x[i + l] * x[i + l]; } const c = s / Math.sqrt(e1 * e2 + 1e-12); if (c > best) { best = c; bl = l; } }
      return 69 + 12 * Math.log2(sr / bl / 440);
    }
    const tb = await T.renderSfx('gamble_fail', {}), sr = tb.sampleRate;
    const trombone = [[0.2, 0.36], [0.63, 0.79], [1.06, 1.22], [1.5, 1.75]].map(([a, b]) => midi(tb.data, sr, a, b, 120, 400));
    const s2 = await T.renderSfx('summon_2', {});
    const arp = [0, 1, 2, 3].map((k) => midi(s2.data, sr, 0.048 + k * 0.055, 0.088 + k * 0.055, 300, 2000));
    return { trombone, arp };
  });
  const near = (m, want) => { const d = ((m - want) % 12 + 18) % 12 - 6; return Math.abs(d) < 0.35; };
  check('sfx', '꽝 sad trombone descends Bb3→A3→Ab3→G3', [58, 57, 56, 55].every((w, i) => near(sig.trombone[i], w)) && sig.trombone[0] > sig.trombone[3], sig.trombone.map((x) => x.toFixed(2)).join(' → '));
  check('sfx', '영웅 summon arpeggio rises C-E-G-C', [72, 76, 79, 84].every((w, i) => near(sig.arp[i], w)), sig.arp.map((x) => x.toFixed(2)).join(' → '));

  // ── 4. offline music renders ──
  console.log('rendering music states offline…');
  const MUSIC = [
    ['menu', 14, {}], ['menu', 10, { skip: 12 }], ['game', 10, {}], ['game', 10, { skip: 4 }], ['game', 10, { skip: 20 }], ['game', 10, { skip: 28 }],
    ['game', 10, { skip: 36 }], ['game', 10, { skip: 44 }], ['game', 10, { skip: 52, intensity: 1 }], ['game', 10, { cycle: 2, intensity: 0.6 }],
    ['boss', 10, { intensity: 0.2 }], ['boss', 10, { skip: 10, intensity: 1 }], ['boss', 10, { skip: 26 }], ['victory', 10, {}], ['defeat', 12, {}]
  ];
  const mus = await page.evaluate(async (specs) => {
    const T = UB.Audio._test, out = [];
    for (const [m, s, o] of specs) {
      const t0 = performance.now(), r = await T.renderMusic(m, s, o), a = T.analyze(r);
      out.push({ label: m + ' ' + JSON.stringify(o), sec: r.section, peak: a.peak, rms: a.rms, nan: a.nan, hot: a.hot, minSec: Math.min.apply(null, a.secRms), ms: performance.now() - t0, secs: s });
    }
    const hf = async (I) => { const r = await T.renderMusic('game', 6, { skip: 4, intensity: I }); let h = 0; for (let i = 1; i < r.data.length; i++) { const d = r.data[i] - r.data[i - 1]; h += d * d; } return Math.sqrt(h / r.data.length); };
    return { rows: out, hf0: await hf(0), hf1: await hf(1) };
  }, MUSIC);
  for (const r of mus.rows) {
    const floor = r.label.startsWith('menu {}') ? 0.015 : 0.02;
    r.ok = r.nan === 0 && r.peak <= 0.98 && r.rms >= 0.03 && r.minSec >= floor && r.hot < 0.001;
    check('music', r.label + ' [' + r.sec + ']', r.ok, `nan=${r.nan} peak=${r.peak.toFixed(3)} rms=${r.rms.toFixed(4)} minSecRms=${r.minSec.toFixed(4)} hot=${r.hot.toFixed(5)}`);
  }
  check('music', 'intensity 1 adds high-frequency drive (≥ +25%)', mus.hf1 / mus.hf0 >= 1.25, 'ratio ' + (mus.hf1 / mus.hf0).toFixed(2));

  // ── 5. event routing coverage ──
  const cov = await page.evaluate((types) => {
    const T = UB.Audio._test, list = T.list(), out = { byType: {}, unknown: [], partnerLeaks: [], silent: [] };
    const GLOBAL = { wave: 1, bossWarn: 1, ready: 1, speed: 1, pause: 1, end: 1, emote: 1 };
    for (const [label, ev] of window.AUDIO_SAMPLES) {
      const mine = T.route(window.makeEvent(ev, false), 0), theirs = T.route(window.makeEvent(ev, true), 0);
      out.byType[ev.t] = (out.byType[ev.t] || 0) + 1;
      if (!mine.length) out.silent.push(label);
      mine.concat(theirs).forEach((r) => { if (!list.includes(r.name)) out.unknown.push(label + '→' + r.name); });
      if (!GLOBAL[ev.t]) theirs.forEach((r) => { if (!r.partner && r.name !== 'gift_recv') out.partnerLeaks.push(label + '→' + r.name); });
    }
    out.gamble = T.route({ t: 'gamble', p: 0, tier: 'legend', ok: false }, 0);
    out.errPartner = T.route({ t: 'err', p: 1, msg: 'x' }, 0).length;
    out.dbl = T.route({ t: 'summon', p: 0, r: 1, dbl: true }, 0).map((r) => r.name);
    out.giftRecv = T.route({ t: 'gift', p: 1, to: 0, u: 'archer', s: 1 }, 0).map((r) => r.name + (r.partner ? '@p' : ''));
    out.missingTypes = types.filter((t) => !out.byType[t]);
    return out;
  }, EVENT_TYPES);
  check('route', 'samples cover every DESIGN §5.6 event type', cov.missingTypes.length === 0, cov.missingTypes.join(','));
  check('route', 'every sample routes to ≥1 sound (local)', cov.silent.length === 0, cov.silent.join(','));
  check('route', 'routed names all exist', cov.unknown.length === 0, cov.unknown.join(','));
  check('route', 'partner-field events use the partner bus', cov.partnerLeaks.length === 0, cov.partnerLeaks.join(','));
  check('route', 'gamble: reel now, result after REVEAL', cov.gamble.length === 2 && cov.gamble[0].name === 'gamble_reel' && cov.gamble[1].name === 'gamble_fail' && Math.abs(cov.gamble[1].delay - api.reveal) < 1e-9, JSON.stringify(cov.gamble));
  check('route', 'partner err is silent', cov.errPartner === 0);
  check('route', '럭키 더블 adds jingle', cov.dbl.join() === 'summon_1,lucky_double', cov.dbl.join());
  check('route', 'gift to me plays receive chime locally', cov.giftRecv.join() === 'gift@p,gift_recv', cov.giftRecv.join());

  // ── 6. live context ──
  await page.click('#unlock');
  await page.waitForFunction(() => UB.Audio.isReady(), null, { timeout: 5000 });
  const live1 = await page.evaluate(async () => {
    const A = UB.Audio, T = A._test, c0 = T.ctx();
    for (let i = 0; i < 100; i++) A.unlock();
    const same = T.ctx() === c0;
    // every sound plays live without throwing
    const failed = [];
    for (const c of T.cases()) { T.stopAllSfx(); T.resetThrottle(); if (!A.play(c.name, c.opts)) failed.push(c.label); await new Promise((r) => setTimeout(r, 8)); }
    T.stopAllSfx();
    await new Promise((r) => setTimeout(r, 400));
    // dedupe: sim 'ready' + UI play('countdown') in the same frame → one sound
    T.resetStats();
    A.onEvent({ t: 'ready', n: 3 }, 0); A.play('countdown');
    const dedupe = A.stats();
    // mute
    A.setMuted(true); const mutedPlay = A.play('click'); A.setMuted(false); const unmutedPlay = A.play('select');
    // volumes (bad values ignored)
    A.setVolumes({ master: 0.5, music: 'x', sfx: NaN }); const v = A.getVolumes(); A.setVolumes({ master: 0.9, music: 0.7, sfx: 0.9 });
    return { same, failed, dedupePlayed: dedupe.played, deduped: dedupe.deduped, mutedPlay, unmutedPlay, v, state: T.ctx().state };
  });
  check('live', 'unlock() ×100 keeps one AudioContext', live1.same);
  check('live', 'every sfx case plays live', live1.failed.length === 0, live1.failed.join(','));
  check('live', 'ready + play("countdown") deduped to one', live1.dedupePlayed === 1 && live1.deduped === 1, JSON.stringify({ played: live1.dedupePlayed, deduped: live1.deduped }));
  check('live', 'muted → play() refused; unmuted → plays', live1.mutedPlay === false && live1.unmutedPlay === true);
  check('live', 'setVolumes ignores invalid values', live1.v.master === 0.5 && live1.v.music === 0.7 && live1.v.sfx === 0.9, JSON.stringify(live1.v));

  const xf = await page.evaluate(async () => {
    const A = UB.Audio, T = A._test, w = (ms) => new Promise((r) => setTimeout(r, ms)), log = [];
    const snap = (tag) => log.push(tag + ': ' + T.tracks().map((t) => t.name + (t.stopping ? '~' : '') + '#' + t.cyc).join(' '));
    A.music('menu'); await w(1500); snap('menu');
    A.music('menu'); snap('menu again (no-op)');
    const menuOnce = T.tracks().length === 1;
    A.music('game'); await w(300); snap('→game'); const during = T.tracks().length;
    await w(1500); snap('game');
    A.onEvent({ t: 'wave', n: 10, boss: true }, 0); await w(1300); snap('auto boss'); const boss = A.currentMusic();
    A.onEvent({ t: 'wave', n: 11, boss: false }, 0); await w(2200); snap('auto game'); const back = T.tracks().filter((t) => !t.stopping)[0];
    A.onEvent({ t: 'end', win: true, reason: 'final', wave: 60 }, 0); await w(900); snap('auto victory'); const vic = A.currentMusic();
    A.music(null); await w(1600); snap('null');
    return { log, menuOnce, during, boss, backName: back && back.name, backCycle: back && back.cyc, vic, after: T.tracks().length, nodes: A.stats().musicNodes };
  });
  check('live', 'music(): idempotent for same state', xf.menuOnce, xf.log.join(' | '));
  check('live', 'crossfade overlaps old + new track', xf.during === 2, xf.log.join(' | '));
  check('live', 'auto: boss wave → boss theme', xf.boss === 'boss');
  check('live', 'auto: next wave → game theme at a new cycle', xf.backName === 'game' && xf.backCycle >= 1, xf.backName + '#' + xf.backCycle);
  check('live', 'auto: end(win) → victory stinger', xf.vic === 'victory');
  check('live', 'music(null) fades out and disposes all tracks', xf.after === 0, 'tracks ' + xf.after + ' musicNodes ' + xf.nodes);

  const vis = await page.evaluate(async () => {
    const A = UB.Audio, ctx = A._test.ctx(), w = (ms) => new Promise((r) => setTimeout(r, ms));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange')); await w(400); const hidden = ctx.state;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange')); await w(400); const shown = ctx.state;
    delete document.hidden;
    return { hidden, shown };
  });
  check('live', 'hidden tab suspends, visible resumes', vis.hidden === 'suspended' && vis.shown === 'running', JSON.stringify(vis));

  console.log('stress: 300 atk/hit events per second × 5 s …');
  const st1 = await page.evaluate(async () => {
    const A = UB.Audio, w = (ms) => new Promise((r) => setTimeout(r, ms));
    A._test.resetStats();
    const res = await window.stressAtkHit(5);
    for (let i = 0; i < 30 && (A.stats().liveVoices || A.stats().heldNodes); i++) await w(100);
    const s = A.stats();
    return Object.assign(res, { voicesAfter: s.voices, sfxNodesAfter: s.heldNodes, liveAfter: s.liveVoices });
  });
  check('stress', 'atk/hit 300/s: no errors', st1.errors === 0, 'UB.errors=' + st1.errors);
  check('stress', 'atk/hit 300/s: voices ≤ 30', st1.maxVoices <= 30, 'max ' + st1.maxVoices);
  check('stress', 'atk/hit 300/s: active nodes bounded (< 400)', st1.maxNodes < 400, 'max ' + st1.maxNodes);
  check('stress', 'atk/hit 300/s: throttled (< 35% played)', st1.played / st1.fired < 0.35, `${st1.played}/${st1.fired}`);
  check('stress', 'atk/hit 300/s: still audible (> 40 voices/s)', st1.played / 5 > 40, (st1.played / 5).toFixed(0) + '/s');
  check('stress', 'no leaks after stress (voices & nodes back to 0)', st1.voicesAfter === 0 && st1.sfxNodesAfter === 0 && st1.liveAfter === 0, JSON.stringify({ v: st1.voicesAfter, n: st1.sfxNodesAfter, l: st1.liveAfter }));

  console.log('stress: 3× full-game event mix + game music at max intensity × 10 s …');
  const st2 = await page.evaluate(async () => {
    const A = UB.Audio, T = A._test, w = (ms) => new Promise((r) => setTimeout(r, ms)), ctx = T.ctx();
    A.music('game'); A.setIntensity(1); await w(500);
    T.resetStats();
    const c0 = ctx.currentTime, w0 = performance.now();
    // priority sounds requested in the middle of the storm must never be refused
    let prioOk = 0, prioTried = 0;
    const iv = setInterval(() => { prioTried++; if (A.play(['summon_2', 'merge', 'sell', 'upgrade', 'gamble_win_epic'][prioTried % 5])) prioOk++; }, 400);
    const res = await window.stressGame3x(10);
    clearInterval(iv);
    const ratio = (ctx.currentTime - c0) / ((performance.now() - w0) / 1000);
    A.music(null);
    for (let i = 0; i < 60 && (A.stats().liveVoices || A.stats().heldNodes || A.stats().tracks); i++) await w(100); // longest sting ≈ 4.8 s
    const s = A.stats();
    return Object.assign(res, { prioOk, prioTried, clockRatio: ratio, voicesAfter: s.voices, nodesAfter: s.heldNodes, lowPower: s.lowPower, peakNodes: s.peakNodes });
  });
  check('stress', '3× mix: no errors', st2.errors === 0, 'UB.errors=' + st2.errors);
  check('stress', '3× mix: voices ≤ 40 (hard cap)', st2.maxVoices <= 40, 'max ' + st2.maxVoices);
  check('stress', '3× mix: active nodes (sfx+music) bounded (< 800)', st2.maxNodes < 800, 'max ' + st2.maxNodes + ' (peak sampled at 40 Hz: ' + st2.peakNodes + ')');
  check('stress', '3× mix: priority sounds never dropped', st2.prioOk === st2.prioTried && st2.prioTried > 0, `${st2.prioOk}/${st2.prioTried}`);
  check('stress', '3× mix: audio clock keeps real time (≥ 0.95)', st2.clockRatio >= 0.95, 'ratio ' + st2.clockRatio.toFixed(3));
  check('stress', '3× mix: everything released afterwards', st2.voicesAfter === 0 && st2.nodesAfter === 0, JSON.stringify({ v: st2.voicesAfter, n: st2.nodesAfter }));

  await page.setViewportSize({ width: 390, height: 844 });
  const shot = path.join(process.env.AUDIO_TEST_SHOTS || require('os').tmpdir(), 'audio-test-phone.png');
  await page.screenshot({ path: shot, fullPage: false });

  check('page', 'zero console errors/warnings', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
  await browser.close();
  if (server && !KEEP) server.kill();

  // ── report ──
  console.log('\nSFX offline renders (master chain, full volume)');
  console.log(pad('sound', 34) + lpad('len s', 7) + lpad('peak', 7) + lpad('rms', 8) + lpad('loud', 7) + lpad('nodes', 6) + '  ok');
  for (const r of sfx.rows) if (!r.error) console.log(pad(r.label, 34) + lpad(r.len.toFixed(2), 7) + lpad(r.peak.toFixed(3), 7) + lpad(r.rms.toFixed(4), 8) + lpad(r.loud.toFixed(3), 7) + lpad(r.nodes, 6) + '  ' + (r.ok ? '✓' : '✗'));
  console.log('\nMusic offline renders');
  console.log(pad('state', 40) + pad('section', 8) + lpad('peak', 7) + lpad('rms', 8) + lpad('minSec', 8) + lpad('x RT', 6) + '  ok');
  for (const r of mus.rows) console.log(pad(r.label, 40) + pad(r.sec, 8) + lpad(r.peak.toFixed(3), 7) + lpad(r.rms.toFixed(4), 8) + lpad(r.minSec.toFixed(4), 8) + lpad((r.secs * 1000 / r.ms).toFixed(1), 6) + '  ' + (r.ok ? '✓' : '✗'));
  console.log('\nStress');
  console.log('  atk/hit 300/s ×5s : fired ' + st1.fired + ', played ' + st1.played + ', dropped ' + st1.dropped + ', stolen ' + st1.stolen + ', max voices ' + st1.maxVoices + ', max nodes ' + st1.maxNodes);
  console.log('  3× game mix ×10s  : fired ' + st2.fired + ', played ' + st2.played + ', dropped ' + st2.dropped + ', stolen ' + st2.stolen + ', max voices ' + st2.maxVoices + ', max nodes ' + st2.maxNodes + ', clock x' + st2.clockRatio.toFixed(3) + ', priority ' + st2.prioOk + '/' + st2.prioTried + (st2.lowPower ? ' (low-power engaged)' : ''));
  console.log('  phone screenshot  : ' + shot);
  const fail = results.filter((r) => !r.ok);
  const groups = {};
  results.forEach((r) => { const g = groups[r.group] || (groups[r.group] = { ok: 0, n: 0 }); g.n++; if (r.ok) g.ok++; });
  console.log('\nSummary: ' + Object.keys(groups).map((g) => g + ' ' + groups[g].ok + '/' + groups[g].n).join(' · '));
  console.log((fail.length ? '✗ ' + fail.length + ' FAILED' : '✓ ALL ' + results.length + ' CHECKS PASSED') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
