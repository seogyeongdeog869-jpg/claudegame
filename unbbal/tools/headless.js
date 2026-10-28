#!/usr/bin/env node
/* 운빨존망겜 — headless bot-vs-game runner (balance + regression).
 *
 *   node unbbal/tools/headless.js --runs 20 --diff normal --mode solo|ai --seed 123 [--check] [--verbose]
 *        [--skill 0.75] [--jobs 4] [--fx] [--json] [--maxmin 120]
 *
 * --check   assert invariants every tick (slow-ish)        --verbose  per-wave trace of every run
 * --skill   bot skill 0..1 (default 0.75)                  --jobs     parallel worker processes (default: cores)
 * --fx      also generate cosmetic events (atk/hit/aoe/chain) — default off for speed (sim state is identical)
 * --json    print the machine-readable summary as the last line
 * --set K=V override UB.Data values (e.g. --set BAL.HP_BASE=60)   --botopt JSON  bot ablation switches
 * Also usable as a module: require('./headless.js') → { loadCore, runGame, checkInvariants, summarize }. */
'use strict';
const path = require('path');
const os = require('os');
const { fork } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
let UBref = null;
function loadCore() {
  if (UBref) return UBref;
  ['js/boot.js', 'js/core/util.js', 'js/core/data.js', 'js/core/sim.js', 'js/core/bot.js']
    .forEach((f) => require(path.join(ROOT, f)));
  UBref = globalThis.UB;
  return UBref;
}

// --set PATH=VALUE overrides any UB.Data value for balance experiments, e.g.
//   --set BAL.HP_GROWTH=1.12  --set UNITS.dragon.atk=800  --set MONSTERS.lich.hpMul=60
function applySets(UB, sets) {
  (sets || []).forEach((kv) => {
    const eq = kv.indexOf('=');
    const keys = kv.slice(0, eq).split('.');
    let val = kv.slice(eq + 1);
    try { val = JSON.parse(val); } catch (e) { /* keep string */ }
    let o = UB.Data;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] == null) throw new Error('--set: no such key ' + kv);
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = val;
  });
  if (sets && sets.length && UB.Bot && UB.Bot.recalc) UB.Bot.recalc();
}

function parseArgs(argv) {
  const a = { runs: 20, diff: 'normal', mode: 'solo', seed: 1, check: false, verbose: false, skill: 0.75,
              jobs: Math.max(1, Math.min(os.cpus().length, 8)), fx: false, json: false, maxmin: 120 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    switch (k) {
      case '--runs': a.runs = parseInt(v, 10); i++; break;
      case '--diff': a.diff = v; i++; break;
      case '--mode': a.mode = v; i++; break;
      case '--seed': a.seed = parseInt(v, 10); i++; break;
      case '--skill': a.skill = parseFloat(v); i++; break;
      case '--jobs': a.jobs = parseInt(v, 10); i++; break;
      case '--maxmin': a.maxmin = parseFloat(v); i++; break;
      case '--check': a.check = true; break;
      case '--verbose': a.verbose = true; break;
      case '--fx': a.fx = true; break;
      case '--json': a.json = true; break;
      case '--worker': a.worker = true; break;
      case '--set': (a.set = a.set || []).push(v); i++; break;
      case '--botopt': a.botopt = JSON.parse(v); i++; break;
      default: break;
    }
  }
  return a;
}

