#!/usr/bin/env node
/* RENDER module tests (Playwright, real browser).
 * Usage: node tests/render-test.js [port=8102] [--quick] [--only=edges,hit,focus,guest,flood,run]
 *   0. big sprites (bosses) on outer lanes are drawn whole inside the visible field; anchored FX follow them
 *   1. hitTest / slotRect / fieldToScreen round-trip for every slot, solo + co-op, 390×844@2 and 1280×800@1
 *      (+ box hit, outside-field miss, fields inside the reserved HUD bands, resize/relayout)
 *   2. 60 s real-time run at 3x with bots on both fields while every VFX path is triggered → zero console errors
 *   3. 220-monster flood per field: Render.frame time (incl. forced raster flush) avg / p95, high + low quality
 *   4. guest view (UB.Sim.applySnapshot) rendering, settings toggles, frame(null)
 * Exit code 1 on any failure. Prints a JSON summary. */
'use strict';
const { chromium } = require('playwright');

const PORT = +(process.argv.find((a) => /^\d+$/.test(a)) || 8102);
const QUICK = process.argv.includes('--quick');
const ONLY_ARG = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const ONLY = ONLY_ARG.length ? ONLY_ARG : null;      // e.g. --only=edges,hit (default: every section)
const BASE = `http://localhost:${PORT}/dev/render-test.html`;
const VPS = [
  { name: 'phone', width: 390, height: 844, dpr: 2 },
  { name: 'desk', width: 1280, height: 800, dpr: 1 }
];

const results = { pass: 0, fail: 0, failures: [], hit: {}, run: {}, flood: {}, guest: {}, misc: {} };
function check(cond, msg) {
  if (cond) results.pass++;
  else { results.fail++; results.failures.push(msg); console.log('FAIL', msg); }
}

