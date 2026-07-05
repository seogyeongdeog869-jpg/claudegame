import { chromium } from 'playwright-core';
import { mkdirSync } from 'fs';
mkdirSync('docs', { recursive: true });
const browser = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:8099/index.html', { waitUntil: 'load' });
for (let i = 0; i < 60; i++) { if (await page.evaluate(() => !document.getElementById('menu').classList.contains('hide'))) break; await page.waitForTimeout(400); }
await page.waitForTimeout(1500);
await page.screenshot({ path: 'docs/menu.png' });
await page.evaluate(() => document.getElementById('playBtn').click());
// gentle climb + slight bank so the world + enemies frame nicely
await page.evaluate(() => { const g = window.__game; g.input.keys.add('KeyW'); });
await page.waitForTimeout(1800);
await page.evaluate(() => { const g = window.__game; g.input.mx = 14; g.input.my = 6; });
await page.waitForTimeout(1400);
await page.screenshot({ path: 'docs/preview.png' });
await browser.close();
console.log('hero shots saved');
