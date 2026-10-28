#!/usr/bin/env node
/* NET harness UI test: drives dev/net-test.html by clicks only (two pages = two players) for 'local' and 'manual',
 * checks lobby → game → cmds → test message → 200 KB, and saves screenshots (desktop 1280×800, phone 390×844).
 * Usage: node unbbal/tests/net-ui.js [outDir]   (default: <os tmp>/ubzm-net-ui) */
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..');
const PORT = +(process.env.PORT || 8104);
const URL = 'http://localhost:' + PORT + '/dev/net-test.html';
const OUT = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'ubzm-net-ui'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const results = [];
let server = null;

function check(cond, label, value) {
  results.push({ ok: !!cond, label });
  console.log((cond ? '  ok   ' : '  FAIL ') + label + (value !== undefined ? '  → ' + value : ''));
}
async function ensureServer() {
  try { if ((await fetch(URL)).ok) return; } catch (e) { /* start */ }
  server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { await sleep(100); try { if ((await fetch(URL)).ok) return; } catch (e) { /* retry */ } }
  throw new Error('server did not start');
}
async function open(ctx, name, vp) {
  const page = await ctx.newPage({ viewport: vp });
  await page.setViewportSize(vp);
  page.on('console', (m) => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.push(name + ' pageerror: ' + e.message));
  await page.goto(URL);
  return page;
}
const panelA = '.panel >> nth=0';
async function waitText(page, sel, re, ms) {
  await page.waitForFunction(([s, r]) => { const el = document.querySelector(s); return el && new RegExp(r).test(el.textContent); }, [sel, re.source], { timeout: ms || 15000 });
}

async function run(browser, method, vp, tag) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: vp.width < 500 ? 2 : 1 });
  const A = await open(ctx, tag + ':A', vp), B = await open(ctx, tag + ':B', vp);
  const a = A.locator(panelA), b = B.locator(panelA);
  const label = { local: '같은 기기', manual: '수동' }[method];
  // host
  await a.locator('.method button', { hasText: label }).click();
  await a.locator('button.go').click();
  // guest
  await b.locator('.role button', { hasText: '참가하기' }).click();
  await b.locator('.method button', { hasText: label }).click();
  if (method === 'local') {
    await a.locator('.codebig').waitFor({ state: 'visible' });
    await A.waitForFunction(() => /^[A-Z2-9]{5}$/.test(document.querySelector('.codebig').textContent));
    const code = await a.locator('.codebig').textContent();
    await b.locator('.codein').fill(code.toLowerCase());
    await b.locator('button.go').click();
  } else {
    await A.waitForFunction(() => document.querySelector('.blob').value.startsWith('UBZ1'), null, { timeout: 15000 });
    const offer = await a.locator('.blob').inputValue();
    await b.locator('.codein').fill('초대 코드:\n' + offer.replace(/(.{60})/g, '$1\n') + '\n');  // messenger-style wrapping
    await b.locator('button.go').click();
    await B.waitForFunction(() => document.querySelector('.blob').value.startsWith('UBZ1'), null, { timeout: 15000 });
    const answer = await b.locator('.blob').inputValue();
    await a.locator('.answerin').fill(answer);
    await a.locator('button.accept').click();
  }
  await waitText(A, '.panel .st', /로비/);
  await waitText(B, '.panel .st', /로비/);
  check(true, tag + ': connected via UI, both panels in lobby');
  await b.locator('button.ready').click();
  await A.waitForFunction(() => !document.querySelector('.panel button.start').disabled);
  await a.locator('button.start').click();
  await waitText(B, '.panel .st', /게임 중/);
  await sleep(1500);
  // guest taps the field → cmd → host shows a ring
  await b.locator('canvas').scrollIntoViewIfNeeded();
  const box = await b.locator('canvas').boundingBox();
  for (let i = 0; i < 3; i++) { await B.mouse.click(box.x + box.width * (0.3 + i * 0.2), box.y + box.height * 0.5); await sleep(120); }
  await a.locator('button.tmsg').click();
  await b.locator('button.tblast').click();
  await waitText(B, '.panel .log', /왕복 \d+ ms · 상대가 무결성 확인/, 10000);
  await waitText(B, '.panel .log', /메시지 받음/, 5000);
  const sa = await A.evaluate(() => NetHarness.panels[0].summary()), sb = await B.evaluate(() => NetHarness.panels[0].summary());
  check(sa.rec.cmdsRecv === 3 && sb.rec.snaps > 20 && sb.rec.snapGaps === 0, tag + ': taps → cmds, snapshots streaming',
    sa.rec.cmdsRecv + ' cmds, ' + sb.rec.snaps + ' snaps, rtt ' + sb.rtt + ' ms');
  await sleep(300);
  fs.mkdirSync(OUT, { recursive: true });
  const fa = path.join(OUT, 'net-ui-' + tag + '-host.png'), fb = path.join(OUT, 'net-ui-' + tag + '-guest.png');
  await A.screenshot({ path: fa, fullPage: true });
  await B.screenshot({ path: fb, fullPage: true });
  const overflow = await B.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 0, tag + ': no horizontal overflow', overflow + ' px');
  // leave via UI → partner sees it
  await b.locator('button.leave').click();
  await waitText(A, '.panel .status', /친구가 방을 나갔어요|다시 기다리는 중/, 5000);
  check(true, tag + ': leave button → host notified', await a.locator('.status').textContent());
  await ctx.close();
  return [fa, fb];
}

(async () => {
  await ensureServer();
  const browser = await chromium.launch();
  const shots = [];
  try {
    shots.push(...await run(browser, 'local', { width: 1280, height: 800 }, 'local-desktop'));
    shots.push(...await run(browser, 'manual', { width: 390, height: 844 }, 'manual-phone'));
  } catch (e) {
    check(false, 'ui run crashed', e.stack || String(e));
  } finally {
    await browser.close();
    if (server) server.kill();
  }
  check(errors.length === 0, 'no console errors / page errors', errors.length ? '\n    ' + errors.join('\n    ') : 0);
  console.log('screenshots:\n  ' + shots.join('\n  '));
  const failed = results.filter((r) => !r.ok);
  console.log((results.length - failed.length) + '/' + results.length + ' checks passed');
  process.exit(failed.length ? 1 : 0);
})();
