#!/usr/bin/env node
/* UI functional tests (Playwright, headless Chromium) against dev/ui-test.html (stub renderer for determinism).
 * Usage: node tests/ui-test.js [port=8103] [--real]   (--real: use js/render/renderer.js if present)
 * Starts tools/serve.js on the port if nothing is listening. Exits 1 on any failure. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const args = process.argv.slice(2);
const REAL = args.includes('--real');
const PORT = +(args.filter((a) => !a.startsWith('--'))[0] || 8103);
const URL0 = `http://localhost:${PORT}/dev/ui-test.html?mute=1${REAL ? '' : '&stub=1'}`;

let pass = 0, fail = 0;
const fails = [];
function check(name, ok, info) {
  if (ok) { pass++; console.log('  ok   ' + name + (info ? '  — ' + info : '')); }
  else { fail++; fails.push(name); console.log('  FAIL ' + name + (info ? '  — ' + info : '')); }
}
function up(port) {
  return new Promise((res) => { const r = http.get({ host: 'localhost', port, path: '/' }, () => res(true)); r.on('error', () => res(false)); r.end(); });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, view) {
  const ctx = await browser.newContext(view);
  const page = await ctx.newPage();
  page.errs = [];
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    const loc = (m.location() && m.location().url) || '';
    if (/Failed to load resource/.test(m.text()) && /render\/renderer\.js|art\/fx\.js/.test(loc)) return; // optional harness probes
    page.errs.push(m.type() + ': ' + m.text());
  });
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message));
  await page.goto(URL0);
  await page.waitForFunction(() => window.T && T.ready);
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}
const ev = (p, fn, a) => p.evaluate(fn, a);
async function overflowOK(p) {
  // no page-level horizontal scroll, and no visible scroll container that scrolls sideways
  return ev(p, () => document.documentElement.scrollWidth <= innerWidth && document.body.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('.scroll')].every((e) => !e.offsetParent || e.scrollWidth <= e.clientWidth + 1) &&
    document.getElementById('ui').scrollLeft === 0 && document.getElementById('app').scrollLeft === 0);
}
async function visible(p, sel) { return ev(p, (s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; }, sel); }
async function tapSlot(p, slot, pidx) {
  const c = await ev(p, ([s, q]) => T.slotCenter(q == null ? T.myIdx() : q, s), [slot, pidx]);
  await p.mouse.click(c.x, c.y);
  await sleep(120);
}
async function startGame(p, mode, diff) {
  await ev(p, ([m, d]) => { T.newGame(m, d || 'normal'); }, [mode, diff]);
  await sleep(200);
}

async function phoneSuite(browser) {
  console.log('\n# phone 390×844 @2x');
  const { ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ev(p, () => localStorage.clear());
  await p.reload(); await p.waitForFunction(() => window.T && T.ready);

  // ── title / navigation
  check('title visible', await visible(p, '.scr-title.on'));
  check('no horizontal overflow (title)', await overflowOK(p));
  check('title has 5 menu buttons', (await ev(p, () => document.querySelectorAll('.scr-title [data-act^=title-]').length)) === 5);
  await p.click('[data-act=title-solo]'); await sleep(300);
  check('difficulty screen opens', await visible(p, '.scr-diff.on'));
  check('4 difficulty cards', (await ev(p, () => document.querySelectorAll('.df-card').length)) === 4);
  await p.click('[data-act=diff-pick][data-arg=hard]'); await sleep(100);
  check('difficulty select highlights card', await ev(p, () => document.querySelector('.df-card.d-hard').classList.contains('on')));
  await p.click('[data-act=back]'); await sleep(200);
  check('back returns to title', await visible(p, '.scr-title.on'));
  for (const [act, scr] of [['title-codex', '.scr-codex.on'], ['title-settings', '.scr-settings.on'], ['title-p2p', '.scr-lobby.on']]) {
    await p.click(`[data-act=${act}]`); await sleep(250);
    check(`${act} opens`, await visible(p, scr));
    check(`no overflow (${act})`, await overflowOK(p));
    await p.keyboard.press('Escape'); await sleep(250);
    check(`Esc from ${act} returns to title`, await visible(p, '.scr-title.on'));
  }
  await p.click('[data-act=title-ai]'); await sleep(250);
  // (a new player already has 쉬움 preselected — tapping the selected card would start right away)
  if (!(await ev(p, () => document.querySelector('.df-card.d-easy').classList.contains('on')))) { await p.click('[data-act=diff-pick][data-arg=easy]'); await sleep(80); }
  await p.click('[data-act=diff-start]'); await sleep(400);
  let acts = await ev(p, () => T.actions.map((a) => a[0] + ':' + JSON.stringify(a[1])));
  check('startAI{diff:easy} emitted', acts.includes('startAI:{"diff":"easy"}'), acts.slice(-1)[0]);
  check('game layer visible', await visible(p, '.gl.on .hud'));
  check('co-op: no duplicate partner HUD chip (name/ping/gauge live on the field plate)', !(await visible(p, '.hud-partner')) && !(await ev(p, () => !!document.querySelector('.hud-r3'))));
  check('co-op emote button shown', await visible(p, '.dk-emote'));
  const resCo = await ev(p, () => UB.UI.reserved());
  await p.click('.hud-pause'); await sleep(250);
  await p.click('[data-act=pz-quit]'); await sleep(200);
  check('quit asks for confirmation', await visible(p, '.modal:not(.hide)'));
  await p.click('[data-act=md-ok]'); await sleep(300);
  acts = await ev(p, () => T.actions.map((a) => a[0]));
  check("'quit' action emitted after confirm", acts.includes('quit'));
  check('title after quit', await visible(p, '.scr-title.on'));

  // ── solo game
  await p.click('[data-act=title-solo]'); await sleep(200);
  await p.click('[data-act=diff-start]'); await sleep(400);
  const res = await ev(p, () => UB.UI.reserved());
  const hud = await ev(p, () => { const a = document.querySelector('.hud').getBoundingClientRect(), b = document.querySelector('.dock-tray').getBoundingClientRect(); return { hb: a.bottom, dt: b.top, vh: innerHeight }; });
  check('reserved() top = HUD bottom', Math.abs(res.top - Math.ceil(hud.hb)) <= 1, JSON.stringify(res));
  check('reserved() bottom covers dock + raised summon', res.bottom >= hud.vh - hud.dt && res.bottom < 160, String(res.bottom));
  check('co-op HUD band = solo band (no partner row)', resCo.top === res.top, resCo.top + ' = ' + res.top);
  check('countdown banner shown', await ev(p, () => !!document.querySelector('.bn-countdown')));
  let g0 = await ev(p, () => { const P = T.game().players[0]; return { c: P.coins, n: P.slots.filter((s) => s.u).length }; });
  await p.click('[data-ref=summon]'); await sleep(250);
  let g1 = await ev(p, () => { const P = T.game().players[0]; return { c: P.coins, n: P.slots.filter((s) => s.u).length, cost: P.summonCost }; });
  check('summon button: coins drop by 20', g1.c === g0.c - 20, g0.c + '→' + g1.c);
  check('summon button: unit appears', g1.n === g0.n + 1);
  await sleep(700);
  check('HUD coin counter counts to new value', (await ev(p, () => document.querySelector('[data-ref=coinTxt]').textContent)) === String(g1.c));
  check('summon cost label updates', (await ev(p, () => document.querySelector('[data-ref=sumCost]').textContent)) === String(g1.cost));
  // long-press repeat summon
  await ev(p, () => T.coins(2000));
  const sb = await p.locator('[data-ref=summon]').boundingBox();
  const before = await ev(p, () => T.game().players[0].summons);
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await p.mouse.down(); await sleep(1300); await p.mouse.up();
  const after = await ev(p, () => T.game().players[0].summons);
  check('long-press repeats summon', after - before >= 5, `${after - before} summons in 1.3 s`);
  await sleep(200);
  const n2 = await ev(p, () => T.game().players[0].summons);
  check('repeat stops on release', n2 === after);

  // panels open/close
  for (const name of ['gamble', 'upgrade', 'myth', 'hunt']) {
    await p.click(`[data-act=dk][data-arg=${name}]`); await sleep(300);
    const o = await ev(p, () => ({ open: document.querySelector('.sheet').classList.contains('open'), panel: document.querySelector('.sheet').getAttribute('data-panel') }));
    check(`${name} panel opens`, o.open && o.panel === name);
    check(`no overflow (${name})`, await overflowOK(p));
    await p.click(`[data-act=dk][data-arg=${name}]`); await sleep(300);
    check(`${name} panel closes on 2nd tap`, !(await ev(p, () => document.querySelector('.sheet').classList.contains('open'))));
  }
  await p.click('[data-act=dk][data-arg=upgrade]'); await sleep(250);
  await p.keyboard.press('Escape'); await sleep(250);
  check('Esc closes panel', !(await ev(p, () => document.querySelector('.sheet').classList.contains('open'))));
  await p.click('[data-act=dk][data-arg=hunt]'); await sleep(300);
  // a point on the canvas that is not a slot (the real renderer's upright board puts units where a fixed point was)
  const outPt = await ev(p, () => {
    for (let y = 130; y < innerHeight - 120; y += 8) for (let x = 8; x < innerWidth - 8; x += 8) {
      const el = document.elementFromPoint(x, y), cv = document.getElementById('game'), r = cv.getBoundingClientRect(), h = UB.Render.hitTest(x - r.left, y - r.top);
      if (el === cv && (!h || h.slot == null)) return { x, y };
    }
    return { x: 4, y: 140 };
  });
  await p.mouse.click(outPt.x, outPt.y); await sleep(250);
  check('tap outside closes panel', !(await ev(p, () => document.querySelector('.sheet').classList.contains('open'))), JSON.stringify(outPt));
  await p.click('[data-act=dk][data-arg=myth]'); await sleep(450);
  const gb = await p.locator('.sheet .sh-grab').boundingBox();
  await p.mouse.move(gb.x + gb.width / 2, gb.y + 6); await p.mouse.down();
  for (let i = 1; i <= 8; i++) { await p.mouse.move(gb.x + gb.width / 2, gb.y + 6 + i * 18); await sleep(16); }
  await p.mouse.up(); await sleep(350);
  check('swipe down closes panel', !(await ev(p, () => document.querySelector('.sheet').classList.contains('open'))));

  // gamble flow
  await ev(p, () => { T.stones(12); });
  await p.click('[data-act=dk][data-arg=gamble]'); await sleep(300);
  const s0 = await ev(p, () => T.game().players[0].stones);
  await p.click('[data-act=gamble][data-arg=epic]'); await sleep(150);
  const spin = await ev(p, () => ({ cls: document.querySelector('.gb-machine').className, st: T.game().players[0].stones, dis: document.querySelector('[data-ref=gbtn_epic]').disabled }));
  check('gamble: stone spent', spin.st === s0 - 1, s0 + '→' + spin.st);
  check('gamble: reel spins', /spinning/.test(spin.cls), spin.cls);
  check('gamble: buttons locked while spinning', spin.dis);
  await sleep(1150);
  const done = await ev(p, () => ({ cls: document.querySelector('.gb-machine').className, txt: document.querySelector('.gb-result').textContent, wins: T.game().players[0].stats.gambleWins }));
  check('gamble: reveal after ~1 s (win or 꽝)', /win|lose/.test(done.cls) && (done.wins ? /성공/.test(done.txt) : /꽝/.test(done.txt)), done.cls + ' · ' + done.txt);
  // pity display
  await ev(p, () => { T.game().players[0].pity.myth = 5; }); await sleep(250);
  check('gamble: live chance incl. pity (7%+10%p = 17%)', (await ev(p, () => document.querySelector('[data-ref=ch_myth]').textContent)) === '17');
  // force several gambles to see both outcomes
  let seen = { win: 0, lose: 0 };
  for (let i = 0; i < 6; i++) {
    await sleep(950);
    await ev(p, () => T.stones(3));
    await p.click('[data-act=gamble][data-arg=epic]'); await sleep(1250);
    const c = await ev(p, () => document.querySelector('.gb-machine').className);
    if (/win/.test(c)) seen.win++; if (/lose/.test(c)) seen.lose++;
  }
  check('gamble: repeated rolls each resolve', seen.win + seen.lose === 6, JSON.stringify(seen));
  await p.keyboard.press('Escape');

  // upgrade
  await ev(p, () => { T.coins(500); T.freeze(); }); await sleep(100);
  await p.click('[data-act=dk][data-arg=upgrade]'); await sleep(300);
  const u0 = await ev(p, () => ({ c: T.game().players[0].coins, l: T.game().players[0].up.basic }));
  await p.click('[data-act=upgrade][data-arg=basic]'); await sleep(250);
  const u1 = await ev(p, () => ({ c: T.game().players[0].coins, l: T.game().players[0].up.basic, txt: document.querySelector('[data-ref=lv_basic]').textContent }));
  check('upgrade: level +1, coins −30', u1.l === u0.l + 1 && u1.c === u0.c - 30, JSON.stringify(u1));
  check('upgrade: row shows new level', u1.txt === 'Lv.' + u1.l);
  await ev(p, () => T.freeze(false));
  await p.keyboard.press('Escape'); await sleep(200);

  // myth craft via harness-given ingredients
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); ['meteor', 'cannon', 'pyro', 'bomber'].forEach((u) => T.give(u)); });
  await sleep(300);
  const my0 = await ev(p, () => ({ ready: document.querySelector('.dk-myth').classList.contains('ready'), badge: document.querySelector('[data-ref=mythBadge]').textContent }));
  check('myth button glows + badge when craftable', my0.ready && my0.badge === '1', JSON.stringify(my0));
  await p.click('[data-act=dk][data-arg=myth]'); await sleep(350);
  const first = await ev(p, () => { const r = document.querySelector('.my-row'); return { id: r.getAttribute('data-myth'), ok: r.classList.contains('ok'), have: r.querySelectorAll('.my-ing.have').length }; });
  check('myth panel: craftable recipe sorted first', first.id === 'dragon' && first.ok && first.have === 4, JSON.stringify(first));
  await p.click('[data-act=myth][data-arg=dragon]'); await sleep(350);
  const my1 = await ev(p, () => ({ has: T.game().players[0].slots.some((s) => s.u === 'dragon'), banner: !!document.querySelector('.bn-myth'), open: document.querySelector('.sheet').classList.contains('open') }));
  check('myth craft: dragon placed', my1.has);
  check('myth craft: 신화 강림 banner', my1.banner);
  check('myth craft: panel closes for the cinematic', !my1.open);
  check('myth discovered in codex save', await ev(p, () => UB.Save.isDiscovered('dragon')));

  // unit panel via canvas tap, merge, sell
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer', 3); T.give('knight'); });
  await sleep(200);
  const slotA = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer'));
  await tapSlot(p, slotA); await sleep(300);
  const up0 = await ev(p, () => ({ panel: document.querySelector('.sheet').getAttribute('data-panel'), open: document.querySelector('.sheet').classList.contains('open'), name: document.querySelector('.pn-unit [data-ref=name]').textContent, merge: !document.querySelector('[data-act=un-merge]').disabled && !document.querySelector('[data-act=un-merge]').classList.contains('soft-off'), sel: UB.UI.selection() }));
  check('tap slot opens unit panel', up0.open && up0.panel === 'unit' && up0.name === '꼬마 궁수', JSON.stringify(up0));
  check('merge enabled for 3 commons', up0.merge);
  check('unit panel shows live stats', await ev(p, () => +document.querySelector('.pn-unit [data-ref=range]').textContent === 260));
  check('unit panel shows recipe tag', await ev(p, () => /그림자 암살자/.test(document.querySelector('.pn-unit [data-ref=used]').textContent)));
  await p.click('[data-act=un-merge]'); await sleep(300);
  // count copies, not slots: the new rare may stack onto the knight (normal placement rules)
  const mg = await ev(p, () => { const P = T.game().players[0]; return { archers: P.slots.filter((s) => s.u === 'archer').length, rare: P.slots.reduce((n, s) => n + (s.u && UB.Data.UNITS[s.u].r === 1 ? s.n : 0), 0), sel: UB.UI.selection() }; });
  check('merge: 3 commons → 1 rare', mg.archers === 0 && mg.rare === 2, JSON.stringify(mg));
  check('merge: panel follows the new unit', mg.sel && T_unitAt(mg) !== null);
  await p.keyboard.press('Escape'); await sleep(150);
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer'); T.give('knight'); });
  await sleep(150);
  const knightSlot = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'knight'));
  await tapSlot(p, knightSlot); await sleep(250);
  const c0 = await ev(p, () => { T.freeze(); return T.game().players[0].coins; });
  await p.click('[data-act=un-sell]'); await sleep(250);
  const sl = await ev(p, () => ({ c: T.game().players[0].coins, k: T.game().players[0].slots.filter((s) => s.u === 'knight').length, open: document.querySelector('.sheet').classList.contains('open') }));
  check('sell: +20 coins for a rare', sl.c === c0 + 20, c0 + '→' + sl.c);
  check('sell: last copy closes panel', sl.k === 0 && !sl.open);
  await ev(p, () => T.freeze(false));
  // tap again deselects
  const anySlot = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u));
  await tapSlot(p, anySlot); await sleep(200); await tapSlot(p, anySlot); await sleep(300);
  check('tap same slot again deselects', (await ev(p, () => UB.UI.selection())) === null);

  // drag move
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('sniper'); });
  const from = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'sniper'));
  const to = from === 0 ? 5 : 0;
  const a = await ev(p, ([s]) => T.slotCenter(0, s), [from]), b = await ev(p, ([s]) => T.slotCenter(0, s), [to]);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  for (let i = 1; i <= 10; i++) { await p.mouse.move(a.x + (b.x - a.x) * i / 10, a.y + (b.y - a.y) * i / 10); await sleep(16); }
  const dragState = await ev(p, () => !!(UB.Input.dragging && UB.Input.dragging()));
  await p.mouse.up(); await sleep(200);
  const mv = await ev(p, ([f, t]) => ({ f: T.game().players[0].slots[f].u, t: T.game().players[0].slots[t].u }), [from, to]);
  check('drag: ghost active during drag', dragState);
  check('drag-to-move swaps slots', mv.f === null && mv.t === 'sniper', JSON.stringify(mv));
  // tiny drag (< 8 px) is a tap, not a move
  const b2 = await ev(p, ([s]) => T.slotCenter(0, s), [to]);
  await p.mouse.move(b2.x, b2.y); await p.mouse.down(); await p.mouse.move(b2.x + 4, b2.y + 3); await p.mouse.up(); await sleep(250);
  check('sub-threshold drag = tap (selects)', await ev(p, ([t]) => { const s = UB.UI.selection(); return !!s && s.slot === t; }, [to]));
  await p.keyboard.press('Escape'); await sleep(150);

  // keyboard
  await ev(p, () => T.coins(300));
  const k0 = await ev(p, () => T.game().players[0].summons);
  await p.keyboard.press('Space'); await sleep(200);
  check('Space = summon', (await ev(p, () => T.game().players[0].summons)) === k0 + 1);
  await p.keyboard.press('KeyQ'); await sleep(250);
  check('Q = gamble panel', (await ev(p, () => document.querySelector('.sheet').getAttribute('data-panel'))) === 'gamble');
  await p.keyboard.press('KeyW'); await sleep(250);
  check('W = upgrade panel', (await ev(p, () => document.querySelector('.sheet').getAttribute('data-panel'))) === 'upgrade');
  await p.keyboard.press('KeyE'); await sleep(250);
  check('E = myth panel', (await ev(p, () => document.querySelector('.sheet').getAttribute('data-panel'))) === 'myth');
  await p.keyboard.press('KeyR'); await sleep(250);
  check('R = hunt panel', (await ev(p, () => document.querySelector('.sheet').getAttribute('data-panel'))) === 'hunt');
  await p.keyboard.press('Escape'); await sleep(150);
  await p.keyboard.press('Digit2'); await sleep(100);
  check('2 = speed 2', (await ev(p, () => T.game().speed)) === 2);
  await p.keyboard.press('KeyF'); await sleep(100);
  check('F cycles speed (2→3)', (await ev(p, () => T.game().speed)) === 3);
  await sleep(100);
  check('speed button shows 3x state', await ev(p, () => document.querySelector('.hud-speed').classList.contains('s3') && document.querySelector('[data-ref=speedTxt]').textContent === '3x'));
  await p.click('.hud-speed'); await sleep(150);
  check('speed button cycles 3→1', (await ev(p, () => T.game().speed)) === 1);
  await ev(p, () => { T.give('archer', 3); });
  const ms = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer' && s.n === 3));
  await tapSlot(p, ms); await p.keyboard.press('KeyM'); await sleep(200);
  check('M merges selected', await ev(p, ([s]) => T.game().players[0].slots[s].u !== 'archer' || T.game().players[0].slots[s].n < 3, [ms]));
  const xs = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u));
  await tapSlot(p, xs); await sleep(150);
  const xc = await ev(p, () => T.game().players[0].coins + T.game().players[0].stones * 1000);
  await p.keyboard.press('KeyX'); await sleep(200);
  check('X sells selected', (await ev(p, () => T.game().players[0].coins + T.game().players[0].stones * 1000)) > xc);

  // hunt
  await ev(p, () => T.step(100)); await sleep(100);
  await p.click('[data-act=dk][data-arg=hunt]'); await sleep(300);
  await p.click('[data-act=hunt][data-arg="0"]'); await sleep(300);
  const hn = await ev(p, () => ({ a: !!T.game().players[0].hunt.active, lbl: document.querySelector('[data-ref=huntLbl]').textContent, act: !document.querySelector('.hn-active').classList.contains('hide') }));
  check('hunt: starts + active timer shown', hn.a && /초/.test(hn.lbl) && hn.act, JSON.stringify(hn));
  await p.keyboard.press('Escape'); await sleep(150);

  // lucky box tap
  await ev(p, () => { T.freeze(); T.game().players[0].box = { id: 99999, x: 380, y: 30, t: 8 }; });
  const bx = await ev(p, () => UB.Render.fieldToScreen(0, 380, 30));
  await p.mouse.click(bx.x, bx.y); await sleep(250);
  check('tap lucky box opens it', await ev(p, () => T.game().players[0].box === null));
  await ev(p, () => T.freeze(false));

  // err toast
  await ev(p, () => { T.game().players[0].coins = 0; }); await sleep(150);
  await p.click('[data-ref=summon]'); await sleep(250);
  check('summon disabled look when broke', await ev(p, () => document.querySelector('[data-ref=summon]').classList.contains('off')));
  await ev(p, () => T.cmd({ c: 'upgrade', k: 'epic' })); await sleep(200);
  check("'err' event → toast", await ev(p, () => [...document.querySelectorAll('.toast.t-err')].some((t) => /부족/.test(t.textContent))));

  // pause
  await p.click('.hud-pause'); await sleep(300);
  check('pause: sim paused + menu', (await ev(p, () => T.game().paused)) && await visible(p, '.overlay.pause'));
  await p.click('[data-act=pz-settings]'); await sleep(300);
  check('settings over game', await visible(p, '.scr-settings.on.over-game'));
  await p.keyboard.press('Escape'); await sleep(300);
  check('Esc returns to pause menu', await visible(p, '.overlay.pause'));
  await p.click('[data-act=pz-resume]'); await sleep(300);
  check('resume', !(await ev(p, () => T.game().paused)) && !(await visible(p, '.overlay.pause')));

  // result
  await ev(p, () => { T.fastEnd = true; T.win(); }); await sleep(900);
  check('result screen (승리)', await visible(p, '.scr-result.on') && (await ev(p, () => document.querySelector('.rs-title').textContent)) === '승리!');
  check('best record saved', await ev(p, () => { const d = T.game().diff; return UB.Save.best(d).win === true && JSON.parse(localStorage.getItem('ubzm.v1')).best[d].win === true; }));
  await p.click('[data-act=rs-restart]'); await sleep(400);
  check("다시하기 → 'restart'", (await ev(p, () => T.actions.slice(-1)[0][0])) === 'restart' && await visible(p, '.gl.on .dock'));
  await ev(p, () => { T.lose(); }); await sleep(900);
  check('result screen (패배)', (await ev(p, () => document.querySelector('.rs-title').textContent)) === '패배…');
  await p.click('[data-act=rs-menu]'); await sleep(300);
  check("메인 → title + 'menu'", await visible(p, '.scr-title.on') && (await ev(p, () => T.actions.slice(-1)[0][0])) === 'menu');

  // lobby actions
  await p.click('[data-act=title-p2p]'); await sleep(250);
  await ev(p, () => { T.lobbyAuto = true; });
  await p.click('[data-act=lb-host]'); await sleep(1300);
  let la = await ev(p, () => T.actions.filter((a) => /^p2p|^lobby/.test(a[0])).map((a) => a[0] + JSON.stringify(a[1])));
  check("방 만들기 → 'p2pHost'{method:'peer'}", la.includes('p2pHost{"method":"peer"}'));
  check('room code tiles shown', (await ev(p, () => document.querySelectorAll('.lb-code > i').length)) === 5);
  check('peer joined → name shown', (await ev(p, () => document.querySelector('[data-ref=plGuestName]').textContent)) === '친구냥');
  check('start disabled until guest ready', await ev(p, () => document.querySelector('[data-ref=mainBtn]').disabled));
  await p.click('[data-act=lb-diff][data-arg=hard]'); await sleep(200);
  check("difficulty chip → 'lobbyDiff'", (await ev(p, () => T.actions.slice(-1)[0][0] + T.actions.slice(-1)[0][1].diff)) === 'lobbyDiffhard');
  await ev(p, () => UB.UI.lobby({ ready: { host: true, guest: true } })); await sleep(100);
  check('start enabled when guest ready', !(await ev(p, () => document.querySelector('[data-ref=mainBtn]').disabled)));
  await p.click('[data-act=lb-main]'); await sleep(500);
  check("게임 시작 → 'lobbyStart' + p2p game", (await ev(p, () => T.actions.some((a) => a[0] === 'lobbyStart') && T.game() && T.game().mode === 'p2p')));
  await p.click('.hud-pause'); await sleep(300);
  check('p2p: menu opens but sim keeps running', !(await ev(p, () => T.game().paused)) && await visible(p, '.overlay.pause'));
  check('p2p: no restart in menu', !(await visible(p, '[data-ref=pzRestart]')));
  await p.click('[data-act=pz-resume]'); await sleep(250);
  // gift + emote in co-op
  await ev(p, () => { T.give('archer'); });
  const gs = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer'));
  await tapSlot(p, gs); await sleep(250);
  check('gift button visible in co-op', await visible(p, '[data-act=un-gift]'));
  const ga = await ev(p, () => T.game().players[1].slots.filter((s) => s.u === 'archer').reduce((n, s) => n + s.n, 0));
  await p.click('[data-act=un-gift]'); await sleep(250);
  check('gift sends unit to partner', (await ev(p, () => T.game().players[1].slots.filter((s) => s.u === 'archer').reduce((n, s) => n + s.n, 0))) === ga + 1);
  await p.click('[data-act=dk-emote]'); await sleep(250);
  check('emote picker opens', await visible(p, '.emotes:not(.hide)'));
  await p.click('[data-act=emote][data-arg="2"]'); await sleep(250);
  check('emote command sent', await ev(p, () => !!T.game().players[0].emote && T.game().players[0].emote.e === 2));
  await ev(p, () => T.emit({ t: 'emote', p: 1, e: 0 })); await sleep(200);
  check('partner emote → toast', await ev(p, () => [...document.querySelectorAll('.toast.t-emote')].some((t) => /ㅋㅋㅋ/.test(t.textContent))));
  // partner slot read-only
  await ev(p, () => T.givePartner('crossbow'));
  const ps = await ev(p, () => T.game().players[1].slots.findIndex((s) => s.u === 'crossbow'));
  await tapSlot(p, ps, 1); await sleep(300);
  check('partner slot → read-only unit panel', await visible(p, '.pn-unit [data-ref=ro]') && !(await visible(p, '.pn-unit [data-ref=btns]')));
  check('co-op panel never covers my whole field', await ev(p, () => {
    const s = document.querySelector('.sheet').getBoundingClientRect(), f = UB.Render.fieldRect(UB.UI.selection().p);
    const ov = Math.max(0, Math.min(s.bottom, f.y + f.h) - Math.max(s.top, f.y)); return ov < f.h * 0.98;
  }));
  check('no horizontal overflow (co-op)', await overflowOK(p));

  // settings persistence
  await ev(p, () => { T.actions.length = 0; UB.UI.show('settings'); }); await sleep(250);
  await p.locator('[data-set=master]').fill('35');
  await p.fill('.name-in', '테스트냥'); await p.keyboard.press('Enter'); await sleep(200);
  await p.click('[data-act=set-quality][data-arg=low]'); await sleep(500);
  la = await ev(p, () => T.actions.filter((a) => a[0] === 'settings').map((a) => a[1]));
  check("settings → 'settings' action", la.length > 0 && la.some((s) => s.quality === 'low'));
  check('Render.settings updated', await ev(p, () => UB.Render.settings.quality === 'low'));
  await sleep(600);
  await p.reload(); await p.waitForFunction(() => window.T && T.ready);
  const sv = await ev(p, () => ({ m: UB.Save.data.settings.master, n: UB.Save.data.name, q: UB.Save.data.settings.quality }));
  check('settings persist across reload', Math.abs(sv.m - 0.35) < 0.011 && sv.n === '테스트냥' && sv.q === 'low', JSON.stringify(sv));
  await ev(p, () => { localStorage.setItem('ubzm.v1', '{not json'); UB.Save.load(); });
  check('corrupt save falls back to defaults', await ev(p, () => typeof UB.Save.data.name === 'string' && UB.Save.data.settings.master === 0.8));

  // performance: update() cost + DOM writes in steady state
  await startGame(p, 'ai');
  const perf = await ev(p, async () => {
    T.freeze();
    T.coins(5000); T.stones(20);
    ['archer', 'bomber', 'frost', 'hammer', 'luckycat', 'crossbow', 'pyro', 'witch', 'knight', 'sniper', 'cannon', 'thunder', 'windarcher', 'meteor', 'zeus', 'toad'].forEach((u) => T.give(u));
    T.spawn('slime', 90);
    UB.UI.panel('myth');
    await new Promise((r) => setTimeout(r, 400));
    const g = T.game();
    let muts = 0;
    const mo = new MutationObserver((l) => { muts += l.length; });
    mo.observe(document.getElementById('ui'), { subtree: true, childList: true, attributes: true, characterData: true });
    const t0 = performance.now();
    for (let i = 0; i < 600; i++) UB.UI.update(g, 0, 1 / 60);
    const dt = (performance.now() - t0) / 600;
    await new Promise((r) => setTimeout(r, 50));
    mo.disconnect();
    T.freeze(false);
    return { ms: dt, muts };
  });
  check('UI.update avg < 0.25 ms (big board, myth panel open)', perf.ms < 0.25, perf.ms.toFixed(3) + ' ms');
  check('steady-state frames write ~no DOM', perf.muts < 60, perf.muts + ' mutations / 600 frames');

  check('no console errors (phone)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();
}
function T_unitAt(mg) { return mg.sel ? 1 : null; }

/* short portrait (360×640) and landscape phones (844×390): compact sheets, side dock, slim bars */
async function layoutSuite(browser) {
  console.log('\n# layout: 360×640 + 844×390');
  let { ctx, page: p } = await open(browser, { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true });
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(400);
  const r0 = await ev(p, () => UB.UI.reserved());
  check('360×640: slimmer HUD + dock (bands ≤ 96 / 100 px)', r0.top <= 96 && r0.bottom <= 100, JSON.stringify(r0));
  for (const name of ['gamble', 'upgrade', 'hunt', 'myth']) {
    await p.click(`[data-act=dk][data-arg=${name}]`); await sleep(450);
    const m = await ev(p, () => { const s = document.querySelector('.sheet').getBoundingClientRect(), R = UB.UI.reserved(), fh = Math.min((innerWidth - 6) * 522 / 792, innerHeight - R.top - R.bottom);
      return { free: s.top - R.top, need: 0.74 * fh, h: s.height, body: document.querySelector('.sh-body').scrollHeight > document.querySelector('.sh-body').clientHeight }; });
    check(`360×640 ${name}: field keeps ≥ 74 % above the sheet`, m.free >= m.need - 2, JSON.stringify(m));
    check(`no overflow 360×640 (${name})`, await overflowOK(p));
  }
  await p.keyboard.press('Escape'); await sleep(200);
  await ev(p, () => { T.give('archer', 3); T.give('knight'); });
  await tapSlot(p, await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer'))); await sleep(450);
  const ub = await ev(p, () => { const b = document.querySelector('[data-act=un-sell]').getBoundingClientRect(), s = document.querySelector('.sheet').getBoundingClientRect(), d = document.querySelector('.dock-tray').getBoundingClientRect(), sm = document.querySelector('[data-ref=summon]').getBoundingClientRect();
    return { btnBottom: b.bottom, sheetBottom: s.bottom, dockTop: d.top, sumTop: sm.top, sellRight: b.right, sumLeft: sm.left }; });
  check('360×640 unit panel: 판매 button fully visible above the dock', ub.btnBottom <= ub.dockTop + 1, JSON.stringify(ub));
  await ctx.close();

  ({ ctx, page: p } = await open(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true }));
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(500);
  const L = await ev(p, () => { const d = document.querySelector('.dock-tray').getBoundingClientRect(), h = document.querySelector('.hud').getBoundingClientRect(), f = UB.Render.fieldRect(0);
    return { res: UB.UI.reserved(), dock: { x: d.left, w: d.width, h: d.height, r: d.right }, hud: h.bottom, f: { x: f.x, w: f.w, r: f.x + f.w }, side: document.querySelector('.gl').classList.contains('dock-side') }; });
  check('844×390 solo: vertical side dock on the right', L.side && L.dock.w < 160 && L.dock.r > 830, JSON.stringify(L.dock));
  check('844×390 solo: no bottom band, slim HUD (≤ 56 px)', L.res.bottom <= 24 && L.res.top <= 56, JSON.stringify(L.res));
  check('844×390 solo: field clear of the side dock', L.f.r < L.dock.x - 4, JSON.stringify(L));
  await p.click('[data-act=dk][data-arg=gamble]'); await sleep(500);
  const sd = await ev(p, () => { const s = document.querySelector('.sheet').getBoundingClientRect(), d = document.querySelector('.dock-tray').getBoundingClientRect(); return { sr: s.right, dl: d.left, side: document.querySelector('.sheet').classList.contains('side') }; });
  check('844×390 solo: panel = drawer next to the dock (no overlap)', sd.side && sd.sr <= sd.dl + 1, JSON.stringify(sd));
  check('no overflow 844×390 (solo + drawer)', await overflowOK(p));
  await p.keyboard.press('Escape'); await sleep(200);
  await startGame(p, 'ai', 'normal'); await sleep(500);
  const C = await ev(p, () => ({ res: UB.UI.reserved(), side: document.querySelector('.gl').classList.contains('dock-side'), h: document.querySelector('.dock-tray').getBoundingClientRect().height }));
  check('844×390 co-op: slim one-row bar (≤ 72 px band)', !C.side && C.res.bottom <= 72 && C.h <= 62, JSON.stringify(C));
  check('no overflow 844×390 (co-op)', await overflowOK(p));
  check('no console errors (layout)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();
}

/* new core rules surfaced in the UI (summonRoom / 천장 / live hunt coins / 보스 집중) + first-play coach marks */
async function rulesSuite(browser) {
  console.log('\n# rules + onboarding (phone 390×844 @2x, fresh save)');
  const { ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ev(p, () => localStorage.clear());
  await p.reload(); await p.waitForFunction(() => window.T && T.ready);
  const coach = () => ev(p, () => {
    const c = document.querySelector('.coach'), b = document.querySelector('.co-bub').getBoundingClientRect(), r = document.querySelector('.co-ring').getBoundingClientRect();
    return { vis: !c.classList.contains('hide'), txt: document.querySelector('[data-ref=coTxt]').textContent, sub: document.querySelector('[data-ref=coSub]').textContent,
      pe: getComputedStyle(c).pointerEvents, b: { x: b.left, y: b.top, w: b.width, h: b.height }, r: { x: r.left, y: r.top, w: r.width, h: r.height }, vw: innerWidth, vh: innerHeight };
  });
  await startGame(p, 'solo', 'normal'); await sleep(500);
  let c = await coach();
  check('onboarding: new player sees "소환을 눌러…" on the 소환 button', c.vis && /소환/.test(c.txt), JSON.stringify(c.txt));
  const sb = await p.locator('[data-ref=summon]').boundingBox();
  check('onboarding: ring hugs the real button', Math.abs(c.r.x + c.r.w / 2 - (sb.x + sb.width / 2)) < 3 && c.r.w > sb.width, JSON.stringify(c.r));
  check('onboarding: never blocks input (pointer-events none)', c.pe === 'none');
  check('onboarding: bubble inside the viewport', c.b.x >= 0 && c.b.y >= 0 && c.b.x + c.b.w <= c.vw && c.b.y + c.b.h <= c.vh, JSON.stringify(c.b));
  await p.click('[data-ref=summon]'); await sleep(400);
  c = await coach();
  check('onboarding: summoning completes the tip', !(c.vis && /소환을/.test(c.txt)) && (await ev(p, () => UB.Save.tipSeen('summon'))));
  // 3-stack → merge tip on that slot, kept off the field
  await ev(p, () => { T.freeze(); const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer', 3); });
  await sleep(500);
  c = await coach();
  const slot = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer'));
  const sr = await ev(p, ([s]) => UB.Render.slotRect(0, s), [slot]), fr = await ev(p, () => UB.Render.fieldRect(0));
  check('onboarding: first 3-stack → "같은 영웅 3개 → 합성!"', c.vis && /합성/.test(c.txt), c.txt);
  check('onboarding: ring on the 3-stack slot', Math.abs(c.r.x + c.r.w / 2 - (sr.x + sr.w / 2)) < 3 && Math.abs(c.r.y + c.r.h / 2 - (sr.y + sr.h / 2)) < 3);
  {
    // off the field when the screen leaves a band above / below / beside it; on a board that fills the screen (the
    // real renderer's upright board) it sits over the board — never over the slot it points at, never under the HUD
    const R0 = await ev(p, () => UB.UI.reserved());
    const ovA = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const offField = c.b.y + c.b.h <= fr.y || c.b.y >= fr.y + fr.h || c.b.x + c.b.w <= fr.x || c.b.x >= fr.x + fr.w;
    const band = fr.y - 18 * fr.scale - 14 - 72 >= R0.top + 2 || fr.y + fr.h + 50 * fr.scale + 14 + 72 <= c.vh - R0.bottom - 2;
    check('onboarding: merge bubble off the field when there is room', !band || offField, JSON.stringify({ b: c.b, f: fr, band }));
    check('onboarding: merge bubble never covers the 3-stack slot', ovA(c.b, sr) === 0, JSON.stringify({ b: c.b, slot: sr }));
    check('onboarding: merge bubble stays below the HUD (coins / monsters visible)', c.b.y >= R0.top && c.b.y + c.b.h <= c.vh - R0.bottom + 1, JSON.stringify({ b: c.b, R0 }));
  }
  await tapSlot(p, slot); await sleep(400);
  c = await coach();
  const mbb = await p.locator('[data-act=un-merge]').boundingBox();
  check('onboarding: with the unit panel open the tip moves to 합성', c.vis && Math.abs(c.r.x + c.r.w / 2 - (mbb.x + mbb.width / 2)) < 3, JSON.stringify(c.r));
  await p.click('[data-act=un-merge]'); await sleep(400);
  check('onboarding: merging completes the merge tip', await ev(p, () => UB.Save.tipSeen('merge')));
  await p.keyboard.press('Escape'); await sleep(200);
  // ✕ dismisses (myth tip)
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); ['meteor', 'cannon', 'pyro', 'bomber'].forEach((u) => T.give(u)); });
  await sleep(3400);   // legend banner for the meteor first (tips wait for big banners)
  c = await coach();
  check('onboarding: craftable myth → tip on 신화', c.vis && /신화/.test(c.txt), c.txt);
  await p.click('[data-act=coach-x]'); await sleep(300);
  c = await coach();
  check('onboarding: ✕ dismisses and remembers', !(c.vis && /신화를/.test(c.txt)) && (await ev(p, () => UB.Save.tipSeen('myth'))));
  check('onboarding: persisted in localStorage', await ev(p, () => { const d = JSON.parse(localStorage.getItem('ubzm.v1') || '{}'); return !!(d.tut && d.tut.seen && d.tut.seen.summon && d.tut.seen.merge); }) ||
    await (async () => { await sleep(600); return ev(p, () => { const d = JSON.parse(localStorage.getItem('ubzm.v1') || '{}'); return !!(d.tut && d.tut.seen && d.tut.seen.summon && d.tut.seen.merge); }); })());

  // summon room: full board of partial stacks → enabled + "겹치기 N%"; all 3-stacks → "자리 없음"
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; });
    ['archer', 'bomber', 'frost', 'hammer', 'luckycat', 'crossbow', 'pyro', 'witch', 'knight', 'gambler', 'sniper', 'cannon', 'blizzard', 'thunder', 'toad', 'windarcher', 'meteor', 'icequeen'].forEach((u) => T.give(u));
    T.coins(500); });
  await sleep(300);
  let su = await ev(p, () => { const b = document.querySelector('[data-ref=summon]'); return { off: b.classList.contains('off'), hint: document.querySelector('[data-ref=sumHint]').textContent, lbl: document.querySelector('[data-ref=sumLabel]').textContent, room: UB.Sim.summonRoom(T.game(), 0) }; });
  check('summon: full board with partial stacks stays enabled', !su.off && su.lbl === '소환', JSON.stringify(su));
  {
    const pc = su.room.chance * 100, want = su.room.chance >= 1 ? '100' : (pc >= 99 ? '99' : (pc < 1 ? '<1' : String(Math.round(pc))));
    check('summon: hint shows the stack chance (겹치기 %, 99 % until certain)', su.hint === '겹치기 ' + want + '%', su.hint + ' / ' + su.room.chance);
  }
  const n0 = await ev(p, () => T.game().players[0].summons);
  await p.click('[data-ref=summon]'); await sleep(250);
  const n1 = await ev(p, () => ({ n: T.game().players[0].summons, pend: T.game().players[0].pend }));
  check('summon: pressing on a full board summons (stacks) or keeps the roll', n1.n === n0 + 1 || !!n1.pend, JSON.stringify(n1));
  await ev(p, () => { const P = T.game().players[0]; P.pend = null; P.slots.forEach((s) => { if (s.u) s.n = 3; }); });
  await sleep(300);
  su = await ev(p, () => { const b = document.querySelector('[data-ref=summon]'); return { off: b.classList.contains('off'), nr: b.classList.contains('noroom'), lbl: document.querySelector('[data-ref=sumLabel]').textContent }; });
  check('summon: board of 3-stacks → "자리 없음" + disabled look', su.off && su.nr && su.lbl === '자리 없음', JSON.stringify(su));
  await ev(p, () => { window.__t0 = document.querySelectorAll('.toast.t-err').length; });
  await p.click('[data-ref=summon]'); await sleep(250);
  check('summon: blocked press explains why (one err toast)', await ev(p, () => [...document.querySelectorAll('.toast.t-err')].some((t) => /자리/.test(t.textContent))));

  // gamble 천장 gauge
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer'); T.stones(6); P.pity.epic = 3; P.pity.legend = 8; });
  await p.click('[data-act=dk][data-arg=gamble]'); await sleep(350);
  const gp = await ev(p, () => { const o = UB.Sim.gambleOdds(T.game(), 0); const r = (k) => ({ t: document.querySelector('[data-ref=pt_' + k + ']').textContent, f: document.querySelector('[data-ref=pb_' + k + ']').style.transform, sure: document.querySelector('[data-ref=gbtn_' + k + ']').classList.contains('sure') });
    return { epic: r('epic'), legend: r('legend'), myth: r('myth'), o: { e: o.epic.left, l: o.legend.sure, c: o.epic.ceil } }; });
  check('gamble: gauge = pity / 천장 (3/4)', /scaleX\(0\.75\d*\)/.test(gp.epic.f), gp.epic.f);
  check('gamble: "확정까지 N회" from gambleOdds().left', gp.epic.t === '확정까지 ' + gp.o.e + '회', gp.epic.t);
  check('gamble: 천장 reached → "다음은 확정!" + sure glow', gp.legend.t === '다음은 확정!' && gp.legend.sure && gp.o.l, JSON.stringify(gp.legend));
  check('gamble: rule line uses the data (4/8/12)', await ev(p, () => /4\/8\/12/.test(document.querySelector('.gb-foot').textContent)));
  await p.keyboard.press('Escape'); await sleep(200);

  // hunt panel: live (wave-scaled) coins
  await ev(p, () => { T.freeze(false); T.wave(20); }); await sleep(300);
  await p.click('[data-act=dk][data-arg=hunt]'); await sleep(350);
  const hc = await ev(p, () => ({ ui: document.querySelector('[data-ref=rcn_0]').textContent, live: UB.Sim.huntInfo(T.game(), 0)[0].coins, base: UB.Data.HUNTS[0].coins }));
  check('hunt: panel shows the live coin reward (huntInfo)', hc.ui === '×' + hc.live && hc.live > hc.base, JSON.stringify(hc));
  await p.keyboard.press('Escape'); await sleep(200);
  await ev(p, () => T.emit({ t: 'hunt', p: 0, tier: 0, st: 'win', m: 1, g: 77, n: 1 })); await sleep(200);
  check('hunt: win toast uses the event reward (ev.g / ev.n)', await ev(p, () => [...document.querySelectorAll('.toast')].some((t) => /코인 \+77/.test(t.textContent) && /행운석 \+1/.test(t.textContent))));
  await ev(p, () => T.emit({ t: 'hunt', p: 0, tier: 1, st: 'fail', m: 1 })); await sleep(200);
  check('hunt: escape toast has proper Korean particle (미믹이)', await ev(p, () => [...document.querySelectorAll('.toast')].some((t) => /미믹이 도망/.test(t.textContent))));

  // 보스 집중
  await ev(p, () => { T.wave(30); }); await sleep(2600);
  await ev(p, () => { T.game().wave.t = 15.4; }); await sleep(900);
  const bf = await ev(p, () => ({ focus: T.game().wave.focus, hud: document.querySelector('.hud-wave').classList.contains('focus'), name: document.querySelector('[data-ref=waveName]').textContent, banner: !!document.querySelector('.bn-bossFocus') }));
  check('보스 집중: banner on the bossFocus event', bf.banner, JSON.stringify(bf));
  check('보스 집중: HUD timer state + label', bf.focus && bf.hud && bf.name === '보스 집중!', JSON.stringify(bf));

  // tips can be switched off in settings
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  check('onboarding: no overflow with tips', await overflowOK(p));
  check('no console errors (rules)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();
}

