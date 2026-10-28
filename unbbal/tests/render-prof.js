const { chromium } = require('playwright');
(async () => {
  const [w, h, dpr, scene, mode, q] = [+process.argv[2]||1280, +process.argv[3]||800, +process.argv[4]||1, process.argv[5]||'flood', process.argv[6]||'ai', process.argv[7]||'high'];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`http://localhost:8102/dev/render-test.html?scene=${scene}&mode=${mode}&speed=3&clean=1&q=${q}`);
  await page.waitForFunction(() => window.__rtReady === true);
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => { __rt.setRunning(false); __rt.bench(60); UB.Render.profile(true); const b = __rt.bench(200); return { b, prof: UB.Render.profile() }; });
  console.log(JSON.stringify(r, null, 0));
  console.log(errors);
  await browser.close();
})();