// ── Invariants ────────────────────────────────────────────────
function checkInvariants(UB, g) {
  const D = UB.Data, BAL = D.BAL;
  const bad = (msg) => { throw new Error('invariant @tick ' + g.tick + ': ' + msg); };
  const fin = (v) => typeof v === 'number' && isFinite(v);
  if (!fin(g.rng) || (g.rng | 0) !== g.rng) bad('rng');
  if (!fin(g.time) || !fin(g.wave.t) || !fin(g.wave.n)) bad('time/wave');
  if (g.wave.n < 0) bad('wave n');
  if ([1, 2, 3].indexOf(g.speed) < 0) bad('speed');
  if (['ready', 'playing', 'won', 'lost'].indexOf(g.phase) < 0) bad('phase');
  const ids = new Set();
  for (const P of g.players) {
    if (!fin(P.coins) || P.coins < 0 || Math.floor(P.coins) !== P.coins) bad('coins ' + P.coins);
    if (!fin(P.stones) || P.stones < 0 || Math.floor(P.stones) !== P.stones) bad('stones ' + P.stones);
    if (P.summonCost !== BAL.SUMMON_BASE + P.summons * BAL.SUMMON_STEP) bad('summonCost');
    if (P.pend !== null && !D.UNITS[P.pend]) bad('pending summon ' + P.pend);
    for (const k of BAL.GAMBLE_TIERS) if (!(P.pity[k] >= 0 && P.pity[k] <= BAL.GAMBLE[k].ceil)) bad('pity ' + k + ' ' + P.pity[k]);
    for (const k of BAL.UPGRADE_KEYS) if (!(P.up[k] >= 0 && P.up[k] <= BAL.UPGRADES[k].max)) bad('up ' + k);
    if (P.slots.length !== 18) bad('slot count');
    for (const sl of P.slots) {
      if (sl.n < 0 || sl.n > 3 || (sl.n | 0) !== sl.n) bad('stack ' + sl.n);
      if ((sl.u === null) !== (sl.n === 0)) bad('slot u/n mismatch');
      if (sl.u !== null && !D.UNITS[sl.u]) bad('unit id ' + sl.u);
      for (let k = 0; k < sl.n; k++) if (!fin(sl.cd[k]) || sl.cd[k] < -1e-9) bad('cd');
    }
    for (const m of P.mons) {
      if (m.dead) bad('dead monster left in list');
      if (!fin(m.hp) || !fin(m.mhp) || m.hp <= 0 || m.hp > m.mhp + 1e-6) bad('hp ' + m.hp + '/' + m.mhp + ' ' + m.t);
      if (!fin(m.d) || !fin(m.x) || !fin(m.y) || !fin(m.px) || !fin(m.py)) bad('pos');
      if (m.x < 0 || m.x > D.GEOM.W || m.y < 0 || m.y > D.GEOM.H) bad('pos out of field');
      if (!fin(m.sh) || m.sh < 0 || !fin(m.fx)) bad('sh/fx');
      if (!D.MONSTERS[m.t]) bad('monster type');
      if (ids.has(m.id)) bad('dup monster id ' + m.id);
      ids.add(m.id);
    }
    if (g.phase === 'playing' && P.mons.length >= BAL.MONSTER_LIMIT) bad('over limit while playing');
    if (P.hunt.active && !P.mons.some((m) => m.id === P.hunt.active.id)) bad('hunt active w/o monster');
  }
}