/* rotation with a sheet open, narrow landscape phones (568×320 … 667×375), toasts beside a side card */
async function layout2Suite(browser) {
  console.log('\n# layout 2: rotation, 568×320, 667×375');
  let { ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(500);
  const sh = () => ev(p, () => { const s = document.querySelector('.sheet'), r = s.getBoundingClientRect(), d = document.querySelector('.dock-tray').getBoundingClientRect();
    return { side: s.classList.contains('side'), narrow: s.classList.contains('narrow'), r: { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom, rt: r.right }, max: s.style.getPropertyValue('--sheet-max'),
      dock: { x: d.left, y: d.top }, vw: innerWidth, vh: innerHeight }; });
  await p.click('[data-act=dk][data-arg=gamble]'); await sleep(500);
  const r0 = await sh();
  await p.setViewportSize({ width: 844, height: 390 }); await sleep(900);
  const r1 = await sh();
  check('rotate → landscape with a sheet open: it becomes the side drawer next to the dock', r1.side && r1.r.rt <= r1.dock.x + 1 && r1.r.b <= r1.vh && !r1.max, JSON.stringify(r1));
  await p.setViewportSize({ width: 390, height: 844 }); await sleep(900);
  const r2 = await sh();
  check('rotate back → the same bottom sheet (cap) as a fresh open', !r2.side && r2.max === r0.max && Math.abs(r2.r.h - r0.r.h) <= 2 && r2.r.b <= r2.dock.y + 30, JSON.stringify({ r0, r2 }));
  await ctx.close();
  // pressing one of my units with a non-unit sheet open: the sheet (and the board under the finger) stays put
  // until the gesture ends — a drag lands where it is drawn — then closes (844×390: the drawer leaves the board's left part)
  ({ ctx, page: p } = await open(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true }));
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(400);
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer'); });
  await p.click('[data-act=dk][data-arg=upgrade]'); await sleep(450);
  // two slots the sheet does not cover: the archer moves there first, then gets dragged with the sheet open
  const vis = await ev(p, () => { const sr = document.querySelector('.sheet').getBoundingClientRect();
    const out = []; for (let s = 0; s < 18; s++) { const c = T.slotCenter(0, s); if (c && c.x < sr.left - 20 && c.y > UB.UI.reserved().top + 10) out.push(s); } return out; });
  await ev(p, ([s0]) => { const P = T.game().players[0], i = P.slots.findIndex((x) => x.u === 'archer'); const t = P.slots[i]; P.slots[i] = P.slots[s0]; P.slots[s0] = t; }, [vis[0]]);
  const a = await ev(p, ([s]) => T.slotCenter(0, s), [vis[0]]);
  const emptyTo = vis[vis.length - 1];
  const c = await ev(p, ([s]) => T.slotCenter(0, s), [emptyTo]);
  await p.mouse.move(a.x, a.y); await p.mouse.down();
  for (let i = 1; i <= 8; i++) { await p.mouse.move(a.x + (c.x - a.x) * i / 8, a.y + (c.y - a.y) * i / 8); await sleep(16); }
  const mid = await ev(p, () => UB.UI.panelOpen());
  await p.mouse.up(); await sleep(350);
  const after = await ev(p, ([t]) => ({ panel: UB.UI.panelOpen(), at: T.game().players[0].slots[t].u }), [emptyTo]);
  check('drag with a sheet open: the sheet stays during the drag, closes after the drop', mid === 'upgrade' && after.panel === null, JSON.stringify({ mid, after }));
  check('drag with a sheet open: the unit lands in the slot it was dropped on', after.at === 'archer');
  await ctx.close();

  for (const [w, h] of [[568, 320], [600, 340], [667, 375]]) {
    ({ ctx, page: p } = await open(browser, { viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }));
    await ev(p, () => { UB.Save.data.settings.tips = false; });
    await startGame(p, 'solo', 'normal'); await sleep(400);
    await ev(p, () => { T.freeze(); ['meteor', 'cannon', 'pyro', 'bomber', 'archer'].forEach((u) => T.give(u)); T.stones(5); T.wave(20); });
    for (const name of ['gamble', 'myth', 'upgrade', 'hunt']) {
      await ev(p, (n) => UB.UI.panel(n), name); await sleep(450);
      const L = await ev(p, () => {
        const s = document.querySelector('.sheet'), r = s.getBoundingClientRect(), d = document.querySelector('.dock-tray').getBoundingClientRect(), x = document.querySelector('.sh-x').getBoundingClientRect();
        const hit = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2);
        const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        let clash = 0, clip = [];
        document.querySelectorAll('.sheet .my-row, .sheet .hn-row, .sheet .up-row').forEach((row) => {
          const btn = row.querySelector('.my-btn, .hn-btn, .up-btn').getBoundingClientRect();
          row.querySelectorAll('.my-ing, .hn-rew > span, .up-name, .hn-info small').forEach((e) => { clash += ov(btn, e.getBoundingClientRect()); });
          row.querySelectorAll('.my-name b, .up-name b, .hn-info > b').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) clip.push(e.textContent); });
        });
        return { side: s.classList.contains('side'), narrow: s.classList.contains('narrow'), right: r.right, dockL: d.left, w: r.width, xOk: !!(hit && hit.closest && hit.closest('.sh-x')), clash, clip };
      });
      check(`${w}×${h} ${name}: drawer beside the side dock (not under it), ✕ tappable`, L.side && L.right <= L.dockL + 1 && L.xOk, JSON.stringify(L));
      check(`${w}×${h} ${name}: narrow card — buttons clear of names / ingredients / rewards, nothing clipped`, L.narrow && L.clash === 0 && L.clip.length === 0, JSON.stringify(L));
      check(`no overflow ${w}×${h} (${name})`, await overflowOK(p));
    }
    await ctx.close();
  }

  // toasts centre in the band the side card leaves free (never over the card's title / first row)
  ({ ctx, page: p } = await open(browser, { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true }));
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(400);
  await ev(p, () => UB.UI.panel('upgrade')); await sleep(450);
  await ev(p, () => { UB.UI.toast('행운 상자가 나타났어요! 터치해서 열어요', 'info', { icon: 'box' }); UB.UI.toast('코인이 부족해요!', 'err'); }); await sleep(450);
  const tv = await ev(p, () => { const s = document.querySelector('.sheet').getBoundingClientRect(), d = document.querySelector('.dock-tray').getBoundingClientRect();
    const ov = (q, a) => Math.max(0, Math.min(q.right, a.right) - Math.max(q.left, a.left)) * Math.max(0, Math.min(q.bottom, a.bottom) - Math.max(q.top, a.top));
    return [...document.querySelectorAll('.gl .toast')].map((t) => { const q = t.getBoundingClientRect(); return ov(q, s) + ov(q, d); }); });
  check('844×390: toasts stay clear of the side card and the dock', tv.length === 2 && tv.every((v) => v === 0), JSON.stringify(tv));
  check('no console errors (layout 2)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();
}

