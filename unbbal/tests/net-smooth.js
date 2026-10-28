#!/usr/bin/env node
/* NET — guest smoothness + event alignment benchmark (Playwright, two pages of index.html over the 'local'
 * transport with the link simulator on the guest page: ?lag=L&jitter=J&loss=P).
 *
 * Per scenario (link) × speed (1x, 3x):
 *  · motion: the guest's field (player 1, no units → every monster walks at its catalogue speed) is sampled at every
 *    Render.frame exactly as the renderer draws it (px + (x − px)·alpha). Per frame and monster: ratio = path distance
 *    moved / (dt · speed · game speed), dt = the frame's rAF delta (the presentation timeline). Perfectly smooth motion = 1.0 every frame. Reported: CV (std/mean of the ratio),
 *    stall % (ratio < 0.3), jump % (ratio > 1.7), p99 |ratio − 1|. The host's own rendering of the same field is the
 *    reference.
 *  · events: both pages log, for every 'atk' on the host's field, the position the renderer aims the projectile at
 *    when it receives the event (px + (x − px)·alpha of the target). Error = guest aim − host aim in field units
 *    (and in ticks of slime movement at 1x).
 *  · numbers: guest HUD values (coins / stones / monster count / wave) vs the host's at the guest's snapshot tick.
 *   node unbbal/tests/net-smooth.js [--secs 5] [--json out.json] [--links "0/0/0,80/30/0,200/60/0.01"] [--check]
 *   --check: exit 1 unless the guest is within the smoothness thresholds (used by e2e-all). */
'use strict';
const fs = require('fs');
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('net-smooth');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const SECS = +arg('--secs', 5);
const OUT = arg('--json', null);
const CHECK = argv.includes('--check');
const LINKS = arg('--links', '0/0/0,80/30/0,200/60/0.01').split(',').map((s) => { const [lag, jitter, loss] = s.split('/').map(Number); return { lag, jitter, loss: loss || 0 }; });