async function open(browser, vp, q) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 400)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`${BASE}?${q}${/aq=/.test(q) ? '' : '&aq=0'}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__rtReady === true, null, { timeout: 30000 });
  return { ctx, page, errors };
}

async function testHit(browser) {
  for (const vp of VPS) {
    for (const mode of ['solo', 'ai']) {
      const { ctx, page, errors } = await open(browser, vp, `mode=${mode}&scene=early&bot=0&clean=1&speed=1`);
      const r = await page.evaluate(() => {
        const R = UB.Render, G = UB.Data.GEOM, out = { ok: 0, bad: [], fields: [], layout: R.layout() };
        const lay = R.layout();
        for (const f of lay.fields) {
          const fr = R.fieldRect(f.p);
          out.fields.push({ p: f.p, mine: f.mine, x: +fr.x.toFixed(1), y: +fr.y.toFixed(1), w: +fr.w.toFixed(1), h: +fr.h.toFixed(1), scale: +fr.scale.toFixed(3) });
          for (let s = 0; s < 18; s++) {
            const rc = R.slotRect(f.p, s);
            const pts = [[rc.x + rc.w / 2, rc.y + rc.h / 2], [rc.x + 1.5, rc.y + 1.5], [rc.x + rc.w - 1.5, rc.y + rc.h - 1.5]];
            for (const [x, y] of pts) {
              const h = R.hitTest(x, y);
              if (h && h.p === f.p && h.slot === s) out.ok++; else out.bad.push({ p: f.p, s, x, y, h });
            }
            const c = UB.Sim.slotCenter(s), sc = R.fieldToScreen(f.p, c.x, c.y);
            if (Math.abs(sc.x - (rc.x + rc.w / 2)) > 0.01 || Math.abs(sc.y - (rc.y + rc.h / 2)) > 0.01) out.bad.push({ p: f.p, s, f2s: sc });
            else out.ok++;
          }
          // path point → field (not a slot)
          const pp = R.fieldToScreen(f.p, 400, 30), hp = R.hitTest(pp.x, pp.y);
          if (hp && hp.p === f.p && hp.field) out.ok++; else out.bad.push({ path: hp });
          // inside reserved bands / screen
          const res = lay.reserved;
          if (fr.y >= res.top - 0.5 && fr.y + fr.h <= lay.cssH - res.bottom + 0.5 && fr.x >= -0.5 && fr.x + fr.w <= lay.cssW + 0.5) out.ok++;
          else out.bad.push({ outside: fr, res });
        }
        // a point in the top HUD band hits nothing
        const top = R.hitTest(4, 4);
        if (top === null) out.ok++; else out.bad.push({ corner: top });
        // lucky box hit
        __rt.placeBox(0);
        const B = __rt.game().players[0].box, bp = R.fieldToScreen(0, B.x, B.y - 18), hb = R.hitTest(bp.x, bp.y);
        if (hb && hb.p === 0 && hb.box) out.ok++; else out.bad.push({ box: hb });
        // fields do not overlap
        if (lay.fields.length === 2) {
          const a = lay.fields[0], b = lay.fields[1];
          const overlap = !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
          if (!overlap) out.ok++; else out.bad.push({ overlap: [a, b] });
          if (a.mine !== b.mine) out.ok++; else out.bad.push({ mine: 'both' });
        }
        // resize → relayout keeps round-trips valid
        R.resize(innerWidth * 0.8, innerHeight * 0.9, devicePixelRatio, { top: 50, bottom: 60 });
        const rc2 = R.slotRect(0, 7), h2 = R.hitTest(rc2.x + rc2.w / 2, rc2.y + rc2.h / 2);
        if (h2 && h2.slot === 7 && h2.p === 0) out.ok++; else out.bad.push({ resize: h2 });
        R.resize(innerWidth, innerHeight, devicePixelRatio, { top: lay.reserved.top, bottom: lay.reserved.bottom });
        out.layoutMode = lay.mode;
        out.shape = lay.fields.map((f) => ({ p: f.p, mine: f.mine, w: f.w, h: f.h, scale: f.scale, rot: !!f.rot }));
        return out;
      });
      const key = vp.name + '-' + mode;
      results.hit[key] = { checks: r.ok, layout: r.layoutMode, fields: r.fields };
      check(r.bad.length === 0, `hitTest ${key}: ${JSON.stringify(r.bad.slice(0, 3))}`);
      check(r.ok >= (mode === 'solo' ? 76 : 152), `hitTest ${key}: too few checks (${r.ok})`);
      check(errors.length === 0, `hitTest ${key} console errors: ${errors.slice(0, 3).join(' | ')}`);
      // space use: the portrait solo board turns upright (much bigger); wide co-op screens give my board the spare height
      if (vp.name === 'phone' && mode === 'solo') check(r.shape[0].rot && r.shape[0].h > r.shape[0].w && r.shape[0].scale > 0.7, `portrait solo board upright + big: ${JSON.stringify(r.shape)}`);
      if (vp.name === 'phone' && mode === 'ai') check(r.shape.every((f) => !f.rot) && r.layoutMode === 'stack', `portrait co-op stays stacked: ${JSON.stringify(r.shape)}`);
      if (vp.name === 'desk' && mode === 'ai') {
        const me = r.shape.find((f) => f.mine), pa = r.shape.find((f) => !f.mine);
        check(r.layoutMode === 'side' && me.scale > pa.scale * 1.2 && pa.scale >= me.scale * 0.7, `desktop co-op: my board bigger, partner ≥ 70 %: ${JSON.stringify(r.shape)}`);
      }
      if (vp.name === 'desk' && mode === 'solo') check(!r.shape[0].rot, 'landscape solo board stays landscape');
      await ctx.close();
    }
  }
}

async function testRun(browser) {
  const vp = VPS[0];
  const { ctx, page, errors } = await open(browser, vp, 'mode=ai&speed=3&clean=1');
  const secs = QUICK ? 20 : 60;
  // every VFX path gets exercised while the bots play at 3x
  const script = [
    [1, "__rt.cmd(0,{c:'speed',v:3})"],
    [3, "UB.Sim.debug.coins(__rt.game(),0,800); for (let i=0;i<8;i++) __rt.cmd(0,{c:'summon'})"],
    [5, "__rt.give(0,'meteor'); __rt.give(0,'windarcher'); __rt.give(1,'icequeen'); __rt.give(1,'stormlord')"],
    [7, "__rt.placeBox(0); __rt.placeBox(1)"],
    [8, "__rt.cmd(0,{c:'box'})"],
    [9, "__rt.game().players[0].hunt.cd=[0,0,0]; __rt.cmd(0,{c:'hunt',tier:1})"],
    [10, "__rt.craftDemo(0,'dragon')"],
    [12, "__rt.give(0,'chrono'); __rt.give(1,'voidmage'); UB.Sim.debug.spawn(__rt.game(),0,'slime',20); UB.Sim.debug.spawn(__rt.game(),1,'goblin',20)"],
    [14, "__rt.cmd(0,{c:'gift',s:__rt.game().players[0].slots.findIndex(x=>x.u)}); __rt.game().players[1].emoteCd=0; __rt.cmd(1,{c:'emote',e:2})"],
    [16, "__rt.give(0,'casinoking'); __rt.give(0,'paladin'); __rt.give(1,'zeus'); __rt.give(1,'assassin'); __rt.give(1,'plague')"],
    [18, "UB.Sim.debug.stones(__rt.game(),0,9); __rt.cmd(0,{c:'gamble',tier:'myth'}); __rt.cmd(0,{c:'gamble',tier:'epic'}); __rt.cmd(0,{c:'upgrade',k:'basic'})"],
    [20, "UB.Sim.debug.wave(__rt.game(), 10); __rt.cmd(0,{c:'speed',v:3})"],
    [26, "UB.Render.setSelection({p:0, slot:7}); UB.Render.setDrag({p:0, from:7, sx:200, sy:600, over:8})"],
    [27, "UB.Render.setDrag(null); UB.Render.setSelection(null); UB.Render.settings.quality='low'"],
    [30, "UB.Render.settings.quality='high'; UB.Render.settings.dmgNumbers=false; UB.Render.settings.shake=false"],
    [32, "UB.Render.settings.dmgNumbers=true; UB.Render.settings.shake=true; UB.Sim.debug.wave(__rt.game(), 30)"],
    [38, "UB.Sim.debug.wave(__rt.game(), 40)"],
    [44, "UB.Sim.debug.wave(__rt.game(), 50)"],
    [50, "UB.Sim.debug.wave(__rt.game(), 60)"],
    [55, "const g=__rt.game(); g.players[0].slots.forEach((s,i)=>{ if (s.u && s.n<3 && UB.Data.UNITS[s.u].r<=2) { __rt.give(0,s.u); __rt.give(0,s.u); } }); const m=g.players[0].slots.findIndex(s=>s.u && s.n===3 && UB.Data.UNITS[s.u].r<=2); if (m>=0) __rt.cmd(0,{c:'merge',s:m}); const sl=g.players[0].slots.findIndex(s=>s.u); if (sl>=0) __rt.cmd(0,{c:'sell',s:sl})"]
  ].filter((x) => x[0] < secs);
  const t0 = Date.now(), fired = new Set();
  let samples = [];
  while ((Date.now() - t0) / 1000 < secs) {
    const el = (Date.now() - t0) / 1000;
    for (const [at, code] of script) {
      if (el >= at && !fired.has(at)) { fired.add(at); await page.evaluate(code).catch((e) => errors.push('script@' + at + ': ' + e.message)); }
    }
    await page.waitForTimeout(500);
    samples.push(await page.evaluate(() => { const p = __rt.perf(), g = __rt.game(); return [p.fps, p.renderAvg, g.wave.n, g.phase, g.players.map((P) => P.mons.length).join('/')]; }));
    const g = await page.evaluate(() => __rt.game().phase);
    if (g === 'won' || g === 'lost') await page.evaluate(() => { __rt.newGame({ mode: 'ai' }); __rt.setSpeed(3); });
  }
  const ub = await page.evaluate(() => __rt.errors());
  const fps = samples.map((s) => s[0]).filter((x) => x > 0);
  results.run = { seconds: secs, consoleErrors: errors.length, ubErrors: ub.length, wavesSeen: Math.max(...samples.map((s) => s[2])),
    fpsAvg: +(fps.reduce((a, b) => a + b, 0) / Math.max(1, fps.length)).toFixed(1),
    renderJsAvgMs: +(samples.reduce((a, s) => a + s[1], 0) / samples.length).toFixed(2), scriptSteps: fired.size,
    firstErrors: errors.slice(0, 5).concat(ub.slice(0, 3).map((e) => e.where + ': ' + e.msg.slice(0, 200))) };
  check(errors.length === 0 && ub.length === 0, `60s run: ${errors.length} console errors, ${ub.length} UB.errors: ${results.run.firstErrors.join(' | ')}`);
  check(fired.size === script.length, `60s run: script steps fired ${fired.size}/${script.length}`);
  await ctx.close();
}

async function testFlood(browser) {
  for (const vp of VPS) {
    for (const q of ['high', 'low']) {
      const { ctx, page, errors } = await open(browser, vp, `mode=ai&scene=flood&speed=3&clean=1&q=${q}`);
      await page.waitForTimeout(2500);
      const r = await page.evaluate((n) => { __rt.setRunning(false); __rt.bench(40); return __rt.bench(n); }, QUICK ? 90 : 240);
      results.flood[vp.name + '-' + q] = { frames: r.frames, avgMs: r.renderAvg, p50Ms: r.renderP50, p95Ms: r.renderP95, maxMs: r.renderMax,
        simMs: r.simAvg, monsters: r.mons, particles: r.stats.particles, floaters: r.stats.floaters, effects: r.stats.effects };
      check(r.mons[0] >= 200 && r.mons[1] >= 200, `flood ${vp.name}-${q}: monsters ${r.mons}`);
      check(r.stats.particles <= (q === 'low' ? 250 : 800), `flood ${vp.name}-${q}: particle cap exceeded (${r.stats.particles})`);
      check(errors.length === 0, `flood ${vp.name}-${q} errors: ${errors.slice(0, 3).join(' | ')}`);
      await ctx.close();
    }
  }
}

async function testGuestAndMisc(browser) {
  const vp = VPS[0];
  const { ctx, page, errors } = await open(browser, vp, 'mode=ai&speed=2&clean=1&hold=1&bot=0');
  const r = await page.evaluate(() => {
    const R = UB.Render, Sim = UB.Sim, out = {};
    // host game driven by bots, guest renders snapshots (myIdx = 1)
    const host = Sim.create({ mode: 'p2p', diff: 'normal', seed: 99, names: ['호스트', '게스트'] });
    const mems = [{}, {}], view = Sim.createView();
    R.setView({ myIdx: 1, mode: 'p2p' });
    let frames = 0, evs = 0, maxMons = 0;
    for (let t = 0; t < 30 * 50; t++) {
      Sim.step(host);
      if (host.tick % 15 === 0) for (let p = 0; p < 2; p++) UB.Bot.think(host, p, mems[p]).forEach((c) => Sim.command(host, p, c));
      if (host.tick === 400) { Sim.debug.give(host, 1, 'dragon'); Sim.debug.give(host, 0, 'zeus'); }
      if (t % 2 === 0) {
        const batch = host.events; host.events = [];
        Sim.applySnapshot(view, JSON.parse(JSON.stringify(Sim.snapshot(host))));
        for (const e of batch) { R.onEvent(e); evs++; }
        R.frame(view, 0.5, 1 / 30); frames++;
        maxMons = Math.max(maxMons, view.players[0].mons.length + view.players[1].mons.length);
      }
    }
    const lay = R.layout();
    out.guest = { frames, events: evs, maxMons, wave: view.wave.n, mineField: lay.fields.find((f) => f.mine).p, layout: lay.mode };
    // settings toggles + frame(null)
    R.setView({ myIdx: 0, mode: 'ai' });
    const g = __rt.game();
    for (const st of [{ quality: 'low' }, { dmgNumbers: false }, { shake: false }, { quality: 'high', dmgNumbers: true, shake: true }]) {
      Object.assign(R.settings, st);
      for (let i = 0; i < 60; i++) { Sim.step(g); const b = g.events; g.events = []; b.forEach((e) => R.onEvent(e)); R.frame(g, 0.5, 1 / 60); }
    }
    R.frame(null, 1, 1 / 60);
    R.frame(null, 1, 1 / 60);
    out.nullFrame = true;
    // garbage in → no throw
    R.onEvent(null); R.onEvent({}); R.onEvent({ t: 'atk', p: 7 }); R.onEvent({ t: 'chain', p: 0, pts: [] }); R.onEvent({ t: 'kill', p: 1, m: 1e9 });
    R.setSelection({ p: 0, slot: 99 }); R.setDrag({ p: 3, from: 2 }); R.frame(g, 0.5, 1 / 60); R.setSelection(null); R.setDrag(null);
    out.hitNull = R.slotRect(5, 3) === null && R.fieldRect(9) === null;
    out.stats = R.stats();
    return out;
  });
  results.guest = r.guest;
  results.misc = { nullFrame: r.nullFrame, hitNull: r.hitNull, stats: { effects: r.stats.effects, particles: r.stats.particles } };
  check(r.guest.frames > 600 && r.guest.events > 1000 && r.guest.maxMons > 10, `guest view render: ${JSON.stringify(r.guest)}`);
  check(r.guest.mineField === 1, 'guest: my field is player 1');
  check(r.hitNull, 'rect queries return null for unknown fields/slots');
  const ub = await page.evaluate(() => __rt.errors());
  check(errors.length === 0 && ub.length === 0, `guest/misc errors: ${errors.slice(0, 3).join(' | ')} ${ub.slice(0, 2).map((e) => e.msg.slice(0, 160)).join(' | ')}`);
  await ctx.close();
}

async function testAdaptiveAndFocus(browser) {
  const vp = VPS[0];
  // adaptive quality: slow frames → auto 'low'; calm + fast frames → back to 'high'
  {
    const { ctx, page, errors } = await open(browser, vp, 'mode=ai&scene=flood&speed=3&clean=1&hold=1&aq=0');
    const r = await page.evaluate(() => {
      const R = UB.Render, g = __rt.game(), out = {};
      R.settings.autoQuality = true; R._aq.auto = false; R._aq.slow = 0; R._aq.ema = 16.7; R._aq.back = 4;
      for (let i = 0; i < 70; i++) { UB.Sim.step(g); g.events = []; R.frame(g, 0.5, 0.034); }       // ~30 fps for 2.4 s
      out.dropped = R.stats().quality === 'low' && R.stats().auto;
      g.players.forEach((P) => { P.mons.length = 0; });
      for (let i = 0; i < 600; i++) R.frame(g, 0.5, 0.012);                                          // calm, 83 fps
      out.restored = R.stats().quality === 'high' && !R.stats().auto;
      R.settings.autoQuality = false;
      for (let i = 0; i < 90; i++) R.frame(g, 0.5, 0.05);
      out.optOut = R.stats().quality === 'high';
      R.settings.autoQuality = true;
      return out;
    });
    results.misc.adaptive = r;
    check(r.dropped, 'adaptive quality drops to low on sustained slow frames');
    check(r.restored, 'adaptive quality restores high once calm and fast again');
    check(r.optOut, 'settings.autoQuality = false pins the quality');
    check(errors.length === 0, `adaptive errors: ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  // 보스 집중: the focus phase is detected on both fields and drawn without errors
  {
    const { ctx, page, errors } = await open(browser, vp, 'mode=ai&scene=bossfocus&speed=2&clean=1&aq=0');
    await page.waitForFunction(() => __rt.evAge('bossFocus') > 0.6, null, { timeout: 30000 }).catch(() => {});
    const st = await page.evaluate(() => ({ focus: UB.Render.stats().focus, fx: UB.Render._fx().length, ub: __rt.errors().length }));
    results.misc.focus = st;
    check(st.focus === 2, `boss focus shown on both fields (${JSON.stringify(st)})`);
    check(errors.length === 0 && st.ub === 0, `boss focus errors: ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
}

// Big sprites vs the visible edge (R2-07): a boss on an outer lane must be drawn whole — not cut by the screen edge
// (upright phone board, stacked phone co-op) or by the partner's clip (side-by-side co-op) — and whatever is anchored
// to it (here: damage numbers via monPos) follows the drawn sprite. The drawn extent is measured by diffing two
// identical frames (dt = 0) with and without the boss, bars hidden.
async function testBigSpriteEdges(browser) {
  const CASES = [
    { vp: { width: 390, height: 844, dpr: 2 }, mode: 'solo', t: 'stonegolem', lane: 'R' },
    { vp: { width: 390, height: 844, dpr: 2 }, mode: 'solo', t: 'dicegod', lane: 'R' },
    { vp: { width: 390, height: 844, dpr: 2 }, mode: 'solo', t: 'vampire', lane: 'L' },
    { vp: { width: 390, height: 844, dpr: 2 }, mode: 'solo', t: 'demonlord', lane: 'M' },
    { vp: { width: 430, height: 932, dpr: 3 }, mode: 'solo', t: 'stonegolem', lane: 'R' },
    { vp: { width: 412, height: 915, dpr: 2.625 }, mode: 'solo', t: 'dicegod', lane: 'R' },
    { vp: { width: 390, height: 844, dpr: 2 }, mode: 'ai', t: 'stonegolem', lane: 'R' },
    { vp: { width: 1280, height: 800, dpr: 1 }, mode: 'ai', t: 'stonegolem', lane: 'R' },
    { vp: { width: 1280, height: 800, dpr: 1 }, mode: 'ai', t: 'vampire', lane: 'R', p: 1 }
  ];
  const out = [];
  for (const C of CASES) {
    const { ctx, page, errors } = await open(browser, C.vp, `mode=${C.mode}&scene=early&clean=1`);
    const r = await page.evaluate((C) => {
      const R = UB.Render, S = UB.Sim, p = C.p || 0;
      __rt.setRunning(false); __rt.setBots(false);
      __rt.newGame({ mode: C.mode });
      const g = __rt.game();
      g.players.forEach((P) => { P.mons.length = 0; });
      S.debug.spawn(g, p, C.t, 1); g.events = [];
      const mons = g.players[p].mons, m = mons[mons.length - 1], lay = R.layout(), f = lay.fields.find((q) => q.p === p);
      let x, y, dir;      // R / L = the lane along the right / left screen side, M = the middle of the top lane
      if (f.rot) { if (C.lane === 'M') { x = 30; y = 230; dir = 'u'; } else { y = C.lane === 'R' ? 30 : 430; x = 400; dir = C.lane === 'R' ? 'r' : 'l'; } }
      else if (C.lane === 'M') { x = 380; y = 30; dir = 'r'; }
      else { x = C.lane === 'R' ? 730 : 30; y = 230; dir = C.lane === 'R' ? 'd' : 'u'; }
      m.x = m.px = x; m.y = m.py = y; m.dir = dir;
      const cv = document.getElementById('game'), W = cv.width, H = cv.height, dpr = lay.dpr;
      const sc = document.createElement('canvas'); sc.width = W; sc.height = H;
      const sx = sc.getContext('2d', { willReadFrequently: true }), keep = mons.slice();
      const shot = (withBoss) => { mons.length = 0; if (withBoss) mons.push(...keep); R.frame(g, 1, 0); sx.clearRect(0, 0, W, H); sx.drawImage(cv, 0, 0); return sx.getImageData(0, 0, W, H).data; };
      UB.Sprites.setBuildBudget(1e9); R._dbg.noBars = true;
      for (let i = 0; i < 3; i++) R.frame(g, 1, 0);
      // with / without / with / without: a pixel counts only when both pairs differ and each pair's frames agree, so
      // the portal's random sparkles (spawned per frame even at dt = 0) never pass for the boss
      const A1 = shot(true), B1 = shot(false), A2 = shot(true), B2 = shot(false);
      mons.length = 0; mons.push(...keep); R._dbg.noBars = false; UB.Sprites.setBuildBudget(6);
      R.frame(g, 1, 0);
      const anchor = R.fieldToScreen(p, x, y), sz = 2 * m.size * f.scale;
      const y0 = Math.max(0, Math.floor((anchor.y - sz * 1.25) * dpr)), y1 = Math.min(H, Math.ceil((anchor.y + sz * 0.6) * dpr));
      const d = (P, Q, o) => Math.abs(P[o] - Q[o]) + Math.abs(P[o + 1] - Q[o + 1]) + Math.abs(P[o + 2] - Q[o + 2]);
      let x0 = W, x1 = -1;
      for (let yy = y0; yy < y1; yy++) for (let xx = 0; xx < W; xx++) {
        const o = (yy * W + xx) * 4;
        if (d(A1, B1, o) > 30 && d(A2, B2, o) > 30 && d(A1, A2, o) <= 30 && d(B1, B2, o) <= 30) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; }
      }
      // the visible horizontal range of this field: the canvas, or the side-by-side clip at the gap between the boards
      let vis0 = 0, vis1 = W / dpr;
      if (lay.mode === 'side') {
        const a = lay.fields[0], b = lay.fields[1], mid = ((a.x + a.w + 16 * a.scale) + (b.x - 16 * b.scale)) / 2;
        if (f === a) vis1 = mid; else vis0 = mid;
      }
      // a damage number for this boss lands on the drawn sprite
      const FX = UB.FX, orig = FX.number; let num = null;
      FX.number = function (pp, nx) { if (pp === p) num = nx; return orig.apply(this, arguments); };
      R.onEvent({ t: 'hit', p, m: m.id, d: 123, u: 'archer', x, y });
      FX.number = orig;
      return { l: x0 / dpr, r: (x1 + 1) / dpr, vis0, vis1, anchor: anchor.x, numX: num == null ? null : f.x + num * f.scale, mode: lay.mode, ub: __rt.errors().length };
    }, C);
    const key = `${C.vp.width}x${C.vp.height} ${C.mode} ${C.t} ${C.lane}${C.p ? ' p1' : ''}`;
    const w = r.r - r.l, mid = (r.l + r.r) / 2;
    out.push({ key, drawn: [+r.l.toFixed(1), +r.r.toFixed(1)], visible: [+r.vis0.toFixed(1), +r.vis1.toFixed(1)], anchor: +r.anchor.toFixed(1), num: r.numX && +r.numX.toFixed(1) });
    check(w > 20, `big sprite ${key}: sprite found (${w.toFixed(1)} px wide)`);
    check(r.l >= r.vis0 + 1 && r.r <= r.vis1 - 1, `big sprite ${key}: drawn whole inside the visible field ${JSON.stringify(out[out.length - 1])}`);
    check(r.numX != null && Math.abs(r.numX - mid) <= w * 0.2 + 6, `big sprite ${key}: damage number on the drawn sprite ${JSON.stringify(out[out.length - 1])}`);
    if (C.lane === 'M') check(Math.abs(mid - r.anchor) <= w * 0.12, `big sprite ${key}: away from the edges it is not moved ${JSON.stringify(out[out.length - 1])}`);
    check(errors.length === 0 && r.ub === 0, `big sprite ${key}: errors ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  results.misc.bigSprites = out;
}

(async () => {
  const browser = await chromium.launch();
  const t0 = Date.now();
  try {
    const all = { edges: testBigSpriteEdges, hit: testHit, focus: testAdaptiveAndFocus, guest: testGuestAndMisc, flood: testFlood, run: testRun };
    for (const name of Object.keys(all)) if (!ONLY || ONLY.includes(name)) await all[name](browser);
  } catch (e) {
    results.fail++; results.failures.push('exception: ' + (e && e.stack || e));
  }
  await browser.close();
  results.seconds = Math.round((Date.now() - t0) / 1000);
  console.log(JSON.stringify(results, null, 1));
  console.log(results.fail ? `RENDER TESTS: ${results.fail} FAILED, ${results.pass} passed` : `RENDER TESTS: all ${results.pass} passed`);
  process.exit(results.fail ? 1 : 0);
})();
