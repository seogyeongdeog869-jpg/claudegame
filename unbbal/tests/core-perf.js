#!/usr/bin/env node
/* 운빨존망겜 — core performance benchmark.
 *   node unbbal/tests/core-perf.js [--ticks 3000] [--quiet]
 * Worst-case-ish load: co-op (2 fields) × ~220 monsters each, both boards full (18 slots × 3 copies of
 * mixed myths / legends / epics incl. black holes, chains, time stop, splash), cosmetic events ON (as in the
 * browser), events drained every tick. Monsters that die are replaced so the count stays ~220/field.
 * Target (DESIGN): average < 0.6 ms per step. Exit code 1 if the average exceeds the target. */
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
['js/boot.js', 'js/core/util.js', 'js/core/data.js', 'js/core/sim.js', 'js/core/bot.js']
  .forEach((f) => require(path.join(ROOT, f)));
const UB = globalThis.UB, S = UB.Sim, D = UB.Data;
const argv = process.argv.slice(2);
const TICKS = parseInt((argv[argv.indexOf('--ticks') + 1]) || '3000', 10) || 3000;
const QUIET = argv.includes('--quiet');

D.BAL.MONSTER_LIMIT = 1e9;               // benchmark only: let the field hold 220+ monsters

const g = S.create({ mode: 'ai', diff: 'hard', seed: 99, quiet: QUIET });
while (g.phase === 'ready') S.step(g);
S.debug.wave(g, 45);
const board = ['zeus', 'voidmage', 'dragon', 'chrono', 'paladin', 'plague', 'assassin', 'casinoking', 'meteor',
  'stormlord', 'windarcher', 'icequeen', 'fortune', 'thunder', 'blizzard', 'cannon', 'toad', 'sniper'];
const types = ['slime', 'goblin', 'turtle', 'imp', 'golemite', 'ghost', 'bat', 'mushroom', 'skeleton'];
for (let p = 0; p < 2; p++) {
  const P = g.players[p];
  for (let s = 0; s < 18; s++) { P.slots[s].u = null; P.slots[s].n = 0; }
  board.forEach((id) => { for (let k = 0; k < 3; k++) S.debug.give(g, p, id); });
}
let serial = 0;
function topUp() {
  for (let p = 0; p < 2; p++) {
    const P = g.players[p];
    while (P.mons.length < 220) {
      S.debug.spawn(g, p, types[serial % types.length], 1);
      const m = P.mons[P.mons.length - 1];
      m.d = (serial * 37.7) % 2200;
      m.hp = m.mhp = 5e6;                 // tanky but killable → kills/splits/coins happen too
      serial++;
    }
  }
}
topUp();
g.events.length = 0;
// warm-up (JIT)
for (let i = 0; i < 300; i++) { S.step(g); g.events.length = 0; topUp(); g.wave.t = 1e9; }

const times = new Float64Array(TICKS);
let events = 0;
for (let i = 0; i < TICKS; i++) {
  g.wave.t = 1e9; g.wave.spawnLeft = 0;
  const t0 = process.hrtime.bigint();
  S.step(g);
  times[i] = Number(process.hrtime.bigint() - t0) / 1e6;
  events += g.events.length;
  g.events.length = 0;
  topUp();
}
const sorted = Array.from(times).sort((a, b) => a - b);
const avg = times.reduce((a, b) => a + b, 0) / TICKS;
const p99 = sorted[Math.floor(TICKS * 0.99)], worst = sorted[TICKS - 1];
console.log(`core-perf: ${TICKS} steps · 2 fields × ${g.players[0].mons.length}/${g.players[1].mons.length} monsters · ` +
  `54+54 unit copies · fx events ${QUIET ? 'OFF' : 'ON'}`);
console.log(`  avg ${avg.toFixed(3)} ms   p50 ${sorted[TICKS >> 1].toFixed(3)}   p99 ${p99.toFixed(3)}   worst ${worst.toFixed(3)} ms` +
  `   events/step ${(events / TICKS).toFixed(1)}   kills ${g.players[0].stats.kills + g.players[1].stats.kills}`);
if (avg > 0.6) { console.log('  FAIL: average above 0.6 ms target'); process.exit(1); }
console.log('  OK (target avg < 0.6 ms)');
