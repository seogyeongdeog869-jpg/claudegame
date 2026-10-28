#!/usr/bin/env node
/* NET — host → guest bandwidth + guest visual-fidelity benchmark for the hit-folding variants (Playwright, two pages
 * of index.html over the 'local' transport).
 *   unit0: previous packing — hits folded per (monster, unit) per snapshot, never on a monster that dies in the batch
 *   unit : shipped packing — as unit0, but a dying monster's hits fold into one except the killing blow
 *   mon  : as unit, live monsters folded per monster (any unit) — a kill-aware UB.Sim.compactEvents
 *   core : UB.Sim.compactEvents(drained) per tick (folds every same-monster hit, dying monsters included), then packing
 * Scenarios: normal (W12, ~8 mixed slots per board, the wave's own monsters) and late (W35, both boards 18 × 3
 * legends/myths, ~2 × 85 monsters kept topped up), each at 1x and 3x. Variants are interleaved in short windows.
 * Per variant: KB/s on the wire (host conn bytesOut), guest hit events/s, damage parity (Σ hit d guest/host) and
 * kill-pop sync = share of kills the renderer ties to a landing projectile (hit on that monster after the last atk
 * of the same unit) — the host's own full-fidelity stream is the reference.
 *   node unbbal/tests/net-bw.js [--win 4] [--rounds 2] [--only normal|late] [--modes unit0,unit,mon,core] [--json out.json] */
'use strict';
const fs = require('fs');
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('net-bw');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const WIN = +arg('--win', 4), ROUNDS = +arg('--rounds', 2), ONLY = arg('--only', null), OUT = arg('--json', null);
const MODES = (arg('--modes', 'unit0,unit,mon,core')).split(',');

function probe(page) {
  return page.evaluate(() => {
    // events are counted inside the host tick window [k0, k1]: host = its sim tick, guest = its playout clock
    const R = window.__bw = { on: false, k0: Infinity, k1: Infinity, hits: 0, dmg: 0, kills: 0, synced: 0, ac: { on: false, p: -1, u: '', ids: new Set() } };
    const KEEP = { hit: 1, aoe: 1, kill: 1, coin: 1, spawn: 1, stone: 1, skill: 1, chain: 1 };
    const orig = UB.Render.onEvent;
    UB.Render.onEvent = function (ev) {
      const k = UB.debug.pt();
      if (R.on && ev && typeof ev.t === 'string' && k >= R.k0 && k <= R.k1) {
        const A = R.ac;
        if (ev.t === 'atk') { A.on = true; A.p = ev.p; A.u = ev.u; A.ids.clear(); }
        else if (A.on && (!KEEP[ev.t] || ev.p !== A.p)) A.on = false;
        if (ev.t === 'hit') { R.hits++; R.dmg += ev.d || 0; if (A.on && ev.u === A.u && ev.p === A.p) A.ids.add(ev.m); }
        if (ev.t === 'kill' && !ev.boss) { R.kills++; if (A.on && A.ids.has(ev.m)) R.synced++; }
      }
      return orig.apply(this, arguments);
    };
  });
}
const take = (page) => page.evaluate(() => { const R = window.__bw, o = { hits: R.hits, dmg: R.dmg, kills: R.kills, synced: R.synced }; R.hits = R.dmg = R.kills = R.synced = 0; return o; });

async function pair(ctx) {
  const A = await S.page('host', '?debug=1&mute=1', { ctx });
  await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="local"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => UB.debug.net().code, null, 15000);
  const code = await A.evaluate(() => UB.debug.net().code);
  const B = await S.page('guest', '?debug=1&mute=1&join=' + code + '&m=local', { ctx });
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 20000);
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 8000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 15000);
  await H.waitFor(A, () => UB.App.game().phase === 'playing', null, 10000);
  return { A, B };
}
const SETUP = {
  normal: () => {
    UB.debug.wave(12);
    const board = ['archer', 'archer', 'archer', 'bomber', 'bomber', 'bomber', 'frost', 'frost', 'crossbow', 'crossbow', 'crossbow',
      'pyro', 'pyro', 'witch', 'knight', 'sniper', 'cannon', 'thunder'];
    for (const p of [0, 1]) for (const id of board) UB.debug.give(id, 1, p);
  },
  late: () => {
    UB.debug.wave(35);
    const ids = ['windarcher', 'meteor', 'icequeen', 'stormlord', 'fortune', 'dragon', 'zeus', 'assassin', 'casinoking', 'plague',
      'paladin', 'voidmage', 'chrono', 'windarcher', 'meteor', 'stormlord', 'dragon', 'zeus'];
    for (const p of [0, 1]) for (const id of ids) UB.debug.give(id, 3, p);
  }
};
function topUp(late) {
  return late ? () => { const g = UB.App.game(); for (const p of [0, 1]) { const n = 85 - UB.Sim.monsterCount(g, p); if (n > 0) UB.debug.spawn(n % 3 ? 'slime' : 'goblin', n, p); } }
    : () => { const g = UB.App.game(); for (const p of [0, 1]) { const P = g.players[p]; if (P.coins < 100) UB.debug.coins(200, p); } };
}

