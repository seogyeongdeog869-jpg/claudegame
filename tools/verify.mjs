// Load the game in headless Chromium, drive it, capture console/errors + screenshots.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';

const OUT = '/tmp/claude-0/-home-user-claudegame/7451ac19-28f8-5ba6-a08d-448bc54b82ed/scratchpad';
mkdirSync(OUT, { recursive: true });

const exe = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
         '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const logs = [], errors = [];
page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('requestfailed', (r) => errors.push('REQFAIL: ' + r.url() + ' ' + (r.failure()?.errorText || '')));

await page.goto('http://127.0.0.1:8099/index.html', { waitUntil: 'load' });

// wait for menu (loader -> menu). Poll for #menu visible.
let phase = 'loading';
for (let i = 0; i < 60; i++) {
  const menuVisible = await page.evaluate(() => !document.getElementById('menu').classList.contains('hide'));
  if (menuVisible) { phase = 'menu'; break; }
  await page.waitForTimeout(500);
}
console.log('reached phase:', phase);
await page.screenshot({ path: OUT + '/01_menu.png' });

// start the game
await page.evaluate(() => document.getElementById('playBtn').click());
await page.waitForTimeout(2500);
await page.screenshot({ path: OUT + '/02_play.png' });

// simulate some input: throttle up + steer + fire
await page.evaluate(() => {
  const g = window.__game;
  if (g && g.input) {
    g.input.keys.add('KeyW');
    g.input.fire = true;
  }
});
await page.waitForTimeout(1500);
// steer via injected mouse deltas
await page.evaluate(() => { const g = window.__game; if (g) { g.input.mx = 40; g.input.my = -15; } });
await page.waitForTimeout(1500);
// fire a missile + force-kill an enemy to validate the scoring/explosion path
const killRes = await page.evaluate(() => {
  const g = window.__game;
  g.input.firePressed = true;                 // launch missile
  const e = g.enemies.list.find((x) => !x.dead && !x.isBoss);
  if (!e) return { killed: false };
  const before = g.score;
  g._onEnemyHit(e, 99999);
  return { killed: e.dead, scoreBefore: before, scoreAfter: Math.round(g.score), kills: g.kills, combo: g.combo };
});
console.log('KILL TEST:', JSON.stringify(killRes));
await page.waitForTimeout(2500);
await page.screenshot({ path: OUT + '/03_combat.png' });

// report internal state
const state = await page.evaluate(() => {
  const g = window.__game;
  if (!g) return { err: 'no game' };
  return {
    state: g.state, wave: g.wave, score: Math.round(g.score),
    enemies: g.enemies.aliveCount, hull: Math.round(g.player.hull),
    shield: Math.round(g.player.shield), speed: Math.round(g.player.speed),
    alt: Math.round(g.player.pos.y), boost: Math.round(g.player.boost),
    audioReady: g.audio.ready, mainTime: g.audio.mainEl ? +g.audio.mainEl.currentTime.toFixed(2) : -1,
  };
});
console.log('GAME STATE:', JSON.stringify(state));

console.log('\n--- CONSOLE (last 30) ---');
console.log(logs.slice(-30).join('\n'));
console.log('\n--- ERRORS ---');
console.log(errors.length ? errors.join('\n') : '(none)');

await browser.close();
process.exit(errors.length ? 1 : 0);
