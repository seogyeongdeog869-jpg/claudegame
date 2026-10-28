#!/usr/bin/env node
/* UI screenshot tour — every screen, panel, banner and state at phone (390×844 @2x) and desktop (1280×800).
 * Usage: node tests/ui-shots.js [port=8103] [outDir=$TMPDIR/ubzm-ui-shots] [--only phone|desktop] [--filter name] [--real]
 *        --real: use js/render/renderer.js instead of the harness stub renderer
 * Starts tools/serve.js on the port if nothing is listening. Exits 1 on console errors / page errors / overflow. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const ONLY = flag('--only'), FILTER = flag('--filter');
const REAL = args.includes('--real'); if (REAL) args.splice(args.indexOf('--real'), 1);
const PORT = +(args[0] || 8103);
const OUT = args[1] || path.join(os.tmpdir(), 'ubzm-ui-shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = `http://localhost:${PORT}/dev/ui-test.html?mute=1${REAL ? '' : '&stub=1'}`;

function up(port) {
  return new Promise((res) => { const r = http.get({ host: 'localhost', port, path: '/' }, () => res(true)); r.on('error', () => res(false)); r.end(); });
}

const VIEWS = [
  { name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  { name: 'desktop', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  // extra phones (only with --only short|land): compact sheets, side dock / slim co-op bar
  { name: 'short', viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, optional: true },
  { name: 'land', viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, optional: true }
];

// helpers run in page
const H = {
  click: (p, sel) => p.click(sel),
  ev: (p, fn, arg) => p.evaluate(fn, arg),
  wait: (p, ms) => p.waitForTimeout(ms)
};
async function start(p, mode, diff) {
  await p.goto(BASE);
  await p.waitForFunction(() => window.T && T.ready);
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(([m, d]) => { localStorage.clear(); T.newGame(m, d); }, [mode || 'solo', diff || 'normal']);
  await p.waitForTimeout(150);
}
async function board(p) {
  await p.evaluate(() => {
    T.step(100);
    T.freeze();
    T.coins(1500); T.stones(9);
    ['archer', 'archer', 'archer', 'bomber', 'frost', 'hammer', 'luckycat', 'crossbow', 'pyro', 'witch', 'knight', 'sniper', 'cannon', 'thunder',
     'windarcher', 'meteor', 'zeus', 'toad'].forEach((u) => T.give(u));
    T.spawn('slime', 12); T.spawn('bat', 6); T.spawn('goblin', 5);
    T.step(30);
  });
  await p.waitForTimeout(400);
}

const SCENES = [
  ['title', async (p) => { await p.goto(BASE); await p.waitForFunction(() => window.T && T.ready); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1600); }],
  ['difficulty', async (p) => { await p.click('[data-act=title-solo]'); await p.waitForTimeout(700); }],
  ['difficulty-ai-best', async (p) => {
    await p.evaluate(() => { UB.Save.data.best = { easy: { wave: 40, win: true, time: 900, wins: 2, plays: 3 }, normal: { wave: 37, win: false, time: 700, wins: 0, plays: 4 } }; UB.UI.show('difficulty', { mode: 'ai', diff: 'hard' }); });
    await p.waitForTimeout(700);
  }],
  ['lobby-choose', async (p) => { await p.evaluate(() => UB.UI.show('lobby')); await p.waitForTimeout(600); }],
  ['lobby-choose-manual', async (p) => { await p.click('[data-act=lb-method][data-arg=manual]'); await p.waitForTimeout(400); }],
  ['lobby-host-wait', async (p) => {
    await p.evaluate(() => { T.lobbyAuto = false; UB.UI.lobby(null); UB.UI.lobby({ method: 'peer' }); });
    await p.click('[data-act=lb-method][data-arg=peer]'); await p.click('[data-act=lb-host]'); await p.waitForTimeout(1000);
  }],
  ['lobby-host-ready', async (p) => { await p.evaluate(() => UB.UI.lobby({ peer: '친구냥', status: '친구가 준비를 마쳤어요!', rtt: 42, ready: { host: true, guest: true } })); await p.waitForTimeout(500); }],
  ['lobby-host-manual', async (p) => {
    await p.evaluate(() => { UB.UI.lobby({ role: null }); });
    await p.click('[data-act=lb-method][data-arg=manual]'); await p.click('[data-act=lb-host]'); await p.waitForTimeout(900);
  }],
  ['lobby-guest-manual', async (p) => {
    await p.evaluate(() => { UB.UI.lobby({ role: null }); });
    await p.fill('[data-ref=joinBlob]', 'UBZ1.eJyrVkrOT0lVslIqzs9NVdJRSk4sSs0rSgWyc0tKFEqLU4uKU4uKU4uKU4uKU4uKU4uKU4u');
    await p.click('[data-ref=joinBlobWrap] [data-act=lb-join]'); await p.waitForTimeout(900);
  }],
  ['lobby-guest-peer', async (p) => {
    await p.evaluate(() => { UB.UI.lobby({ role: null }); });
    await p.click('[data-act=lb-method][data-arg=peer]');
    await p.fill('[data-ref=joinCode]', 'k7qxm'); await p.click('[data-ref=joinCodeWrap] [data-act=lb-join]'); await p.waitForTimeout(1100);
  }],
  ['lobby-error', async (p) => {
    await p.evaluate(() => { UB.UI.lobby({ role: null }); UB.UI.lobby({ role: 'guest', method: 'peer', status: '연결하지 못했어요', error: '방을 찾을 수 없어요. 코드를 확인해 주세요' }); });
    await p.waitForTimeout(500);
  }],
  ['codex-units', async (p) => {
    await p.evaluate(() => { ['archer', 'bomber', 'frost', 'luckycat', 'crossbow', 'pyro', 'witch', 'sniper', 'cannon', 'thunder', 'windarcher', 'meteor', 'dragon', 'zeus'].forEach((u) => UB.Save.discover(u));
      ['slime', 'bat', 'goblin', 'turtle', 'kingslime', 'goldgoblin'].forEach((m) => UB.Save.discoverMonster(m)); UB.UI.lobby({ role: null }); UB.UI.show('codex'); });
    await p.waitForTimeout(1500);
  }],
  ['codex-myths', async (p) => { await p.click('[data-act=cx-tab][data-arg=myths]'); await p.waitForTimeout(1200); }],
  ['codex-mons', async (p) => { await p.click('[data-act=cx-tab][data-arg=mons]'); await p.waitForTimeout(1200); }],
  ['codex-detail', async (p) => { await p.click('[data-act=cx-tab][data-arg=units]'); await p.waitForTimeout(600); await p.click('[data-act=cx-unit][data-arg=windarcher]'); await p.waitForTimeout(600); }],
  ['codex-detail-unknown', async (p) => { await p.click('.cxd-x'); await p.click('[data-act=cx-unit][data-arg=chrono]'); await p.waitForTimeout(600); }],
  ['settings', async (p) => { await p.evaluate(() => { UB.UI.show('settings'); }); await p.waitForTimeout(600); }],
  // ── game
  ['game-countdown', async (p) => { await start(p, 'solo'); await p.evaluate(() => { T.freeze(); T.emit({ t: 'ready', n: 3 }); }); await p.waitForTimeout(260); }],
  ['coach-summon', async (p) => { await p.evaluate(() => { T.freeze(false); }); await p.waitForTimeout(900); }],
  ['game-board', async (p) => { await board(p); await p.evaluate(() => { document.querySelector('.bn') && document.querySelector('.bn').remove(); }); }],
  ['coach-merge', async (p) => { await p.waitForTimeout(3200); }],
  ['panel-gamble', async (p) => { await p.click('[data-act=dk][data-arg=gamble]'); await p.waitForTimeout(600); }],
  ['panel-gamble-spin', async (p) => { await p.evaluate(() => { T.freeze(false); }); await p.click('[data-act=gamble][data-arg=legend]'); await p.waitForTimeout(380); }],
  ['panel-gamble-result', async (p) => { await p.waitForTimeout(1100); }],
  ['panel-gamble-pity', async (p) => {
    await p.evaluate(() => { const P = T.game().players[0]; P.pity.legend = 4; P.pity.myth = 7; }); await p.waitForTimeout(1600);
  }],
  ['panel-upgrade', async (p) => { await p.evaluate(() => { T.freeze(); const P = T.game().players[0]; P.up.basic = 3; P.up.luck = 2; P.up.legend = 40; }); await p.click('[data-act=dk][data-arg=upgrade]'); await p.waitForTimeout(600); }],
  ['panel-myth', async (p) => { await p.evaluate(() => { T.give('fortune'); T.give('gambler'); }); await p.click('[data-act=dk][data-arg=myth]'); await p.waitForTimeout(700); }],
  ['panel-hunt', async (p) => { await p.click('[data-act=dk][data-arg=hunt]'); await p.waitForTimeout(400); await p.click('[data-act=hunt][data-arg="1"]'); await p.evaluate(() => T.step(150)); await p.waitForTimeout(500); }],
  ['panel-unit', async (p) => {
    await p.evaluate(() => { const g = T.game(); const s = g.players[0].slots.findIndex((x) => x.u === 'archer'); UB.UI.select({ p: 0, slot: s }); });
    await p.waitForTimeout(600);
  }],
  ['panel-unit-legend', async (p) => {
    await p.evaluate(() => { const g = T.game(); const s = g.players[0].slots.findIndex((x) => x.u === 'zeus'); UB.UI.select({ p: 0, slot: s }); });
    await p.waitForTimeout(600);
  }],
  ['banner-wave', async (p) => { await p.evaluate(() => { UB.UI.select(null); T.emit({ t: 'wave', n: 12, boss: false }); }); await p.waitForTimeout(450); }],
  ['banner-bosswarn', async (p) => { await p.evaluate(() => { T.emit({ t: 'bossWarn', n: 20 }); }); await p.waitForTimeout(600); }],
  ['banner-legend', async (p) => { await p.evaluate(() => { T.emit({ t: 'summon', p: 0, s: 3, u: 'windarcher', r: 3, dbl: false }); }); await p.waitForTimeout(700); }],
  ['banner-myth', async (p) => { await p.evaluate(() => { T.emit({ t: 'myth', p: 0, s: 3, u: 'dragon' }); }); await p.waitForTimeout(800); }],
  ['banner-double', async (p) => { await p.waitForTimeout(2600); await p.evaluate(() => { T.emit({ t: 'summon', p: 0, s: 3, u: 'archer', r: 0, dbl: true }); }); await p.waitForTimeout(600); }],
  ['banner-fail', async (p) => { await p.waitForTimeout(1500); await p.evaluate(() => { UB.UI.banner('fail', {}); }); await p.waitForTimeout(700); }],
  ['banner-timestop', async (p) => { await p.waitForTimeout(1500); await p.evaluate(() => { T.emit({ t: 'skill', p: 0, u: 'chrono', k: 'timestop', x: 0, y: 0, v: 0 }); }); await p.waitForTimeout(500); }],
  ['banner-bosskill', async (p) => { await p.waitForTimeout(1200); await p.evaluate(() => { T.emit({ t: 'kill', p: 0, m: 1, mt: 'kingslime', x: 0, y: 0, g: 120, boss: true, hunt: -1 }); }); await p.waitForTimeout(600); }],
  ['toasts', async (p) => {
    await p.waitForTimeout(2100);
    await p.evaluate(() => { T.emit({ t: 'err', p: 0, msg: '코인이 부족해요!' }); T.emit({ t: 'err', p: 0, msg: '코인이 부족해요!' });
      T.emit({ t: 'hunt', p: 0, tier: 0, st: 'win', m: 9 }); T.emit({ t: 'box', p: 0, st: 'open', x: 0, y: 0, reward: { k: 'coins', v: 64 } }); });
    await p.waitForTimeout(500);
  }],
  ['hud-boss', async (p) => {
    await p.evaluate(() => { T.freeze(false); T.wave(10); T.spawn('slime', 60); T.step(30); T.freeze(); const g = T.game(); g.wave.t = 8.4; });
    await p.waitForTimeout(2800);
  }],
  ['hud-danger', async (p) => { await p.evaluate(() => { T.spawn('bat', 32); T.step(2); }); await p.waitForTimeout(2600); }],
  ['pause', async (p) => { await p.click('.hud-pause'); await p.waitForTimeout(600); }],
  ['pause-settings', async (p) => { await p.click('[data-act=pz-settings]'); await p.waitForTimeout(600); }],
  ['confirm-quit', async (p) => { await p.click('[data-screen=settings] [data-act=back]'); await p.waitForTimeout(300); await p.click('[data-act=pz-quit]'); await p.waitForTimeout(500); }],
  ['result-win', async (p) => {
    await p.click('[data-act=md-cancel]'); await p.click('[data-act=pz-resume]');
    await p.evaluate(() => { T.fastEnd = true; const st = T.game().players[0].stats; st.kills = 2318; st.dmgByUnit = { zeus: 4200000, windarcher: 1300000, archer: 22000 }; T.win(); });
    await p.waitForTimeout(2600);
  }],
  ['result-lose', async (p) => { await start(p, 'solo', 'hard'); await p.evaluate(() => { T.fastEnd = true; T.step(100); T.give('meteor'); T.wave(23); const st = T.game().players[0].stats; st.kills = 812; st.dmgByUnit = { meteor: 91000 }; T.lose(); }); await p.waitForTimeout(2300); }],
  ['summon-stacks', async (p) => {
    await start(p, 'solo');
    await p.evaluate(() => { UB.Save.data.settings.tips = false; T.step(100); T.freeze(); const P = T.game().players[0]; P.slots.forEach((s) => { s.u = null; s.n = 0; });
      UB.Data.UNIT_LIST.slice(0, 18).forEach((u) => T.give(u.id)); T.coins(800); });
    await p.waitForTimeout(2600);
  }],
  ['summon-noroom', async (p) => { await p.evaluate(() => { T.game().players[0].slots.forEach((s) => { if (s.u) s.n = 3; }); }); await p.waitForTimeout(400); }],
  ['banner-bossfocus', async (p) => {
    await p.evaluate(() => { T.freeze(false); T.wave(10); });
    await p.waitForTimeout(2500);
    await p.evaluate(() => { T.game().wave.t = 15.3; });
    await p.waitForTimeout(700);
  }],
  ['hud-bossfocus', async (p) => { await p.evaluate(() => T.freeze()); await p.waitForTimeout(1800); }],
  // ── co-op
  ['coop-ai', async (p) => { await start(p, 'ai'); await board(p); await p.evaluate(() => { ['archer', 'knight', 'pyro', 'gambler', 'sniper'].forEach((u) => T.givePartner(u)); T.spawn('slime', 20, 1); T.step(10); }); await p.waitForTimeout(500); }],
  ['coop-emotes', async (p) => { await p.click('[data-act=dk-emote]'); await p.waitForTimeout(500); }],
  ['coop-partner-unit', async (p) => {
    await p.evaluate(() => { document.querySelector('[data-act=dk-emote]').click(); const g = T.game(); const s = g.players[1].slots.findIndex((x) => x.u); UB.UI.select({ p: 1, slot: s }); T.emit({ t: 'emote', p: 1, e: 0 }); });
    await p.waitForTimeout(600);
  }],
  ['coop-own-unit', async (p) => { await p.evaluate(() => { const g = T.game(); const s = g.players[0].slots.findIndex((x) => x.u === 'sniper'); UB.UI.select({ p: 0, slot: s }); }); await p.waitForTimeout(600); }],
  ['p2p-menu', async (p) => { await start(p, 'p2p'); await board(p); await p.click('.hud-pause'); await p.waitForTimeout(600); }]
];

(async () => {
  let server = null;
  if (!(await up(PORT))) {
    server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.js'), String(PORT)], { stdio: 'ignore' });
    for (let i = 0; i < 40 && !(await up(PORT)); i++) await new Promise((r) => setTimeout(r, 100));
  }
  const browser = await chromium.launch();
  let bad = 0;
  for (const V of VIEWS) {
    if (ONLY && V.name !== ONLY) continue;
    if (V.optional && ONLY !== V.name) continue;
    const ctx = await browser.newContext(V);
    const page = await ctx.newPage();
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    for (const [name, fn] of SCENES) {
      if (FILTER && !name.includes(FILTER)) continue;
      try { await fn(page); } catch (e) { errs.push('scene ' + name + ': ' + e.message.split('\n')[0]); }
      const file = path.join(OUT, `${V.name}-${name}.png`);
      await page.screenshot({ path: file });
      const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, bw: document.body.scrollWidth }));
      const overflow = ov.sw > ov.w || ov.bw > ov.w;
      if (overflow) bad++;
      console.log(`${V.name.padEnd(8)} ${name.padEnd(22)} ${overflow ? 'OVERFLOW ' + JSON.stringify(ov) : 'ok'}`);
    }
    if (errs.length) { bad += errs.length; console.log('  console/page errors:\n   ' + errs.join('\n   ')); }
    await ctx.close();
  }
  await browser.close();
  if (server) server.kill();
  console.log(`\nscreenshots → ${OUT}  ·  problems: ${bad}`);
  process.exit(bad ? 1 : 0);
})();