// ── One game ─────────────────────────────────────────────────
function runGame(opts) {
  const UB = loadCore();
  const S = UB.Sim, D = UB.Data;
  const g = S.create({ mode: opts.mode, diff: opts.diff, seed: opts.seed, quiet: !opts.fx });
  const bots = g.players.map(() => ({ skill: opts.skill, opts: opts.botopt || undefined }));
  const maxTicks = Math.round((opts.maxmin || 120) * 60 * S.TPS);
  const first = [-1, -1, -1, -1, -1];
  const waveCount = {};     // wave → [sumCount, samples]
  let errs = 0, cmds = 0, lastWave = 0;
  const errMsgs = {};
  let worstStep = 0;
  const t0 = process.hrtime.bigint();
  const trace = [];
  while (g.phase !== 'won' && g.phase !== 'lost' && g.tick < maxTicks) {
    if (g.tick % 15 === 0) {
      for (let p = 0; p < g.players.length; p++) {
        const list = UB.Bot.think(g, p, bots[p]);
        for (const c of list) {
          cmds++;
          const r = S.command(g, p, c);
          if (!r.ok) { errs++; errMsgs[c.c + ':' + r.err] = (errMsgs[c.c + ':' + r.err] || 0) + 1; }
        }
      }
    }
    const s0 = opts.timeSteps ? process.hrtime.bigint() : 0n;
    S.step(g);
    if (opts.timeSteps) {
      const dtm = Number(process.hrtime.bigint() - s0) / 1e6;
      if (dtm > worstStep) worstStep = dtm;
    }
    g.events.length = 0;
    if (opts.check) checkInvariants(UB, g);
    if (g.tick % 30 === 0 && g.phase === 'playing') {
      const n = g.wave.n;
      let c = 0;
      for (const P of g.players) c = Math.max(c, P.mons.length);
      const wc = waveCount[n] || (waveCount[n] = [0, 0]);
      wc[0] += c; wc[1]++;
    }
    if (g.wave.n !== lastWave) {
      lastWave = g.wave.n;
      for (const P of g.players) {
        for (const sl of P.slots) {
          if (sl.u) { const r = D.UNITS[sl.u].r; if (first[r] < 0) first[r] = g.wave.n; }
        }
      }
      if (opts.verbose) {
        const P = g.players[0];
        trace.push('  w' + String(g.wave.n).padStart(2) + ' t' + (g.time / 60).toFixed(1) + 'm mons ' +
          g.players.map((q) => q.mons.length).join('/') + ' coins ' + P.coins + ' stones ' + P.stones +
          ' pow ' + Math.round(UB.Bot.boardPower(P)) + ' need ' + Math.round(1.5 * S.waveHP(g, g.wave.n)) +
          ' sum ' + P.summons + ' up ' + [P.up.basic, P.up.epic, P.up.legend, P.up.luck].join(',') +
          ' board ' + P.slots.filter((s) => s.u).map((s) => s.u + (s.n > 1 ? 'x' + s.n : '')).join(' '));
      }
    }
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const dmgByUnit = {};
  for (const P of g.players) {
    for (const k in P.stats.dmgByUnit) dmgByUnit[k] = (dmgByUnit[k] || 0) + P.stats.dmgByUnit[k];
  }
  const res = g.result || { win: false, reason: 'timeout', wave: g.wave.n, time: Math.round(g.time) };
  return {
    seed: opts.seed, wave: res.wave, win: !!res.win, reason: res.reason, time: res.time, ticks: g.tick,
    ms, msPerTick: ms / Math.max(1, g.tick), worstStep, first, errs, cmds, errMsgs,
    waveCount, dmgByUnit,
    stats: g.players.map((P) => Object.assign({}, P.stats, { dmgByUnit: undefined, coins: P.coins, stones: P.stones,
      up: P.up, summons: P.summons })),
    trace
  };
}

// ── Summary ──────────────────────────────────────────────────
function median(a) {
  if (!a.length) return NaN;
  const b = a.slice().sort((x, y) => x - y), m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
}
function mean(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN; }

function summarize(results, opts) {
  const UB = loadCore(), D = UB.Data;
  const waves = results.map((r) => r.wave);
  const final = D.DIFFICULTY[opts.diff] ? D.DIFFICULTY[opts.diff].final : 60;
  const firsts = [1, 2, 3, 4].map((r) => {
    const v = results.map((x) => x.first[r]).filter((w) => w > 0);
    return { n: v.length, avg: mean(v) };
  });
  // avg max-field monster count by wave decile
  const span = final > 0 ? final : 100;
  const dec = [];
  for (let d = 0; d < 10; d++) dec.push([0, 0]);
  for (const r of results) {
    for (const w in r.waveCount) {
      const wi = parseInt(w, 10);
      if (wi < 1) continue;
      const di = Math.min(9, Math.floor((wi - 1) / (span / 10)));
      dec[di][0] += r.waveCount[w][0]; dec[di][1] += r.waveCount[w][1];
    }
  }
  const dmg = {};
  let dmgTot = 0;
  for (const r of results) for (const k in r.dmgByUnit) { dmg[k] = (dmg[k] || 0) + r.dmgByUnit[k]; dmgTot += r.dmgByUnit[k]; }
  const reasons = {}, endAt = {};
  for (const r of results) {
    reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    if (!r.win) { const k = 'W' + r.wave + (r.reason === 'boss' ? 'b' : r.reason === 'overflow' ? 'o' : ''); endAt[k] = (endAt[k] || 0) + 1; }
  }
  const totalTicks = results.reduce((a, r) => a + r.ticks, 0);
  const totalMs = results.reduce((a, r) => a + r.ms, 0);
  return {
    runs: results.length, diff: opts.diff, mode: opts.mode, skill: opts.skill,
    wave: { mean: mean(waves), median: median(waves), min: Math.min.apply(null, waves), max: Math.max.apply(null, waves) },
    winPct: 100 * results.filter((r) => r.win).length / Math.max(1, results.length),
    winTimeMin: mean(results.filter((r) => r.win).map((r) => r.time / 60)),
    reasons, endAt,
    first: { rare: firsts[0], epic: firsts[1], legend: firsts[2], myth: firsts[3] },
    deciles: dec.map((d) => (d[1] ? d[0] / d[1] : null)),
    msPerTick: totalMs / Math.max(1, totalTicks),
    errs: results.reduce((a, r) => a + r.errs, 0), cmds: results.reduce((a, r) => a + r.cmds, 0),
    dmgShare: Object.keys(dmg).sort((a, b) => dmg[b] - dmg[a]).map((k) => [k, Math.round(1000 * dmg[k] / dmgTot) / 10])
  };
}

function printSummary(sm, results, opts) {
  const f1 = (v) => (v == null || isNaN(v) ? '  -  ' : v.toFixed(1));
  console.log('');
  console.log(`=== ${sm.runs} runs · diff ${sm.diff} · mode ${sm.mode} · skill ${sm.skill} ===`);
  console.log(`wave  mean ${f1(sm.wave.mean)}  median ${f1(sm.wave.median)}  min ${sm.wave.min}  max ${sm.wave.max}`);
  console.log(`win   ${sm.winPct.toFixed(0)}%   (avg win time ${f1(sm.winTimeMin)} min @1x)   reasons ${JSON.stringify(sm.reasons)}`);
  console.log('deaths  ' + Object.keys(sm.endAt).sort((a, b) => parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10))
    .map((k) => k + '×' + sm.endAt[k]).join(' '));
  console.log(`first rarity wave avg  rare ${f1(sm.first.rare.avg)}  epic ${f1(sm.first.epic.avg)}  ` +
    `legend ${f1(sm.first.legend.avg)} (${sm.first.legend.n}/${sm.runs})  myth ${f1(sm.first.myth.avg)} (${sm.first.myth.n}/${sm.runs})`);
  console.log('avg monsters by wave decile  ' + sm.deciles.map((d) => (d == null ? '-' : d.toFixed(0))).join(' | '));
  console.log(`ms/tick ${sm.msPerTick.toFixed(4)}   bot cmds ${sm.cmds}  failed ${sm.errs} (${(100 * sm.errs / Math.max(1, sm.cmds)).toFixed(1)}%)`);
  const errAgg = {};
  for (const r of results) for (const k in r.errMsgs) errAgg[k] = (errAgg[k] || 0) + r.errMsgs[k];
  const errTop = Object.keys(errAgg).sort((a, b) => errAgg[b] - errAgg[a]).slice(0, 6);
  if (errTop.length) console.log('  failures: ' + errTop.map((k) => k + ' ×' + errAgg[k]).join(', '));
  console.log('MVP damage share  ' + sm.dmgShare.slice(0, 14).map((x) => x[0] + ' ' + x[1] + '%').join(', '));
}

