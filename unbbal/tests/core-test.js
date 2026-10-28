#!/usr/bin/env node
/* 운빨존망겜 — core unit/integration tests (Node, no deps).
 *   node unbbal/tests/core-test.js            (exit code 0 = all pass)
 * Covers: determinism, command fuzzing, merge/craft/sell/move/gamble/gift/upgrade/hunt/box rules,
 * wave/boss/lose/win flow, statuses, event schema (§5.6), snapshot round-trip + size, view queries. */
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
['js/boot.js', 'js/core/util.js', 'js/core/data.js', 'js/core/sim.js', 'js/core/bot.js']
  .forEach((f) => require(path.join(ROOT, f)));
const { checkInvariants } = require(path.join(ROOT, 'tools/headless.js'));
const UB = globalThis.UB, S = UB.Sim, D = UB.Data, U = UB.Util, BAL = D.BAL;
UB.reportError = (e, where) => { throw new Error('reportError ' + where + ': ' + (e && e.stack || e)); };

let passed = 0, failed = 0;
const fails = [];
const ONLY = process.env.CORE_TEST || '';
const VERBOSE = !!process.env.CORE_VERBOSE;
function test(name, fn) {
  if (ONLY && name.indexOf(ONLY) < 0) return;
  const t0 = Date.now();
  if (VERBOSE) process.stdout.write('\n' + name + ' … ');
  try { fn(); passed++; process.stdout.write(VERBOSE ? 'ok ' + (Date.now() - t0) + 'ms' : '.'); } catch (e) {
    failed++; fails.push(name + '\n    ' + (e && e.stack || e).split('\n').slice(0, 4).join('\n    '));
    process.stdout.write('F');
  }
}
function ok(c, msg) { if (!c) throw new Error('assert failed: ' + (msg || '')); }
function eq(a, b, msg) { if (a !== b) throw new Error((msg || 'eq') + ': expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }

// ── helpers ───────────────────────────────────────────────────
function fresh(opts) { const g = S.create(Object.assign({ mode: 'solo', diff: 'normal', seed: 42 }, opts || {})); return g; }
function toPlaying(g) { while (g.phase === 'ready') S.step(g); g.events.length = 0; return g; }
function give(g, p, id, n) { for (let i = 0; i < (n || 1); i++) S.debug.give(g, p, id); g.events.length = 0; }
function count(g, p, id) { return S.owned(g.players[p], id); }
function lastEv(g, t) { for (let i = g.events.length - 1; i >= 0; i--) if (g.events[i].t === t) return g.events[i]; return null; }
function stepN(g, n) { for (let i = 0; i < n; i++) S.step(g); }
function clearMons(g) { for (const P of g.players) P.mons.length = 0; }
function place(m, d) { m.d = d; const q = S.pathPos(d); m.x = m.px = q.x; m.y = m.py = q.y; m.dir = q.dir; }

// ── §5.6 event schema ─────────────────────────────────────────
const SCHEMA = {
  atk: ['p', 's', 'k', 'u', 'fx', 'x', 'y', 'tx', 'ty', 'm'], chain: ['p', 's', 'u', 'pts'],
  hit: ['p', 'm', 'x', 'y', 'd', 'cr', 'u'], aoe: ['p', 'x', 'y', 'r', 'fx', 'u'],
  kill: ['p', 'm', 'mt', 'x', 'y', 'g', 'boss', 'hunt'], spawn: ['p', 'm', 'mt', 'boss', 'hunt'],
  summon: ['p', 's', 'u', 'r', 'dbl'], merge: ['p', 's', 'from', 'u', 'r'], myth: ['p', 's', 'u'],
  sell: ['p', 's', 'u', 'coins', 'stones'], move: ['p', 'from', 'to'], gamble: ['p', 'tier', 'ok', 'u', 's'],
  upgrade: ['p', 'k', 'lvl'], gift: ['p', 'to', 'u', 's'], wave: ['n', 'boss'], bossWarn: ['n'], ready: ['n'],
  skill: ['p', 'u', 'k', 'x', 'y', 'v'], bossSkill: ['p', 'm', 'k', 'v'], coin: ['p', 'x', 'y', 'g'],
  stone: ['p', 'x', 'y', 'n'], hunt: ['p', 'tier', 'st', 'm'], box: ['p', 'st', 'x', 'y', 'reward'], bossFocus: ['n', 'v'],
  emote: ['p', 'e'], speed: ['v'], pause: ['v'], warn: ['p', 'n'], end: ['win', 'reason', 'wave'], err: ['p', 'msg']
};
const AOE_FX = ['explode', 'frostnova', 'freeze', 'meteor', 'poison', 'holy', 'blackhole', 'dice6', 'dragonfire', 'smite'];
function checkEvent(e) {
  const f = SCHEMA[e.t];
  ok(f, 'unknown event type ' + e.t);
  for (const k of f) ok(Object.prototype.hasOwnProperty.call(e, k), e.t + ' missing field ' + k);
  if (e.t === 'aoe') ok(AOE_FX.includes(e.fx), 'aoe fx ' + e.fx);
  if (e.t === 'skill') ok(['timestop', 'blackhole', 'dice'].includes(e.k), 'skill k ' + e.k);
  if (e.t === 'bossSkill') ok(['split', 'regen', 'summon', 'enrage', 'dice', 'shield'].includes(e.k), 'bossSkill k ' + e.k);
  if (e.t === 'hunt') ok(['spawn', 'win', 'fail'].includes(e.st), 'hunt st');
  if (e.t === 'box') ok(['spawn', 'open', 'expire'].includes(e.st), 'box st');
  if (e.t === 'end') ok(['overflow', 'boss', 'final', 'quit'].includes(e.reason), 'end reason');
  if (e.t === 'hit') ok(Number.isInteger(e.d) && e.d >= 1, 'hit d int');
  if (e.t === 'err') ok(typeof e.msg === 'string' && e.msg.length > 0, 'err msg');
  for (const k in e) if (typeof e[k] === 'number') ok(isFinite(e[k]), e.t + '.' + k + ' finite');
}

// ── Data integrity ────────────────────────────────────────────
test('data: unit ids, rarities, lines, roles, descs', () => {
  eq(D.UNIT_LIST.length, 28, 'unit count');
  for (let r = 0; r < 4; r++) eq(D.BY_RARITY[r].length, 5, 'rarity ' + r);
  eq(D.BY_RARITY[4].length, 8, 'myths');
  const ids = ['archer', 'bomber', 'frost', 'hammer', 'luckycat', 'crossbow', 'pyro', 'witch', 'knight', 'gambler',
    'sniper', 'cannon', 'blizzard', 'thunder', 'toad', 'windarcher', 'meteor', 'icequeen', 'stormlord', 'fortune',
    'dragon', 'chrono', 'zeus', 'assassin', 'casinoking', 'plague', 'paladin', 'voidmage'];
  for (const id of ids) {
    const u = D.UNITS[id];
    ok(u, 'missing ' + id);
    ok(typeof u.name === 'string' && /[가-힣]/.test(u.name), 'korean name ' + id);
    ok(u.role.length >= 2 && u.role.length <= 6, 'role len ' + id + ' ' + u.role);
    ok(/[가-힣]/.test(u.desc) && u.desc.length > 8, 'desc ' + id);
    ok(['phys', 'magic', 'true'].includes(u.dmg), 'dmg type ' + id);
    ok(u.atk > 0 && u.aspd > 0 && u.range > 0, 'stats ' + id);
    ok(D.LINES[u.line], 'line ' + id);
  }
  for (const m of D.MYTH_LIST) {
    ok(D.RECIPES[m] && D.UNITS[m].r === 4, 'recipe ' + m);
    for (const ing of D.RECIPES[m]) ok(D.UNITS[ing] && D.UNITS[ing].r < 4, 'ingredient ' + ing);
    ok(D.RECIPES[m].some((ing) => D.UNITS[ing].r === 3), 'every recipe needs a 전설: ' + m);
    eq(new Set(D.RECIPES[m]).size, D.RECIPES[m].length, 'no duplicate ingredient ' + m);
    for (const ing of D.RECIPES[m]) ok(D.USED_IN[ing].includes(m), 'USED_IN ' + ing + ' → ' + m);
  }
  for (const id in D.USED_IN) for (const m of D.USED_IN[id]) ok(D.RECIPES[m].includes(id), 'USED_IN consistent ' + id);
  const mons = ['slime', 'bat', 'goblin', 'turtle', 'ghost', 'mushroom', 'sporeling', 'imp', 'golemite', 'skeleton',
    'goldgoblin', 'mimic', 'luckydragon', 'kingslime', 'stonegolem', 'vampire', 'lich', 'demonlord', 'dicegod'];
  for (const id of mons) {
    const m = D.MONSTERS[id];
    ok(m && /[가-힣]/.test(m.name) && /[가-힣]/.test(m.desc), 'monster ' + id);
    ok(typeof m.boss === 'boolean' && [-1, 0, 1, 2].includes(m.hunt) && typeof m.slowImmune === 'boolean', 'flags ' + id);
    ok(m.size >= 12 && m.size <= 56, 'size ' + id);
  }
  eq(D.BOSS_ORDER.join(), 'kingslime,stonegolem,vampire,lich,demonlord,dicegod');
  eq(D.EMOTES.length, 6);
  eq(D.DIFF_LIST.join(), 'easy,normal,hard,hell');
  for (const o of BAL.SUMMON_ODDS) ok(Math.abs(o.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'odds sum');
  for (const w of D.WAVES) for (const e of w.pool) ok(D.MONSTERS[e[0]], 'wave pool ' + e[0]);
});

test('geometry: path, slots, stack offsets', () => {
  const a = S.pathPos(0); eq(a.x, 30); eq(a.y, 30); eq(a.dir, 'r');
  const b = S.pathPos(700); eq(b.x, 730); eq(b.y, 30); eq(b.dir, 'd');
  const c = S.pathPos(1100); eq(c.x, 730); eq(c.y, 430); eq(c.dir, 'l');
  const d = S.pathPos(1800); eq(d.x, 30); eq(d.y, 430); eq(d.dir, 'u');
  const e = S.pathPos(2200 + 50); eq(e.x, 80); eq(e.y, 30);
  const f = S.pathPos(-100); eq(f.x, 30); eq(f.y, 130);
  eq(D.GEOM.PATH_LEN, 2200);
  const s0 = S.slotCenter(0); eq(s0.x, 130); eq(s0.y, 130);
  const s17 = S.slotCenter(17); eq(s17.x, 630); eq(s17.y, 330);
  const u = S.unitPos(7, 3, 2); eq(u.x, 230 + 22); eq(u.y, 230 + 16);
  eq(S.unitPos(7, 1, 0).x, 230);
  ok(S.slotCenter('x').x === 130, 'garbage slot is safe');
});

test('util: rng determinism, ranges, weighted', () => {
  const a = U.makeRng(5), b = U.makeRng(5);
  for (let i = 0; i < 100; i++) eq(U.rand(a), U.rand(b));
  const r = U.makeRng(9);
  for (let i = 0; i < 2000; i++) {
    const v = U.int(r, 3, 7); ok(v >= 3 && v <= 7 && Number.isInteger(v));
    const f = U.rand(r); ok(f >= 0 && f < 1);
  }
  const counts = [0, 0, 0];
  for (let i = 0; i < 30000; i++) counts[U.weighted(r, [1, 0, 3])]++;
  eq(counts[1], 0); ok(counts[2] > counts[0] * 2.5 && counts[2] < counts[0] * 3.5, 'weights');
  eq(U.weighted(r, [0, 0]), -1);
  ok(Number.isInteger(U.makeRng('abc').rng) && U.makeRng('abc').rng !== 0, 'string seed');
  const arr = [1, 2, 3, 4, 5]; U.shuffle(r, arr); eq(arr.slice().sort().join(), '1,2,3,4,5');
  eq(U.clamp(5, 0, 3), 3); eq(U.lerp(0, 10, 0.5), 5); eq(U.dist2(0, 0, 3, 4), 25);
});

// ── Ready / waves ─────────────────────────────────────────────
test('ready countdown 3,2,1,0 then wave 1', () => {
  const g = fresh();
  const seen = g.events.filter((e) => e.t === 'ready').map((e) => e.n);
  g.events.length = 0;
  for (let i = 0; i < 90; i++) { S.step(g); for (const e of g.events) if (e.t === 'ready') seen.push(e.n); if (i < 89) g.events.length = 0; }
  eq(seen.join(), '3,2,1,0');
  eq(g.phase, 'playing'); eq(g.wave.n, 1);
  ok(g.events.some((e) => e.t === 'wave' && e.n === 1 && e.boss === false), 'wave event');
  S.step(g);
  ok(g.events.some((e) => e.t === 'spawn'), 'first spawn on the next tick');
});

test('wave timer, spawn window, wave bonus, boss warning and boss wave', () => {
  const g = toPlaying(fresh());
  const P = g.players[0];
  P.coins = 100000; // irrelevant
  let spawns = 0, lastSpawnT = 0;
  const c0 = P.coins;
  eq(g.wave.dur, BAL.EARLY_WAVE_TIME, 'opening waves are shorter');
  for (let i = 0; i < BAL.EARLY_WAVE_TIME * 30 + 2; i++) {
    S.step(g);
    for (const e of g.events) if (e.t === 'spawn' && g.wave.n === 1) { spawns++; lastSpawnT = g.time; }
    g.events.length = 0;
  }
  eq(g.wave.n, 2, 'next wave after the timer regardless of survivors');
  ok(spawns >= 30, 'spawned a full wave: ' + spawns);
  ok(lastSpawnT - BAL.READY_TIME <= BAL.EARLY_SPAWN_WINDOW + 0.1, 'early spawn window ' + (lastSpawnT - BAL.READY_TIME));
  ok(P.coins >= c0 + S.waveBonus(2), 'wave bonus paid');
  S.debug.wave(g, BAL.EARLY_WAVES + 1); eq(g.wave.dur, BAL.WAVE_TIME, 'regular waves after the opening');
  // jump to wave 9 → bossWarn for 10 with 3 s left
  S.debug.wave(g, 9); g.events.length = 0;
  let warned = false, warnT = 0;
  for (let i = 0; i < 20 * 30 + 2; i++) {
    S.step(g);
    for (const e of g.events) if (e.t === 'bossWarn') { warned = true; warnT = g.wave.t; eq(e.n, 10); }
    g.events.length = 0;
    if (g.wave.n === 10) break;
  }
  ok(warned && warnT <= 3.01 && warnT > 2.9, 'bossWarn at 3 s, got ' + warnT);
  eq(g.wave.n, 10); ok(g.wave.boss); eq(g.wave.dur, BAL.BOSS_TIME);
  ok(P.mons.some((m) => m.boss && m.t === 'kingslime'), 'boss spawned');
  eq(g.wave.name, '킹슬라임');
});

test('boss killed → timer shrinks to 3 s; boss survives → lose(boss)', () => {
  const g = toPlaying(fresh());
  S.debug.wave(g, 10); g.events.length = 0;
  const P = g.players[0];
  const boss = P.mons.find((m) => m.boss);
  stepN(g, 30);
  boss.hp = 1; // next hit kills; deal it directly
  give(g, 0, 'sniper', 3);
  for (let i = 0; i < 300 && !boss.dead; i++) S.step(g);
  ok(boss.dead, 'boss died');
  ok(g.wave.bossDown && g.wave.t <= 3 + 1e-9, 'timer shrink ' + g.wave.t);
  ok(g.events.some((e) => e.t === 'kill' && e.boss), 'boss kill event');
  ok(g.events.some((e) => e.t === 'stone' && e.n >= 1), 'boss stones');
  // lose by boss timer
  const h = toPlaying(fresh({ seed: 3 }));
  S.debug.wave(h, 20);
  h.players[0].mons.find((m) => m.boss).hp = 1e12;
  for (let i = 0; i < 61 * 30 && h.phase === 'playing'; i++) { S.step(h); h.players[0].mons.forEach((m) => { if (!m.boss) m.dead = true; }); }
  eq(h.phase, 'lost'); eq(h.result.reason, 'boss'); eq(h.result.wave, 20);
  ok(h.events.some((e) => e.t === 'end' && e.reason === 'boss' && e.win === false), 'end event');
  // no-op after end
  const tk = h.tick; S.step(h); eq(h.tick, tk, 'step is a no-op after end');
});

test('overflow → lose(overflow) and warn events at 70/90', () => {
  const g = toPlaying(fresh());
  const seen = [];
  const take = () => { for (const e of g.events) if (e.t === 'warn') seen.push(e.n); g.events.length = 0; };
  S.debug.spawn(g, 0, 'turtle', 68); S.step(g); take();
  S.debug.spawn(g, 0, 'turtle', 2); S.step(g); take();
  S.step(g); take();
  S.debug.spawn(g, 0, 'turtle', 20); S.step(g); take();
  eq(seen.join(), '70,90');
  S.debug.spawn(g, 0, 'turtle', 15); S.step(g);
  eq(g.phase, 'lost'); eq(g.result.reason, 'overflow');
  // co-op: field 0 overflows while field 1 has a monster dying this tick → both lists still compacted
  const h = toPlaying(fresh({ mode: 'ai' }));
  S.debug.spawn(h, 0, 'turtle', 120);
  S.debug.spawn(h, 1, 'slime', 1); h.players[1].mons[h.players[1].mons.length - 1].hp = 0.5;
  give(h, 1, 'zeus');
  h.players[1].slots[6].cd[0] = 0;
  S.step(h);
  eq(h.phase, 'lost');
  ok(h.players.every((P) => P.mons.every((m) => !m.dead)), 'no dead monsters left after the final step');
});

test('final boss kill → win(final); easy ends at 40', () => {
  const g = toPlaying(fresh({ diff: 'easy' }));
  eq(g.wave.final, 40);
  S.debug.wave(g, 40);
  const boss = g.players[0].mons.find((m) => m.boss);
  eq(boss.t, 'lich');
  give(g, 0, 'assassin', 3);
  boss.hp = 5;
  for (let i = 0; i < 600 && g.phase === 'playing'; i++) S.step(g);
  eq(g.phase, 'won'); eq(g.result.reason, 'final'); eq(g.result.win, true);
  eq(S.bossFor(80, 'hard'), 'dicegod'); eq(S.bossFor(70, 'hard'), 'kingslime'); eq(S.bossFor(60, 'normal'), 'dicegod');
  eq(S.bossFor(15, 'normal'), null);
  eq(fresh({ diff: 'hell' }).wave.final, 0);
});

// ── Commands ──────────────────────────────────────────────────
test('summon: cost, increments, placement order, lucky double, full board', () => {
  const g = fresh();
  const P = g.players[0];
  P.coins = 10000;
  const r = S.command(g, 0, { c: 'summon' });
  ok(r.ok); eq(P.summons, 1); eq(P.summonCost, BAL.SUMMON_BASE + BAL.SUMMON_STEP); eq(P.coins, 10000 - BAL.SUMMON_BASE);
  const ev = lastEv(g, 'summon');
  eq(ev.s, 6, 'first summon goes to middle row slot 6');
  ok(D.UNITS[ev.u].r === ev.r);
  // placement: stacks onto same id first
  const g2 = fresh(); const P2 = g2.players[0];
  give(g2, 0, 'archer'); give(g2, 0, 'bomber'); give(g2, 0, 'archer');
  eq(P2.slots[6].u, 'archer'); eq(P2.slots[6].n, 2); eq(P2.slots[7].u, 'bomber');
  // order: 6..11 then 0..5 then 12..17
  const g3 = fresh(); const ids = D.BY_RARITY[0].concat(D.BY_RARITY[1]).concat(D.BY_RARITY[2]).concat(D.BY_RARITY[3]);
  for (let i = 0; i < 18; i++) give(g3, 0, ids[i]);
  eq(g3.players[0].slots.map((s) => ids.indexOf(s.u)).join(), [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 12, 13, 14, 15, 16, 17].join());
  // full board, every slot a complete 3-stack → nothing could land: refused without rolling or charging
  for (const sl of g3.players[0].slots) sl.n = 3;
  g3.players[0].coins = 1000;
  const rng0 = g3.rng;
  const rf = S.command(g3, 0, { c: 'summon' });
  ok(!rf.ok); eq(rf.err, '자리가 없어요!');
  const err = lastEv(g3, 'err'); eq(err.p, 0); eq(err.msg, '자리가 없어요!');
  eq(g3.players[0].coins, 1000, 'not charged'); eq(g3.players[0].summons, 0); eq(g3.rng, rng0, 'no roll');
  eq(g3.players[0].pend, null); eq(S.canSummon(g3, 0), false);
  const g4 = fresh(); g4.players[0].coins = 5;
  eq(S.command(g4, 0, { c: 'summon' }).err, '코인이 부족해요!');
  // lucky double occurs ≈1%
  const g5 = fresh({ seed: 77 }); const P5 = g5.players[0];
  let dbl = 0, sums = 0;
  for (let i = 0; i < 4000; i++) {
    P5.coins = 1e9; S.command(g5, 0, { c: 'summon' });
    for (const e of g5.events) if (e.t === 'summon') { sums++; if (e.dbl) dbl++; }
    g5.events.length = 0;
    for (const sl of P5.slots) { sl.u = null; sl.n = 0; }
  }
  ok(dbl > 15 && dbl < 70, 'lucky doubles ' + dbl);
  eq(sums, 4000 + dbl);
});

test('summon on a full board: stacks onto partials, refunds + keeps a roll that fits nowhere', () => {
  // board: 17 complete 3-stacks + one partial 꼬마 궁수 (slot 6). No empty slot.
  const setup = (seed) => {
    const g = fresh({ seed }); const P = g.players[0];
    const others = D.UNIT_LIST.filter((u) => u.id !== 'archer' && u.r < 4).map((u) => u.id);
    P.slots[6].u = 'archer'; P.slots[6].n = 1;
    let k = 0;
    for (let s = 0; s < 18; s++) if (s !== 6) { P.slots[s].u = others[k++]; P.slots[s].n = 3; }
    P.coins = 100000;
    return g;
  };
  const g = setup(3), P = g.players[0];
  eq(S.emptyCount(P), 0);
  ok(S.canSummon(g, 0), 'a partial stack counts as room');
  const room = S.summonRoom(g, 0);
  eq(room.empty, 0); eq(room.stacks, 1); eq(room.pending, null);
  ok(Math.abs(room.chance - BAL.SUMMON_ODDS[0][0] / 5) < 1e-9, 'chance = P(common) × 1/5: ' + room.chance);
  let placed = 0, refused = 0;
  for (let seed = 1; seed < 80 && !(placed && refused); seed++) {
    const g = setup(seed), P = g.players[0];
    const c0 = P.coins, n0 = P.summons;
    const r = S.command(g, 0, { c: 'summon' });
    if (r.ok) {
      placed++;
      const ev = g.events.find((e) => e.t === 'summon' && !e.dbl);
      eq(ev.u, 'archer'); eq(ev.s, 6); eq(P.slots[6].n, 2, 'stacked onto the partial archer');
      eq(c0 - P.coins, BAL.SUMMON_BASE, 'charged'); eq(P.summons, n0 + 1); eq(P.pend, null);
      continue;
    }
    refused++;
    const pend = P.pend;
    ok(pend && pend !== 'archer' && D.UNITS[pend], 'pending roll kept: ' + pend);
    eq(r.err, '자리가 없어요! (' + D.UNITS[pend].name + ' 놓을 곳이 없어요)');
    eq(lastEv(g, 'err').msg, r.err); eq(lastEv(g, 'err').p, 0);
    eq(P.coins, c0, 'refunded'); eq(P.summons, n0, 'count unchanged');
    eq(S.canSummon(g, 0), false, 'pending roll fits nowhere → button off');
    eq(S.summonRoom(g, 0).chance, 0); eq(S.summonRoom(g, 0).pending, pend);
    // retrying does not reroll (no free rerolls on a full board): rng untouched, same unit named
    const rng = g.rng;
    eq(S.command(g, 0, { c: 'summon' }).err, r.err); eq(g.rng, rng, 'no reroll on retry'); eq(P.pend, pend);
    // make room (sell a whole other stack: one copy leaves a partial stack of a different unit — still no room)
    const s = P.slots.findIndex((x) => x.u && x.u !== 'archer' && x.u !== pend);
    ok(S.command(g, 0, { c: 'sell', s }).ok);
    eq(S.canSummon(g, 0), false, 'a partial stack of another unit is no room for the pending roll');
    ok(S.command(g, 0, { c: 'sell', s }).ok); ok(S.command(g, 0, { c: 'sell', s }).ok);
    ok(S.canSummon(g, 0)); eq(S.summonRoom(g, 0).chance, 1);
    g.events.length = 0;
    const c1 = P.coins;
    ok(S.command(g, 0, { c: 'summon' }).ok);
    const ev = g.events.find((e) => e.t === 'summon' && !e.dbl);
    eq(ev.u, pend, 'pending unit placed'); eq(P.pend, null); eq(c1 - P.coins, BAL.SUMMON_BASE); eq(P.summons, 1);
  }
  ok(placed >= 1 && refused >= 1, 'both outcomes seen: placed ' + placed + ' refused ' + refused);
  // pending roll survives a snapshot round-trip (guest UI sees the same canSummon)
  const h = setup(11), Q = h.players[0];
  for (let i = 0; i < 50 && !Q.pend; i++) S.command(h, 0, { c: 'summon' });
  ok(Q.pend, 'got a pending roll');
  const view = S.createView(); S.applySnapshot(view, JSON.parse(JSON.stringify(S.snapshot(h))));
  eq(view.players[0].pend, Q.pend); eq(S.canSummon(view, 0), false);
  eq(JSON.stringify(S.summonRoom(view, 0)), JSON.stringify(S.summonRoom(h, 0)));
  // myth partial stacks only count once the odds can roll a myth (luck ≥ 2)
  const m = fresh(); const M = m.players[0]; M.coins = 1000;
  const nonMyth = D.UNIT_LIST.filter((u) => u.r < 4).map((u) => u.id);
  for (let s = 0; s < 18; s++) { M.slots[s].u = nonMyth[s]; M.slots[s].n = 3; }
  M.slots[0].u = 'dragon'; M.slots[0].n = 1;
  eq(S.canSummon(m, 0), false, 'L0 never rolls a myth');
  M.up.luck = 2; ok(S.canSummon(m, 0), 'L2 can roll a myth'); ok(S.summonRoom(m, 0).chance > 0 && S.summonRoom(m, 0).chance < 0.001);
  // garbage
  eq(S.canSummon(null, 0), false); eq(S.summonRoom(m, 9).chance, 0);
});

test('summon odds follow luck level; casino king adds +1', () => {
  const g = fresh(); const P = g.players[0];
  eq(S.summonOdds(g, 0).join(), BAL.SUMMON_ODDS[0].join());
  P.up.luck = 3; eq(S.summonOdds(g, 0).join(), BAL.SUMMON_ODDS[3].join());
  give(g, 0, 'casinoking'); eq(S.summonOdds(g, 0).join(), BAL.SUMMON_ODDS[4].join());
  P.up.luck = 6; eq(S.summonOdds(g, 0).join(), BAL.SUMMON_ODDS[7].join());
  // empirical distribution at luck 0
  const h = fresh({ seed: 1234 }); const Q = h.players[0]; const rc = [0, 0, 0, 0, 0];
  for (let i = 0; i < 20000; i++) {
    Q.coins = 1e9; S.command(h, 0, { c: 'summon' });
    for (const e of h.events) if (e.t === 'summon') rc[e.r]++;
    h.events.length = 0; for (const sl of Q.slots) { sl.u = null; sl.n = 0; }
  }
  const tot = rc.reduce((a, b) => a + b, 0);
  ok(Math.abs(rc[0] / tot - BAL.SUMMON_ODDS[0][0]) < 0.015, 'common rate ' + rc[0] / tot);
  ok(Math.abs(rc[1] / tot - BAL.SUMMON_ODDS[0][1]) < 0.015, 'rare rate');
});

test('merge: 3 identical → next rarity; rules', () => {
  const g = fresh(); const P = g.players[0];
  give(g, 0, 'archer', 3);
  eq(P.slots[6].n, 3);
  ok(S.command(g, 0, { c: 'merge', s: 6 }).ok);
  const ev = lastEv(g, 'merge');
  eq(ev.from, 6); eq(ev.r, 1); eq(D.UNITS[ev.u].r, 1); eq(ev.s, 6, 'freed slot reused');
  eq(P.slots[6].u, ev.u); eq(P.slots[6].n, 1); eq(P.stats.merges, 1);
  // result stacks onto an existing same-id slot (lowest index) instead of the freed slot
  const h = fresh({ seed: 8 }); const Q = h.players[0];
  for (const id of D.BY_RARITY[1]) give(h, 0, id);          // slots 6..10 hold one of each rare
  give(h, 0, 'archer', 3);                                   // slot 11
  ok(S.command(h, 0, { c: 'merge', s: 11 }).ok);
  const me = lastEv(h, 'merge');
  ok(me.s >= 6 && me.s <= 10, 'stacked onto existing rare ' + me.s);
  eq(Q.slots[11].u, null, 'source emptied');
  // errors
  eq(S.command(h, 0, { c: 'merge', s: 11 }).err, '빈 칸이에요!');
  eq(S.command(h, 0, { c: 'merge', s: me.s }).err, '같은 유닛 3개가 모여야 합성할 수 있어요!');
  const k = fresh(); give(k, 0, 'meteor', 3);
  eq(S.command(k, 0, { c: 'merge', s: 6 }).err, '전설·신화는 합성할 수 없어요!');
  eq(S.command(k, 0, { c: 'merge', s: 99 }).ok, false);
  // epic → legend
  const e = fresh(); give(e, 0, 'sniper', 3); ok(S.command(e, 0, { c: 'merge', s: 6 }).ok);
  eq(lastEv(e, 'merge').r, 3);
});

test('myth craft: consumes 1 of each (smallest stacks first), placement, space check', () => {
  const g = fresh(); const P = g.players[0];
  give(g, 0, 'meteor'); give(g, 0, 'cannon'); give(g, 0, 'pyro', 2); give(g, 0, 'bomber', 3);
  // a second, smaller bomber stack: pour one copy out via a fresh slot
  P.slots[0].u = 'bomber'; P.slots[0].n = 1;
  ok(S.canCraft(g, 0, 'dragon')); ok(S.craftable(g, 0).includes('dragon'));
  ok(!S.canCraft(g, 0, 'zeus')); ok(!S.canCraft(g, 0, 'nope'));
  ok(S.command(g, 0, { c: 'myth', id: 'dragon' }).ok);
  const ev = lastEv(g, 'myth'); eq(ev.u, 'dragon');
  eq(count(g, 0, 'meteor'), 0); eq(count(g, 0, 'cannon'), 0); eq(count(g, 0, 'pyro'), 1);
  eq(count(g, 0, 'bomber'), 3, 'took 1 bomber');
  eq(P.slots[0].u, null, 'smallest bomber stack (n=1) was consumed');
  eq(P.slots[ev.s].u, 'dragon'); eq(P.stats.myths, 1);
  eq(S.command(g, 0, { c: 'myth', id: 'dragon' }).err, '신화 재료가 부족해요!');
  eq(S.command(g, 0, { c: 'myth', id: '__proto__' }).ok, false);
  eq(S.command(g, 0, { c: 'myth', id: 'archer' }).ok, false);
  // space check: full board where no ingredient slot empties → refused, nothing consumed
  const h = fresh(); const Q = h.players[0];
  const fill = ['meteor', 'stormlord', 'blizzard'];
  for (const id of fill) give(h, 0, id, 2);
  const others = D.UNIT_LIST.filter((u) => u.r < 4 && !fill.includes(u.id)).slice(0, 15).map((u) => u.id);
  for (const id of others) give(h, 0, id);
  eq(S.emptyCount(Q), 0);
  const r = S.command(h, 0, { c: 'myth', id: 'voidmage' });
  eq(r.err, '자리가 없어요!'); eq(count(h, 0, 'meteor'), 2, 'not consumed');
});

test('sell values by rarity', () => {
  const g = fresh(); const P = g.players[0];
  const c0 = P.coins, s0 = P.stones;
  give(g, 0, 'archer', 2);
  ok(S.command(g, 0, { c: 'sell', s: 6 }).ok);
  eq(P.coins, c0 + 8); eq(P.slots[6].n, 1);
  const ev = lastEv(g, 'sell'); eq(ev.u, 'archer'); eq(ev.coins, 8); eq(ev.stones, 0);
  ok(S.command(g, 0, { c: 'sell', s: 6 }).ok); eq(P.slots[6].u, null);
  eq(S.command(g, 0, { c: 'sell', s: 6 }).err, '빈 칸이에요!');
  const exp = { crossbow: [20, 0], sniper: [0, 1], meteor: [0, 2], dragon: [0, 4] };
  for (const id in exp) {
    give(g, 0, id); const sl = P.slots.findIndex((s) => s.u === id);
    const cb = P.coins, sb = P.stones;
    ok(S.command(g, 0, { c: 'sell', s: sl }).ok);
    eq(P.coins - cb, exp[id][0], id + ' coins'); eq(P.stones - sb, exp[id][1], id + ' stones');
    eq(S.sellValue(id).coins, exp[id][0]); eq(S.sellValue(id).stones, exp[id][1]);
  }
  ok(P.stones === s0 + 7);
});

test('move: swap, move to empty, pour same unit, errors', () => {
  const g = fresh(); const P = g.players[0];
  give(g, 0, 'archer'); give(g, 0, 'bomber', 2);
  const cdB = P.slots[7].cd.slice();
  ok(S.command(g, 0, { c: 'move', from: 6, to: 7 }).ok);
  eq(P.slots[6].u, 'bomber'); eq(P.slots[6].n, 2); eq(P.slots[7].u, 'archer');
  eq(P.slots[6].cd.join(), cdB.join(), 'cooldowns travel with the unit');
  eq(lastEv(g, 'move').from, 6);
  ok(S.command(g, 0, { c: 'move', from: 7, to: 0 }).ok);
  eq(P.slots[0].u, 'archer'); eq(P.slots[7].u, null);
  eq(S.command(g, 0, { c: 'move', from: 7, to: 0 }).err, '빈 칸이에요!');
  eq(S.command(g, 0, { c: 'move', from: 3, to: 3 }).err, '같은 칸이에요.');
  eq(S.command(g, 0, { c: 'move', from: -1, to: 3 }).ok, false);
  eq(S.command(g, 0, { c: 'move', from: 1.5, to: 3 }).ok, false);
  // pour: archer(1) onto archer(2) → 3-stack
  P.slots[12].u = 'archer'; P.slots[12].n = 2;
  ok(S.command(g, 0, { c: 'move', from: 0, to: 12 }).ok);
  eq(P.slots[12].n, 3); eq(P.slots[0].u, null);
});

test('gamble: cost, pity, success places unit of tier rarity, no-space refusal', () => {
  const g = fresh({ seed: 5 }); const P = g.players[0];
  P.stones = 100000;
  let wins = 0, tries = 0, maxPity = 0;
  for (let i = 0; i < 400; i++) {
    const before = P.stones, pity = P.pity.myth;
    ok(S.command(g, 0, { c: 'gamble', tier: 'myth' }).ok);
    eq(before - P.stones, 3);
    const ev = lastEv(g, 'gamble'); tries++;
    if (ev.ok) { wins++; eq(D.UNITS[ev.u].r, 4); eq(P.pity.myth, 0); eq(P.slots[ev.s].u, ev.u); }
    else { eq(P.pity.myth, pity + 1); eq(ev.u, null); eq(ev.s, -1); }
    maxPity = Math.max(maxPity, P.pity.myth);
    g.events.length = 0;
    for (const sl of P.slots) { sl.u = null; sl.n = 0; }
  }
  ok(wins / tries > 0.08 && wins / tries < 0.3, 'myth gamble rate w/ pity ' + wins / tries);
  ok(maxPity <= BAL.GAMBLE.myth.ceil, 'pity never exceeds the 천장: ' + maxPity);
  const odds = S.gambleOdds(g, 0);
  eq(odds.epic.cost, 1); eq(odds.legend.cost, 2); eq(odds.myth.cost, 3);
  // 천장 (ceil): after ceil consecutive fails the next try is guaranteed; odds expose ceil / left / sure
  for (const k of BAL.GAMBLE_TIERS) {
    const G = BAL.GAMBLE[k];
    ok(G.ceil > 0, 'ceil ' + k);
    P.pity[k] = 0; let o = S.gambleOdds(g, 0)[k];
    eq(o.ceil, G.ceil); eq(o.left, G.ceil); eq(o.sure, false); eq(o.room, true);
    P.pity[k] = G.ceil - 1; o = S.gambleOdds(g, 0)[k]; eq(o.left, 1); eq(o.sure, false);
    ok(Math.abs(o.chance - Math.min(1, G.chance + (G.ceil - 1) * BAL.PITY_STEP)) < 1e-9);
    P.pity[k] = G.ceil; o = S.gambleOdds(g, 0)[k]; eq(o.left, 0); eq(o.sure, true); eq(o.chance, 1);
    for (let i = 0; i < 20; i++) {                         // a sure win, whatever the rng says
      P.pity[k] = G.ceil;
      ok(S.command(g, 0, { c: 'gamble', tier: k }).ok);
      const e = lastEv(g, 'gamble'); eq(e.ok, true, k + ' ceil win'); eq(P.pity[k], 0);
      for (const sl of P.slots) { sl.u = null; sl.n = 0; }
    }
    P.pity[k] = 0;
  }
  P.pity.legend = 5; ok(Math.abs(S.gambleOdds(g, 0).legend.chance - (0.2 + 5 * BAL.PITY_STEP)) < 1e-9, 'pity shown');
  // epic gamble ≈ 50%
  const h = fresh({ seed: 6 }); const Q = h.players[0]; Q.stones = 1e6; let ew = 0;
  for (let i = 0; i < 3000; i++) {
    S.command(h, 0, { c: 'gamble', tier: 'epic' });
    const e = lastEv(h, 'gamble'); if (e.ok) { ew++; eq(D.UNITS[e.u].r, 2); }
    h.events.length = 0; for (const sl of Q.slots) { sl.u = null; sl.n = 0; }
  }
  ok(ew / 3000 > 0.5 && ew / 3000 < 0.62, 'epic rate incl. pity ' + ew / 3000);
  // no space: full board with no epic stacks → refused without charge
  const k = fresh(); const R = k.players[0];
  const ids = D.UNIT_LIST.filter((u) => u.r !== 2 && u.r < 4).map((u) => u.id).slice(0, 15).concat(['dragon', 'zeus', 'chrono']);
  for (const id of ids) give(k, 0, id);
  eq(S.emptyCount(R), 0); R.stones = 9;
  eq(S.gambleOdds(k, 0).epic.room, false); eq(S.gambleOdds(k, 0).legend.room, true, 'partial legend stacks');
  eq(S.command(k, 0, { c: 'gamble', tier: 'epic' }).err, '자리가 없어요! (영웅 유닛 놓을 곳이 없어요)'); eq(R.stones, 9);
  // full board but a partial epic stack → a win always lands on it
  R.slots[0].u = 'sniper'; R.slots[0].n = 2;
  eq(S.gambleOdds(k, 0).epic.room, true);
  R.pity.epic = BAL.GAMBLE.epic.ceil;                       // 천장: next try is a sure win
  ok(S.command(k, 0, { c: 'gamble', tier: 'epic' }).ok);
  const ge = lastEv(k, 'gamble'); eq(ge.ok, true); eq(ge.u, 'sniper'); eq(ge.s, 0); eq(R.slots[0].n, 3);
  eq(S.command(k, 0, { c: 'gamble', tier: 'toString' }).ok, false);
  R.stones = 0; R.slots[0].u = null; R.slots[0].n = 0;
  eq(S.command(k, 0, { c: 'gamble', tier: 'epic' }).err, '행운석이 부족해요!');
});

test('upgrade: coin tracks, luck track (stones), max level', () => {
  const g = fresh(); const P = g.players[0];
  P.coins = 1e6; P.stones = 100;
  const i0 = S.upgradeInfo(g, 0, 'legend');
  eq(i0.lvl, 0); eq(i0.currency, 'coins'); eq(i0.effect, '+0%'); eq(i0.next, '+12%');
  ok(S.command(g, 0, { c: 'upgrade', k: 'legend' }).ok);
  eq(P.up.legend, 1); eq(P.coins, 1e6 - i0.cost); eq(lastEv(g, 'upgrade').lvl, 1);
  eq(S.upgradeInfo(g, 0, 'legend').effect, '+12%');
  const st = S.unitStats(g, 0, 'meteor'); eq(st.atk, Math.round(D.UNITS.meteor.atk * 1.12));
  const l0 = S.upgradeInfo(g, 0, 'luck'); eq(l0.currency, 'stones'); eq(l0.max, 6);
  for (let i = 0; i < 6; i++) ok(S.command(g, 0, { c: 'upgrade', k: 'luck' }).ok);
  eq(S.command(g, 0, { c: 'upgrade', k: 'luck' }).err, '이미 최대 레벨이에요!');
  eq(P.stones, 100 - BAL.UPGRADES.luck.costs.reduce((a, b) => a + b, 0));
  P.coins = 0; eq(S.command(g, 0, { c: 'upgrade', k: 'basic' }).err, '코인이 부족해요!');
  eq(S.command(g, 0, { c: 'upgrade', k: 'nope' }).ok, false);
  eq(S.upgradeInfo(g, 0, 'nope'), null);
});

test('auras: paladin global, fortune neighbours, chrono field slow', () => {
  const g = fresh(); const P = g.players[0];
  give(g, 0, 'archer'); // slot 6
  const a0 = S.unitStats(g, 0, 'archer', 6);
  give(g, 0, 'fortune'); // slot 7 (neighbour of 6)
  const a1 = S.unitStats(g, 0, 'archer', 6);
  ok(Math.abs(a1.aspdMul - 1.2) < 1e-9, 'fortune +20% aspd');
  const far = S.unitStats(g, 0, 'archer', 17); ok(Math.abs(far.aspdMul - 1) < 1e-9, 'not a neighbour');
  give(g, 0, 'paladin');
  const a2 = S.unitStats(g, 0, 'archer', 6);
  ok(Math.abs(a2.dmgMul - 1.15) < 1e-9 && Math.abs(a2.aspdMul - 1.2 * 1.15) < 1e-9, 'paladin aura');
  give(g, 0, 'paladin'); ok(Math.abs(S.unitStats(g, 0, 'archer', 6).dmgMul - 1.15) < 1e-9, 'does not stack');
  ok(a0.dps > 0 && a2.dps > a0.dps);
  // chrono slows monsters on its own field; ghosts immune
  const h = toPlaying(fresh()); clearMons(h);
  give(h, 0, 'chrono');
  const sk = h.players[0].slots[6].sk; sk[0] = 999; // keep time stop out of this test
  S.debug.spawn(h, 0, 'slime', 1); S.debug.spawn(h, 0, 'ghost', 1);
  const [sl, gh] = h.players[0].mons;
  sl.hp = sl.mhp = gh.hp = gh.mhp = 1e12;
  h.players[0].slots[6].cd[0] = 1e9; // no attacks
  const d0 = sl.d, e0 = gh.d;
  stepN(h, 30);
  ok(Math.abs((sl.d - d0) - 100 * 0.75) < 2, 'slime slowed 25%: ' + (sl.d - d0));
  ok(Math.abs((gh.d - e0) - 110) < 2, 'ghost immune: ' + (gh.d - e0));
});

test('statuses: slow strongest, boss half slow & stun, lich resist, shred stack/cap, DoT, execute', () => {
  const g = toPlaying(fresh()); clearMons(g);
  const P = g.players[0];
  S.debug.spawn(g, 0, 'slime', 1); const m = P.mons[0]; m.hp = m.mhp = 1e9;
  give(g, 0, 'frost');
  const def = D.UNITS.frost;
  // manual application through a real attack: place target in range
  m.d = 100; S.step(g); stepN(g, 40);
  ok(m.fx & 1, 'slowed bit set'); eq(m.slowP, def.slow);
  // boss half slow & stun
  S.debug.wave(g, 10); g.events.length = 0;
  const boss = P.mons.find((x) => x.boss);
  boss.slowP = 0.5; boss.slowT = 5; const bd = boss.d; S.step(g);
  ok(Math.abs((boss.d - bd) - boss.speed * (1 - 0.25) / 30) < 1e-6, 'boss takes half slow');
  // stun resistance via hitMon path is internal; check ccMul through applyStun semantics using a hammer hit
  const h = toPlaying(fresh({ seed: 11 })); clearMons(h);
  S.debug.wave(h, 40); h.events.length = 0;
  const lich = h.players[0].mons.find((x) => x.t === 'lich');
  give(h, 0, 'stormlord', 3); lich.hp = lich.mhp = 1e12;
  let maxStun = 0;
  for (let i = 0; i < 600; i++) { S.step(h); maxStun = Math.max(maxStun, lich.stunT); }
  ok(maxStun > 0 && maxStun <= D.UNITS.stormlord.stunT * 0.25 + 1e-9, 'lich stun ×0.25: ' + maxStun);
  // shred: toad stacks to 45, plague sets 60
  const k = toPlaying(fresh()); clearMons(k);
  S.debug.spawn(k, 0, 'golemite', 1); const gm = k.players[0].mons[0]; gm.hp = gm.mhp = 1e12; gm.d = 50; gm.speed = 0;
  k.wave.spawnLeft = 0;
  give(k, 0, 'toad');
  for (let i = 0; i < 300; i++) S.step(k);
  eq(gm.shrV, 45, 'toad shred cap'); ok(gm.fx & 16, 'shred bit'); ok(gm.fx & 4, 'poison bit');
  ok(gm.speed === 0, 'kept in place');
  ok(k.players[0].stats.dmgByUnit.toad > 0);
  give(k, 0, 'plague');
  for (let i = 0; i < 120; i++) S.step(k);
  eq(gm.shrV, 60, 'plague shred overrides');
  // execute: assassin kills a non-boss below 12%
  const x = toPlaying(fresh()); clearMons(x);
  S.debug.spawn(x, 0, 'turtle', 1); const tt = x.players[0].mons[0]; tt.mhp = 1e9; tt.hp = 1e9 * 0.115; tt.d = 60;
  give(x, 0, 'assassin');
  for (let i = 0; i < 60 && !tt.dead; i++) S.step(x);
  ok(tt.dead, 'executed');
});

test('boss gimmicks: king slime split, vampire regen+bats, lich summons, demon enrage, dice god rolls', () => {
  const run = (wave, seed, fn, ticks) => {
    const g = toPlaying(fresh({ seed })); clearMons(g);
    S.debug.wave(g, wave); g.events.length = 0;
    const boss = g.players[0].mons.find((m) => m.boss);
    const evs = [];
    fn && fn(g, boss);
    for (let i = 0; i < ticks; i++) { S.step(g); for (const e of g.events) { checkEvent(e); evs.push(e); } g.events.length = 0; if (g.phase !== 'playing') break; }
    return { g, boss, evs };
  };
  let r = run(10, 1, (g, b) => { b.hp = b.mhp * 0.49; }, 2);
  ok(r.evs.some((e) => e.t === 'bossSkill' && e.k === 'split' && e.v === 6), 'split');
  eq(r.g.players[0].mons.filter((m) => m.t === 'slime').length, 6);
  r = run(30, 2, (g, b) => { b.hp = b.mhp * 0.5; }, 30 * 8);
  ok(r.boss.hp > r.boss.mhp * 0.5 + r.boss.mhp * 0.05, 'vampire regenerated');
  ok(r.evs.some((e) => e.t === 'bossSkill' && e.k === 'regen'), 'regen event');
  ok(r.evs.some((e) => e.t === 'bossSkill' && e.k === 'summon') && r.g.players[0].mons.some((m) => m.t === 'bat'), 'bats');
  r = run(40, 3, null, 30 * 9);
  ok(r.g.players[0].mons.filter((m) => m.t === 'skeleton').length >= 3, 'lich summons skeletons');
  r = run(50, 4, (g, b) => { b.hp = b.mhp * 0.29; }, 2);
  ok(r.boss.enr && (r.boss.fx & 128), 'enraged'); ok(r.evs.some((e) => e.k === 'enrage'));
  r = run(60, 5, (g, b) => { b.hp = b.mhp * 0.6; }, 30 * 31);
  const faces = r.evs.filter((e) => e.t === 'bossSkill' && e.k === 'dice').map((e) => e.v);
  ok(faces.length >= 5 && faces.every((v) => v >= 1 && v <= 6), 'dice faces ' + faces);
});

test('unit specials emit the right events (chain, multishot, meteor, freeze, smite, black hole, time stop, dice)', () => {
  const probe = (id, ticks) => {
    const g = toPlaying(fresh({ seed: 21 })); clearMons(g);
    g.wave.t = 1e9; g.wave.spawnLeft = 0;
    for (let i = 0; i < 40; i++) { S.debug.spawn(g, 0, 'slime', 1); const m = g.players[0].mons[i]; m.d = i * 18; m.hp = m.mhp = 1e9; m.speed = 0; }
    give(g, 0, id);
    const evs = [];
    for (let i = 0; i < ticks; i++) { S.step(g); for (const e of g.events) { checkEvent(e); evs.push(e); } g.events.length = 0; }
    return evs;
  };
  let e = probe('zeus', 90);
  const ch = e.find((x) => x.t === 'chain'); ok(ch && ch.pts.length >= 3, 'zeus chain pts'); ok(e.some((x) => x.t === 'atk' && x.u === 'zeus'));
  e = probe('windarcher', 60);
  const atks = e.filter((x) => x.t === 'atk'); ok(atks.length >= 3 && new Set(atks.slice(0, 3).map((a) => a.m)).size === 3, 'multishot 3 targets');
  e = probe('meteor', 30 * 6);
  ok(e.some((x) => x.t === 'aoe' && x.fx === 'meteor') && e.some((x) => x.t === 'atk' && x.fx === 'meteor'), 'meteor every 3rd');
  e = probe('icequeen', 30 * 6); ok(e.some((x) => x.t === 'aoe' && x.fx === 'freeze'), 'freeze');
  e = probe('paladin', 30 * 7); ok(e.some((x) => x.t === 'aoe' && x.fx === 'smite'), 'smite');
  e = probe('voidmage', 30 * 8); ok(e.some((x) => x.t === 'skill' && x.k === 'blackhole') && e.some((x) => x.fx === 'blackhole'), 'black hole');
  e = probe('chrono', 30 * 9); ok(e.some((x) => x.t === 'skill' && x.k === 'timestop'), 'time stop');
  e = probe('casinoking', 30 * 40);
  const dice = e.filter((x) => x.t === 'skill' && x.k === 'dice'); ok(dice.length > 10 && dice.every((d) => d.v >= 1 && d.v <= 6), 'dice');
  ok(e.some((x) => x.t === 'aoe' && x.fx === 'dice6') && e.some((x) => x.t === 'coin'), 'dice 6 bonus');
  e = probe('luckycat', 30 * 30); ok(e.some((x) => x.t === 'coin' && x.g === 1), 'lucky cat coins');
  e = probe('dragon', 60); ok(e.some((x) => x.t === 'aoe' && x.fx === 'dragonfire'), 'dragonfire');
  e = probe('plague', 60); ok(e.some((x) => x.t === 'aoe' && x.fx === 'poison'), 'poison cloud');
  e = probe('bomber', 60); ok(e.some((x) => x.t === 'aoe' && x.fx === 'explode'), 'explode');
  e = probe('blizzard', 60); ok(e.some((x) => x.t === 'aoe' && x.fx === 'frostnova'), 'frostnova');
});

test('mushroom splits into 2 sporelings on death', () => {
  const g = toPlaying(fresh()); clearMons(g);
  S.debug.spawn(g, 0, 'mushroom', 1); const m = g.players[0].mons[0]; m.hp = 1; m.d = 80;
  give(g, 0, 'archer');
  for (let i = 0; i < 60 && !m.dead; i++) S.step(g);
  ok(m.dead); eq(g.players[0].mons.filter((x) => x.t === 'sporeling').length, 2);
  const sp = g.players[0].mons.find((x) => x.t === 'sporeling');
  eq(sp.mhp, Math.round(m.mhp * 0.35 / 1.2));
});

test('hunt: spawn, cooldown, one at a time, 30 s escape, reward on kill', () => {
  const g = toPlaying(fresh()); const P = g.players[0];
  eq(S.command(fresh(), 0, { c: 'hunt', tier: 0 }).err, '웨이브가 시작되면 사냥할 수 있어요!');
  ok(S.command(g, 0, { c: 'hunt', tier: 1 }).ok);
  const sp = lastEv(g, 'hunt'); eq(sp.st, 'spawn'); eq(sp.tier, 1);
  ok(P.mons.some((m) => m.hunt === 1 && m.t === 'mimic'));
  eq(P.hunt.cd[1], D.HUNTS[1].cd); ok(P.hunt.active && P.hunt.active.t === BAL.HUNT_TIME);
  eq(S.command(g, 0, { c: 'hunt', tier: 0 }).err, '이미 사냥 중이에요!');
  P.mons.find((m) => m.hunt === 1).hp = 1e12;
  let fail = null;
  for (let i = 0; i < 31 * 30 && !fail; i++) { S.step(g); fail = g.events.find((e) => e.t === 'hunt' && e.st === 'fail'); g.events.length = 0; }
  ok(fail, 'escaped'); eq(P.hunt.active, null); ok(!P.mons.some((m) => m.hunt === 1), 'removed');
  ok(S.command(g, 0, { c: 'hunt', tier: 1 }).err.indexOf('사냥 준비 중') === 0, 'cooldown');
  // win
  const s0 = P.stones;
  ok(S.command(g, 0, { c: 'hunt', tier: 0 }).ok);
  const gm = P.mons.find((m) => m.hunt === 0); gm.hp = 1; gm.d = 80;
  P.mons = P.mons.filter((m) => m === gm); g.wave.spawnLeft = 0;
  give(g, 0, 'sniper');
  let win = null;
  for (let i = 0; i < 300 && !win; i++) { S.step(g); win = g.events.find((e) => e.t === 'hunt' && e.st === 'win'); g.events.length = 0; }
  ok(win); eq(P.stones, s0 + D.HUNTS[0].stones); eq(P.hunt.active, null);
  eq(win.n, D.HUNTS[0].stones); eq(win.g, D.HUNTS[0].coins + Math.round(D.HUNTS[0].coinsW * gm.w), 'coin reward scales with wave');
  const hi = S.huntInfo(g, 0);
  for (let t = 0; t < 3; t++) eq(hi[t].coins, D.HUNTS[t].coins + Math.round(D.HUNTS[t].coinsW * Math.max(1, g.wave.n)), 'huntInfo coins ' + t);
  ok(hi[0].coins > 0 && hi[1].coins > D.HUNTS[1].coins, 'golden goblin drops gold; mimic coins grow');
  ['x', -1, 3, 1.5, null].forEach((t) => eq(S.command(g, 0, { c: 'hunt', tier: t }).ok, false));
});

test('lucky box: spawns on wave BOX_FIRST, 8 s life, rewards, expire, free summon on a full board', () => {
  const g = toPlaying(fresh({ seed: 2 })); const P = g.players[0];
  eq(g.nextBoxIn, BAL.BOX_FIRST - 1);
  let spawnEv = null;
  while (g.wave.n < BAL.BOX_FIRST && g.phase === 'playing') {
    S.step(g); clearMons(g);
    spawnEv = spawnEv || g.events.find((e) => e.t === 'box' && e.st === 'spawn'); g.events.length = 0;
  }
  ok(spawnEv && P.box, 'box on wave ' + BAL.BOX_FIRST); eq(P.box.t, BAL.BOX_TIME);
  ok(g.nextBoxIn >= BAL.BOX_MIN && g.nextBoxIn <= BAL.BOX_MAX);
  ok(S.command(g, 0, { c: 'box' }).ok);
  const op = lastEv(g, 'box'); eq(op.st, 'open'); ok(['coins', 'stones', 'summon', 'trap'].includes(op.reward.k));
  eq(P.box, null); eq(S.command(g, 0, { c: 'box' }).err, '열 수 있는 상자가 없어요!');
  // reward distribution + trap spawns 5
  const kinds = {};
  for (let i = 0; i < 800; i++) {
    const h = toPlaying(fresh({ seed: 100 + i })); const Q = h.players[0];
    Q.box = { id: 1, x: 100, y: 30, t: 8 }; const before = Q.mons.length;
    S.command(h, 0, { c: 'box' });
    const ev = h.events.find((e) => e.t === 'box' && e.st === 'open');
    kinds[ev.reward.k] = (kinds[ev.reward.k] || 0) + 1;
    if (ev.reward.k === 'trap') eq(Q.mons.length - before, 5, 'trap spawns 5');
    if (ev.reward.k === 'coins') ok(ev.reward.v >= 30, 'coins ' + ev.reward.v);
  }
  ok(kinds.coins > 330 && kinds.coins < 470 && kinds.trap > 40 && kinds.trap < 130, JSON.stringify(kinds));
  // free summon with a full board: lands on a partial stack when the roll fits, otherwise turns into coins
  let stacked = 0, coined = 0;
  for (let i = 0; i < 1500 && !(stacked && coined); i++) {
    const h = toPlaying(fresh({ seed: 5000 + i })); const Q = h.players[0];
    const ids2 = D.BY_RARITY[0].concat(D.BY_RARITY[1], D.BY_RARITY[2], D.BY_RARITY[3]);
    for (let s = 0; s < 18; s++) { Q.slots[s].u = ids2[s]; Q.slots[s].n = s < 5 ? 1 : 3; }   // commons partial
    Q.box = { id: 1, x: 100, y: 30, t: 8 };
    const c0 = Q.coins;
    ok(S.command(h, 0, { c: 'box' }).ok);
    const op = h.events.find((e) => e.t === 'box' && e.st === 'open');
    const sm = h.events.find((e) => e.t === 'summon');
    if (op.reward.k === 'summon') {
      ok(sm && D.UNITS[sm.u].r === 0 && sm.s < 5 && Q.slots[sm.s].n === 2, 'stacked onto a partial common');
      eq(Q.stats.summons, 1); eq(Q.summons, 0, 'free: summon price unchanged'); stacked++;
    } else if (op.reward.k === 'coins') {
      ok(!sm); eq(Q.coins - c0, op.reward.v); coined++;
    }
  }
  ok(stacked > 0, 'free summon stacked on a full board');
  // expire
  const k = toPlaying(fresh()); k.players[0].box = { id: 9, x: 1, y: 1, t: 0.05 };
  stepN(k, 3); ok(k.events.some((e) => e.t === 'box' && e.st === 'expire')); eq(k.players[0].box, null);
});

test('co-op: gift, emote, partner field, solo restrictions, speed & pause', () => {
  const g = toPlaying(fresh({ mode: 'ai', names: ['철수', '<b>영희</b>'] }));
  eq(g.players.length, 2); eq(g.players[1].name, 'b영희/b');
  S.step(g);
  ok(g.players[1].mons.length > 0, 'both fields get monsters');
  eq(g.players[0].mons[0].t, g.players[1].mons[0].t, 'same wave composition');
  give(g, 0, 'archer', 2); give(g, 1, 'archer');
  ok(S.command(g, 0, { c: 'gift', s: 6 }).ok);
  const ev = lastEv(g, 'gift'); eq(ev.p, 0); eq(ev.to, 1); eq(ev.u, 'archer'); eq(ev.s, 6);
  eq(g.players[0].slots[6].n, 1); eq(g.players[1].slots[6].n, 2, 'stacked on partner (their placement rules)');
  ok(S.command(g, 1, { c: 'emote', e: 2 }).ok); eq(g.players[1].emote.e, 2);
  eq(S.command(g, 1, { c: 'emote', e: 3 }).err, '잠깐! 조금 있다가 보내요.');
  eq(S.command(g, 0, { c: 'emote', e: 99 }).ok, false);
  const s = fresh();
  eq(S.command(s, 0, { c: 'gift', s: 6 }).err, '협동 모드에서만 선물할 수 있어요!');
  eq(S.command(s, 0, { c: 'emote', e: 0 }).ok, false);
  eq(S.command(s, 1, { c: 'summon' }).ok, false);
  ok(S.command(g, 1, { c: 'speed', v: 3 }).ok); eq(g.speed, 3); eq(lastEv(g, 'speed').v, 3);
  eq(S.command(g, 0, { c: 'speed', v: 4 }).ok, false); eq(S.command(g, 0, { c: 'speed', v: '2' }).ok, false);
  ok(S.command(g, 0, { c: 'pause', v: true }).ok); ok(g.paused);
  const t = g.tick; S.step(g); eq(g.tick, t, 'paused');
  eq(S.command(g, 0, { c: 'summon' }).err, '일시정지 중이에요.');
  ok(S.command(g, 0, { c: 'pause', v: false }).ok);
  const p2 = fresh({ mode: 'p2p' });
  eq(p2.offline, false, 'a new game is online');
  eq(S.command(p2, 0, { c: 'pause', v: true }).ok, false); eq(p2.paused, false);
  // the app marks a P2P host game offline once the bot replaced the dropped guest → pause works like solo
  p2.offline = true;
  ok(S.command(p2, 0, { c: 'pause', v: true }).ok); ok(p2.paused); eq(lastEv(p2, 'pause').v, true);
  const t2 = p2.tick; S.step(p2); eq(p2.tick, t2, 'offline p2p paused');
  ok(S.command(p2, 0, { c: 'pause', v: false }).ok); eq(p2.paused, false);
  eq(S.createView().offline, false, 'view carries the field too');
  // partner full → gift refused
  const f = fresh({ mode: 'p2p' });
  const ids = D.UNIT_LIST.slice(0, 18).map((u) => u.id);
  for (const id of ids) give(f, 1, id);
  give(f, 0, 'dragon');
  eq(S.command(f, 0, { c: 'gift', s: 6 }).err, '친구 자리가 꽉 찼어요!');
  S.quit(f); eq(f.result.reason, 'quit'); eq(S.command(f, 0, { c: 'summon' }).err, '게임이 이미 끝났어요.');
});

test('event schema holds over a full bot game with fx events (ai mode)', () => {
  const g = S.create({ mode: 'ai', diff: 'normal', seed: 909 });
  const mems = [{}, {}];
  const seen = {};
  for (let t = 0; t < 30 * 60 * 12 && g.phase !== 'won' && g.phase !== 'lost'; t++) {
    if (t % 15 === 0) for (let p = 0; p < 2; p++) for (const c of UB.Bot.think(g, p, mems[p])) S.command(g, p, c);
    S.step(g);
    for (const e of g.events) { checkEvent(e); seen[e.t] = (seen[e.t] || 0) + 1; }
    g.events.length = 0;
    if (t % 30 === 0) checkInvariants(UB, g);
  }
  for (const t of ['atk', 'hit', 'aoe', 'kill', 'spawn', 'summon', 'merge', 'wave', 'ready', 'coin', 'stone', 'hunt', 'box', 'upgrade']) {
    ok(seen[t] > 0, 'saw ' + t);
  }
});

test('보스 집중: last BOSS_FOCUS_T s of a boss wave → units with the boss in range shoot the boss', () => {
  const g = toPlaying(fresh({ seed: 8 })); clearMons(g);
  S.debug.wave(g, 10); g.events.length = 0;
  const P = g.players[0];
  const boss = P.mons.find((m) => m.boss); boss.hp = boss.mhp = 1e12; place(boss, 100); boss.speed = 0;
  boss.skT = 1e9;
  // a slime further along the path than the boss: default targeting ("furthest") prefers it
  S.debug.spawn(g, 0, 'slime', 1); const sl = P.mons[P.mons.length - 1];
  sl.hp = sl.mhp = 1e12; place(sl, 220); sl.speed = 0;
  give(g, 0, 'archer'); give(g, 0, 'windarcher'); give(g, 0, 'thunder');
  const tgts = (u) => g.events.filter((e) => e.t === 'atk' && e.u === u).map((e) => e.m);
  stepN(g, 60);
  eq(g.wave.focus, false);
  ok(tgts('archer').length > 0 && tgts('archer').every((m) => m === sl.id), 'before: furthest monster');
  g.events.length = 0;
  g.wave.t = BAL.BOSS_FOCUS_T + 0.02;
  stepN(g, 2);
  eq(g.wave.focus, true);
  const fe = g.events.find((e) => e.t === 'bossFocus'); ok(fe, 'bossFocus event'); eq(fe.n, 10); eq(fe.v, BAL.BOSS_FOCUS_T);
  checkEvent(fe);
  stepN(g, 60);
  ok(tgts('archer').length > 0 && tgts('archer').every((m) => m === boss.id), 'after: the boss');
  const wa = tgts('windarcher');
  ok(wa.includes(boss.id) && wa.includes(sl.id), 'multishot keeps the boss among its targets');
  ok(g.events.filter((e) => e.t === 'chain' && e.u === 'thunder').every((c) => c.pts[1][0] === Math.round(boss.x) && c.pts[1][1] === Math.round(boss.y)), 'chain starts at the boss');
  eq(g.events.filter((e) => e.t === 'bossFocus').length, 1, 'focus fires once');
  // out of range: the boss far away → normal targeting stays
  const h = toPlaying(fresh({ seed: 9 })); clearMons(h);
  S.debug.wave(h, 10); h.events.length = 0;
  const Q = h.players[0], b2 = Q.mons.find((m) => m.boss); b2.hp = b2.mhp = 1e12; place(b2, 1100); b2.speed = 0; b2.skT = 1e9;
  S.debug.spawn(h, 0, 'slime', 1); const s2 = Q.mons[Q.mons.length - 1]; s2.hp = s2.mhp = 1e12; place(s2, 40); s2.speed = 0;
  give(h, 0, 'archer');                                     // slot 6 (left middle): reaches the top-left corner only
  h.wave.t = 5; stepN(h, 30);
  const at = h.events.filter((e) => e.t === 'atk' && e.u === 'archer');
  ok(at.length && at.every((e) => e.m === s2.id), 'boss out of range → keeps shooting what it can reach');
  // snapshot carries the flag
  const v = S.createView(); S.applySnapshot(v, JSON.parse(JSON.stringify(S.snapshot(h)))); eq(v.wave.focus, true);
  // focus clears with the next wave; never on normal waves
  S.debug.wave(h, 11); eq(h.wave.focus, false);
  h.wave.t = 1; S.step(h); eq(h.wave.focus, false);
});

test('view parity: every UI query helper answers the same on a snapshot view as on the game', () => {
  const D2 = UB.Data;
  const g = S.create({ mode: 'ai', diff: 'normal', seed: 4711 });
  const mems = [{}, {}];
  const view = S.createView();
  let checks = 0, states = { pend: 0, hunt: 0, focus: 0, box: 0, myth: 0, craft: 0, partial: 0 };
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const compare = () => {
    ok(S.applySnapshot(view, JSON.parse(JSON.stringify(S.snapshot(g)))));
    for (let p = 0; p < 2; p++) {
      const P = g.players[p];
      if (P.pend) states.pend++;
      if (P.hunt.active) states.hunt++;
      if (P.box) states.box++;
      if (g.wave.focus) states.focus++;
      if (P.slots.some((s) => s.u && D2.UNITS[s.u].r === 4)) states.myth++;
      if (S.craftable(g, p).length) states.craft++;
      if (S.emptyCount(P) === 0 && S.summonRoom(g, p).stacks) states.partial++;
      const J = (x) => JSON.stringify(x);
      eq(J(S.summonOdds(view, p)), J(S.summonOdds(g, p)), 'summonOdds');
      eq(J(S.gambleOdds(view, p)), J(S.gambleOdds(g, p)), 'gambleOdds');
      for (const k of BAL.UPGRADE_KEYS) eq(J(S.upgradeInfo(view, p, k)), J(S.upgradeInfo(g, p, k)), 'upgradeInfo ' + k);
      eq(J(S.craftable(view, p)), J(S.craftable(g, p)), 'craftable');
      for (const m of D2.MYTH_LIST) {
        eq(S.canCraft(view, p, m), S.canCraft(g, p, m), 'canCraft ' + m);
        eq(J(S.recipeStatus(view, p, m)), J(S.recipeStatus(g, p, m)), 'recipeStatus ' + m);
      }
      eq(S.canSummon(view, p), S.canSummon(g, p), 'canSummon');
      eq(J(S.summonRoom(view, p)), J(S.summonRoom(g, p)), 'summonRoom');
      eq(S.monsterCount(view, p), S.monsterCount(g, p), 'monsterCount');
      eq(S.luckLevel(view.players[p]), S.luckLevel(P), 'luckLevel');
      eq(S.emptyCount(view.players[p]), S.emptyCount(P), 'emptyCount');
      for (const u of D2.UNIT_LIST) {
        eq(S.findPlace(view.players[p], u.id), S.findPlace(P, u.id), 'findPlace ' + u.id);
        eq(S.owned(view.players[p], u.id), S.owned(P, u.id), 'owned');
        eq(J(S.sellValue(u.id)), J(S.sellValue(u.id)));
        eq(J(S.unitStats(view, p, u.id)), J(S.unitStats(g, p, u.id)), 'unitStats ' + u.id);
      }
      for (let s = 0; s < 18; s++) {
        const u = P.slots[s].u;
        if (u) eq(J(S.unitStats(view, p, u, s)), J(S.unitStats(g, p, u, s)), 'unitStats slot ' + s);
      }
      const hv = S.huntInfo(view, p), hg = S.huntInfo(g, p);
      eq(hv.length, hg.length);
      for (let t = 0; t < hg.length; t++) {
        for (const k of ['tier', 'id', 'name', 'maxCd', 'stones', 'coins', 'hp', 'ready']) eq(hv[t][k], hg[t][k], 'huntInfo ' + k);
        ok(near(hv[t].cd, hg[t].cd, 1 / 30 + 1e-9), 'huntInfo cd');
      }
      checks++;
    }
  };
  for (let t = 0; t < 30 * 60 * 16 && g.phase !== 'won' && g.phase !== 'lost'; t++) {
    if (t % 15 === 0) for (let p = 0; p < 2; p++) for (const c of UB.Bot.think(g, p, mems[p])) S.command(g, p, c);
    // provoke rarer states: a stuck summon roll (full board, one partial stack), a lucky box on the field
    if (t === 30 * 120 && g.phase === 'playing') {
      const P = g.players[1];
      for (const sl of P.slots) if (!sl.u) sl.u = 'archer';
      for (const sl of P.slots) sl.n = 3;
      P.slots[17].n = 1;
      P.coins += 5000;
      for (let k = 0; k < 60 && !P.pend; k++) S.command(g, 1, { c: 'summon' });
      ok(P.pend, 'provoked a pending roll');
      compare();
    }
    if (t % 600 === 300 && g.phase === 'playing') { g.players[0].box = { id: g.nextId++, x: 300, y: 30, t: 8 }; compare(); }
    S.step(g); g.events.length = 0;
    if (t % 97 === 0) compare();
  }
  compare();
  // a boss wave in its 보스 집중 phase
  const b = S.create({ mode: 'ai', diff: 'hard', seed: 5 }); toPlaying(b);
  S.debug.wave(b, 30); for (const P of b.players) for (const m of P.mons) if (m.boss) m.hp = m.mhp = 1e12;
  b.wave.t = BAL.BOSS_FOCUS_T + 0.5; stepN(b, 30); b.events.length = 0;
  ok(b.wave.focus, 'focus phase');
  ok(S.applySnapshot(view, JSON.parse(JSON.stringify(S.snapshot(b))))); eq(view.wave.focus, true); states.focus++;
  for (let p = 0; p < 2; p++) {
    eq(JSON.stringify(S.huntInfo(view, p).map((h) => [h.coins, h.hp, h.ready])), JSON.stringify(S.huntInfo(b, p).map((h) => [h.coins, h.hp, h.ready])));
    eq(S.monsterCount(view, p), S.monsterCount(b, p));
  }
  ok(checks > 200, 'compared ' + checks + ' states');
  for (const k of ['pend', 'hunt', 'box', 'myth', 'partial', 'focus']) ok(states[k] > 0, 'covered state ' + k + ' ' + JSON.stringify(states));
  // calls on an empty view / bad indices never throw
  const ev = S.createView();
  for (let p = -1; p < 3; p++) {
    S.summonOdds(ev, p); S.gambleOdds(ev, p); S.upgradeInfo(ev, p, 'luck'); S.craftable(ev, p); S.canCraft(ev, p, 'dragon');
    S.recipeStatus(ev, p, 'dragon'); S.canSummon(ev, p); S.summonRoom(ev, p); S.huntInfo(ev, p); S.monsterCount(ev, p);
    S.unitStats(ev, p, 'archer', 3);
  }
});

test('compactEvents: folds hits per monster, keeps everything else in order, never mutates', () => {
  const evs = [
    { t: 'atk', p: 0, s: 1, k: 0, u: 'archer', fx: 'arrow', x: 1, y: 2, tx: 3, ty: 4, m: 7 },
    { t: 'hit', p: 0, m: 7, x: 3, y: 4, d: 10, cr: false, u: 'archer' },
    { t: 'atk', p: 0, s: 2, k: 0, u: 'gambler', fx: 'card', x: 1, y: 2, tx: 3, ty: 4, m: 7 },
    { t: 'hit', p: 0, m: 7, x: 3, y: 5, d: 30, cr: true, u: 'gambler' },
    { t: 'hit', p: 1, m: 7, x: 9, y: 9, d: 5, cr: false, u: 'archer' },          // other field, same id → separate
    { t: 'chain', p: 0, s: 3, u: 'thunder', pts: [[0, 0], [3, 4], [8, 8]] },
    { t: 'hit', p: 0, m: 8, x: 8, y: 8, d: 4, cr: false, u: 'thunder' },
    { t: 'hit', p: 0, m: 7, x: 3, y: 6, d: 2, cr: false, u: 'thunder' },
    { t: 'kill', p: 0, m: 8, mt: 'slime', x: 8, y: 8, g: 1, boss: false, hunt: -1 },
    { t: 'aoe', p: 0, x: 3, y: 4, r: 50, fx: 'explode', u: 'bomber' }
  ];
  const before = JSON.stringify(evs);
  const out = S.compactEvents(evs);
  eq(JSON.stringify(evs), before, 'input untouched');
  eq(out.map((e) => e.t).join(), 'atk,hit,atk,hit,chain,hit,kill,aoe');
  const h7 = out[1];
  eq(h7.m, 7); eq(h7.p, 0); eq(h7.d, 42); eq(h7.cr, true); eq(h7.u, 'archer'); eq(h7.x, 3); eq(h7.y, 4); eq(h7.n, 3);
  ok(h7 !== evs[1], 'merged hit is a new object');
  ok(out[0] === evs[0] && out[2] === evs[2] && out[4] === evs[5], 'atk/chain kept as-is');
  eq(out[3].p, 1); eq(out[3].d, 5); ok(out[3] === evs[4], 'unmerged hit passes through');
  eq(out[5].m, 8); ok(!('n' in out[5]));
  for (const e of out) checkEvent(e);
  // garbage tolerated
  eq(S.compactEvents(null).length, 0);
  eq(S.compactEvents([null, { t: 'hit' }, { t: 'hit', m: 'x', p: 0 }, 5]).length, 4);
  // late co-op volume: damage totals per monster preserved, many fewer events
  const g = S.create({ mode: 'p2p', diff: 'hard', seed: 77 });
  toPlaying(g);
  const all = D.UNIT_LIST.filter((u) => u.r >= 3).map((u) => u.id);
  for (let p = 0; p < 2; p++) for (let s = 0; s < 18; s++) { g.players[p].slots[s].u = all[(s + p * 5) % all.length]; g.players[p].slots[s].n = 3; }
  g.wave.n = 55; g.wave.t = 1e9; g.wave.spawnLeft = 0;
  for (let p = 0; p < 2; p++) {
    S.debug.spawn(g, p, 'slime', 90);
    for (const m of g.players[p].mons) { m.hp = m.mhp = 1e13; m.d = (m.id * 37) % 2200; }
  }
  let inHits = 0, outHits = 0, inN = 0, outN = 0, inB = 0, outB = 0, ticks = 0;
  for (let t = 0; t < 30 * 10; t++) {
    S.step(g);
    if (t % 3 === 0 || t === 299) {                         // ≈ a 10 Hz flush window at 3×
      const sum = new Map(), sum2 = new Map();
      for (const e of g.events) if (e.t === 'hit') { inHits++; sum.set(e.p + ':' + e.m, (sum.get(e.p + ':' + e.m) || 0) + e.d); }
      const c = S.compactEvents(g.events);
      for (const e of c) if (e.t === 'hit') { outHits++; sum2.set(e.p + ':' + e.m, (sum2.get(e.p + ':' + e.m) || 0) + e.d); }
      eq(c.filter((e) => e.t === 'atk').length, g.events.filter((e) => e.t === 'atk').length, 'atk count kept');
      eq(c.filter((e) => e.t === 'chain').length, g.events.filter((e) => e.t === 'chain').length, 'chain count kept');
      for (const [k, v] of sum) eq(sum2.get(k), v, 'damage total kept ' + k);
      inN += g.events.length; outN += c.length;
      inB += JSON.stringify(g.events).length; outB += JSON.stringify(c).length;
      g.events.length = 0;
    }
    ticks++;
  }
  ok(inHits / ticks > 20, 'busy late fight: ' + (inHits / ticks).toFixed(1) + ' hits/tick');
  ok(outHits < inHits * 0.8, 'hits folded: ' + inHits + ' → ' + outHits);
  console.log('\n  compactEvents (late co-op, 3-tick windows): hits/tick ' + (inHits / ticks).toFixed(1) + ' → ' +
    (outHits / ticks).toFixed(1) + ', events ' + inN + ' → ' + outN + ', JSON ' + Math.round(inB / 1024) + ' → ' +
    Math.round(outB / 1024) + ' KB per 10 s (' + Math.round(100 * outB / inB) + '%)');
  ok(outB < inB * 0.7, 'wire bytes shrink');
});

// ── Determinism ───────────────────────────────────────────────
function scripted(seed, mode, ticks, log) {
  const g = S.create({ mode, diff: 'normal', seed, names: ['A', 'B'] });
  const mems = g.players.map(() => ({}));
  const junk = U.makeRng(seed * 7 + 1);
  const out = [];
  const cmdsAt = new Map();
  if (log) for (const e of log) { if (!cmdsAt.has(e.k)) cmdsAt.set(e.k, []); cmdsAt.get(e.k).push(e); }
  for (let t = 0; t < ticks && g.phase !== 'won' && g.phase !== 'lost'; t++) {
    if (log) {
      for (const e of (cmdsAt.get(g.tick) || [])) S.command(g, e.p, JSON.parse(JSON.stringify(e.c)));
    } else {
      if (t % 15 === 0) {
        for (let p = 0; p < g.players.length; p++) {
          for (const c of UB.Bot.think(g, p, mems[p])) { out.push({ k: g.tick, p, c }); S.command(g, p, c); }
        }
      }
      if (U.rand(junk) < 0.05) { const c = { c: 'move', from: U.int(junk, 0, 17), to: U.int(junk, 0, 17) }; out.push({ k: g.tick, p: 0, c }); S.command(g, 0, c); }
    }
    S.step(g);
    g.events.length = 0;
  }
  return { g, log: out };
}
test('determinism: same seed + same command log ⇒ identical snapshot & state', () => {
  for (const mode of ['solo', 'ai']) {
    const A = scripted(31337, mode, 30 * 60 * 6, null);
    const B = scripted(31337, mode, 30 * 60 * 6, A.log);
    ok(A.log.length > 50, 'enough commands ' + A.log.length);
    eq(JSON.stringify(S.snapshot(B.g)), JSON.stringify(S.snapshot(A.g)), mode + ' snapshot');
    eq(JSON.stringify(B.g), JSON.stringify(A.g), mode + ' full state');
    const C = scripted(31338, mode, 30 * 60 * 2, null);
    ok(JSON.stringify(S.snapshot(C.g)) !== JSON.stringify(S.snapshot(A.g)), 'different seed differs');
  }
  // JSON clone of a running game continues identically (state is plain data incl. rng)
  const g = scripted(4242, 'solo', 30 * 60 * 3, null).g;
  const h = JSON.parse(JSON.stringify(g));
  for (let i = 0; i < 30 * 60; i++) { S.step(g); S.step(h); g.events.length = 0; h.events.length = 0; }
  eq(JSON.stringify(h), JSON.stringify(g), 'clone continues identically');
});

// ── Fuzz ──────────────────────────────────────────────────────
test('fuzz: thousands of random/garbage commands never throw; invariants hold', () => {
  const R = U.makeRng(99);
  const vals = [undefined, null, NaN, Infinity, -Infinity, -1, 0, 1, 2, 3, 5, 17, 18, 1.5, 1e9, -0, '0', '1', '', 'epic',
    'legend', 'myth', 'basic', 'luck', 'dragon', 'voidmage', '__proto__', 'constructor', 'toString', 'hasOwnProperty',
    true, false, [], [1], {}, { a: 1 }, () => 1, Symbol.iterator];
  const cs = ['summon', 'merge', 'myth', 'sell', 'move', 'gamble', 'upgrade', 'hunt', 'box', 'gift', 'emote', 'speed',
    'pause', 'quit', 'MERGE', '', null, 7, '__proto__', 'constructor', 'toString', undefined];
  const pick = (a) => a[Math.floor(U.rand(R) * a.length)];
  let n = 0, maxWave = 0;
  for (const mode of ['solo', 'ai', 'p2p']) {
    for (let game = 0; game < 4; game++) {
      const g = S.create({ mode, diff: pick(['easy', 'normal', 'hard', 'hell', 'bogus']), seed: game * 13 + 1 });
      const mems = [{}, {}];
      for (let t = 0; t < 30 * 60 * 6; t++) {
        // a real player keeps the game alive so garbage hits every phase (boss waves, hunts, boxes…)
        if (t % 15 === 0) for (let p = 0; p < g.players.length; p++) for (const c of UB.Bot.think(g, p, mems[p])) S.command(g, p, c);
        if (U.rand(R) < 0.35) {
          const cmd = U.rand(R) < 0.05 ? pick(vals) : { c: pick(cs) };
          if (cmd && typeof cmd === 'object' && !Array.isArray(cmd)) {
            for (const f of ['s', 'from', 'to', 'tier', 'k', 'id', 'e', 'v']) if (U.rand(R) < 0.5) cmd[f] = pick(vals);
            if (U.rand(R) < 0.5 && cmd.c === 'gamble') cmd.tier = pick(['epic', 'legend', 'myth']);
            if (U.rand(R) < 0.5 && (cmd.c === 'merge' || cmd.c === 'sell' || cmd.c === 'gift')) cmd.s = U.int(R, 0, 17);
          }
          const p = U.rand(R) < 0.9 ? U.int(R, 0, 1) : pick(vals);
          if (U.rand(R) < 0.4) { const P = g.players[0]; P.coins += 50; if (U.rand(R) < 0.2) P.stones += 1; }
          const r = S.command(g, p, cmd);
          ok(r && typeof r.ok === 'boolean', 'result shape');
          if (!r.ok) {
            ok(typeof r.err === 'string' && r.err.length > 0 && /[가-힣]/.test(r.err), 'korean error: ' + r.err);
            const last = g.events[g.events.length - 1];
            ok(last && last.t === 'err' && last.msg === r.err, 'err event pushed');
          }
          n++;
        }
        if (g.paused && U.rand(R) < 0.02) S.command(g, 0, { c: 'pause', v: false });
        S.step(g);
        for (const e of g.events) checkEvent(e);
        g.events.length = 0;
        checkInvariants(UB, g);
        if (g.wave.n > maxWave) maxWave = g.wave.n;
        if (g.phase === 'won' || g.phase === 'lost') break;
      }
    }
  }
  ok(n > 20000, 'fuzzed ' + n + ' commands');
  console.log('\n  fuzzed commands: ' + n + ', max wave reached ' + maxWave);
  // garbage game objects
  ok(S.command(null, 0, { c: 'summon' }).ok === false);
  ok(S.command({}, 0, { c: 'summon' }).ok === false);
  S.step(null); S.step({});
});

// ── Snapshot ──────────────────────────────────────────────────
function busyGame(seed, minutes) {
  // retry seeds until the game is still running with a crowd on both fields (the bots may lose a boss early)
  for (let k = 0; k < 20; k++) {
    const g = busyTry((seed || 2024) + k, minutes);
    if (g.phase === 'playing' && g.players.every((P) => P.mons.length >= 8)) return g;
  }
  throw new Error('no busy game found');
}
function busyTry(seed, minutes) {
  const g = S.create({ mode: 'ai', diff: 'normal', seed });
  const mems = [{}, {}];
  const tick = (t) => {
    if (t % 15 === 0) for (let p = 0; p < 2; p++) for (const c of UB.Bot.think(g, p, mems[p])) S.command(g, p, c);
    S.step(g); g.events.length = 0;
  };
  let t = 0;
  for (; t < 30 * 60 * (minutes || 7) && (g.phase === 'playing' || g.phase === 'ready'); t++) tick(t);
  // stop at a moment where both fields hold a crowd (mid-wave), so identity/interpolation checks have data
  for (let k = 0; k < 30 * 40 && g.phase === 'playing' && !g.players.every((P) => P.mons.length >= 8); k++, t++) tick(t);
  return g;
}
function compareView(view, g) {
  for (const k of ['tick', 'mode', 'diff', 'speed', 'paused', 'phase', 'nextBoxIn', 'nextId']) eq(view[k], g[k], 'view.' + k);
  ok(Math.abs(view.time - g.time) < 1e-9, 'time');
  ok(Math.abs(view.readyT - g.readyT) < 0.04, 'readyT');
  for (const k of ['n', 'dur', 'boss', 'spawnLeft', 'final', 'tpl', 'name', 'bossDown']) eq(view.wave[k], g.wave[k], 'wave.' + k);
  ok(Math.abs(view.wave.t - g.wave.t) < 0.04, 'wave.t');
  eq(JSON.stringify(view.result), JSON.stringify(g.result), 'result');
  eq(view.players.length, g.players.length);
  g.players.forEach((P, i) => {
    const V = view.players[i];
    for (const k of ['idx', 'name', 'coins', 'stones', 'summons', 'summonCost']) eq(V[k], P[k], 'P.' + k);
    eq(JSON.stringify(V.up), JSON.stringify(P.up)); eq(JSON.stringify(V.pity), JSON.stringify(P.pity));
    P.slots.forEach((sl, s) => { eq(V.slots[s].u, sl.u, 'slot u'); eq(V.slots[s].n, sl.n, 'slot n'); });
    eq(V.mons.length, P.mons.length, 'monster count');
    P.mons.forEach((m, j) => {
      const o = V.mons[j];
      eq(o.id, m.id); eq(o.t, m.t); eq(o.mhp, m.mhp); eq(o.hp, Math.ceil(m.hp)); eq(o.fx, m.fx);
      eq(o.boss, m.boss); eq(o.hunt, m.hunt); eq(o.size, m.size); eq(o.armor, m.armor);
      ok(Math.abs(o.x - m.x) <= 1.01 && Math.abs(o.y - m.y) <= 1.01, 'pos ' + o.x + ',' + o.y + ' vs ' + m.x + ',' + m.y);
      eq(o.sh, Math.ceil(m.sh));
    });
    for (let k = 0; k < 3; k++) ok(Math.abs(V.hunt.cd[k] - P.hunt.cd[k]) < 0.04, 'hunt cd');
    eq(!!V.hunt.active, !!P.hunt.active);
    if (P.hunt.active) { eq(V.hunt.active.id, P.hunt.active.id); eq(V.hunt.active.tier, P.hunt.active.tier); }
    eq(!!V.box, !!P.box); if (P.box) { eq(V.box.x, P.box.x); eq(V.box.id, P.box.id); }
    eq(!!V.emote, !!P.emote);
    ok(Math.abs(V.tstop - P.tstop) < 0.04);
    for (const k of ['kills', 'summons', 'merges', 'myths', 'gambles', 'gambleWins']) eq(V.stats[k], P.stats[k], 'stats.' + k);
    eq(V.stats.dmg, Math.round(P.stats.dmg));
    for (const u in P.stats.dmgByUnit) eq(V.stats.dmgByUnit[u], Math.round(P.stats.dmgByUnit[u]), 'dmgByUnit ' + u);
    // query helpers give the same answers on the view
    eq(JSON.stringify(S.summonOdds(view, i)), JSON.stringify(S.summonOdds(g, i)));
    eq(JSON.stringify(S.craftable(view, i)), JSON.stringify(S.craftable(g, i)));
    eq(JSON.stringify(S.gambleOdds(view, i)), JSON.stringify(S.gambleOdds(g, i)));
    eq(JSON.stringify(S.upgradeInfo(view, i, 'legend')), JSON.stringify(S.upgradeInfo(g, i, 'legend')));
    eq(S.monsterCount(view, i), S.monsterCount(g, i));
    eq(S.canSummon(view, i), S.canSummon(g, i));
    const su = P.slots.find((x) => x.u);
    if (su) eq(JSON.stringify(S.unitStats(view, i, su.u, P.slots.indexOf(su))), JSON.stringify(S.unitStats(g, i, su.u, P.slots.indexOf(su))));
  });
}
test('snapshot round-trip: view fields match game fields; identity & px/py preserved', () => {
  const g = busyGame();
  const view = S.createView();
  ok(S.applySnapshot(view, JSON.parse(JSON.stringify(S.snapshot(g)))));
  compareView(view, g);
  const keep = new Map(view.players[0].mons.map((m) => [m.id, m]));
  const prevXY = new Map(view.players[0].mons.map((m) => [m.id, [m.x, m.y]]));
  for (let i = 0; i < 3; i++) { S.step(g); g.events.length = 0; }
  ok(S.applySnapshot(view, JSON.parse(JSON.stringify(S.snapshot(g)))));
  compareView(view, g);
  let same = 0;
  for (const m of view.players[0].mons) {
    if (keep.has(m.id)) {
      ok(keep.get(m.id) === m, 'object identity kept');
      const p = prevXY.get(m.id); eq(m.px, p[0]); eq(m.py, p[1]);
      same++;
    } else { eq(m.px, m.x); eq(m.py, m.y); }
  }
  ok(same > 0, 'some monsters persisted');
  // garbage snapshots don't throw
  ok(S.applySnapshot(view, null) === false && S.applySnapshot(view, { P: 1 }) === false);
  ok(S.applySnapshot(S.createView(), { w: [], P: [{ m: [1, 999, 0, 0, 0, 0], b: ['x'] }] }) === true);
});

test('snapshot size < 12 KB with 2 fields × 200 monsters + full boards', () => {
  const g = toPlaying(S.create({ mode: 'p2p', diff: 'hard', seed: 5 }));
  g.wave.n = 55;
  const all = D.UNIT_LIST.slice();
  for (let p = 0; p < 2; p++) {
    const P = g.players[p];
    for (let s = 0; s < 18; s++) { const u = all[(s * 5 + p * 3) % all.length]; P.slots[s].u = u.id; P.slots[s].n = 3; }
    P.coins = 123456; P.stones = 87;
    P.up = { basic: 12, epic: 17, legend: 31, luck: 6 };
    for (const u of all) P.stats.dmgByUnit[u.id] = 98765432.1;
    P.stats.dmg = 9.8e9; P.stats.kills = 12345;
    P.hunt.active = { id: 999999, tier: 2, t: 17.3 }; P.hunt.cd = [12.3, 45.6, 78.9];
    P.box = { id: 123456, x: 345, y: 30, t: 6.6 }; P.emote = { e: 3, t: 2.2 };
    for (let i = 0; i < 200; i++) {
      const types = ['slime', 'goblin', 'turtle', 'imp', 'golemite', 'ghost', 'bat', 'mushroom'];
      S.debug.spawn(g, p, types[i % types.length], 1);
      const m = P.mons[P.mons.length - 1];
      m.d = (i * 97.3) % 2200; m.hp = m.mhp * ((i % 97) / 97 + 0.01); m.fx = i % 256;
      m.w = 40 + (i % 15); m.mhp = Math.round(S.waveHP(g, m.w) * D.MONSTERS[m.t].hpMul);
      if (m.hp > m.mhp) m.hp = m.mhp;
    }
  }
  g.nextId = 987654;
  const json = JSON.stringify(S.snapshot(g));
  ok(json.length < 12 * 1024, 'snapshot ' + json.length + ' bytes');
  console.log('\n  snapshot bytes (2×200 monsters, full boards): ' + json.length);
});

// ── Bot sanity ────────────────────────────────────────────────
test('bot: deterministic, never issues failing command bursts, plays every skill level', () => {
  for (const skill of [0, 0.5, 1]) {
    const g = S.create({ mode: 'solo', diff: 'normal', seed: 77 });
    const mem = { skill };
    let cmds = 0, fails = 0;
    for (let t = 0; t < 30 * 60 * 8 && g.phase !== 'won' && g.phase !== 'lost'; t++) {
      if (t % 15 === 0) for (const c of UB.Bot.think(g, 0, mem)) { cmds++; if (!S.command(g, 0, c).ok) fails++; }
      S.step(g); g.events.length = 0;
    }
    ok(cmds > 50, 'bot acted ' + cmds);
    ok(fails / cmds < 0.05, 'bot failures ' + fails + '/' + cmds);
    ok(g.wave.n >= 15, 'skill ' + skill + ' bot reached wave ' + g.wave.n);
  }
  const a = UB.Bot.think(S.create({ seed: 1 }), 0, {}); const b = UB.Bot.think(S.create({ seed: 1 }), 0, {});
  eq(JSON.stringify(a), JSON.stringify(b));
  eq(UB.Bot.think(null, 0).length, 0); eq(UB.Bot.think(S.create({}), 5).length, 0);
});

console.log('\n\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFAILURES:\n- ' + fails.join('\n- ')); process.exit(1); }