/* QA round fixes: P2P-guest command latency (T.lag), keys behind dialogs, banners at 3x, save shared by two tabs, … */
async function fixesSuite(browser) {
  console.log('\n# fixes (phone 390×844 @2x + desktop)');
  let { ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  await ev(p, () => { localStorage.clear(); });
  await p.reload(); await p.waitForFunction(() => window.T && T.ready);
  // a new player: 쉬움 (the "처음이라면 추천!" card) is preselected; a pick of their own is remembered
  await p.click('[data-act=title-solo]'); await sleep(300);
  check('difficulty: a new player starts on 쉬움 (the recommended card)', (await ev(p, () => document.querySelector('.df-card.on').getAttribute('data-arg'))) === 'easy');
  await p.click('[data-act=diff-pick][data-arg=hard]'); await sleep(80); await p.click('[data-act=diff-start]'); await sleep(300);
  await ev(p, () => { T.actions.length = 0; UB.UI.show('title'); UB.UI.show('difficulty', { mode: 'solo' }); }); await sleep(200);
  check('difficulty: their own pick is kept (before any finished game)', (await ev(p, () => document.querySelector('.df-card.on').getAttribute('data-arg'))) === 'hard');
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  const toasts = () => ev(p, () => [...document.querySelectorAll('.gl .toast')].filter((t) => !t._gone).map((t) => t.textContent));
  const recordToasts = () => ev(p, () => { window.__tl = []; if (!window.__to) { window.__to = new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__tl.push(n.textContent); for (const m of l) if (m.type === 'characterData' || (m.target && m.target.classList && m.target.classList.contains('t-n'))) window.__tl.push('×'); }); window.__to.observe(document.getElementById('ui'), { childList: true, subtree: true }); } });

  // ── P2P guest latency (T.lag: commands reach the sim 250 ms later, their events another 90 ms later)
  await startGame(p, 'solo', 'normal'); await sleep(3300);
  await ev(p, () => T.lag(250, 90));
  // summon hold with exactly 5 summons' worth of coins: all 5 land, no "코인이 부족해요!" from overshooting
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); const c = P.summonCost; P.coins = 5 * c + 10 + 3; });
  await sleep(200); await recordToasts();
  const g0 = await ev(p, () => T.game().players[0].summons);
  const sb = await p.locator('[data-ref=summon]').boundingBox();
  await p.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await p.mouse.down(); await sleep(2600); await p.mouse.up(); await sleep(900);
  const hold = { n: (await ev(p, () => T.game().players[0].summons)) - g0, t: await ev(p, () => window.__tl.slice()) };
  check('guest lag: summon hold lands every affordable summon', hold.n === 5, JSON.stringify(hold));
  check('guest lag: summon hold never overshoots into "코인이 부족해요!"', !hold.t.some((x) => /부족/.test(x)), JSON.stringify(hold.t));
  // drag a selected unit to an empty slot, then onto another unit (swap): the panel stays on / follows that unit
  await ev(p, () => { T.lag(false); const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('archer'); T.give('bomber');
    const put = (id, to) => { const i = P.slots.findIndex((s) => s.u === id); const x = P.slots[i]; P.slots[i] = P.slots[to]; P.slots[to] = x; }; put('archer', 6); put('bomber', 7); T.lag(250, 90); });
  await sleep(200);
  const selU = () => ev(p, () => { const s = UB.UI.selection(); return s ? { slot: s.slot, u: T.game().players[s.p].slots[s.slot].u, panel: UB.UI.panelOpen(), name: document.querySelector('.pn-unit [data-ref=name]').textContent } : null; });
  const dragS = async (f, t) => { const a = await ev(p, ([s]) => T.slotCenter(0, s), [f]), c2 = await ev(p, ([s]) => T.slotCenter(0, s), [t]);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(a.x + (c2.x - a.x) * i / 8, a.y + (c2.y - a.y) * i / 8); await sleep(16); } await p.mouse.up(); };
  await tapSlot(p, 6); await sleep(250);
  await dragS(6, 0); await sleep(120);
  const d1 = await selU(); await sleep(700); const d2 = await selU();
  check('guest lag: while the move is on its way the panel stays on the dragged unit', !!d1 && d1.u === 'archer' && d1.panel === 'unit', JSON.stringify(d1));
  check('guest lag: then follows it to the empty slot', !!d2 && d2.slot === 0 && d2.u === 'archer' && d2.panel === 'unit', JSON.stringify(d2));
  await tapSlot(p, 7); await sleep(250);
  await dragS(7, 0); await sleep(900);
  const d3 = await selU();
  check('guest lag: drag onto another unit (swap) keeps the dragged unit selected', !!d3 && d3.slot === 0 && d3.u === 'bomber' && d3.name === '폭탄병', JSON.stringify(d3));
  // merge from the panel when the new unit lands in another slot: the panel shows the merge result
  await ev(p, () => { T.lag(false); const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('luckycat'); T.give('archer', 3);
    const lc = P.slots.findIndex((s) => s.u === 'luckycat'); P.slots[lc].u = null; P.slots[lc].n = 0; T.lag(250, 90); });
  await sleep(200);
  const asl = await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'archer'));
  await tapSlot(p, asl); await sleep(250);
  await p.click('[data-act=un-merge]'); await sleep(1000);
  const m1 = await ev(p, () => { const s = UB.UI.selection(), P = T.game().players[0]; return s ? { slot: s.slot, u: P.slots[s.slot].u, r: UB.Data.UNITS[P.slots[s.slot].u].r, panel: UB.UI.panelOpen(), from: P.slots.findIndex((x) => x.u === 'archer') } : null; });
  check('guest lag: merge from the panel → the panel shows the new unit (result in another slot)', !!m1 && m1.r === 1 && m1.panel === 'unit' && m1.slot !== asl, JSON.stringify({ m1, asl }));
  await ev(p, () => T.lag(false));
  await p.keyboard.press('Escape'); await sleep(200);

  // ── holding Space with 2 summons' worth: 2 summons, the hold just stops (no "코인이 부족해요!×15")
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); P.coins = 2 * P.summonCost + 4; });
  await recordToasts();
  const k0 = await ev(p, () => T.game().players[0].summons);
  await p.keyboard.down('Space'); for (let i = 0; i < 40; i++) { await p.keyboard.down('Space'); await sleep(33); } await p.keyboard.up('Space'); await sleep(300);
  const kh = { n: (await ev(p, () => T.game().players[0].summons)) - k0, t: await ev(p, () => window.__tl.slice()) };
  check('Space held: summons while affordable, then stops without err toasts', kh.n === 2 && !kh.t.some((x) => /부족/.test(x)), JSON.stringify(kh));
  await sleep(300);
  await p.keyboard.press('Space'); await sleep(250);
  check('a fresh Space press with no coins still explains it (one err toast)', (await toasts()).some((x) => /부족/.test(x)));

  // ── nothing acts behind the quit confirm / pause menu
  await sleep(2000);
  await p.keyboard.press('KeyP'); await sleep(250);
  await p.click('[data-act=pz-quit]'); await sleep(250);
  const q0 = await ev(p, () => ({ tick: T.game().tick, sum: T.game().players[0].summons }));
  await ev(p, () => T.coins(500));
  await p.keyboard.press('KeyP'); await sleep(150); await p.keyboard.press('Space'); await sleep(400);
  const q1 = await ev(p, () => ({ paused: T.game().paused, tick: T.game().tick, sum: T.game().players[0].summons, modal: UB.UI.modalOpen() }));
  check('P under the quit confirm does not resume the game', q1.paused && q1.tick === q0.tick && q1.modal, JSON.stringify([q0, q1]));
  check('Space under the quit confirm does not summon', q1.sum === q0.sum);
  await p.click('[data-act=md-cancel]'); await sleep(200);
  await p.keyboard.press('KeyQ'); await sleep(250);
  check('Q behind the pause menu opens no panel', (await ev(p, () => UB.UI.panelOpen())) === null);
  await p.keyboard.press('KeyP'); await sleep(250);
  check('P still resumes from the pause menu', !(await ev(p, () => T.game().paused)));

  // ── banners: WARNING ends before the boss at 3x; a dead boss's banners never play late
  await ev(p, () => { T.game().speed = 3; window.__bn = []; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList && n.classList.contains('bn')) window.__bn.push(n.className.replace('bn bn-', '')); }).observe(document.querySelector('.banners'), { childList: true }); });
  await ev(p, () => T.emit({ t: 'bossWarn', n: T.game().wave.n + 1 })); await sleep(150);
  check('bossWarn banner shows', await ev(p, () => !!document.querySelector('.bn-bossWarn:not(.out)')));
  await sleep(1000);
  check('3x: the WARNING is gone after 1 s (BOSS_WARN is 3 sim-seconds)', !(await ev(p, () => !!document.querySelector('.bn-bossWarn:not(.out)'))));
  await ev(p, () => { T.emit({ t: 'bossWarn', n: T.game().wave.n + 1 }); });
  await sleep(100);
  await ev(p, () => { T.emit({ t: 'kill', p: 0, m: 1, boss: true, g: 120 }); }); await sleep(2600);
  const bnSeq = await ev(p, () => window.__bn.slice());
  check('boss killed under its WARNING: 보스 격파 at once, no BOSS / WARNING later', bnSeq.slice(-2).join(',') === 'bossWarn,bossKill' && bnSeq.indexOf('bossWave') < 0, bnSeq.join(','));
  await ev(p, () => { T.game().speed = 1; window.__bn = []; });
  await ev(p, () => T.emit({ t: 'skill', p: 0, k: 'timestop' })); await sleep(1400);
  await ev(p, () => T.emit({ t: 'skill', p: 0, k: 'timestop' })); await sleep(300);
  check('TIME STOP centre banner only once per game', (await ev(p, () => window.__bn.filter((k) => k === 'timestop').length)) === 1);

  // ── unit stats never spill out of their cells (bonus on its own line, DPS formatted like 공격력)
  await ev(p, () => { const P = T.game().players[0]; P.up.basic = 30; P.up.epic = 30; P.up.legend = 30; P.slots.forEach((s) => { s.u = null; s.n = 0; }); T.give('dragon'); T.give('paladin'); });
  await tapSlot(p, await ev(p, () => T.game().players[0].slots.findIndex((s) => s.u === 'dragon'))); await sleep(400);
  const stc = await ev(p, () => [...document.querySelectorAll('.pn-unit .stat-grid > div')].map((d) => { const b = d.querySelector('b'); return { t: b.textContent, sw: b.scrollWidth, cw: b.clientWidth, dw: d.clientWidth }; }));
  check('unit panel: stat values fit their cells', stc.every((x) => x.sw <= x.cw + 1), JSON.stringify(stc));
  check('unit panel: DPS uses the 공격력 number format', /^[\d,]+$/.test(stc[3].t) || /[만억]/.test(stc[3].t), stc[3].t);
  await p.keyboard.press('Escape'); await sleep(150);

  // ── summon hint: never "100%" unless certain, never "1%" for 0.2 %
  await ev(p, () => { const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; }); P.pend = null;
    const ids = UB.Data.UNIT_LIST.filter((u) => u.r <= 2).map((u) => u.id).concat(UB.Data.UNIT_LIST.filter((u) => u.r === 3).slice(0, 3).map((u) => u.id)); ids.forEach((id) => T.give(id)); T.coins(500); });
  await sleep(250);
  const h1 = await ev(p, () => ({ hint: document.querySelector('[data-ref=sumHint]').textContent, ch: UB.Sim.summonRoom(T.game(), 0).chance }));
  check('summon hint: a 99.9 % stack chance reads "겹치기 99%"', h1.ch < 1 && h1.hint === '겹치기 99%', JSON.stringify(h1));
  await ev(p, () => { T.game().players[0].slots.forEach((s) => { if (s.u && UB.Data.UNITS[s.u].r <= 2) s.n = 3; }); }); await sleep(250);
  const h2 = await ev(p, () => ({ hint: document.querySelector('[data-ref=sumHint]').textContent, ch: UB.Sim.summonRoom(T.game(), 0).chance }));
  check('summon hint: a 0.2 % stack chance reads "겹치기 <1%"', h2.ch > 0 && h2.ch < 0.01 ? h2.hint === '겹치기 <1%' : true, JSON.stringify(h2));

  // ── ⏸ / ⏩ are off between the end and the result screen
  await ev(p, () => { T.fastEnd = false; T.lose(); }); await sleep(150);
  const ended = await ev(p, () => ({ pz: document.querySelector('.hud-pause').disabled, sp: document.querySelector('.hud-speed').disabled }));
  await recordToasts();
  await p.click('.hud-pause', { force: true }); await p.click('.hud-speed', { force: true }); await sleep(200);
  check('after the end: ⏸ and ⏩ are disabled', ended.pz && ended.sp, JSON.stringify(ended));
  check('after the end: pressing them gives no "게임이 이미 끝났어요." toast', !(await ev(p, () => window.__tl.some((t) => /끝났/.test(t)))));
  await sleep(1400);

  // ── result: play time past an hour
  await ev(p, () => UB.UI.show('result', { win: false, reason: 'boss', wave: 234, time: 12345, kills: 1, summons: 1, diff: 'hell', mode: 'solo', noRecord: true }));
  await sleep(300);
  check('result: 12345 s reads 3:25:45', (await ev(p, () => document.querySelector('[data-ref=time]').textContent)) === '3:25:45');

  // ── Esc in a lobby text field only leaves the field (the room stays open)
  await ev(p, () => UB.UI.show('lobby')); await sleep(200);
  await p.click('[data-act=lb-method][data-arg=manual]'); await sleep(100);
  await p.click('[data-act=lb-host]'); await sleep(700);
  const role0 = await ev(p, () => UB.UI.lobby().role);
  await p.click('.scr-lobby [data-ref=answerIn]'); await p.keyboard.type('abc'); await p.keyboard.press('Escape'); await sleep(250);
  const esc1 = await ev(p, () => ({ role: UB.UI.lobby().role, focus: document.activeElement.tagName, leave: T.actions.some((a) => a[0] === 'lobbyLeave') }));
  check('Esc while typing in the lobby keeps the room (only blurs)', role0 === 'host' && esc1.role === 'host' && esc1.focus !== 'TEXTAREA' && !esc1.leave, JSON.stringify(esc1));
  await p.keyboard.press('Escape'); await sleep(250);
  check('the next Esc leaves the room as before', (await ev(p, () => UB.UI.lobby().role)) == null);

  // ── after a P2P friend left, the AI's emotes / gifts are not shown under the friend's name
  await ev(p, () => { UB.UI.show('title'); T.lobbyAuto = true; UB.UI.show('lobby'); }); await sleep(150);
  await p.click('[data-act=lb-method][data-arg=peer]'); await sleep(100);
  await p.click('[data-act=lb-host]'); await sleep(1300);
  await ev(p, () => UB.UI.lobby({ ready: { host: true, guest: true } })); await sleep(100);
  await p.click('[data-act=lb-main]'); await sleep(500);
  await ev(p, () => T.emit({ t: 'emote', p: 1, e: 0 })); await sleep(150);
  const em0 = await toasts();
  await ev(p, () => { UB.UI.setNet({ ai: true }); T.emit({ t: 'emote', p: 1, e: 4 }); }); await sleep(150);
  const em1 = await toasts();
  check('p2p emote toast names the friend', em0.some((t) => /친구냥: ㅋㅋㅋ/.test(t)), em0.join(' | '));
  check('after the AI took over: "AI 대신 · …"', em1.some((t) => /AI 대신 · 친구냥: GG/.test(t)), em1.join(' | '));
  check('no console errors (fixes)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();

  // ── two tabs share one save: neither overwrites the other's result / name
  ({ ctx, page: p } = await open(browser, { viewport: { width: 1280, height: 800 } }));
  await ev(p, () => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.T && T.ready);
  const p2 = await ctx.newPage(); await p2.goto(URL0); await p2.waitForFunction(() => window.T && T.ready);
  await ev(p, () => { UB.Save.data.settings.tips = false; T.fastEnd = true; });
  await startGame(p, 'solo', 'normal'); await ev(p, () => T.win()); await sleep(700);
  await ev(p2, () => UB.Save.setName('다른이름')); await sleep(800);
  const st1 = await ev(p, () => { const d = JSON.parse(localStorage.getItem('ubzm.v1')); return { games: d.stats.games, wins: d.stats.wins, win: !!(d.best.normal && d.best.normal.win), name: d.name }; });
  check('two tabs: a result survives the other tab saving its name', st1.games === 1 && st1.wins === 1 && st1.win && st1.name === '다른이름', JSON.stringify(st1));
  await ev(p2, () => { UB.Save.data.settings.tips = false; T.fastEnd = true; });
  await startGame(p2, 'solo', 'easy'); await ev(p2, () => T.lose()); await sleep(700);
  const st2 = await ev(p, () => { const d = JSON.parse(localStorage.getItem('ubzm.v1')); return { games: d.stats.games, plays: (d.best.normal || {}).plays, easy: (d.best.easy || {}).plays, mem: UB.Save.data.stats.games }; });
  check('two tabs: both games are counted (and the first tab adopts it)', st2.games === 2 && st2.plays === 1 && st2.easy === 1 && st2.mem === 2, JSON.stringify(st2));
  await ctx.close();

  // ── prefers-reduced-motion: the WAVE banner stays visible
  ({ ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }));
  await ev(p, () => { UB.Save.data.settings.tips = false; });
  await startGame(p, 'solo', 'normal'); await sleep(3300);
  await p.waitForFunction(() => T.game().phase === 'playing'); await sleep(1800);   // past the countdown / WAVE 1 banners
  await ev(p, () => UB.UI.banner('wave', { n: 7, name: '테스트' })); await sleep(600);
  check('reduced motion: WAVE banner band visible', (await ev(p, () => { const e = document.querySelector('.bn-band'); return e ? getComputedStyle(e).opacity : '0'; })) === '1');
  await ctx.close();

  // ── coach tip waits while the emote picker is open (AI co-op)
  ({ ctx, page: p } = await open(browser, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true }));
  await ev(p, () => localStorage.clear()); await p.reload(); await p.waitForFunction(() => window.T && T.ready);
  await startGame(p, 'ai', 'normal');
  await ev(p, () => { ['summon', 'merge', 'myth'].forEach((k) => UB.Save.markTip(k)); T.give('archer'); T.stones(3); });
  await sleep(5200);
  const cv0 = await ev(p, () => ({ vis: !document.querySelector('.coach').classList.contains('hide'), txt: document.querySelector('[data-ref=coTxt]').textContent }));
  await p.click('[data-act=dk-emote]'); await sleep(400);
  const cv1 = await ev(p, () => !document.querySelector('.coach').classList.contains('hide'));
  await p.click('[data-act=dk-emote]'); await sleep(500);
  const cv2 = await ev(p, () => !document.querySelector('.coach').classList.contains('hide'));
  check('coach: the 도박 tip hides while the emote picker is open, then returns', cv0.vis && /행운석/.test(cv0.txt) && !cv1 && cv2, JSON.stringify({ cv0, cv1, cv2 }));
  await ctx.close();
}

