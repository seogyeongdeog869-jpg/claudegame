import { chromium } from 'playwright-core';
const OUT = '/tmp/claude-0/-home-user-claudegame/7451ac19-28f8-5ba6-a08d-448bc54b82ed/scratchpad';
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--no-sandbox',
         '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

// load the single file over file:// — the double-click scenario
await page.goto('file:///home/user/claudegame/AETHER-WING.html', { waitUntil: 'load' });

let phase = 'loading';
for (let i = 0; i < 80; i++) {
  const menu = await page.evaluate(() => !document.getElementById('menu').classList.contains('hide'));
  if (menu) { phase = 'menu'; break; }
  await page.waitForTimeout(400);
}
console.log('phase:', phase);
await page.screenshot({ path: OUT + '/single_menu.png' });

await page.evaluate(() => document.getElementById('playBtn').click());
await page.evaluate(() => { const g = window.__game; g.input.keys.add('KeyW'); g.input.fire = true; });
await page.waitForTimeout(2600);
await page.evaluate(() => { const g = window.__game; g.input.mx = 12; });
await page.waitForTimeout(1400);
await page.screenshot({ path: OUT + '/single_play.png' });

const st = await page.evaluate(() => {
  const g = window.__game; if (!g) return { err: 'no game' };
  return { state: g.state, wave: g.wave, enemies: g.enemies.aliveCount, alt: Math.round(g.player.pos.y),
    speed: Math.round(g.player.speed), audioReady: g.audio.ready,
    mainTime: g.audio.mainEl ? +g.audio.mainEl.currentTime.toFixed(2) : -1,
    routed: g.audio._routed };
});
console.log('STATE:', JSON.stringify(st));
console.log('ERRORS:', errors.length ? '\n' + errors.slice(0, 8).join('\n') : '(none)');
await browser.close();
process.exit(errors.length ? 1 : 0);
