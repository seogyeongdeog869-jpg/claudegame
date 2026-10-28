/* 운빨존망겜 — core/bot.js
 * UB.Bot.think(game, p, mem?) → [cmd, ...]  — a sensible greedy player (AI partner, disconnect fallback,
 * headless balance runs). Deterministic: its own randomness lives in mem.rng (never touches game.rng).
 * mem.skill ∈ [0,1] (default 0.75 = the balance reference): lower = slower reactions, under-values summons,
 * random upgrades/gambles, reckless hunts, no positioning / boss preparation / ingredient keeping.
 * mem.opts (optional) = ablation switches used by tools/headless.js --botopt (see docs/modules/core.md). */
(function (UB) {
  'use strict';

  var D = UB.Data, U = UB.Util, BAL = D.BAL, GEOM = D.GEOM, UNITS = D.UNITS;
  var NS = GEOM.SLOTS;

  function S() { return UB.Sim; }

  // ── Static analysis ─────────────────────────────────────────
  // POWER: effective dps of one copy vs a typical crowd (no upgrades); ST: single-target dps (boss value).
  // Fitted against tests/core-calib.js measurements (splash clusters with slows, black holes bunch crowds…).
  var POWER = {}, ST = {};
  function rate(def) {
    var base = def.atk * def.aspd, m = 1, s = 1, j, f, c;
    if (def.crit) { m *= 1 + def.crit * (def.critMul - 1); s *= 1 + def.crit * (def.critMul - 1); }
    if (def.dice) { m *= 3.5 * 1.3; s *= 3.5; }
    if (def.splash) {
      m *= 1 + Math.pow(def.splash / 28, 1.15);
      if (def.slow) m *= 1 + def.slow * 6;
    }
    if (def.every) {
      var big = def.everyMul * (1 + Math.pow(def.everyR / 28, 1.15));
      var norm = def.splash ? 1 + Math.pow(def.splash / 28, 1.15) : 1;
      m *= ((def.every - 1) * norm + big) / (def.every * norm);
      s *= ((def.every - 1) + def.everyMul) / def.every;
      if (def.everyKind === 'freeze') m *= 1.6;
    }
    if (def.multi) m *= def.multi;
    if (def.chain) {
      for (j = 0, f = 1, c = 0; j < def.chain; j++, f *= def.chainFall) c += f;
      m *= c;
    }
    if (def.slow && !def.splash) m *= 1 + def.slow * 0.6;
    if (def.stun) m *= 1 + def.stun * def.stunT;
    if (def.burn) { m *= 1 + def.burn * def.burnT * 0.5; s *= 1 + def.burn * def.burnT * 0.5; }
    if (def.poison) { m *= 1 + def.poison * def.poisonT * 0.5; s *= 1 + def.poison * def.poisonT * 0.5; }
    if (def.shred) { m *= 1 + def.shred / 100; s *= 1 + def.shred / 60; }
    if (def.execute) s *= 1.15;
    if (def.coinHit || def.coinKill) m *= 1.1;
    if (def.bhCd) m *= 1 + def.bhMul * 18 / def.bhCd / def.aspd;
    if (def.tstopCd) m *= 1 + 4 * def.tstopT / def.tstopCd;
    if (def.dmg === 'true') s *= 1.25;
    POWER[def.id] = base * m;
    ST[def.id] = base * s * (def.target === 'hp' ? 1.2 : 1);
  }
  function recalc() { D.UNIT_LIST.forEach(rate); }
  recalc();

  // fraction of the path loop within range of each slot, per unit id
  var COV = {};
  (function () {
    // path sample points (computed from GEOM so it does not depend on Sim at load time)
    var pts = [], step = 10, d;
    var P = GEOM.PATH, segs = [], tot = 0, i;
    for (i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1];
      var len = Math.sqrt(dx * dx + dy * dy);
      segs.push({ a: a, dx: dx / len, dy: dy / len, len: len, s: tot });
      tot += len;
    }
    for (d = 0; d < tot; d += step) {
      for (i = 0; i < segs.length; i++) {
        var sg = segs[i];
        if (d < sg.s + sg.len || i === segs.length - 1) {
          pts.push([sg.a[0] + sg.dx * (d - sg.s), sg.a[1] + sg.dy * (d - sg.s)]);
          break;
        }
      }
    }
    D.UNIT_LIST.forEach(function (def) {
      var arr = [], r2 = (def.range + 8) * (def.range + 8);
      for (var s = 0; s < NS; s++) {
        var row = Math.floor(s / GEOM.COLS), col = s % GEOM.COLS;
        var cx = GEOM.GX + GEOM.CELL * (col + 0.5), cy = GEOM.GY + GEOM.CELL * (row + 0.5), c = 0;
        for (var k = 0; k < pts.length; k++) {
          var ddx = pts[k][0] - cx, ddy = pts[k][1] - cy;
          if (ddx * ddx + ddy * ddy <= r2) c++;
        }
        arr.push(c / pts.length);
      }
      COV[def.id] = arr;
    });
  })();
  function covF(c) { return 1 - Math.exp(-5 * c); }

  var NBS = [];
  for (var s0 = 0; s0 < NS; s0++) {
    var r0 = Math.floor(s0 / GEOM.COLS), c0 = s0 % GEOM.COLS, list = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if ((dr || dc) && r0 + dr >= 0 && r0 + dr < GEOM.ROWS && c0 + dc >= 0 && c0 + dc < GEOM.COLS) {
        list.push((r0 + dr) * GEOM.COLS + c0 + dc);
      }
    }
    NBS.push(list);
  }

  // myth preference (higher first) when several are craftable
  var MYTH_PRI = { zeus: 9, assassin: 8, dragon: 8, voidmage: 8, plague: 7, paladin: 7, chrono: 7, casinoking: 6 };

  // ── Helpers ─────────────────────────────────────────────────
  function owned(P, id) {
    var c = 0;
    for (var s = 0; s < NS; s++) if (P.slots[s].u === id) c += P.slots[s].n;
    return c;
  }
  function empties(P) {
    var c = 0;
    for (var s = 0; s < NS; s++) if (!P.slots[s].u) c++;
    return c;
  }
  function upMul(P, r) {
    var k = BAL.TRACK_OF_RARITY[r];
    return 1 + BAL.UPGRADES[k].per * (P.up[k] || 0);
  }
  function boardPower(P) {
    var t = 0;
    for (var s = 0; s < NS; s++) {
      var sl = P.slots[s];
      if (sl.u) t += POWER[sl.u] * sl.n * upMul(P, UNITS[sl.u].r);
    }
    return t;
  }
  // expected single-target dps on a target circling the loop (coverage-weighted)
  function singleTarget(P) {
    var t = 0;
    for (var s = 0; s < NS; s++) {
      var sl = P.slots[s];
      if (sl.u) t += ST[sl.u] * sl.n * upMul(P, UNITS[sl.u].r) * Math.max(0.1, COV[sl.u][s]);
    }
    return t;
  }
  function avgOf(table, r) {
    var ids = D.BY_RARITY[r], t = 0;
    for (var i = 0; i < ids.length; i++) t += table[ids[i]];
    return ids.length ? t / ids.length : 0;
  }

  // Ingredients worth protecting from 합성: unitId → copies to keep. Only recipes one step from completion
  // count, and commons are never protected (they are 80% of summons — merging them is always better).
  // A recipe still waiting on its 전설 does not reserve its 영웅: three of a kind merge into a random 전설, which is
  // how most legends arrive (and every 전설 feeds some recipe).
  function reservations(P, skill) {
    var res = {};
    if (skill < 0.3) return res;
    D.MYTH_LIST.forEach(function (m) {
      var rec = D.RECIPES[m], missing = 0, legMissing = false, i;
      for (i = 0; i < rec.length; i++) {
        if (owned(P, rec[i]) === 0) { missing++; if (UNITS[rec[i]].r === 3) legMissing = true; }
      }
      if (missing > (skill >= 0.7 ? 1 : 0)) return;
      for (i = 0; i < rec.length; i++) {
        var r = UNITS[rec[i]].r;
        if (r >= 1 && !(legMissing && r === 2)) res[rec[i]] = Math.max(res[rec[i]] || 0, 1);
      }
    });
    return res;
  }

  // Valuation of a unit copy in a slot. w = weight of single-target (boss) value, k scales ST to POWER units.
  function slotValue(u, s, nbBonus, w, k) {
    var cov = COV[u][s];
    return ((1 - w) * POWER[u] * covF(cov) + w * k * ST[u] * Math.max(0.1, cov)) * (1 + nbBonus);
  }
  var NBB = new Float64Array(NS);
  function boardScore(slots, w, k) {
    var t = 0, s, sl;
    for (s = 0; s < NS; s++) NBB[s] = 0;
    for (s = 0; s < NS; s++) {
      sl = slots[s];
      if (sl.u && UNITS[sl.u].auraNb) {
        var nb = NBS[s];
        for (var j = 0; j < nb.length; j++) NBB[nb[j]] = Math.max(NBB[nb[j]], UNITS[sl.u].auraNb);
      }
    }
    for (s = 0; s < NS; s++) {
      sl = slots[s];
      if (sl.u) t += slotValue(sl.u, s, NBB[s], w, k) * sl.n;
    }
    return t;
  }

  function bestMove(P, w, k) {
    var slots = P.slots.slice(), base = boardScore(slots, w, k), best = null, bestGain = base * 0.03;
    for (var i = 0; i < NS; i++) {
      if (!slots[i].u) continue;
      for (var j = 0; j < NS; j++) {
        if (i === j || (slots[j].u && j < i) || slots[j].u === slots[i].u) continue;
        var a = slots[i], b = slots[j];
        slots[i] = b; slots[j] = a;
        var gain = boardScore(slots, w, k) - base;
        slots[i] = a; slots[j] = b;
        if (gain > bestGain) { bestGain = gain; best = { c: 'move', from: i, to: j }; }
      }
    }
    return best;
  }

  // two partial stacks of the same unit → pour them together (rebuilds a 3-stack for 합성)
  function consolidate(P) {
    for (var i = 0; i < NS; i++) {
      var a = P.slots[i];
      if (!a.u || a.n >= 3) continue;
      for (var j = i + 1; j < NS; j++) {
        var b = P.slots[j];
        if (b.u === a.u && b.n < 3) return a.n >= b.n ? { c: 'move', from: j, to: i } : { c: 'move', from: i, to: j };
      }
    }
    return null;
  }

  function huntHP(g, tier) {
    var H = D.HUNTS[tier];
    return S().waveHP(g, Math.max(1, g.wave.n)) * D.MONSTERS[H.id].hpMul;
  }

  function unlucky(P) { return P.pity.epic >= 3 || P.pity.legend >= 4 || P.pity.myth >= 5; }
  // a recipe whose only missing ingredient is a 전설 (every recipe needs one) → 전설 도박 is the way to a myth
  function needsLegend(P) {
    for (var mi = 0; mi < D.MYTH_LIST.length; mi++) {
      var rec = D.RECIPES[D.MYTH_LIST[mi]], miss = 0, legMiss = 0;
      for (var i = 0; i < rec.length; i++) {
        if (owned(P, rec[i]) === 0) { miss++; if (UNITS[rec[i]].r === 3) legMiss++; }
      }
      if (miss === 1 && legMiss === 1) return true;
    }
    return false;
  }
  function maybeEmote(g, p, P, mem, out) {
    if (g.players.length < 2 || P.emoteCd > 0 || g.time < (mem.emoteAt || 0)) return;
    var e = -1, cnt = P.mons.length;
    if (P.stats.myths > (mem.lastMyths || 0)) e = 0;                        // ㅋㅋㅋ
    else if (cnt >= 80 && (mem.lastCnt || 0) < 80) e = 1;                   // 살려줘!
    else if (g.wave.boss && g.wave.bossDown && !mem.bossCheered) e = 2;     // 나이스!
    else if (unlucky(P) && !mem.sadDone) e = 3;                              // 운빨ㅠㅠ
    mem.lastMyths = P.stats.myths;
    mem.lastCnt = cnt;
    if (g.wave.boss && g.wave.bossDown) mem.bossCheered = true;
    if (!g.wave.boss) mem.bossCheered = false;
    if (!unlucky(P)) mem.sadDone = false;
    if (e < 0 || U.rand(mem) > 0.7) return;
    if (e === 3) mem.sadDone = true;
    mem.emoteAt = g.time + 12;
    out.push({ c: 'emote', e: e });
  }

  function maybeGift(g, p, P, mem, out, res) {
    if (g.players.length < 2 || g.time < (mem.giftAt || 0)) return false;
    var Q = g.players[1 - p];
    if (!Q) return false;
    for (var mi = 0; mi < D.MYTH_LIST.length; mi++) {
      var rec = D.RECIPES[D.MYTH_LIST[mi]], missing = null, nMiss = 0;
      for (var i = 0; i < rec.length; i++) if (owned(Q, rec[i]) === 0) { missing = rec[i]; nMiss++; }
      if (nMiss !== 1 || S().findPlace(Q, missing) < 0) continue;
      var have = owned(P, missing);
      if (have === 0 || (res[missing] && have <= 1)) continue;
      for (var s = 0; s < NS; s++) {
        if (P.slots[s].u === missing) {
          mem.giftAt = g.time + 8;
          out.push({ c: 'gift', s: s });
          return true;
        }
      }
    }
    return false;
  }

  // ── Main ────────────────────────────────────────────────────
  function think(g, p, mem) {
    var out = [];
    try {
      if (!g || !g.players || !g.players[p] || !UB.Sim) return out;
      if (g.phase === 'won' || g.phase === 'lost' || g.paused) return out;
      mem = mem || {};
      if (typeof mem.rng !== 'number') mem.rng = U.seed(((g.seed | 0) ^ Math.imul(0x51ed27, p + 1)) | 0);
      var skill = typeof mem.skill === 'number' ? U.clamp(mem.skill, 0, 1) : 0.75;
      var O = mem.opts && typeof mem.opts === 'object' ? mem.opts : {};   // tuning/ablation switches
      var P = g.players[p], W = g.wave, Sim = UB.Sim, s, i;
      mem.thinks = (mem.thinks || 0) + 1;

      // slower reactions for weaker bots
      if (U.rand(mem) > (typeof O.react === 'number' ? O.react : 0.4 + 0.6 * skill)) return out;

      var bossFight = W.boss && !W.bossDown;
      var bossSoon = !W.boss && W.n > 0 && (W.n + 1) % 10 === 0 && W.t < 8 + 10 * skill;
      var cnt = P.mons.length;
      var danger = cnt >= 60;

      if (P.box) out.push({ c: 'box' });
      maybeEmote(g, p, P, mem, out);

      // 1. myth craft
      var cr = Sim.craftable(g, p);
      if (cr.length) {
        cr.sort(function (a, b) { return (MYTH_PRI[b] || 0) - (MYTH_PRI[a] || 0); });
        out.push({ c: 'myth', id: cr[0] });
        return out;
      }

      var res = O.noReserve ? {} : reservations(P, skill);
      var emp = empties(P);

      // 2. merges (keep ingredients of near-complete recipes unless the board is cramped)
      var merged = false;
      for (s = 0; s < NS; s++) {
        var sl = P.slots[s];
        if (!sl.u || sl.n < 3 || UNITS[sl.u].r > 2) continue;
        var keep = res[sl.u] || 0;
        var mistake = U.rand(mem) < (1 - skill) * 0.3;
        if (keep && owned(P, sl.u) - 3 < keep && emp > 1 && !mistake) continue;
        out.push({ c: 'merge', s: s });
        merged = true;
      }
      if (merged) return out;

      // 3. gift a missing myth ingredient to the partner
      if (skill >= 0.5 && !bossFight && maybeGift(g, p, P, mem, out, res)) return out;

      // valuation blend: how much single-target (boss) damage matters right now
      var bp = boardPower(P), stp = 0;
      for (s = 0; s < NS; s++) if (P.slots[s].u) stp += ST[P.slots[s].u] * P.slots[s].n;
      var k = stp > 0 ? bp / stp : 1;
      var wST = skill < 0.6 ? 0.25 : (bossFight || bossSoon ? 0.75 : (danger ? 0.1 : 0.3));
      if (typeof O.wST === 'number') wST = O.wST;

      // 4. consolidation / positioning
      if (skill >= 0.4 && !O.noMove && g.time >= (mem.moveAt || 0)) {
        var mv = consolidate(P) || (skill >= 0.55 ? bestMove(P, wST, k) : null);
        mem.moveAt = g.time + (mv ? 0.5 : (bossFight || bossSoon ? 1 : 3 + 4 * (1 - skill)));
        if (mv) { out.push(mv); return out; }
      }

      // 5. coins: summon vs upgrades (value per coin)
      // A summon lands on an empty slot or a partial stack of the rolled unit; a roll that fits nowhere is refunded
      // but sticks (P.pend). With a full board the bot takes one try per think (its outcome changes the board).
      var room = Sim.summonRoom(g, p);
      var sumLeft = room.chance <= 0 ? 0 : (room.empty > 0 ? room.empty : 1);
      var coins = P.coins, cost = P.summonCost, summons = P.summons, summoned = false;
      var odds = Sim.summonOdds(g, p);
      var ePow = 0, eST = 0;
      for (i = 0; i < 5; i++) {
        ePow += odds[i] * avgOf(POWER, i) * upMul(P, i);
        eST += odds[i] * avgOf(ST, i) * upMul(P, i);
      }
      var eVal = (1 - wST) * ePow * 0.6 + wST * k * eST * 0.35;  // avg coverage factors
      var trackBase = { basic: 0, epic: 0, legend: 0 };
      for (s = 0; s < NS; s++) {
        var su = P.slots[s].u;
        if (su) trackBase[BAL.TRACK_OF_RARITY[UNITS[su].r]] += slotValue(su, s, 0, wST, k) * P.slots[s].n;
      }
      var lvl = { basic: P.up.basic, epic: P.up.epic, legend: P.up.legend };
      var guard = 0;
      while (guard++ < 10) {
        var bestK = null, bestV = 0, bestCost = 0;
        if (sumLeft > 0) {
          var mergeF = typeof O.mergeF === 'number' ? O.mergeF : 2.5 + 2.5 * skill;
          var roomF = emp > 0 ? Math.min(1, 0.35 + emp / 8) : 0.35 * room.chance;
          bestV = eVal * mergeF * roomF / cost;
          bestK = 'summon'; bestCost = cost;
        }
        for (var tk in trackBase) {
          var U2 = BAL.UPGRADES[tk];
          if (lvl[tk] >= U2.max) continue;
          var uc = U2.cost + U2.costStep * lvl[tk];
          var v = trackBase[tk] * U2.per / uc * (0.7 + 0.3 * skill) * (1 + (U.rand(mem) - 0.5) * (1 - skill));
          if (v > bestV) { bestV = v; bestK = tk; bestCost = uc; }
        }
        if (!bestK || bestCost > coins) break;
        coins -= bestCost;
        if (bestK === 'summon') {
          out.push({ c: 'summon' });
          summoned = true;
          summons++; sumLeft--; if (emp > 0) emp--;
          cost = BAL.SUMMON_BASE + summons * BAL.SUMMON_STEP;
        } else {
          out.push({ c: 'upgrade', k: bestK });
          lvl[bestK]++;
        }
      }

      // 6. stones: luck upgrade, then gambles (all-in when a boss is winning or the field is drowning)
      var stones = P.stones, wave = W.n;
      var luckTarget = 1 + Math.round(2 * skill);
      var li = Sim.upgradeInfo(g, p, 'luck');
      var losingBoss = false;
      if (bossFight) {
        for (i = 0; i < P.mons.length; i++) {
          var bm = P.mons[i];
          if (bm.boss && bm.hp / bm.mhp > (W.t - 4) / W.dur) { losingBoss = true; break; }
        }
      }
      var urgent = losingBoss || cnt >= 75;
      if (typeof O.luck === 'number') luckTarget = O.luck;
      if (!urgent && li && li.lvl < li.max && li.lvl < luckTarget && stones >= li.cost && wave >= 2) {
        out.push({ c: 'upgrade', k: 'luck' });
        stones -= li.cost;
      } else {
        var tier = null, gOdds = Sim.gambleOdds(g, p);
        if (O.gamble === 'myth') tier = stones >= 3 ? 'myth' : null;
        else if (O.gamble === 'legend') tier = stones >= 2 ? 'legend' : null;
        else if (O.gamble === 'epic') tier = stones >= 1 ? 'epic' : null;
        else if (skill < 0.35 || O.gamble === 'greedy') tier = stones >= 3 && U.rand(mem) < 0.5 ? 'myth' : (stones >= 1 ? 'epic' : null);
        // 영웅 도박 is the best value per stone (epics feed 3-merges and every recipe); a stocked-up bot
        // occasionally takes the 신화 dream shot, more readily once pity has built up.
        else if (stones >= 3 && wave >= 25 && (P.pity.myth >= 3 || (stones >= 6 && U.rand(mem) < 0.35))) tier = 'myth';
        // a recipe waits only on its 전설: chase it (and keep going once the 천장 gets close)
        else if (stones >= 2 && skill >= 0.5 && (needsLegend(P) || P.pity.legend >= BAL.GAMBLE.legend.ceil - 3)) tier = 'legend';
        else if (stones >= 1) tier = 'epic';
        if (tier && !gOdds[tier].room) tier = null;     // a win would have nowhere to land
        if (tier) { out.push({ c: 'gamble', tier: tier }); stones -= BAL.GAMBLE[tier].cost; }
      }

      // 7. hunts (only when the field is calm and no boss is near)
      // (weak bots hunt whenever a hunt is off cooldown and often watch it escape)
      if (g.phase === 'playing' && !P.hunt.active && !bossFight && (!bossSoon || skill < 0.4) &&
          cnt < 25 + 25 * skill && W.n >= 2) {
        var st = singleTarget(P), reckless = (skill < 0.4 || O.hunt === 'reckless') && U.rand(mem) < 0.25;
        if (O.hunt === 'never') st = 0, reckless = false;
        for (var tier2 = 2; tier2 >= 0; tier2--) {
          if (P.hunt.cd[tier2] > 0) continue;
          if (reckless || huntHP(g, tier2) <= st * (10 + 10 * skill)) { out.push({ c: 'hunt', tier: tier2 }); break; }
        }
      }

      // 8. full board and no summon this think (its pending roll fits nowhere, no partial stack it could roll
      //    onto, or a long shot not worth it) → sell the weakest loose unit to keep summons flowing
      //    (weak bots only sometimes think of it)
      if ((skill >= 0.4 || U.rand(mem) < 0.15) && !O.noSell && !bossFight && room.empty === 0 && !summoned &&
          P.coins >= P.summonCost + 8) {
        var worst = -1, worstV = Infinity;
        for (s = 0; s < NS; s++) {
          var q = P.slots[s];
          if (!q.u || UNITS[q.u].r > 1 || q.n >= 3) continue;
          if (res[q.u] && owned(P, q.u) <= res[q.u]) continue;
          var val = POWER[q.u] * q.n * (1 + UNITS[q.u].r);
          if (val < worstV) { worstV = val; worst = s; }
        }
        if (worst >= 0) out.push({ c: 'sell', s: worst });
      }
    } catch (e) {
      if (UB.reportError) UB.reportError(e, 'bot.think');
    }
    return out;
  }

  UB.Bot = { think: think, POWER: POWER, ST: ST, COV: COV, boardPower: boardPower, recalc: recalc };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));
