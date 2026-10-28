#!/usr/bin/env node
/* Unit role calibration: measures each unit's real damage output inside the simulation.
 *   node unbbal/tests/core-calib.js
 * For every unit (1 copy, best-coverage slot, no upgrades) it reports
 *   crowd  — dps vs 60 slimes spread along the path (AoE / chain value)
 *   single — dps vs one tanky target circling the loop (boss value)
 *   armor  — dps vs one 120-armour target (stone golem check)
 *   ctl    — % of time the crowd was slowed/stunned/frozen (control value)
 * Numbers are informational (no assertions) and are recorded in docs/modules/core.md. */
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
['js/boot.js', 'js/core/util.js', 'js/core/data.js', 'js/core/sim.js', 'js/core/bot.js']
  .forEach((f) => require(path.join(ROOT, f)));
const UB = globalThis.UB, S = UB.Sim, D = UB.Data;

function bestSlot(id) {
  const cov = UB.Bot.COV[id];
  let b = 0;
  for (let s = 0; s < 18; s++) if (cov[s] > cov[b]) b = s;
  return b;
}

function measure(id, scenario) {
  const g = S.create({ mode: 'solo', diff: 'normal', seed: 7, quiet: true });
  g.phase = 'playing';
  g.wave.n = 5; g.wave.t = 1e9; g.wave.dur = 1e9; g.wave.tpl = 'basic';
  const P = g.players[0];
  S.debug.give(g, 0, id);
  const s = P.slots.findIndex((x) => x.u === id);
  const want = bestSlot(id);
  if (s !== want) S.command(g, 0, { c: 'move', from: s, to: want });
  const n = scenario === 'crowd' ? 60 : 1;
  for (let i = 0; i < n; i++) {
    S.debug.spawn(g, 0, scenario === 'crowd' ? 'slime' : 'turtle', 1);
    const m = P.mons[P.mons.length - 1];
    m.d = i * (2200 / n);
    m.hp = m.mhp = 1e12;
    m.armor = scenario === 'armor' ? 120 : 0;
    if (scenario !== 'crowd') m.speed = 70;
  }
  g.events.length = 0;
  const T = 40 * S.TPS;
  let ctl = 0;
  for (let t = 0; t < T; t++) {
    S.step(g);
    g.events.length = 0;
    if (scenario === 'crowd') for (const m of P.mons) if (m.fx & (1 | 2 | 32)) ctl++;
    for (const m of P.mons) m.d = m.d % 22000; // keep numbers small
  }
  return { dps: P.stats.dmg / 40, ctl: scenario === 'crowd' ? ctl / (T * n) : 0, coins: P.coins };
}

const rows = [];
for (const u of D.UNIT_LIST) {
  const c = measure(u.id, 'crowd'), s1 = measure(u.id, 'single'), a = measure(u.id, 'armor');
  rows.push({ id: u.id, r: u.r, role: u.role, crowd: c.dps, single: s1.dps, armor: a.dps, ctl: c.ctl,
              coins: c.coins - D.DIFFICULTY.normal.startCoins });
}
console.log('r  unit         role          crowd   single   armor  ctl%  coins/40s');
for (const r of rows) {
  console.log(`${r.r}  ${r.id.padEnd(11)}  ${r.role.padEnd(8)}  ${r.crowd.toFixed(0).padStart(7)}  ${r.single.toFixed(0).padStart(7)}` +
    `  ${r.armor.toFixed(0).padStart(6)}  ${(100 * r.ctl).toFixed(0).padStart(4)}  ${String(r.coins).padStart(5)}`);
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
