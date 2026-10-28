#!/usr/bin/env node
/* Runs every integration e2e test in sequence against one dev server and prints a summary
 * (solo · ai · p2p local/manual · co-op lobby/rematch/connection-state regressions · PeerJS failure · audio in game ·
 * robustness loops · guest smoothness · dist · shots).
 *   node unbbal/tests/e2e-all.js [--quick]      (--quick: shorter play sessions)   PORT env (default 8110)
 * Screenshots land in $TMPDIR/ubzm-e2e/<suite>/ unless --shots=DIR is given (forwarded to every suite). */
'use strict';
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { PORT, BASE, ROOT, sleep } = require('./e2e-lib');

const quick = process.argv.includes('--quick');
const shots = process.argv.find((a) => a.startsWith('--shots='));
const SUITES = [
  ['e2e-solo.js', quick ? ['--secs', '30'] : []],
  ['e2e-ai.js', quick ? ['--secs', '25'] : []],
  ['e2e-p2p.js', quick ? ['--secs', '25'] : []],
  ['e2e-coop.js', []],
  ['e2e-peer.js', []],
  ['e2e-audio.js', quick ? ['--secs', '12'] : []],
  ['e2e-robust.js', quick ? ['--loops', '4'] : []],
  ['net-smooth.js', ['--check', '--secs', quick ? '3' : '4', '--links', '0/0/0,150/50/0.01']],
  ['e2e-dist.js', []],
  ['e2e-shots.js', []]
];

(async () => {
  let server = null;
  try { await fetch(BASE); } catch (e) {
    server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) { await sleep(100); try { await fetch(BASE); break; } catch (e2) { /* retry */ } }
  }
  const rows = [];
  for (const [file, args] of SUITES) {
    const t0 = Date.now();
    console.log('\n━━━ ' + file + ' ' + args.join(' '));
    const r = spawnSync(process.execPath, [path.join(__dirname, file)].concat(args, shots ? [shots + '/' + file.replace(/\.js$/, '')] : []),
      { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', env: Object.assign({}, process.env, { PORT: String(PORT) }), maxBuffer: 64 << 20 });
    process.stdout.write(r.stdout || '');
    const last = (r.stdout || '').trim().split('\n').filter((l) => /checks passed/.test(l)).pop() || '(no summary)';
    rows.push({ file, ok: r.status === 0, secs: ((Date.now() - t0) / 1000).toFixed(0), last });
  }
  if (server) server.kill();
  console.log('\n══════ e2e summary ══════');
  for (const r of rows) console.log((r.ok ? ' PASS ' : ' FAIL ') + r.file.padEnd(14) + r.secs.padStart(5) + ' s   ' + r.last.replace(/^.*?: /, ''));
  process.exitCode = rows.every((r) => r.ok) ? 0 : 1;
})();