const rows = [];
S.run(async () => {
  for (const sc of ['normal', 'late']) {
    if (ONLY && ONLY !== sc) continue;
    const ctx = await S.browser.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 1 });
    const { A, B } = await pair(ctx);
    await A.evaluate(SETUP[sc]);
    await probe(A); await probe(B);
    for (const sp of [1, 3]) {
      await A.evaluate((v) => UB.debug.speed(v), sp);
      const acc = {};
      for (const m of MODES) acc[m] = { bytes: 0, ms: 0, host: { hits: 0, dmg: 0, kills: 0, synced: 0 }, guest: { hits: 0, dmg: 0, kills: 0, synced: 0 }, snaps: 0, mons: 0, n: 0 };
      for (let r = 0; r < ROUNDS; r++) {
        for (const m of MODES) {
          await A.evaluate((m) => UB.debug.netPack(m), m);
          await A.evaluate(topUp(sc === 'late'));
          await sleep(700);                                     // settle: the previous variant's batches drain
          const k0 = await A.evaluate(() => { const k = UB.App.game().tick; window.__bw.on = true; window.__bw.k0 = k; window.__bw.k1 = Infinity; UB.debug.evBytes(); window.__b0 = { b: UB.debug.net().conn.bytesOut, t: performance.now(), s: UB.debug.net().stats.snapsSent }; return k; });
          await B.evaluate((k) => { window.__bw.on = true; window.__bw.k0 = k; window.__bw.k1 = Infinity; }, k0);
          const t0 = Date.now();
          while (Date.now() - t0 < WIN * 1000) { await sleep(500); await A.evaluate(topUp(sc === 'late')); }
          const h = await A.evaluate(() => { const n = UB.debug.net(), g = UB.App.game(); window.__bw.k1 = g.tick; return { k1: g.tick, ev: UB.debug.evBytes(), b: n.conn.bytesOut - window.__b0.b, ms: performance.now() - window.__b0.t, s: n.stats.snapsSent - window.__b0.s, mons: g.players[0].mons.length + g.players[1].mons.length }; });
          await B.evaluate((k) => { window.__bw.k1 = k; }, h.k1);
          await H.waitFor(B, (k) => UB.debug.pt() > k + 2, h.k1, 8000);   // the guest has played the whole window back
          await A.evaluate(() => { window.__bw.on = false; });
          await B.evaluate(() => { window.__bw.on = false; });
          const hs = await take(A), gs = await take(B), a = acc[m];
          a.bytes += h.b; a.ms += h.ms; a.snaps += h.s; a.mons += h.mons; a.n++;
          a.ev = a.ev || {}; for (const k in h.ev || {}) a.ev[k] = (a.ev[k] || 0) + h.ev[k];
          for (const k in hs) { a.host[k] += hs[k]; a.guest[k] += gs[k]; }
        }
      }
      for (const m of MODES) {
        const a = acc[m], sec = a.ms / 1000;
        const row = {
          scenario: sc, speed: sp, mode: m, kbps: +(a.bytes / 1024 / sec).toFixed(1), snapHz: +(a.snaps / sec).toFixed(1), mons: Math.round(a.mons / a.n),
          hostHits: Math.round(a.host.hits / sec), guestHits: Math.round(a.guest.hits / sec),
          dmgParity: a.host.dmg ? +(a.guest.dmg / a.host.dmg).toFixed(3) : null,
          killsPerS: Math.round(a.host.kills / sec),
          syncHost: a.host.kills ? +(100 * a.host.synced / a.host.kills).toFixed(1) : null,
          syncGuest: a.guest.kills ? +(100 * a.guest.synced / a.guest.kills).toFixed(1) : null,
          evKBps: Object.fromEntries(Object.entries(a.ev || {}).map(([k, v]) => [k, +(v / 1024 / sec).toFixed(1)]).sort((x, y) => y[1] - x[1]).slice(0, 8))
        };
        rows.push(row);
        console.log(JSON.stringify(row));
      }
    }
    await ctx.close();
  }
  console.log('\nscenario speed mode  |  KB/s  snapHz  mons | hits/s host→guest | dmg parity | kills/s | kill-pop sync host / guest %');
  for (const r of rows) {
    console.log(r.scenario.padEnd(8) + (r.speed + 'x').padStart(5) + ' ' + r.mode.padEnd(5) + ' |' + String(r.kbps).padStart(6) + String(r.snapHz).padStart(8) +
      String(r.mons).padStart(6) + ' | ' + String(r.hostHits).padStart(6) + ' → ' + String(r.guestHits).padEnd(6) + ' | ' + String(r.dmgParity).padStart(9) +
      '  | ' + String(r.killsPerS).padStart(6) + '  | ' + r.syncHost + ' / ' + r.syncGuest);
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
});