/** page-side probe: records rendered positions of field `p` every frame + 'atk' events on field `ap` */
function installProbe(page, p, ap, host) {
  return page.evaluate(([p, ap, host]) => {
    const PATH = [[30, 30], [730, 30], [730, 430], [30, 430]], L = 2200;
    function proj(x, y) {          // nearest point on the rectangular loop → path distance
      let best = 1e9, d = 0, acc = 0;
      for (let i = 0; i < 4; i++) {
        const a = PATH[i], b = PATH[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        let t = ((x - a[0]) * dx + (y - a[1]) * dy) / (len * len); t = Math.max(0, Math.min(1, t));
        const qx = a[0] + dx * t, qy = a[1] + dy * t, e = Math.hypot(x - qx, y - qy);
        if (e < best) { best = e; d = acc + t * len; }
        acc += len;
      }
      return d;
    }
    const R = window.__probe = { frames: [], atk: [], on: false, lastAlpha: 1 };
    const origFrame = UB.Render.frame, origEv = UB.Render.onEvent;
    UB.Render.frame = function (g, alpha, dt) {
      const a = alpha == null ? 1 : Math.max(0, Math.min(1, +alpha));
      R.lastAlpha = a;
      if (R.on && g && g.players && g.players[p]) {
        // frame time = the rAF timeline (what is presented at each vsync), not the moment this JS happens to run
        R.clock = (R.clock || 0) + (+dt || 0) * 1000;
        const ms = g.players[p].mons, row = { t: R.clock, sp: g.speed, k: g.tick, m: {} };
        for (let i = 0; i < ms.length; i++) {
          const m = ms[i];
          row.m[m.id] = [proj(m.px + (m.x - m.px) * a, m.py + (m.y - m.py) * a), UB.Data.MONSTERS[m.t].speed, m.fx || 0];
        }
        R.frames.push(row);
      }
      return origFrame.apply(this, arguments);
    };
    UB.Render.onEvent = function (ev) {
      if (R.on && ev && ev.t === 'atk' && ev.p === ap) {
        const g = UB.App.game(), P = g && g.players[ap], m = P && P.mons.find((o) => o.id === ev.m);
        if (m) {
          const a = R.lastAlpha;                       // where the renderer aims this projectile right now
          R.atk.push({ key: ev.m + ':' + ev.s + ':' + ev.k, x: m.px + (m.x - m.px) * a, y: m.py + (m.y - m.py) * a, k: g.tick });
        }
      }
      return origEv.apply(this, arguments);
    };
  }, [p, ap, !!host]);
}
async function collect(page) {
  return page.evaluate(() => { const R = window.__probe; const out = { frames: R.frames, atk: R.atk }; R.frames = []; R.atk = []; return out; });
}
function motionStats(frames) {
  const r = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i], dt = (b.t - a.t) / 1000;
    if (!(dt > 0) || dt > 0.1 || a.sp !== b.sp) continue;
    for (const id in b.m) {
      const pa = a.m[id], pb = b.m[id];
      if (!pa || pb[2] || pa[2]) continue;                    // new monster or status effect (slow/stun) → skip
      let dd = pb[0] - pa[0];
      if (dd < -1100) dd += 2200; else if (dd > 1100) dd -= 2200;
      r.push(dd / (dt * pb[1] * b.sp));
    }
  }
  if (!r.length) return { n: 0 };
  const mean = r.reduce((s, v) => s + v, 0) / r.length, sd = Math.sqrt(r.reduce((s, v) => s + (v - mean) * (v - mean), 0) / r.length);
  const dev = r.map((v) => Math.abs(v - 1)).sort((x, y) => x - y);
  return {
    n: r.length, mean: +mean.toFixed(3), cv: +(sd / mean).toFixed(3),
    stall: +(100 * r.filter((v) => v < 0.3).length / r.length).toFixed(2), jump: +(100 * r.filter((v) => v > 1.7).length / r.length).toFixed(2),
    p99: +dev[Math.floor(dev.length * 0.99)].toFixed(2), fps: +(frames.length / ((frames[frames.length - 1].t - frames[0].t) / 1000)).toFixed(1)
  };
}
function eventStats(hostAtk, guestAtk) {
  const seen = {}, idx = {};
  for (const e of hostAtk) { const n = (seen[e.key] = (seen[e.key] || 0) + 1); idx[e.key + '#' + n] = e; }
  const cnt = {}, err = [];
  for (const e of guestAtk) {
    const n = (cnt[e.key] = (cnt[e.key] || 0) + 1), h = idx[e.key + '#' + n];
    if (h) err.push(Math.hypot(e.x - h.x, e.y - h.y));
  }
  if (!err.length) return { n: 0 };
  err.sort((a, b) => a - b);
  const mean = err.reduce((s, v) => s + v, 0) / err.length, perTick = 100 / 30;       // slime: 3.33 units per tick at 1x
  return { n: err.length, mean: +mean.toFixed(1), p95: +err[Math.floor(err.length * 0.95)].toFixed(1), meanTicks: +(mean / perTick).toFixed(2) };
}

async function pair(ctx, link, tag) {
  const A = await S.page('host' + tag, '?debug=1&mute=1', { ctx });
  await A.click('[data-act="title-p2p"]');
  await A.click('[data-act="lb-method"][data-arg="local"]');
  await A.click('[data-act="lb-host"]');
  await H.waitFor(A, () => UB.debug.net().code, null, 15000);
  const code = await A.evaluate(() => UB.debug.net().code);
  const q = link.lag || link.jitter || link.loss ? '&lag=' + link.lag + '&jitter=' + link.jitter + '&loss=' + link.loss : '';
  const B = await S.page('guest' + tag, '?debug=1&mute=1&join=' + code + '&m=local' + q, { ctx });
  await H.waitFor(B, () => UB.debug.net().state === 'lobby' && UB.UI.lobby().peer, null, 20000);
  await A.click('[data-act="lb-diff"][data-arg="easy"]');
  await H.waitFor(B, () => UB.UI.lobby().diff === 'easy', null, 8000);
  await B.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(A, () => UB.UI.lobby().ready.guest, null, 8000);
  await A.click('.scr-lobby [data-act="lb-main"]');
  await H.waitFor(B, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length === 2, null, 15000);
  await H.waitFor(A, () => UB.App.game().phase === 'playing', null, 10000);
  return { A, B };
}