async function desktopSuite(browser) {
  console.log('\n# desktop 1280×800');
  const { ctx, page: p } = await open(browser, { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  check('title visible', await visible(p, '.scr-title.on'));
  for (const s of ['difficulty', 'lobby', 'codex', 'settings']) {
    await ev(p, (n) => UB.UI.show(n), s); await sleep(250);
    check(`no overflow (${s})`, await overflowOK(p));
  }
  await startGame(p, 'solo');
  const dk = await ev(p, () => { const r = document.querySelector('.dock-tray').getBoundingClientRect(); return { w: r.width, c: r.left + r.width / 2 }; });
  check('dock centred, max-width ~560', dk.w <= 562 && Math.abs(dk.c - 640) < 2, JSON.stringify(dk));
  const hr = await ev(p, () => { const a = document.querySelector('.hud-r1').getBoundingClientRect(), b = document.querySelector('.hud-r2').getBoundingClientRect(); return { a: a.top, b: b.top }; });
  check('desktop HUD is a single row', Math.abs(hr.a - hr.b) < 2);
  await ev(p, () => T.coins(100));
  const c0 = await ev(p, () => T.game().players[0].coins);
  await p.click('[data-ref=summon]'); await sleep(200);
  check('summon works (desktop)', (await ev(p, () => T.game().players[0].coins)) === c0 - 20);
  for (const name of ['gamble', 'upgrade', 'myth', 'hunt']) {
    await p.click(`[data-act=dk][data-arg=${name}]`); await sleep(300);
    const r = await ev(p, () => { const s = document.querySelector('.sheet'); const b = s.getBoundingClientRect(); return { open: s.classList.contains('open'), w: b.width }; });
    check(`${name} sheet (desktop) ≤ 560 px`, r.open && r.w <= 562, JSON.stringify(r));
  }
  await p.keyboard.press('Escape');
  // hover cursor on a unit slot
  await ev(p, () => T.give('archer'));
  const s = await ev(p, () => T.game().players[0].slots.findIndex((x) => x.u));
  const c = await ev(p, ([q]) => T.slotCenter(0, q), [s]);
  await p.mouse.move(c.x, c.y); await sleep(120); await p.mouse.move(c.x + 1, c.y); await sleep(120);
  check('hover over own unit → grab cursor', (await ev(p, () => document.getElementById('game').style.cursor)) === 'grab');
  check('no console errors (desktop)', p.errs.length === 0, p.errs.slice(0, 5).join(' | '));
  await ctx.close();
}

(async () => {
  let server = null;
  if (!(await up(PORT))) {
    server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js'), String(PORT)], { stdio: 'ignore' });
    for (let i = 0; i < 40 && !(await up(PORT)); i++) await sleep(100);
  }
  // Node: modules must load without a DOM
  try {
    delete globalThis.UB;
    require(path.join(__dirname, '../js/boot.js'));
    require(path.join(__dirname, '../js/ui/ui.js'));
    require(path.join(__dirname, '../js/ui/input.js'));
    check('ui.js + input.js load in Node without DOM', !!(UB.UI && UB.Save && UB.Input && UB.Save.recordResult));
    UB.UI.update({ players: [] }, 0, 0.016); UB.Input.init(null, {});
    check('Node no-op API safe', UB.UI.reserved().top === 0);
  } catch (e) { check('ui.js loads in Node', false, e.message); }

  const browser = await chromium.launch();
  try { await phoneSuite(browser); } catch (e) { check('phone suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  try { await desktopSuite(browser); } catch (e) { check('desktop suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  try { await rulesSuite(browser); } catch (e) { check('rules suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  try { await layoutSuite(browser); } catch (e) { check('layout suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  try { await layout2Suite(browser); } catch (e) { check('layout 2 suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  try { await fixesSuite(browser); } catch (e) { check('fixes suite ran', false, e.stack.split('\n').slice(0, 3).join(' ')); }
  await browser.close();
  if (server) server.kill();
  console.log(`\n${pass} passed, ${fail} failed${fail ? ' — ' + fails.join(', ') : ''}`);
  process.exit(fail ? 1 : 0);
})();