let setsApplied = false;
function runSeeds(opts, seeds) {
  if (!setsApplied) { applySets(loadCore(), opts.set); setsApplied = true; }
  return seeds.map((seed) => runGame(Object.assign({}, opts, { seed })));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.worker) {
    process.on('message', (msg) => {
      try {
        const out = runSeeds(msg.opts, msg.seeds);
        process.send({ ok: true, out }, () => process.exit(0));
      } catch (e) {
        process.send({ ok: false, err: String(e && e.stack || e) }, () => process.exit(1));
      }
    });
    return;
  }
  loadCore();
  applySets(UBref, opts.set);
  setsApplied = true;
  const seeds = [];
  for (let i = 0; i < opts.runs; i++) seeds.push(opts.seed + i);
  const jobs = Math.max(1, Math.min(opts.jobs, seeds.length));
  let results = [];
  const t0 = Date.now();
  if (jobs === 1) {
    results = runSeeds(opts, seeds);
  } else {
    const chunks = [];
    for (let j = 0; j < jobs; j++) chunks.push([]);
    seeds.forEach((s, i) => chunks[i % jobs].push(s));
    const parts = await Promise.all(chunks.map((chunk) => new Promise((resolve, reject) => {
      const child = fork(__filename, ['--worker'], { stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });
      child.on('message', (m) => (m.ok ? resolve(m.out) : reject(new Error(m.err))));
      child.on('error', reject);
      child.on('exit', (code) => { if (code) reject(new Error('worker exit ' + code)); });
      child.send({ opts, seeds: chunk });
    })));
    for (const p of parts) results = results.concat(p);
    results.sort((a, b) => a.seed - b.seed);
  }
  for (const r of results) {
    console.log(`seed ${String(r.seed).padStart(5)}  wave ${String(r.wave).padStart(3)}  ${r.win ? 'WIN ' : 'lose'} ` +
      `${String(r.reason).padEnd(8)} ${(r.time / 60).toFixed(1).padStart(5)} min  first r/e/l/m ${r.first.slice(1).join('/')}` +
      `  kills ${r.stats[0].kills}  ups ${[r.stats[0].up.basic, r.stats[0].up.epic, r.stats[0].up.legend, r.stats[0].up.luck].join(',')}` +
      `  ${r.msPerTick.toFixed(3)} ms/tick`);
    if (opts.verbose) console.log(r.trace.join('\n'));
  }
  const sm = summarize(results, opts);
  printSummary(sm, results, opts);
  console.log(`(wall ${((Date.now() - t0) / 1000).toFixed(1)} s, ${jobs} job${jobs > 1 ? 's' : ''})`);
  if (opts.json) console.log(JSON.stringify(sm));
}

if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { loadCore, runGame, checkInvariants, summarize, parseArgs, applySets };