const results = [];
S.run(async () => {
  for (const link of LINKS) {
    const tag = '[' + link.lag + '/' + link.jitter + '/' + link.loss + ']';
    const ctx = await S.browser.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: 1 });
    const { A, B } = await pair(ctx, link, tag);
    // host field: one archer stack shoots (atk events); guest field: no units, monsters walk freely
    await A.evaluate(() => { UB.debug.give('archer', 3, 0); UB.debug.coins(5000, 0); });
    await installProbe(A, 1, 0, true);
    await installProbe(B, 1, 0, false);
    for (const sp of [1, 3]) {
      await A.evaluate((v) => UB.debug.speed(v), sp);
      await A.evaluate(() => { UB.debug.spawn('slime', 14, 1); UB.debug.spawn('bat', 6, 1); UB.debug.spawn('slime', 8, 0); });
      await sleep(1200);
      await A.evaluate(() => { window.__probe.on = true; });
      await B.evaluate(() => { window.__probe.on = true; });
      // numbers parity: guest view (+ HUD monster text) vs the host's state at the same snapshot tick
      await A.evaluate(() => {
        if (window.__snapRec) return;
        const rec = window.__snapRec = new Map(), orig = UB.Sim.snapshot;
        UB.Sim.snapshot = function (g) {
          const P = g.players[1];
          if (P) { rec.set(g.tick, [P.coins, P.stones, UB.Sim.monsterCount(g, 1), g.wave.n, Math.round(g.wave.t * 30)]); if (rec.size > 4000) rec.delete(rec.keys().next().value); }
          return orig.apply(this, arguments);
        };
      });
      const par = [];
      for (let i = 0; i < 8; i++) {
        await sleep(SECS * 1000 / 8);
        par.push(await B.evaluate(() => { const g = UB.App.game(), P = g.players[1]; return { k: g.tick, v: [P.coins, P.stones, UB.Sim.monsterCount(g, 1), g.wave.n, Math.round(g.wave.t * 30)], hud: +((document.querySelector('#ui [data-ref="monTxt"]') || {}).textContent) }; }));
      }
      const hostRec = await A.evaluate((ks) => ks.map((k) => window.__snapRec.get(k) || null), par.map((x) => x.k));
      // wave timer compared in ticks ±1 (the snapshot carries whole ticks, the host a float)
      const same = (h, v) => !!h && h.slice(0, 4).join() === v.slice(0, 4).join() && Math.abs(h[4] - v[4]) <= 1;
      const parity = par.map((x, i) => (same(hostRec[i], x.v) ? 1 : 0)).reduce((a, b) => a + b, 0);
      const hudOk = par.filter((x) => x.hud === x.v[2]).length;
      const miss = par.map((x, i) => (same(hostRec[i], x.v) ? null : { k: x.k, guest: x.v, host: hostRec[i] })).filter(Boolean);
      await A.evaluate(() => { window.__probe.on = false; });
      await B.evaluate(() => { window.__probe.on = false; });
      const [ha, gb] = await Promise.all([collect(A), collect(B)]);
      const net = await B.evaluate(() => ({ rtt: UB.debug.net().rtt, po: UB.debug.playout ? UB.debug.playout() : null }));
      const row = {
        link: tag, speed: sp, rtt: net.rtt,
        host: motionStats(ha.frames), guest: motionStats(gb.frames), events: eventStats(ha.atk, gb.atk), parity: parity + '/' + par.length, miss: miss, hud: hudOk + '/' + par.length, playout: net.po
      };
      results.push(row);
      console.log(JSON.stringify(row));
    }
    await ctx.close();
  }
  console.log('\nlink            speed  rtt   | host cv  | guest cv  stall%  jump%  p99   fps | parity | atk aim err (units / ticks)');
  for (const r of results) {
    console.log(r.link.padEnd(15) + (r.speed + 'x').padStart(5) + String(r.rtt).padStart(6) + '  | ' + String(r.host.cv).padStart(7) +
      '  | ' + String(r.guest.cv).padStart(8) + String(r.guest.stall).padStart(8) + String(r.guest.jump).padStart(7) + String(r.guest.p99).padStart(6) +
      String(r.guest.fps).padStart(6) + ' | ' + r.parity + ' | ' + r.events.mean + ' / ' + r.events.meanTicks + ' (p95 ' + r.events.p95 + ', n ' + r.events.n + ')');
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
  if (CHECK) {
    for (const r of results) {
      S.check(r.guest.n > 200 && r.guest.cv < 0.25 && r.guest.jump < 1.5 && r.guest.stall < 1.5, r.link + ' ' + r.speed + 'x guest motion smooth (cv / stall% / jump%)', [r.guest.cv, r.guest.stall, r.guest.jump]);
      S.check(r.parity === '8/8', r.link + ' ' + r.speed + 'x guest numbers = host numbers at the same snapshot tick', r.parity);
      S.check(r.events.n > 5 && r.events.meanTicks < 1.5, r.link + ' ' + r.speed + 'x guest projectiles aim where the host aimed (mean ticks off)', r.events.meanTicks);
    }
  }
});
