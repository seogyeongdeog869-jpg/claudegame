/* 운빨존망겜 — core/sim.js
 * Deterministic fixed-step simulation (TICK = 1/30 s), command processing, events, snapshots.
 * DOM-free; never uses Math.random or Date — only UB.Util's seeded RNG stored in game.rng.
 * Contract: docs/DESIGN.md §2–§5 (deviations: docs/modules/core.md). */
(function (UB) {
  'use strict';

  var D = UB.Data, U = UB.Util, BAL = D.BAL, GEOM = D.GEOM;
  var UNITS = D.UNITS, MONS = D.MONSTERS, HUNTS = D.HUNTS;
  var TICK = 1 / 30, TPS = 30;
  var NS = GEOM.SLOTS;
  var rand = U.rand, isInt = U.isInt, has = U.has;
  var EPS = 1e-6;

  // ── Geometry ────────────────────────────────────────────────
  var SEGS = [], PLEN = 0;
  (function () {
    var P = GEOM.PATH;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
      SEGS.push({ x: a[0], y: a[1], ux: dx / len, uy: dy / len, len: len, s: PLEN,
        dir: Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u') });
      PLEN += len;
    }
  })();
  var NSEG = SEGS.length;

  // Writes o.x/o.y for a path distance (any real number; wraps). Returns direction char.
  function pathSet(o, dist) {
    var d = dist % PLEN;
    if (d < 0) d += PLEN;
    for (var i = 0; i < NSEG; i++) {
      var sg = SEGS[i];
      if (d < sg.s + sg.len || i === NSEG - 1) {
        var t = d - sg.s;
        o.x = sg.x + sg.ux * t;
        o.y = sg.y + sg.uy * t;
        return sg.dir;
      }
    }
    return 'r';
  }
  function pathPos(dist) {
    var o = { x: 0, y: 0, dir: 'r' };
    o.dir = pathSet(o, +dist || 0);
    return o;
  }

  var SCX = [], SCY = [], NB = [];
  (function () {
    for (var i = 0; i < NS; i++) {
      var row = Math.floor(i / GEOM.COLS), col = i % GEOM.COLS;
      SCX[i] = GEOM.GX + GEOM.CELL * (col + 0.5);
      SCY[i] = GEOM.GY + GEOM.CELL * (row + 0.5);
      var nb = [];
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var r2 = row + dr, c2 = col + dc;
        if (r2 >= 0 && r2 < GEOM.ROWS && c2 >= 0 && c2 < GEOM.COLS) nb.push(r2 * GEOM.COLS + c2);
      }
      NB[i] = nb;
    }
  })();
  function slotCenter(i) {
    i = isInt(i) && i >= 0 && i < NS ? i : 0;
    return { x: SCX[i], y: SCY[i] };
  }
  function unitPos(i, n, k) {
    var c = slotCenter(i);
    n = isInt(n) ? Math.max(1, Math.min(3, n)) : 1;
    k = isInt(k) ? Math.max(0, Math.min(n - 1, k)) : 0;
    var off = GEOM.STACK[n][k];
    return { x: c.x + off[0], y: c.y + off[1] };
  }

  // ── Small helpers ───────────────────────────────────────────
  function diffOf(g) { return D.DIFFICULTY[g.diff] || D.DIFFICULTY.normal; }
  function isBossWave(n) { return n > 0 && n % 10 === 0; }
  function isFinal(g, n) { return g.wave.final > 0 && n === g.wave.final; }

  // Normal-monster HP at wave w: HP_BASE · Π growth(i) for i < w, where growth per wave is interpolated
  // linearly between BAL.HP_KNOTS [[wave, growth], ...] (fast early ramp, gentler late climb); after the last
  // knot growth is LATE_GROWTH (HELL_LATE_GROWTH on endless). The cumulative table is cached per knot set.
  var hpCacheK = null, hpCacheB = null, hpCache = [];
  function growthAt(K, w) {
    if (w <= K[0][0]) return K[0][1];
    for (var i = 1; i < K.length; i++) {
      if (w <= K[i][0]) {
        var t = (w - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
        return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * t;
      }
    }
    return K[K.length - 1][1];
  }
  function baseCurve(w) {
    if (BAL.HP_KNOTS !== hpCacheK || BAL.HP_BASE !== hpCacheB) {
      hpCacheK = BAL.HP_KNOTS; hpCacheB = BAL.HP_BASE; hpCache = [0, BAL.HP_BASE];
    }
    var K = BAL.HP_KNOTS, last = K[K.length - 1][0];
    w = Math.min(w, last);
    while (hpCache.length <= w) {
      var n = hpCache.length;
      hpCache.push(hpCache[n - 1] * growthAt(K, n - 1));
    }
    return hpCache[w];
  }
  function waveHP(g, w) {
    var diff = diffOf(g);
    w = Math.max(1, Math.floor(w) || 1);
    var K = BAL.HP_KNOTS, last = K[K.length - 1][0];
    // harder difficulties ease their multiplier in over the first hpRamp waves (fair openings)
    var mul = diff.hpMul;
    if (diff.hpRamp && w < diff.hpRamp) mul = 1 + (diff.hpMul - 1) * (w - 1) / (diff.hpRamp - 1);
    // co-op: two fields must both survive, so each field's monsters are a bit softer
    if (g.players && g.players.length > 1) mul *= BAL.COOP_HP_MUL;
    var hp = baseCurve(w) * mul;
    if (w > last) hp *= Math.pow(diff.endless ? BAL.HELL_LATE_GROWTH : BAL.LATE_GROWTH, w - last);
    return hp;
  }
  function bossFor(n, diffId) {
    var diff = D.DIFFICULTY[diffId] || D.DIFFICULTY.normal;
    if (!isBossWave(n)) return null;
    if (diff.final > 60 && n === diff.final) return 'dicegod';
    return D.BOSS_ORDER[(n / 10 - 1) % D.BOSS_ORDER.length];
  }
  function bossCycle(n) { return Math.floor((n / 10 - 1) / D.BOSS_ORDER.length); }
  function killCoin(w) { return BAL.KILL_COIN_BASE + Math.floor(Math.max(0, w) / BAL.KILL_COIN_EVERY); }
  function waveBonus(n) { return BAL.WAVE_BONUS_BASE + BAL.WAVE_BONUS_STEP * n; }
  function bossCoins(n) { return BAL.BOSS_COINS_BASE + BAL.BOSS_COINS_STEP * n; }
  function huntCoins(tier, w) { var H = HUNTS[tier]; return H.coins + Math.round((H.coinsW || 0) * Math.max(1, w)); }
  function bossStones(n) {
    var i = Math.max(0, n / 10 - 1);
    return BAL.BOSS_STONES[i % BAL.BOSS_STONES.length] + bossCycle(n);
  }
  function upMul(P, r) {
    var k = BAL.TRACK_OF_RARITY[r];
    return 1 + BAL.UPGRADES[k].per * (P.up[k] || 0);
  }
  function hasUnitProp(P, prop) {
    var best = 0;
    for (var s = 0; s < NS; s++) {
      var u = P.slots[s].u;
      if (u && UNITS[u][prop] && UNITS[u][prop] > best) best = UNITS[u][prop];
    }
    return best;
  }
  function luckLevel(P) {
    var lvl = (P.up.luck || 0) + (hasUnitProp(P, 'luckBonus') ? 1 : 0);
    return Math.max(0, Math.min(BAL.SUMMON_ODDS.length - 1, lvl));
  }

  function push(g, e) { g.events.push(e); }

  // ── Creation ────────────────────────────────────────────────
  function newSlot() { return { u: null, n: 0, cd: [0, 0, 0], ac: [0, 0, 0], sk: [0, 0, 0] }; }
  function cleanName(v, dflt) {
    if (typeof v !== 'string') return dflt;
    v = v.replace(/[\u0000-\u001f<>]/g, '').trim();
    return v ? v.slice(0, 12) : dflt;
  }
  function newPlayer(g, idx, name) {
    var diff = diffOf(g);
    var slots = [];
    for (var i = 0; i < NS; i++) slots.push(newSlot());
    return {
      idx: idx, name: name,
      coins: diff.startCoins, stones: diff.startStones,
      summons: 0, summonCost: BAL.SUMMON_BASE,
      pend: null,               // unit id of a summon roll that had nowhere to go (the next summon re-uses it)
      up: { basic: 0, epic: 0, legend: 0, luck: 0 },
      pity: { epic: 0, legend: 0, myth: 0 },
      slots: slots,
      mons: [],
      hunt: { cd: [0, 0, 0], active: null },
      box: null,
      emote: null, emoteCd: 0,
      tstop: 0,
      warn: 0,
      stats: { kills: 0, dmg: 0, summons: 0, merges: 0, myths: 0, gambles: 0, gambleWins: 0, dmgByUnit: {} }
    };
  }

  function create(opts) {
    opts = opts && typeof opts === 'object' ? opts : {};
    var mode = (opts.mode === 'ai' || opts.mode === 'p2p') ? opts.mode : 'solo';
    var diffId = has(D.DIFFICULTY, opts.diff) ? opts.diff : 'normal';
    var seed = U.seed(opts.seed != null ? opts.seed : 1);
    var names = Array.isArray(opts.names) ? opts.names : [];
    var g = {
      v: 1, seed: seed, rng: seed, mode: mode, diff: diffId,
      tick: 0, time: 0, speed: 1, paused: false,
      offline: false,              // p2p host whose guest was replaced by the bot (set by the app) → pause allowed
      phase: 'ready', readyT: BAL.READY_TIME, result: null,
      wave: { n: 0, t: 0, dur: 0, boss: false, spawnLeft: 0, spawnT: 0, final: D.DIFFICULTY[diffId].final,
              tpl: '', name: '', every: 0, hpMul: 1, warned: false, bossDown: false, bossType: null, focus: false },
      nextBoxIn: BAL.BOX_FIRST,
      players: [],
      nextId: 1,
      cs: 0,
      quiet: !!opts.quiet,
      events: []
    };
    var np = mode === 'solo' ? 1 : 2;
    var dflt = ['나', mode === 'ai' ? 'AI 냥이' : '친구'];
    for (var i = 0; i < np; i++) g.players.push(newPlayer(g, i, cleanName(names[i], dflt[i])));
    push(g, { t: 'ready', n: BAL.READY_TIME });
    return g;
  }

  // ── Monsters ────────────────────────────────────────────────
  function newMon(g, type, w, mhp, d) {
    var def = MONS[type];
    mhp = Math.max(1, Math.round(mhp));
    var m = {
      id: g.nextId++, t: type, w: w, hp: mhp, mhp: mhp, armor: def.armor, speed: def.speed,
      d: d, x: 0, y: 0, px: 0, py: 0, dir: 'r', boss: def.boss, hunt: def.hunt, fx: 0, size: def.size, sh: 0,
      dead: false,
      slowP: 0, slowT: 0, stunT: 0, frzT: 0, shrV: 0, shrT: 0,
      burnD: 0, burnT: 0, burnU: null, poisD: 0, poisT: 0, poisU: null, dotT: 0,
      hasteT: 0, shT: 0, enr: false, split: false,
      skT: def.minionCd || def.diceCd || 0, sk2T: BAL.REGEN_PULSE, regenAcc: 0,
      cs: 0
    };
    m.dir = pathSet(m, d);
    m.px = m.x; m.py = m.y;
    return m;
  }
  function addMon(g, P, m) {
    P.mons.push(m);
    push(g, { t: 'spawn', p: P.idx, m: m.id, mt: m.t, boss: m.boss, hunt: m.hunt });
    return m;
  }
  function spawnMinions(g, P, src, type, n) {
    var hp = waveHP(g, src.w) * MONS[type].hpMul * BAL.MINION_HP;
    for (var i = 0; i < n; i++) {
      addMon(g, P, newMon(g, type, src.w, hp, Math.max(0, src.d - 14 * (i + 1))));
    }
  }

  // ── Status application ─────────────────────────────────────
  function applySlow(m, p, t) {
    if (MONS[m.t].slowImmune) return;
    if (p > m.slowP || m.slowT <= 0) { m.slowP = p; m.slowT = t; }
    else if (p === m.slowP && t > m.slowT) m.slowT = t;
  }
  function ccMul(m) {
    if (!m.boss) return 1;
    var r = MONS[m.t].stunRes;
    return r != null ? r : BAL.BOSS_STUN_MUL;
  }
  function applyStun(m, t) { t *= ccMul(m); if (t > m.stunT) m.stunT = t; }
  function applyFreeze(m, t) { t *= ccMul(m); if (t > m.frzT) m.frzT = t; }
  function applyBurn(m, dps, t, uid) {
    if (m.burnT <= 0 || dps >= m.burnD) { m.burnD = dps; m.burnU = uid; }
    if (t > m.burnT) m.burnT = t;
    if (m.dotT <= 0) m.dotT = BAL.DOT_INTERVAL;
  }
  function applyPoison(m, dps, t, uid) {
    if (m.poisT <= 0 || dps >= m.poisD) { m.poisD = dps; m.poisU = uid; }
    if (t > m.poisT) m.poisT = t;
    if (m.dotT <= 0) m.dotT = BAL.DOT_INTERVAL;
  }
  function applyShred(m, v, cap) {
    if (m.shrT <= 0) m.shrV = 0;
    if (cap > v) { if (m.shrV < cap) m.shrV = Math.min(cap, m.shrV + v); }
    else if (v > m.shrV) m.shrV = v;
    m.shrT = BAL.SHRED_TIME;
  }

  // ── Damage / kill ───────────────────────────────────────────
  function hurt(g, P, m, amt, type, uid, direct, cr) {
    if (m.dead || !(amt > 0)) return 0;
    if (type !== 'true') {
      var a = m.armor;
      if (m.shrT > 0) a -= m.shrV;
      if (a > 0) amt *= type === 'phys' ? 100 / (100 + a) : 100 / (100 + a * 0.5);
    }
    var dealt = 0;
    if (m.sh > 0) {
      if (amt <= m.sh) { m.sh -= amt; dealt = amt; amt = 0; }
      else { dealt = m.sh; amt -= m.sh; m.sh = 0; }
    }
    if (amt > 0) {
      if (amt >= m.hp) { dealt += m.hp; m.hp = 0; }
      else { m.hp -= amt; dealt += amt; }
    }
    var st = P.stats;
    st.dmg += dealt;
    if (uid) st.dmgByUnit[uid] = (st.dmgByUnit[uid] || 0) + dealt;
    if (direct && !g.quiet) {
      push(g, { t: 'hit', p: P.idx, m: m.id, x: Math.round(m.x), y: Math.round(m.y),
                d: Math.max(1, Math.round(dealt)), cr: !!cr, u: uid });
    }
    if (m.hp <= EPS) kill(g, P, m, uid);
    return dealt;
  }

  function kill(g, P, m, uid) {
    m.dead = true; m.hp = 0; m.sh = 0;
    var def = MONS[m.t], coins = 0, stones = 0;
    P.stats.kills++;
    if (m.boss) {
      coins = bossCoins(m.w);
      stones = bossStones(m.w);
    } else if (m.hunt >= 0) {
      coins = huntCoins(m.hunt, m.w); stones = HUNTS[m.hunt].stones;
      if (P.hunt.active && P.hunt.active.id === m.id) P.hunt.active = null;
      // g / n (additive): the actual coin & stone reward, for the "사냥 성공!" toast
      push(g, { t: 'hunt', p: P.idx, tier: m.hunt, st: 'win', m: m.id, g: coins, n: stones });
    } else if (m.t !== 'sporeling') {
      coins = killCoin(m.w);
    }
    var ud = uid ? UNITS[uid] : null;
    if (ud && ud.coinKill && rand(g) < ud.coinKill) coins += ud.coinKillV;
    P.coins += coins;
    if (stones) {
      P.stones += stones;
      push(g, { t: 'stone', p: P.idx, x: Math.round(m.x), y: Math.round(m.y), n: stones });
    }
    push(g, { t: 'kill', p: P.idx, m: m.id, mt: m.t, x: Math.round(m.x), y: Math.round(m.y), g: coins,
              boss: m.boss, hunt: m.hunt });
    if (def.deathSplit) {
      var cdef = MONS[def.deathSplit];
      var chp = m.mhp * cdef.hpMul / def.hpMul;
      for (var i = 0; i < def.deathN; i++) {
        addMon(g, P, newMon(g, def.deathSplit, m.w, chp, Math.max(0, m.d - 10 * i)));
      }
    }
  }

  // ── Per-tick aura computation (module scratch, recomputed per field per tick) ──
  var AS = new Float64Array(NS), DM = new Float64Array(NS), NBB = new Float64Array(NS);
  function computeAuras(P) {
    var slots = P.slots, palA = 0, palD = 0, slowA = 0, s, j, def, u;
    for (s = 0; s < NS; s++) NBB[s] = 0;
    for (s = 0; s < NS; s++) {
      u = slots[s].u;
      if (!u) continue;
      def = UNITS[u];
      if (def.auraAspd && def.auraAspd > palA) palA = def.auraAspd;
      if (def.auraDmg && def.auraDmg > palD) palD = def.auraDmg;
      if (def.auraSlow && def.auraSlow > slowA) slowA = def.auraSlow;
      if (def.auraNb) {
        var nb = NB[s];
        for (j = 0; j < nb.length; j++) if (NBB[nb[j]] < def.auraNb) NBB[nb[j]] = def.auraNb;
      }
    }
    for (s = 0; s < NS; s++) {
      u = slots[s].u;
      if (!u) { AS[s] = 1; DM[s] = 1; continue; }
      def = UNITS[u];
      AS[s] = (1 + NBB[s]) * (1 + palA);
      DM[s] = upMul(P, def.r) * (1 + palD);
    }
    return slowA;
  }

  // ── Targeting ───────────────────────────────────────────────
  function inRange(m, cx, cy, r) {
    var dx = m.x - cx, dy = m.y - cy, rr = r + m.size * 0.5;
    return dx * dx + dy * dy <= rr * rr;
  }
  function pickFurthest(mons, cx, cy, r) {
    var best = null, bd = -Infinity;
    for (var i = 0, n = mons.length; i < n; i++) {
      var m = mons[i];
      if (m.dead || m.d <= bd) continue;
      if (inRange(m, cx, cy, r)) { best = m; bd = m.d; }
    }
    return best;
  }
  function pickHighestHp(mons, cx, cy, r) {
    var best = null, bh = -1;
    for (var i = 0, n = mons.length; i < n; i++) {
      var m = mons[i];
      if (m.dead) continue;
      var h = m.hp + m.sh;
      if (h <= bh) continue;
      if (inRange(m, cx, cy, r)) { best = m; bh = h; }
    }
    return best;
  }
  var TOPN = [null, null, null, null, null, null, null, null];
  function pickTopN(mons, cx, cy, r, want) {
    var cnt = 0, i, j, n = mons.length;
    for (i = 0; i < n; i++) {
      var m = mons[i];
      if (m.dead) continue;
      if (cnt === want && m.d <= TOPN[cnt - 1].d) continue;
      if (!inRange(m, cx, cy, r)) continue;
      j = cnt < want ? cnt++ : cnt - 1;
      while (j > 0 && TOPN[j - 1].d < m.d) { TOPN[j] = TOPN[j - 1]; j--; }
      TOPN[j] = m;
    }
    return cnt;
  }

  // ── Attacks ─────────────────────────────────────────────────
  function shooterXY(P, s, k, o) {
    var n = P.slots[s].n || 1, off = GEOM.STACK[Math.min(3, n)][Math.min(k, n - 1)];
    o.x = Math.round(SCX[s] + off[0]); o.y = Math.round(SCY[s] + off[1]);
  }
  var SH = { x: 0, y: 0 };

  function emitAtk(g, P, s, k, def, fx, m) {
    if (g.quiet) return;
    push(g, { t: 'atk', p: P.idx, s: s, k: k, u: def.id, fx: fx, x: SH.x, y: SH.y,
              tx: Math.round(m.x), ty: Math.round(m.y), m: m.id });
  }

  // direct hit + on-hit statuses
  function hitMon(g, P, m, dmg, def, cr) {
    if (m.dead) return 0;
    var dealt = hurt(g, P, m, dmg, def.dmg, def.id, true, cr);
    if (m.dead) return dealt;
    if (def.slow) applySlow(m, def.slow, def.slowT);
    if (def.stun && rand(g) < def.stun) applyStun(m, def.stunT);
    if (def.burn) applyBurn(m, dmg * def.burn, def.burnT, def.id);
    if (def.poison) applyPoison(m, dmg * def.poison, def.poisonT, def.id);
    if (def.shred) applyShred(m, def.shred, def.shredMax);
    if (def.execute && !m.boss && m.hp < m.mhp * def.execute) {
      dealt += hurt(g, P, m, m.hp + m.sh + 1, 'true', def.id, true, true);
    }
    return dealt;
  }

  function aoeEvent(g, P, x, y, r, fx, u) {
    if (!g.quiet) push(g, { t: 'aoe', p: P.idx, x: Math.round(x), y: Math.round(y), r: r, fx: fx, u: u });
  }

  // damage everything within r of (x,y); primary gets full damage, others ×splashMul
  function splash(g, P, def, x, y, r, dmg, cr, primary, fx, freezeT, exclude) {
    aoeEvent(g, P, x, y, r, fx, def.id);
    var mons = P.mons, n = mons.length, mul = def.splashMul || 1;
    for (var i = 0; i < n; i++) {
      var m = mons[i];
      if (m.dead || m === exclude || !inRange(m, x, y, r)) continue;
      hitMon(g, P, m, m === primary ? dmg : dmg * mul, def, cr);
      if (freezeT && !m.dead) applyFreeze(m, freezeT);
    }
  }

  function chainHit(g, P, s, def, first, dmg, cr) {
    var stamp = ++g.cs, cur = first, mul = 1, mons = P.mons;
    var pts = g.quiet ? null : [[SH.x, SH.y]];
    var r = def.chainR;
    for (var j = 0; j < def.chain && cur; j++) {
      cur.cs = stamp;
      if (pts) pts.push([Math.round(cur.x), Math.round(cur.y)]);
      var cx = cur.x, cy = cur.y;
      hitMon(g, P, cur, dmg * mul, def, cr && j === 0);
      mul *= def.chainFall;
      var best = null, bd = Infinity;
      for (var i = 0, n = mons.length; i < n; i++) {
        var m = mons[i];
        if (m.dead || m.cs === stamp) continue;
        var dx = m.x - cx, dy = m.y - cy, d2 = dx * dx + dy * dy, rr = r + m.size * 0.5;
        if (d2 <= rr * rr && d2 < bd) { bd = d2; best = m; }
      }
      cur = best;
    }
    if (pts) push(g, { t: 'chain', p: P.idx, s: s, u: def.id, pts: pts });
  }

  function gainCoins(g, P, v, x, y) {
    P.coins += v;
    push(g, { t: 'coin', p: P.idx, x: Math.round(x), y: Math.round(y), g: v });
  }

  // 보스 집중: the boss of the current wave on the field being stepped while game.wave.focus is on (else null).
  // Module scratch recomputed per field per tick (never stored in the state).
  var FOC = null;
  function focusBoss(g, P) {
    var mons = P.mons, n = g.wave.n;
    for (var i = 0; i < mons.length; i++) {
      var m = mons[i];
      if (m.boss && !m.dead && m.w === n) return m;
    }
    return null;
  }

  // one attack of copy k in slot s; false if no target
  function attack(g, P, s, k, def) {
    var mons = P.mons, cx = SCX[s], cy = SCY[s];
    var tgt = def.target === 'hp' ? pickHighestHp(mons, cx, cy, def.range) : pickFurthest(mons, cx, cy, def.range);
    if (!tgt) return false;
    var foc = FOC && !FOC.dead && tgt !== FOC && inRange(FOC, cx, cy, def.range) ? FOC : null;
    if (foc) tgt = foc;
    var sl = P.slots[s];
    var ac = ++sl.ac[k];
    if (ac > 1000000) sl.ac[k] = ac = ac % 840; // keep small; 840 divisible by every N used
    var dmg = def.atk * DM[s];
    if (!g.quiet) shooterXY(P, s, k, SH);
    var tx = tgt.x, ty = tgt.y;

    var die = 0;
    if (def.dice) { die = U.int(g, 1, 6); dmg *= die; }
    var cr = false;
    if (def.crit && rand(g) < def.crit) { dmg *= def.critMul; cr = true; }

    if (def.multi) {
      var cnt = pickTopN(mons, cx, cy, def.range, def.multi);
      if (foc) {                       // the boss is always one of the arrows' targets
        var inTop = false;
        for (var q = 0; q < cnt; q++) if (TOPN[q] === foc) inTop = true;
        if (!inTop) { if (cnt < def.multi) TOPN[cnt++] = foc; else TOPN[cnt - 1] = foc; }
      }
      for (var i = 0; i < cnt; i++) {
        var mt = TOPN[i];
        TOPN[i] = null;
        emitAtk(g, P, s, k, def, def.fx, mt);
        hitMon(g, P, mt, dmg, def, cr);
      }
    } else if (def.chain) {
      emitAtk(g, P, s, k, def, def.fx, tgt);
      chainHit(g, P, s, def, tgt, dmg, cr);
    } else if (def.every && ac % def.every === 0) {
      var kind = def.everyKind;
      emitAtk(g, P, s, k, def, kind === 'meteor' ? 'meteor' : def.fx, tgt);
      splash(g, P, def, tx, ty, def.everyR, dmg * def.everyMul, cr, tgt, def.everyFx,
             kind === 'freeze' ? def.freezeT : 0, null);
    } else if (def.splash) {
      emitAtk(g, P, s, k, def, def.fx, tgt);
      splash(g, P, def, tx, ty, def.splash, dmg, cr, tgt, def.aoeFx, 0, null);
    } else {
      emitAtk(g, P, s, k, def, def.fx, tgt);
      hitMon(g, P, tgt, dmg, def, cr);
    }

    if (die) {
      push(g, { t: 'skill', p: P.idx, u: def.id, k: 'dice', x: Math.round(tx), y: Math.round(ty), v: die });
      if (die === 6) {
        gainCoins(g, P, def.dice6Coin, tx, ty);
        splash(g, P, def, tx, ty, def.dice6R, dmg, cr, null, def.aoeFx, 0, tgt);
      }
    }
    if (def.coinHit && rand(g) < def.coinHit) gainCoins(g, P, def.coinHitV, tx, ty);
    return true;
  }

  function anyAlive(mons) {
    for (var i = 0; i < mons.length; i++) if (!mons[i].dead) return true;
    return false;
  }

  function timeStop(g, P, s, def) {
    var mons = P.mons, t = def.tstopT;
    for (var i = 0; i < mons.length; i++) if (!mons[i].dead) applyStun(mons[i], t);
    if (t > P.tstop) P.tstop = t;
    push(g, { t: 'skill', p: P.idx, u: def.id, k: 'timestop', x: SCX[s], y: SCY[s], v: t });
  }

  function blackHole(g, P, s, def) {
    var mons = P.mons, n = mons.length, best = null, bestC = 0, i, j;
    var r2 = def.bhR * def.bhR, cx = SCX[s], cy = SCY[s];
    var stride = n > 140 ? 2 : 1;
    for (i = 0; i < n; i += stride) {
      var a = mons[i];
      if (a.dead || !inRange(a, cx, cy, def.range)) continue;
      var c = 0;
      for (j = 0; j < n; j++) {
        var b = mons[j];
        if (b.dead) continue;
        var dx = b.x - a.x, dy = b.y - a.y;
        if (dx * dx + dy * dy <= r2) c++;
      }
      if (c > bestC) { bestC = c; best = a; }
    }
    if (!best) return false;
    var x = best.x, y = best.y, dmg = def.atk * DM[s] * def.bhMul;
    push(g, { t: 'skill', p: P.idx, u: def.id, k: 'blackhole', x: Math.round(x), y: Math.round(y), v: bestC });
    aoeEvent(g, P, x, y, def.bhR, 'blackhole', def.id);
    for (i = 0; i < n; i++) {
      var m = mons[i];
      if (m.dead || !inRange(m, x, y, def.bhR)) continue;
      hurt(g, P, m, dmg, def.dmg, def.id, true, false);
      if (m.dead) continue;
      var pull = def.bhPull * (m.boss ? 0.5 : 1);
      m.d = m.d > pull ? m.d - pull : 0;
      m.dir = pathSet(m, m.d);
    }
    return true;
  }

  function unitsStep(g, P, dt) {
    var slots = P.slots, alive = anyAlive(P.mons);
    for (var s = 0; s < NS; s++) {
      var sl = slots[s];
      if (!sl.u) continue;
      var def = UNITS[sl.u], as = AS[s], n = sl.n;
      for (var k = 0; k < n; k++) {
        if (def.tstopCd) {
          sl.sk[k] -= dt;
          if (sl.sk[k] <= 0) {
            if (alive) { timeStop(g, P, s, def); sl.sk[k] += def.tstopCd; } else sl.sk[k] = 0;
          }
        } else if (def.bhCd) {
          sl.sk[k] -= dt;
          if (sl.sk[k] <= 0) {
            if (alive && blackHole(g, P, s, def)) sl.sk[k] += def.bhCd; else sl.sk[k] = 0;
          }
        }
        sl.cd[k] -= dt;
        if (sl.cd[k] <= 0) {
          if (alive && attack(g, P, s, k, def)) {
            sl.cd[k] += 1 / (def.aspd * as);
            if (sl.cd[k] < 0) sl.cd[k] = 0;
          } else sl.cd[k] = 0;
        }
      }
    }
  }

  // ── Bosses ──────────────────────────────────────────────────
  function bossSkill(g, P, m, k, v) {
    push(g, { t: 'bossSkill', p: P.idx, m: m.id, k: k, v: v });
  }
  function bossTick(g, P, m, def, dt) {
    if (def.splitAt && !m.split && m.hp <= m.mhp * def.splitAt) {
      m.split = true;
      spawnMinions(g, P, m, def.splitType, def.splitN);
      bossSkill(g, P, m, 'split', def.splitN);
    }
    if (def.enrageAt && !m.enr && m.hp <= m.mhp * def.enrageAt) {
      m.enr = true;
      bossSkill(g, P, m, 'enrage', def.enrageMul);
    }
    if (def.regen && m.hp < m.mhp) {
      var heal = Math.min(m.mhp - m.hp, m.mhp * def.regen * dt);
      m.hp += heal; m.regenAcc += heal;
    }
    if (def.regen) {
      m.sk2T -= dt;
      if (m.sk2T <= 0) {
        m.sk2T += BAL.REGEN_PULSE;
        if (m.regenAcc >= 1) bossSkill(g, P, m, 'regen', Math.round(m.regenAcc));
        m.regenAcc = 0;
      }
    }
    var stunned = m.stunT > 0 || m.frzT > 0;
    if (def.minionCd && !stunned) {
      m.skT -= dt;
      if (m.skT <= 0) {
        m.skT += def.minionCd;
        spawnMinions(g, P, m, def.minion, def.minionN);
        bossSkill(g, P, m, 'summon', def.minionN);
      }
    }
    if (def.diceCd && !stunned) {
      m.skT -= dt;
      if (m.skT <= 0) {
        m.skT += def.diceCd;
        var face = U.int(g, 1, 6);
        bossSkill(g, P, m, 'dice', face);
        if (face === 1) {
          var h = Math.min(m.mhp - m.hp, m.mhp * BAL.DICE_HEAL);
          m.hp += h;
          bossSkill(g, P, m, 'regen', Math.round(h));
        } else if (face === 2) {
          var sh = Math.round(m.mhp * BAL.DICE_SHIELD);
          if (sh > m.sh) m.sh = sh;
          m.shT = BAL.DICE_SHIELD_T;
          bossSkill(g, P, m, 'shield', sh);
        } else if (face === 3) {
          m.hasteT = BAL.HASTE_T;
        } else if (face === 4) {
          spawnMinions(g, P, m, def.minion, def.minionN);
          bossSkill(g, P, m, 'summon', def.minionN);
        } else if (face === 6) {
          m.hp = Math.max(1, m.hp - m.mhp * BAL.DICE_SELF);
        }
      }
    }
  }

  // ── Monster step: statuses, DoTs, skills, movement ─────────
  function monstersStep(g, P, dt, auraSlow) {
    var mons = P.mons, n = mons.length;
    for (var i = 0; i < n; i++) {
      var m = mons[i];
      if (m.dead) continue;
      var def = MONS[m.t];
      if (m.slowT > 0 && (m.slowT -= dt) <= 0) { m.slowT = 0; m.slowP = 0; }
      if (m.stunT > 0 && (m.stunT -= dt) < 0) m.stunT = 0;
      if (m.frzT > 0 && (m.frzT -= dt) < 0) m.frzT = 0;
      if (m.shrT > 0 && (m.shrT -= dt) <= 0) { m.shrT = 0; m.shrV = 0; }
      if (m.hasteT > 0 && (m.hasteT -= dt) < 0) m.hasteT = 0;
      if (m.shT > 0 && (m.shT -= dt) <= 0) { m.shT = 0; m.sh = 0; }
      if (m.burnT > 0 || m.poisT > 0) {
        m.dotT -= dt;
        if (m.dotT <= 0) {
          m.dotT += BAL.DOT_INTERVAL;
          if (m.burnT > 0) hurt(g, P, m, m.burnD * BAL.DOT_INTERVAL, 'magic', m.burnU, false, false);
          if (!m.dead && m.poisT > 0) hurt(g, P, m, m.poisD * BAL.DOT_INTERVAL, 'true', m.poisU, false, false);
        }
        if (m.burnT > 0 && (m.burnT -= dt) <= 0) { m.burnT = 0; m.burnD = 0; }
        if (m.poisT > 0 && (m.poisT -= dt) <= 0) { m.poisT = 0; m.poisD = 0; }
        if (m.burnT <= 0 && m.poisT <= 0) m.dotT = 0;
        if (m.dead) continue;
      }
      if (m.boss) bossTick(g, P, m, def, dt);

      var v = m.speed;
      if (m.stunT > 0 || m.frzT > 0) v = 0;
      else {
        if (!def.slowImmune && (m.slowP > 0 || auraSlow > 0)) {
          var slow = 1 - (1 - m.slowP) * (1 - auraSlow);
          if (m.boss) slow *= BAL.BOSS_SLOW_MUL;
          if (slow > BAL.SLOW_CAP) slow = BAL.SLOW_CAP;
          v *= 1 - slow;
        }
        if (m.enr) v *= def.enrageMul;
        if (m.hasteT > 0) v *= BAL.HASTE_MUL;
      }
      m.px = m.x; m.py = m.y;
      if (v > 0) { m.d += v * dt; m.dir = pathSet(m, m.d); }
      m.fx = (m.slowT > 0 ? 1 : 0) | (m.stunT > 0 ? 2 : 0) | (m.poisT > 0 ? 4 : 0) | (m.burnT > 0 ? 8 : 0) |
             (m.shrT > 0 ? 16 : 0) | (m.frzT > 0 ? 32 : 0) | (m.sh > 0 ? 64 : 0) |
             ((m.enr || m.hasteT > 0) ? 128 : 0);
    }
  }

  function compact(P) {
    var mons = P.mons, j = 0;
    for (var i = 0; i < mons.length; i++) { var m = mons[i]; if (!m.dead) mons[j++] = m; }
    mons.length = j;
    return j;
  }

  // ── Waves ───────────────────────────────────────────────────
  function pickTemplate(g, n) {
    var id = D.WAVE_SCRIPT[n];
    if (id && D.WAVE_BY_ID[id]) return D.WAVE_BY_ID[id];
    var prev = g.wave.tpl;
    return U.weightedPick(g, D.WAVES, function (w) { return (w.min <= n && w.id !== prev) ? w.w : 0; }) ||
      D.WAVE_BY_ID.mixed;
  }
  function pickFromPool(g, tpl, n) {
    var e = U.weightedPick(g, tpl.pool, function (e) { return (e[2] || 0) <= n ? e[1] : 0; });
    return e ? e[0] : 'slime';
  }

  function spawnBox(g, P) {
    var d = 100 + rand(g) * (PLEN - 200);
    var o = { x: 0, y: 0 };
    pathSet(o, d);
    P.box = { id: g.nextId++, x: Math.round(o.x), y: Math.round(o.y), t: BAL.BOX_TIME };
    push(g, { t: 'box', p: P.idx, st: 'spawn', x: P.box.x, y: P.box.y, reward: null });
  }

  function startWave(g, n) {
    var W = g.wave, i, P;
    W.n = n;
    W.boss = isBossWave(n);
    push(g, { t: 'wave', n: n, boss: W.boss });
    var early = !W.boss && n <= BAL.EARLY_WAVES;
    W.dur = W.boss ? BAL.BOSS_TIME : (early ? BAL.EARLY_WAVE_TIME : BAL.WAVE_TIME);
    W.t = W.dur;
    W.warned = false;
    W.bossDown = false;
    W.focus = false;
    if (W.boss) {
      var bt = bossFor(n, g.diff);
      W.bossType = bt;
      W.tpl = 'boss'; W.name = MONS[bt].name; W.spawnLeft = 0; W.spawnT = 0; W.every = 0; W.hpMul = 1;
      var bhp = waveHP(g, n) * MONS[bt].hpMul * Math.pow(BAL.LATE_BOSS_CYCLE_MUL, bossCycle(n));
      for (i = 0; i < g.players.length; i++) addMon(g, g.players[i], newMon(g, bt, n, bhp, 0));
    } else {
      var tpl = pickTemplate(g, n);
      W.bossType = null;
      W.tpl = tpl.id; W.name = tpl.name; W.hpMul = tpl.hp;
      W.spawnLeft = Math.max(1, Math.round(BAL.WAVE_COUNT * tpl.count));
      W.every = (early ? BAL.EARLY_SPAWN_WINDOW : BAL.SPAWN_WINDOW) / W.spawnLeft;
      W.spawnT = 0;
    }
    var bonus = waveBonus(n);
    for (i = 0; i < g.players.length; i++) g.players[i].coins += bonus;
    if (!W.boss) {
      g.nextBoxIn--;
      if (g.nextBoxIn <= 0) {
        for (i = 0; i < g.players.length; i++) { P = g.players[i]; spawnBox(g, P); }
        g.nextBoxIn = U.int(g, BAL.BOX_MIN, BAL.BOX_MAX);
      }
    }
  }

  function spawnWaveMonster(g) {
    var W = g.wave, tpl = D.WAVE_BY_ID[W.tpl] || D.WAVE_BY_ID.mixed;
    var type = pickFromPool(g, tpl, W.n);
    var hp = waveHP(g, W.n) * MONS[type].hpMul * W.hpMul;
    for (var i = 0; i < g.players.length; i++) addMon(g, g.players[i], newMon(g, type, W.n, hp, 0));
  }

  function bossAlive(g) {
    var n = g.wave.n;
    for (var i = 0; i < g.players.length; i++) {
      var mons = g.players[i].mons;
      for (var j = 0; j < mons.length; j++) {
        var m = mons[j];
        if (m.boss && !m.dead && m.w === n) return true;
      }
    }
    return false;
  }

  function end(g, win, reason) {
    if (g.phase === 'won' || g.phase === 'lost') return;
    g.phase = win ? 'won' : 'lost';
    g.result = { win: !!win, reason: reason, wave: g.wave.n, time: Math.round(g.time) };
    push(g, { t: 'end', win: !!win, reason: reason, wave: g.wave.n });
  }

  // ── Player timers ───────────────────────────────────────────
  function playerTimers(g, P, dt) {
    var cd = P.hunt.cd;
    for (var i = 0; i < 3; i++) if (cd[i] > 0 && (cd[i] -= dt) < EPS) cd[i] = 0;   // no float residue (1e-14 s)
    if (P.emoteCd > 0 && (P.emoteCd -= dt) < 0) P.emoteCd = 0;
    if (P.emote && (P.emote.t -= dt) <= 0) P.emote = null;
    if (P.tstop > 0 && (P.tstop -= dt) < 0) P.tstop = 0;
    if (P.box && (P.box.t -= dt) <= 0) {
      push(g, { t: 'box', p: P.idx, st: 'expire', x: P.box.x, y: P.box.y, reward: null });
      P.box = null;
    }
    var A = P.hunt.active;
    if (A && (A.t -= dt) <= 0) {
      for (var j = 0; j < P.mons.length; j++) {
        var m = P.mons[j];
        if (m.id === A.id && !m.dead) { m.dead = true; m.hp = 0; break; }
      }
      push(g, { t: 'hunt', p: P.idx, tier: A.tier, st: 'fail', m: A.id });
      P.hunt.active = null;
    }
  }

  function warnCheck(g, P, count) {
    var L = BAL.WARN_LEVELS;
    for (var i = 0; i < L.length; i++) {
      var bit = 1 << i;
      if (count >= L[i]) {
        if (!(P.warn & bit)) { P.warn |= bit; push(g, { t: 'warn', p: P.idx, n: L[i] }); }
      } else if ((P.warn & bit) && count < L[i] - BAL.WARN_REARM) P.warn &= ~bit;
    }
  }

  // ── Step ────────────────────────────────────────────────────
  function step(g) {
    if (!g || g.paused || g.phase === 'won' || g.phase === 'lost' || !g.wave || !Array.isArray(g.players)) return;
    if (!Array.isArray(g.events)) g.events = [];
    var dt = TICK, i, P, W = g.wave, np = g.players.length;
    g.tick++;
    g.time = g.tick * TICK;

    if (g.phase === 'ready') {
      var left = BAL.READY_TIME * TPS - g.tick;
      g.readyT = Math.max(0, left / TPS);
      for (i = 0; i < np; i++) playerTimers(g, g.players[i], dt);
      if (left >= 0 && left % TPS === 0) push(g, { t: 'ready', n: left / TPS });
      if (left <= 0) {
        g.phase = 'playing';
        g.readyT = 0;
        startWave(g, 1);
      }
      return;
    }

    // wave timer + spawning
    W.t -= dt;
    if (!W.boss) {
      if (W.spawnLeft > 0) {
        W.spawnT -= dt;
        while (W.spawnLeft > 0 && W.spawnT <= EPS) {
          spawnWaveMonster(g);
          W.spawnLeft--;
          W.spawnT += W.every;
        }
      }
      if (!W.warned && isBossWave(W.n + 1) && W.t <= BAL.BOSS_WARN + EPS) {
        W.warned = true;
        push(g, { t: 'bossWarn', n: W.n + 1 });
      }
    } else if (!W.bossDown && !W.focus && W.t <= BAL.BOSS_FOCUS_T + EPS) {
      W.focus = true;
      push(g, { t: 'bossFocus', n: W.n, v: BAL.BOSS_FOCUS_T });
    }

    for (i = 0; i < np; i++) {
      P = g.players[i];
      playerTimers(g, P, dt);
      var auraSlow = computeAuras(P);
      monstersStep(g, P, dt, auraSlow);
      FOC = W.focus && !W.bossDown ? focusBoss(g, P) : null;
      unitsStep(g, P, dt);
    }
    FOC = null;

    if (W.boss && !W.bossDown && !bossAlive(g)) {
      W.bossDown = true;
      if (isFinal(g, W.n)) {
        for (i = 0; i < np; i++) compact(g.players[i]);
        end(g, true, 'final');
        return;
      }
      if (W.t > BAL.BOSS_DEAD_TIME) W.t = BAL.BOSS_DEAD_TIME;
    }

    var over = false;
    for (i = 0; i < np; i++) {
      P = g.players[i];
      var c = compact(P);
      if (c >= BAL.MONSTER_LIMIT) over = true;
      else warnCheck(g, P, c);
    }
    if (over) { end(g, false, 'overflow'); return; }

    if (W.t <= EPS) {
      if (W.boss && !W.bossDown) { end(g, false, 'boss'); return; }
      startWave(g, W.n + 1);
    }
  }

  // ── Board helpers ───────────────────────────────────────────
  function emptyCount(P) {
    var c = 0;
    for (var s = 0; s < NS; s++) if (!P.slots[s].u) c++;
    return c;
  }
  function findPlace(P, u) {
    var s, slots = P.slots;
    for (s = 0; s < NS; s++) if (slots[s].u === u && slots[s].n < 3) return s;
    for (var i = 0; i < NS; i++) { s = GEOM.PLACE_ORDER[i]; if (!slots[s].u) return s; }
    return -1;
  }
  function addUnit(P, s, u) {
    var sl = P.slots[s], def = UNITS[u];
    if (!sl.u) {
      sl.u = u; sl.n = 0;
      sl.cd[0] = sl.cd[1] = sl.cd[2] = 0;
      sl.ac[0] = sl.ac[1] = sl.ac[2] = 0;
      sl.sk[0] = sl.sk[1] = sl.sk[2] = 0;
    }
    var k = sl.n++;
    sl.cd[k] = (0.15 + 0.31 * k) / def.aspd;
    sl.ac[k] = 0;
    sl.sk[k] = (def.tstopCd || def.bhCd || 0) * (0.4 + 0.2 * k);
    return s;
  }
  function removeOne(P, s) {
    var sl = P.slots[s];
    sl.n--;
    if (sl.n <= 0) { sl.u = null; sl.n = 0; sl.cd[0] = sl.cd[1] = sl.cd[2] = 0; sl.ac[0] = sl.ac[1] = sl.ac[2] = 0; }
  }
  function placeNew(g, P, u) {
    var s = findPlace(P, u);
    if (s < 0) return -1;
    return addUnit(P, s, u);
  }
  function rollRarity(g, P) {
    var odds = BAL.SUMMON_ODDS[luckLevel(P)];
    var r = U.weighted(g, odds);
    return r < 0 ? 0 : r;
  }
  function rollUnit(g, P) { return U.pick(g, D.BY_RARITY[rollRarity(g, P)]); }
  // Could a summon land anywhere? (an empty slot, or a partial stack of a rarity the current odds can roll)
  function summonable(P) {
    var odds = BAL.SUMMON_ODDS[luckLevel(P)];
    for (var s = 0; s < NS; s++) {
      var sl = P.slots[s];
      if (!sl.u || (sl.n < 3 && odds[UNITS[sl.u].r] > 0)) return true;
    }
    return false;
  }
  // {empty, stacks, chance, pending}: chance = probability that the next summon finds a place
  // (1 with an empty slot; with a full board Σ odds[r] × share of that rarity's units holding a partial stack;
  // a pending roll is either placeable (1) or not (0)).
  function summonRoomP(P) {
    var odds = BAL.SUMMON_ODDS[luckLevel(P)], empty = 0, stacks = 0, part = {}, s, r, i;
    for (s = 0; s < NS; s++) {
      var sl = P.slots[s];
      if (!sl.u) empty++;
      else if (sl.n < 3 && odds[UNITS[sl.u].r] > 0) { stacks++; part[sl.u] = 1; }
    }
    var pend = P.pend && UNITS[P.pend] ? P.pend : null, chance = 0;
    if (pend) chance = findPlace(P, pend) >= 0 ? 1 : 0;
    else if (empty > 0) chance = 1;
    else if (stacks > 0) {
      for (r = 0; r < odds.length; r++) {
        if (!odds[r]) continue;
        var ids = D.BY_RARITY[r], k = 0;
        for (i = 0; i < ids.length; i++) if (part[ids[i]]) k++;
        chance += odds[r] * k / ids.length;
      }
    }
    return { empty: empty, stacks: stacks, chance: Math.min(1, chance), pending: pend };
  }
  // can at least one unit of rarity r be placed? (gamble / free summon space checks)
  function rarityRoom(P, r) {
    var ids = D.BY_RARITY[r];
    for (var i = 0; i < ids.length; i++) if (findPlace(P, ids[i]) >= 0) return true;
    return false;
  }
  function gambleChance(G, pity) {
    pity = pity || 0;
    return G.ceil && pity >= G.ceil ? 1 : Math.min(1, G.chance + pity * BAL.PITY_STEP);
  }
  function owned(P, id) {
    var c = 0;
    for (var s = 0; s < NS; s++) if (P.slots[s].u === id) c += P.slots[s].n;
    return c;
  }
  // slots to consume for a recipe (smallest stacks first) or null
  function craftPlan(P, mythId) {
    var rec = D.RECIPES[mythId], plan = [];
    for (var i = 0; i < rec.length; i++) {
      var best = -1;
      for (var s = 0; s < NS; s++) {
        var sl = P.slots[s];
        if (sl.u === rec[i] && (best < 0 || sl.n < P.slots[best].n)) best = s;
      }
      if (best < 0) return null;
      plan.push(best);
    }
    return plan;
  }

  // ── Commands ────────────────────────────────────────────────
  function fail(g, p, msg) {
    try { if (g && Array.isArray(g.events)) push(g, { t: 'err', p: p, msg: msg }); } catch (e) { /* ignore */ }
    return { ok: false, err: msg };
  }
  var OK = function () { return { ok: true }; };
  function validSlot(s) { return isInt(s) && s >= 0 && s < NS; }

  function placeSummon(g, P, s, u, dbl) {
    addUnit(P, s, u);
    P.stats.summons++;
    push(g, { t: 'summon', p: P.idx, s: s, u: u, r: UNITS[u].r, dbl: !!dbl });
    return s;
  }

  var CMD = {
    // Rolls first, then places onto a same-id partial stack or an empty slot. A roll with nowhere to go is
    // refunded (no charge, count unchanged) and kept in P.pend: the next summon re-uses it, so a full board
    // can't be spammed for free rerolls until something that stacks comes up.
    summon: function (g, P) {
      if (P.coins < P.summonCost) return fail(g, P.idx, '코인이 부족해요!');
      var u = P.pend && UNITS[P.pend] ? P.pend : null;
      if (!u) {
        if (!summonable(P)) return fail(g, P.idx, '자리가 없어요!');
        u = rollUnit(g, P);
      }
      var s = findPlace(P, u);
      if (s < 0) {
        P.pend = u;
        return fail(g, P.idx, '자리가 없어요! (' + UNITS[u].name + ' 놓을 곳이 없어요)');
      }
      P.pend = null;
      P.coins -= P.summonCost;
      P.summons++;
      P.summonCost = BAL.SUMMON_BASE + P.summons * BAL.SUMMON_STEP;
      placeSummon(g, P, s, u, false);
      if (rand(g) < BAL.LUCKY_DOUBLE) {            // 럭키 더블: the bonus unit appears only if it fits
        var u2 = rollUnit(g, P), s2 = findPlace(P, u2);
        if (s2 >= 0) placeSummon(g, P, s2, u2, true);
      }
      return OK();
    },

    merge: function (g, P, c) {
      if (!validSlot(c.s)) return fail(g, P.idx, '잘못된 칸이에요.');
      var sl = P.slots[c.s];
      if (!sl.u) return fail(g, P.idx, '빈 칸이에요!');
      var def = UNITS[sl.u];
      if (def.r >= 3) return fail(g, P.idx, '전설·신화는 합성할 수 없어요!');
      if (sl.n < 3) return fail(g, P.idx, '같은 유닛 3개가 모여야 합성할 수 있어요!');
      sl.u = null; sl.n = 0;
      sl.cd[0] = sl.cd[1] = sl.cd[2] = 0; sl.ac[0] = sl.ac[1] = sl.ac[2] = 0;
      var nu = U.pick(g, D.BY_RARITY[def.r + 1]);
      var dest = placeNew(g, P, nu);
      P.stats.merges++;
      push(g, { t: 'merge', p: P.idx, s: dest, from: c.s, u: nu, r: def.r + 1 });
      return OK();
    },

    myth: function (g, P, c) {
      if (!has(D.RECIPES, c.id)) return fail(g, P.idx, '그런 신화는 없어요.');
      var plan = craftPlan(P, c.id);
      if (!plan) return fail(g, P.idx, '신화 재료가 부족해요!');
      // space check before mutating
      var ok = false, s;
      for (s = 0; s < NS && !ok; s++) {
        var sl = P.slots[s];
        if (!sl.u || (sl.u === c.id && sl.n < 3)) ok = true;
      }
      for (var i = 0; i < plan.length && !ok; i++) if (P.slots[plan[i]].n === 1) ok = true;
      if (!ok) return fail(g, P.idx, '자리가 없어요!');
      for (i = 0; i < plan.length; i++) removeOne(P, plan[i]);
      var dest = placeNew(g, P, c.id);
      P.stats.myths++;
      push(g, { t: 'myth', p: P.idx, s: dest, u: c.id });
      return OK();
    },

    sell: function (g, P, c) {
      if (!validSlot(c.s)) return fail(g, P.idx, '잘못된 칸이에요.');
      var sl = P.slots[c.s];
      if (!sl.u) return fail(g, P.idx, '빈 칸이에요!');
      var u = sl.u, v = BAL.SELL[UNITS[u].r];
      removeOne(P, c.s);
      P.coins += v.coins; P.stones += v.stones;
      push(g, { t: 'sell', p: P.idx, s: c.s, u: u, coins: v.coins, stones: v.stones });
      return OK();
    },

    move: function (g, P, c) {
      if (!validSlot(c.from) || !validSlot(c.to)) return fail(g, P.idx, '잘못된 칸이에요.');
      if (c.from === c.to) return fail(g, P.idx, '같은 칸이에요.');
      var a = P.slots[c.from], b = P.slots[c.to];
      if (!a.u) return fail(g, P.idx, '빈 칸이에요!');
      if (a.u === b.u && b.n < 3) {
        // same unit: pour copies into the target stack (lets you rebuild a 3-stack for 합성)
        while (a.n > 0 && b.n < 3) {
          var k = a.n - 1;
          b.cd[b.n] = a.cd[k]; b.ac[b.n] = a.ac[k]; b.sk[b.n] = a.sk[k];
          b.n++;
          removeOne(P, c.from);
        }
      } else {
        P.slots[c.from] = b; P.slots[c.to] = a;
      }
      push(g, { t: 'move', p: P.idx, from: c.from, to: c.to });
      return OK();
    },

    gamble: function (g, P, c) {
      if (!has(BAL.GAMBLE, c.tier)) return fail(g, P.idx, '잘못된 도박이에요.');
      var G = BAL.GAMBLE[c.tier];
      if (P.stones < G.cost) return fail(g, P.idx, '행운석이 부족해요!');
      // a win always lands: it picks among the units of that rarity that fit (empty slot or partial stack)
      var cands = [], ids = D.BY_RARITY[G.r], i, s;
      for (i = 0; i < ids.length; i++) if (findPlace(P, ids[i]) >= 0) cands.push(ids[i]);
      if (!cands.length) return fail(g, P.idx, '자리가 없어요! (' + D.RARITY[G.r].name + ' 유닛 놓을 곳이 없어요)');
      P.stones -= G.cost;
      P.stats.gambles++;
      var chance = gambleChance(G, P.pity[c.tier]);
      if (rand(g) < chance) {
        P.pity[c.tier] = 0;
        var u = U.pick(g, cands);
        s = placeNew(g, P, u);
        P.stats.gambleWins++;
        push(g, { t: 'gamble', p: P.idx, tier: c.tier, ok: true, u: u, s: s });
      } else {
        P.pity[c.tier]++;
        push(g, { t: 'gamble', p: P.idx, tier: c.tier, ok: false, u: null, s: -1 });
      }
      return OK();
    },

    upgrade: function (g, P, c) {
      if (!has(BAL.UPGRADES, c.k)) return fail(g, P.idx, '잘못된 강화예요.');
      var info = upgradeInfoP(P, c.k);
      if (info.lvl >= info.max) return fail(g, P.idx, '이미 최대 레벨이에요!');
      if (info.currency === 'coins') {
        if (P.coins < info.cost) return fail(g, P.idx, '코인이 부족해요!');
        P.coins -= info.cost;
      } else {
        if (P.stones < info.cost) return fail(g, P.idx, '행운석이 부족해요!');
        P.stones -= info.cost;
      }
      P.up[c.k]++;
      push(g, { t: 'upgrade', p: P.idx, k: c.k, lvl: P.up[c.k] });
      return OK();
    },

    hunt: function (g, P, c) {
      if (!isInt(c.tier) || c.tier < 0 || c.tier >= HUNTS.length) return fail(g, P.idx, '잘못된 사냥이에요.');
      if (g.phase !== 'playing') return fail(g, P.idx, '웨이브가 시작되면 사냥할 수 있어요!');
      if (P.hunt.active) return fail(g, P.idx, '이미 사냥 중이에요!');
      var cd = P.hunt.cd[c.tier];
      if (cd > 0) return fail(g, P.idx, '사냥 준비 중이에요! (' + Math.ceil(cd) + '초)');
      var H = HUNTS[c.tier], w = Math.max(1, g.wave.n);
      var m = addMon(g, P, newMon(g, H.id, w, waveHP(g, w) * MONS[H.id].hpMul, 0));
      P.hunt.active = { id: m.id, tier: c.tier, t: BAL.HUNT_TIME };
      P.hunt.cd[c.tier] = H.cd;
      push(g, { t: 'hunt', p: P.idx, tier: c.tier, st: 'spawn', m: m.id });
      return OK();
    },

    box: function (g, P) {
      var B = P.box;
      if (!B) return fail(g, P.idx, '열 수 있는 상자가 없어요!');
      P.box = null;
      var R = U.weightedPick(g, BAL.BOX_REWARDS, function (r) { return r.w; });
      var bu = null, bs = -1;
      if (R.k === 'summon') {
        // free summon: rolled now; lands on a partial stack or an empty slot — if it fits nowhere, coins instead
        bu = summonable(P) ? rollUnit(g, P) : null;
        bs = bu ? findPlace(P, bu) : -1;
        if (bs < 0) R = U.weightedPick(g, BAL.BOX_REWARDS, function (r) { return r.k === 'coins' ? 1 : 0; });
      }
      var w = Math.max(1, g.wave.n), reward = { k: R.k, v: 0 }, i;
      if (R.k === 'coins') {
        reward.v = Math.round(U.int(g, R.min, R.max) * (1 + BAL.BOX_COIN_WAVE * w));
        P.coins += reward.v;
        push(g, { t: 'coin', p: P.idx, x: B.x, y: B.y, g: reward.v });
      } else if (R.k === 'stones') {
        reward.v = R.v;
        P.stones += R.v;
        push(g, { t: 'stone', p: P.idx, x: B.x, y: B.y, n: R.v });
      } else {
        reward.v = R.v;
      }
      push(g, { t: 'box', p: P.idx, st: 'open', x: B.x, y: B.y, reward: reward });
      if (reward.k === 'summon') placeSummon(g, P, bs, bu, false);
      else if (reward.k === 'trap') {
        var tpl = D.WAVE_BY_ID[g.wave.tpl] || D.WAVE_BY_ID.mixed;
        var hm = g.wave.boss ? 1 : g.wave.hpMul;
        for (i = 0; i < reward.v; i++) {
          var type = pickFromPool(g, tpl, w);
          addMon(g, P, newMon(g, type, w, waveHP(g, w) * MONS[type].hpMul * hm, 12 * i));
        }
      }
      return OK();
    },

    gift: function (g, P, c) {
      if (g.players.length < 2) return fail(g, P.idx, '협동 모드에서만 선물할 수 있어요!');
      if (!validSlot(c.s)) return fail(g, P.idx, '잘못된 칸이에요.');
      var sl = P.slots[c.s];
      if (!sl.u) return fail(g, P.idx, '빈 칸이에요!');
      var Q = g.players[1 - P.idx], u = sl.u;
      var ds = findPlace(Q, u);
      if (ds < 0) return fail(g, P.idx, '친구 자리가 꽉 찼어요!');
      removeOne(P, c.s);
      addUnit(Q, ds, u);
      push(g, { t: 'gift', p: P.idx, to: Q.idx, u: u, s: c.s, ds: ds });
      return OK();
    },

    emote: function (g, P, c) {
      if (g.players.length < 2) return fail(g, P.idx, '협동 모드에서만 쓸 수 있어요!');
      if (!isInt(c.e) || c.e < 0 || c.e >= D.EMOTES.length) return fail(g, P.idx, '잘못된 이모트예요.');
      if (P.emoteCd > 0) return fail(g, P.idx, '잠깐! 조금 있다가 보내요.');
      P.emote = { e: c.e, t: BAL.EMOTE_TIME };
      P.emoteCd = BAL.EMOTE_CD;
      push(g, { t: 'emote', p: P.idx, e: c.e });
      return OK();
    },

    speed: function (g, P, c) {
      if (BAL.SPEEDS.indexOf(c.v) < 0) return fail(g, P.idx, '배속은 1, 2, 3 중에서 골라요.');
      g.speed = c.v;
      push(g, { t: 'speed', v: c.v });
      return OK();
    },

    pause: function (g, P, c) {
      if (g.mode === 'p2p' && !g.offline) return fail(g, P.idx, '온라인 협동 중에는 일시정지할 수 없어요.');
      var v = c.v === true || c.v === 1 ? true : (c.v === false || c.v === 0 ? false : null);
      if (v === null) return fail(g, P.idx, '잘못된 요청이에요.');
      g.paused = v;
      push(g, { t: 'pause', v: v });
      return OK();
    }
  };

  function command(g, p, cmd) {
    if (!g || typeof g !== 'object' || !Array.isArray(g.players)) return { ok: false, err: '게임이 없어요.' };
    if (!Array.isArray(g.events)) g.events = [];
    if (!isInt(p) || p < 0 || p >= g.players.length) return fail(g, -1, '잘못된 플레이어예요.');
    if (!cmd || typeof cmd !== 'object' || Array.isArray(cmd)) return fail(g, p, '알 수 없는 명령이에요.');
    var c = cmd.c;
    if (!has(CMD, c)) return fail(g, p, '알 수 없는 명령이에요.');
    if (g.phase === 'won' || g.phase === 'lost') return fail(g, p, '게임이 이미 끝났어요.');
    if (g.paused && c !== 'pause' && c !== 'speed') return fail(g, p, '일시정지 중이에요.');
    try {
      return CMD[c](g, g.players[p], cmd);
    } catch (e) {
      if (UB.reportError) UB.reportError(e, 'sim.command:' + c);
      return fail(g, p, '앗, 처리하지 못했어요.');
    }
  }

  // ── Queries (work on a game AND on a view) ──────────────────
  function playerOf(g, p) { return g && g.players && isInt(p) ? g.players[p] || null : null; }

  function canCraft(g, p, id) {
    var P = playerOf(g, p);
    if (!P || !has(D.RECIPES, id)) return false;
    var rec = D.RECIPES[id];
    for (var i = 0; i < rec.length; i++) if (!owned(P, rec[i])) return false;
    return true;
  }
  function craftable(g, p) {
    var out = [];
    for (var i = 0; i < D.MYTH_LIST.length; i++) if (canCraft(g, p, D.MYTH_LIST[i])) out.push(D.MYTH_LIST[i]);
    return out;
  }
  // [{id, have}] for a recipe (UI myth panel)
  function recipeStatus(g, p, id) {
    var P = playerOf(g, p);
    if (!has(D.RECIPES, id)) return [];
    return D.RECIPES[id].map(function (u) { return { id: u, have: P ? owned(P, u) > 0 : false }; });
  }

  function avgHitMul(def) {
    var m = 1;
    if (def.crit) m *= 1 + def.crit * (def.critMul - 1);
    if (def.dice) m *= 3.5;
    if (def.every) m *= ((def.every - 1) + def.everyMul) / def.every;
    return m;
  }
  function unitStats(g, p, unitId, slot) {
    var def = UNITS[unitId];
    if (!def) return null;
    var P = playerOf(g, p);
    var up = P ? upMul(P, def.r) : 1;
    var palA = P ? hasUnitProp(P, 'auraAspd') : 0, palD = P ? hasUnitProp(P, 'auraDmg') : 0;
    var nb = 0;
    if (P && validSlot(slot)) {
      var list = NB[slot];
      for (var i = 0; i < list.length; i++) {
        var u = P.slots[list[i]].u;
        if (u && UNITS[u].auraNb && UNITS[u].auraNb > nb) nb = UNITS[u].auraNb;
      }
    }
    var dmgMul = up * (1 + palD), aspdMul = (1 + nb) * (1 + palA);
    var atk = def.atk * dmgMul, aspd = def.aspd * aspdMul;
    var targets = def.multi || 1;
    if (def.chain) {
      targets = 0;
      for (var j = 0, f = 1; j < def.chain; j++, f *= def.chainFall) targets += f;
    }
    var dps = atk * aspd * avgHitMul(def) * targets;
    var buffs = [];
    if (up > 1) buffs.push('강화 +' + Math.round((up - 1) * 100) + '%');
    if (palD) buffs.push('성기사 +' + Math.round(palD * 100) + '%');
    if (nb) buffs.push('행운의 여신 공속 +' + Math.round(nb * 100) + '%');
    return {
      id: def.id, name: def.name, r: def.r, line: def.line, role: def.role, desc: def.desc, dmg: def.dmg,
      atk: Math.round(atk), baseAtk: def.atk, aspd: Math.round(aspd * 100) / 100, baseAspd: def.aspd,
      range: def.range, dps: Math.round(dps), dmgMul: dmgMul, aspdMul: aspdMul,
      crit: def.crit || 0, critMul: def.critMul || 1, splash: def.splash || 0,
      targets: def.multi || (def.chain || 1), buffs: buffs, usedIn: D.USED_IN[def.id] || [],
      sell: sellValue(def.id)
    };
  }
  function summonOdds(g, p) {
    var P = playerOf(g, p);
    return BAL.SUMMON_ODDS[P ? luckLevel(P) : 0].slice();
  }
  // per tier: {cost, chance, base, pity, r, name, ceil (천장: fails before a sure win), left (fails still needed
  // before the guarantee — 0 means the next try is a sure win), sure, room (a win would have somewhere to land)}
  function gambleOdds(g, p) {
    var P = playerOf(g, p), out = {};
    BAL.GAMBLE_TIERS.forEach(function (k) {
      var G = BAL.GAMBLE[k], pity = P ? P.pity[k] || 0 : 0, ceil = G.ceil || 0;
      out[k] = { cost: G.cost, chance: gambleChance(G, pity), base: G.chance, pity: pity,
                 r: G.r, name: G.name, ceil: ceil, left: ceil ? Math.max(0, ceil - pity) : -1,
                 sure: !!ceil && pity >= ceil, room: P ? rarityRoom(P, G.r) : false };
    });
    return out;
  }
  function pct(v) { return Math.round(v * 1000) / 10; }
  function upgradeInfoP(P, track) {
    var U2 = BAL.UPGRADES[track], lvl = (P && P.up[track]) || 0;
    if (track === 'luck') {
      var bonus = P && hasUnitProp(P, 'luckBonus') ? 1 : 0;
      var cur = BAL.SUMMON_ODDS[Math.min(BAL.SUMMON_ODDS.length - 1, lvl + bonus)];
      var nxt = BAL.SUMMON_ODDS[Math.min(BAL.SUMMON_ODDS.length - 1, lvl + 1 + bonus)];
      var hi = function (o) { return pct(o[2] + o[3] + o[4]); };
      return { k: track, name: U2.name, lvl: lvl, max: U2.max, cost: lvl < U2.max ? U2.costs[lvl] : 0,
               currency: 'stones', effect: '영웅↑ ' + hi(cur) + '%',
               next: lvl < U2.max ? '영웅↑ ' + hi(nxt) + '%' : null };
    }
    return { k: track, name: U2.name, lvl: lvl, max: U2.max, cost: lvl < U2.max ? U2.cost + U2.costStep * lvl : 0,
             currency: 'coins', effect: '+' + Math.round(U2.per * lvl * 100) + '%',
             next: lvl < U2.max ? '+' + Math.round(U2.per * (lvl + 1) * 100) + '%' : null };
  }
  function upgradeInfo(g, p, track) {
    if (!has(BAL.UPGRADES, track)) return null;
    return upgradeInfoP(playerOf(g, p), track);
  }
  function sellValue(unitId) {
    var def = UNITS[unitId];
    if (!def) return { coins: 0, stones: 0 };
    var v = BAL.SELL[def.r];
    return { coins: v.coins, stones: v.stones };
  }
  function monsterCount(g, p) {
    var P = playerOf(g, p);
    if (!P) return 0;
    var c = 0;
    for (var i = 0; i < P.mons.length; i++) if (!P.mons[i].dead) c++;
    return c;
  }
  // enough coins AND the next summon would land somewhere (empty slot or a partial stack it can roll onto;
  // a pending roll must fit). Does not look at phase/pause — the UI checks those itself.
  function canSummon(g, p) {
    var P = playerOf(g, p);
    return !!P && P.coins >= P.summonCost && summonRoomP(P).chance > 0;
  }
  function summonRoom(g, p) {
    var P = playerOf(g, p);
    return P ? summonRoomP(P) : { empty: 0, stacks: 0, chance: 0, pending: null };
  }
  function huntInfo(g, p) {
    var P = playerOf(g, p);
    return HUNTS.map(function (H, i) {
      var w = Math.max(1, g && g.wave ? g.wave.n : 1);
      return { tier: i, id: H.id, name: H.name, cd: P ? P.hunt.cd[i] : 0, maxCd: H.cd, stones: H.stones,
               coins: huntCoins(i, w),
               hp: Math.round(g && g.diff ? waveHP(g, w) * MONS[H.id].hpMul : 0),
               ready: !!P && !P.hunt.active && P.hunt.cd[i] <= 0 };
    });
  }

  // ── Snapshot (host → guest) ─────────────────────────────────
  var PHASES = ['ready', 'playing', 'won', 'lost'];
  var REASONS = ['overflow', 'boss', 'final', 'quit'];
  var TPL_IDS = D.WAVES.map(function (w) { return w.id; });

  function ticks(v) { return Math.max(0, Math.round((v || 0) * TPS)); }
  // cooldowns round up, so a cooldown that is still running never reads as ready on the guest
  function cdTicks(v) { return Math.max(0, Math.ceil((v || 0) * TPS - 1e-6)); }

  function snapshot(g) {
    var W = g.wave, H = [], hk = {};
    var s = {
      v: 1, k: g.tick, sd: g.seed, md: g.mode, df: g.diff, sp: g.speed, pa: g.paused ? 1 : 0,
      ph: PHASES.indexOf(g.phase), rd: ticks(g.readyT),
      r: g.result ? [g.result.win ? 1 : 0, REASONS.indexOf(g.result.reason), g.result.wave, g.result.time] : 0,
      w: [W.n, ticks(W.t), W.dur, W.boss ? 1 : 0, W.spawnLeft, W.final, W.tpl === 'boss' ? -1 : TPL_IDS.indexOf(W.tpl),
          W.bossDown ? 1 : 0, W.focus ? 1 : 0],
      nb: g.nextBoxIn, ni: g.nextId,
      H: H, P: []
    };
    for (var i = 0; i < g.players.length; i++) {
      var P = g.players[i], b = [], m = [], sh = [], j, du = [];
      for (j = 0; j < NS; j++) {
        var sl = P.slots[j];
        b.push(sl.u ? D.UNIT_INDEX[sl.u] + 1 : 0, sl.n);
      }
      var lastId = 0;
      for (j = 0; j < P.mons.length; j++) {
        var mo = P.mons[j];
        if (mo.dead) continue;
        var key = hk[mo.mhp];
        if (key === undefined) { key = hk[mo.mhp] = H.length; H.push(mo.mhp); }
        var dd = mo.d % PLEN;
        m.push(mo.id - lastId, D.MON_INDEX[mo.t], Math.round(dd < 0 ? dd + PLEN : dd), Math.ceil(mo.hp), key, mo.fx);
        lastId = mo.id;
        if (mo.sh > 0) sh.push(mo.id, Math.ceil(mo.sh));
      }
      var st = P.stats;
      for (var uid in st.dmgByUnit) {
        if (has(st.dmgByUnit, uid) && has(D.UNIT_INDEX, uid)) du.push(D.UNIT_INDEX[uid], Math.round(st.dmgByUnit[uid]));
      }
      var A = P.hunt.active;
      s.P.push({
        i: P.idx, n: P.name, c: P.coins, s: P.stones, sm: P.summons, sc: P.summonCost,
        pd: P.pend && has(D.UNIT_INDEX, P.pend) ? D.UNIT_INDEX[P.pend] + 1 : 0,
        u: [P.up.basic, P.up.epic, P.up.legend, P.up.luck], pt: [P.pity.epic, P.pity.legend, P.pity.myth],
        b: b, m: m, sh: sh,
        h: [cdTicks(P.hunt.cd[0]), cdTicks(P.hunt.cd[1]), cdTicks(P.hunt.cd[2]),
            A ? A.id : 0, A ? A.tier : -1, A ? ticks(A.t) : 0],
        x: P.box ? [P.box.id, P.box.x, P.box.y, ticks(P.box.t)] : 0,
        e: P.emote ? [P.emote.e, ticks(P.emote.t)] : 0,
        ts: ticks(P.tstop),
        st: [st.kills, Math.round(st.dmg), st.summons, st.merges, st.myths, st.gambles, st.gambleWins],
        du: du
      });
    }
    return s;
  }

  function viewPlayer(idx) {
    var slots = [];
    for (var i = 0; i < NS; i++) slots.push({ u: null, n: 0, cd: [0, 0, 0], ac: [0, 0, 0], sk: [0, 0, 0] });
    return {
      idx: idx, name: '', coins: 0, stones: 0, summons: 0, summonCost: BAL.SUMMON_BASE, pend: null,
      up: { basic: 0, epic: 0, legend: 0, luck: 0 }, pity: { epic: 0, legend: 0, myth: 0 },
      slots: slots, mons: [], hunt: { cd: [0, 0, 0], active: null }, box: null, emote: null, emoteCd: 0,
      tstop: 0, warn: 0,
      stats: { kills: 0, dmg: 0, summons: 0, merges: 0, myths: 0, gambles: 0, gambleWins: 0, dmgByUnit: {} }
    };
  }
  function createView() {
    var v = {
      v: 1, seed: 0, rng: 0, mode: 'p2p', diff: 'normal', tick: 0, time: 0, speed: 1, paused: false, offline: false,
      phase: 'ready', readyT: BAL.READY_TIME, result: null,
      wave: { n: 0, t: 0, dur: 0, boss: false, spawnLeft: 0, spawnT: 0, final: D.DIFFICULTY.normal.final,
              tpl: '', name: '', every: 0, hpMul: 1, warned: false, bossDown: false, bossType: null, focus: false },
      nextBoxIn: BAL.BOX_FIRST, players: [], nextId: 1, cs: 0, quiet: false, events: []
    };
    Object.defineProperty(v, '_byId', { value: [], enumerable: false, writable: true });
    Object.defineProperty(v, 'isView', { value: true, enumerable: false });
    return v;
  }
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

  function applySnapshot(view, s) {
    if (!view || !s || typeof s !== 'object' || !Array.isArray(s.P) || !Array.isArray(s.w)) return false;
    if (!view._byId) Object.defineProperty(view, '_byId', { value: [], enumerable: false, writable: true });
    view.tick = num(s.k, 0);
    view.time = view.tick * TICK;
    view.seed = num(s.sd, 0);
    if (s.md === 'solo' || s.md === 'ai' || s.md === 'p2p') view.mode = s.md;
    if (has(D.DIFFICULTY, s.df)) view.diff = s.df;
    view.speed = BAL.SPEEDS.indexOf(s.sp) >= 0 ? s.sp : 1;
    view.paused = !!s.pa;
    view.phase = PHASES[s.ph] || 'playing';
    view.readyT = num(s.rd, 0) / TPS;
    view.result = Array.isArray(s.r) ? { win: !!s.r[0], reason: REASONS[s.r[1]] || 'quit', wave: num(s.r[2], 0),
                                         time: num(s.r[3], 0) } : null;
    var W = view.wave, w = s.w;
    W.n = num(w[0], 0); W.t = num(w[1], 0) / TPS; W.dur = num(w[2], 20); W.boss = !!w[3];
    W.spawnLeft = num(w[4], 0); W.final = num(w[5], 0);
    W.tpl = w[6] === -1 ? 'boss' : (TPL_IDS[w[6]] || '');
    W.bossDown = !!w[7];
    W.focus = !!w[8];
    W.bossType = W.boss ? bossFor(W.n, view.diff) : null;
    W.name = W.boss ? (W.bossType ? MONS[W.bossType].name : '') : (D.WAVE_BY_ID[W.tpl] ? D.WAVE_BY_ID[W.tpl].name : '');
    view.nextBoxIn = num(s.nb, 0);
    view.nextId = num(s.ni, 1);
    var H = Array.isArray(s.H) ? s.H : [];
    view.players.length = Math.min(2, s.P.length);
    for (var i = 0; i < view.players.length; i++) {
      var sp = s.P[i] || {}, P = view.players[i] || (view.players[i] = viewPlayer(i)), j;
      P.idx = i;
      P.name = typeof sp.n === 'string' ? sp.n : '';
      P.coins = num(sp.c, 0); P.stones = num(sp.s, 0); P.summons = num(sp.sm, 0);
      P.summonCost = num(sp.sc, BAL.SUMMON_BASE);
      var pdDef = isInt(sp.pd) && sp.pd > 0 ? D.UNIT_LIST[sp.pd - 1] : null;
      P.pend = pdDef ? pdDef.id : null;
      var u = Array.isArray(sp.u) ? sp.u : [];
      P.up.basic = num(u[0], 0); P.up.epic = num(u[1], 0); P.up.legend = num(u[2], 0); P.up.luck = num(u[3], 0);
      var pt = Array.isArray(sp.pt) ? sp.pt : [];
      P.pity.epic = num(pt[0], 0); P.pity.legend = num(pt[1], 0); P.pity.myth = num(pt[2], 0);
      var b = Array.isArray(sp.b) ? sp.b : [];
      for (j = 0; j < NS; j++) {
        var ui = num(b[j * 2], 0), def = ui > 0 ? D.UNIT_LIST[ui - 1] : null, sl = P.slots[j];
        sl.u = def ? def.id : null;
        sl.n = def ? Math.max(1, Math.min(3, num(b[j * 2 + 1], 1))) : 0;
      }
      // monsters (object identity kept by id; px,py = previous x,y)
      var map = view._byId[i] || (view._byId[i] = new Map());
      var next = new Map(), list = [], m = Array.isArray(sp.m) ? sp.m : [], id = 0;
      var shMap = null;
      if (Array.isArray(sp.sh) && sp.sh.length) {
        shMap = {};
        for (j = 0; j + 1 < sp.sh.length; j += 2) shMap[sp.sh[j]] = sp.sh[j + 1];
      }
      for (j = 0; j + 5 < m.length; j += 6) {
        id += num(m[j], 0);
        var mdef = MON_LIST_SAFE(m[j + 1]);
        if (!mdef) continue;
        var o = map.get(id), fresh = !o;
        if (fresh) {
          o = { id: id, t: mdef.id, hp: 0, mhp: 1, armor: mdef.armor, speed: mdef.speed, d: 0, x: 0, y: 0, px: 0, py: 0,
                boss: mdef.boss, hunt: mdef.hunt, fx: 0, size: mdef.size, sh: 0, dead: false, dir: 'r' };
        } else { o.px = o.x; o.py = o.y; }
        o.t = mdef.id; o.boss = mdef.boss; o.hunt = mdef.hunt; o.size = mdef.size; o.armor = mdef.armor;
        o.speed = mdef.speed;
        o.d = num(m[j + 2], 0);
        o.dir = pathSet(o, o.d);
        if (fresh) { o.px = o.x; o.py = o.y; }
        o.hp = num(m[j + 3], 0);
        o.mhp = num(H[m[j + 4]], Math.max(1, o.hp));
        o.fx = num(m[j + 5], 0);
        o.sh = shMap && shMap[id] ? shMap[id] : 0;
        next.set(id, o);
        list.push(o);
      }
      view._byId[i] = next;
      P.mons = list;
      var h = Array.isArray(sp.h) ? sp.h : [];
      P.hunt.cd[0] = num(h[0], 0) / TPS; P.hunt.cd[1] = num(h[1], 0) / TPS; P.hunt.cd[2] = num(h[2], 0) / TPS;
      P.hunt.active = h[3] ? { id: h[3], tier: num(h[4], 0), t: num(h[5], 0) / TPS } : null;
      P.box = Array.isArray(sp.x) ? { id: sp.x[0], x: num(sp.x[1], 0), y: num(sp.x[2], 0), t: num(sp.x[3], 0) / TPS } : null;
      P.emote = Array.isArray(sp.e) ? { e: num(sp.e[0], 0), t: num(sp.e[1], 0) / TPS } : null;
      P.tstop = num(sp.ts, 0) / TPS;
      var st = Array.isArray(sp.st) ? sp.st : [], S = P.stats;
      S.kills = num(st[0], 0); S.dmg = num(st[1], 0); S.summons = num(st[2], 0); S.merges = num(st[3], 0);
      S.myths = num(st[4], 0); S.gambles = num(st[5], 0); S.gambleWins = num(st[6], 0);
      var du = Array.isArray(sp.du) ? sp.du : [], dbu = {};
      for (j = 0; j + 1 < du.length; j += 2) {
        var ud = D.UNIT_LIST[du[j]];
        if (ud) dbu[ud.id] = num(du[j + 1], 0);
      }
      S.dmgByUnit = dbu;
    }
    return true;
  }
  function MON_LIST_SAFE(i) { return isInt(i) ? D.MON_LIST[i] || null : null; }

  // ── Debug helpers (for main's ?debug=1) ─────────────────────
  var debug = {
    give: function (g, p, id) {
      var P = playerOf(g, p);
      if (!P || !UNITS[id]) return -1;
      var s = placeNew(g, P, id);
      if (s >= 0) push(g, { t: 'summon', p: P.idx, s: s, u: id, r: UNITS[id].r, dbl: false });
      return s;
    },
    coins: function (g, p, n) { var P = playerOf(g, p); if (P && isFinite(n)) P.coins = Math.max(0, P.coins + Math.round(n)); },
    stones: function (g, p, n) { var P = playerOf(g, p); if (P && isFinite(n)) P.stones = Math.max(0, P.stones + Math.round(n)); },
    wave: function (g, n) {
      if (!isInt(n) || n < 1) return;
      if (g.phase === 'ready') g.phase = 'playing';
      startWave(g, n);
    },
    spawn: function (g, p, type, n) {
      var P = playerOf(g, p);
      if (!P || !MONS[type]) return;
      for (var i = 0; i < (n || 1); i++) {
        addMon(g, P, newMon(g, type, Math.max(1, g.wave.n), waveHP(g, Math.max(1, g.wave.n)) * MONS[type].hpMul, 10 * i));
      }
    },
    win: function (g) { end(g, true, 'final'); },
    lose: function (g) { end(g, false, 'overflow'); }
  };

  function quit(g) { if (g) end(g, false, 'quit'); }

  // ── Event compaction (optional, for the network layer) ──────
  // Returns a NEW array in which every 'hit' on the same (field, monster) is folded into the first such hit:
  // d summed, cr = any crit, n = number of hits merged (only on merged ones). Every other event (atk, chain, aoe,
  // kill, …) is kept unchanged and in order, so the renderer still pairs impacts with their projectile.
  // Never mutates the input events (the host's own renderer/audio receive the originals).
  function compactEvents(events) {
    if (!Array.isArray(events)) return [];
    var out = [], at = new Map(), own = [];
    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      if (!e || e.t !== 'hit' || !isInt(e.m) || !isInt(e.p) || e.p < 0 || e.p > 7) { out.push(e); continue; }
      var key = e.m * 8 + e.p, j = at.get(key);
      if (j === undefined) { at.set(key, out.length); out.push(e); continue; }
      var h = out[j];
      if (!own[j]) {
        h = out[j] = { t: 'hit', p: h.p, m: h.m, x: h.x, y: h.y, d: h.d, cr: !!h.cr, u: h.u, n: 1 };
        own[j] = true;
      }
      h.d += typeof e.d === 'number' && isFinite(e.d) ? e.d : 0;
      if (e.cr) h.cr = true;
      h.n++;
    }
    return out;
  }

  UB.Sim = {
    TICK: TICK, TPS: TPS,
    create: create, step: step, command: command, quit: quit,
    canCraft: canCraft, craftable: craftable, recipeStatus: recipeStatus,
    unitStats: unitStats, summonOdds: summonOdds, gambleOdds: gambleOdds, upgradeInfo: upgradeInfo,
    sellValue: sellValue, monsterCount: monsterCount, canSummon: canSummon, summonRoom: summonRoom, huntInfo: huntInfo,
    emptyCount: emptyCount, findPlace: findPlace, owned: owned, luckLevel: luckLevel,
    snapshot: snapshot, createView: createView, applySnapshot: applySnapshot, compactEvents: compactEvents,
    pathPos: pathPos, slotCenter: slotCenter, unitPos: unitPos, neighbours: function (s) { return (NB[s] || []).slice(); },
    waveHP: waveHP, bossFor: bossFor, killCoin: killCoin, waveBonus: waveBonus,
    debug: debug
  };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));
