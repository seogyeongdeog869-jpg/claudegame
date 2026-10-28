/* 운빨존망겜 — shared helpers for the integration e2e tests (tests/e2e-*.js).
 * Starts tools/serve.js on PORT (default 8110) when nothing answers there, opens Playwright pages that record every
 * console error / page error, and offers small game-specific helpers (canvas slot taps, waits, checks). */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }

const ROOT = path.resolve(__dirname, '..');
const PORT = +(process.env.PORT || 8110);
const BASE = 'http://localhost:' + PORT + '/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// PeerJS cloud is unreachable in the sandbox: the browser itself logs these for the 'peer' method only
const NETWORK_NOISE = /WebSocket connection to|net::ERR_|Failed to load resource|0\.peerjs\.com|ERR_TUNNEL|ERR_PROXY|ERR_NAME|ERR_CONNECTION/;

function Suite(name) {
  const S = { name, results: [], errors: [], server: null, browser: null, t0: Date.now() };
  S.check = function (cond, label, value) {
    S.results.push({ ok: !!cond, label, value });
    console.log((cond ? '  ok   ' : '  FAIL ') + label + (value !== undefined ? '  → ' + (typeof value === 'string' ? value : JSON.stringify(value)) : ''));
    return !!cond;
  };
  S.ensureServer = async function () {
    try { const r = await fetch(BASE); if (r.ok) return; } catch (e) { /* start it */ }
    S.server = spawn(process.execPath, [path.join(ROOT, 'tools/serve.js'), String(PORT)], { stdio: 'ignore' });
    for (let i = 0; i < 60; i++) {
      await sleep(100);
      try { const r = await fetch(BASE); if (r.ok) return; } catch (e) { /* retry */ }
    }
    throw new Error('dev server did not start on ' + PORT);
  };
  S.launch = async function () {
    S.browser = await chromium.launch();
    return S.browser;
  };
  /** new page (own context unless ctx given) that records console errors; opts: {vp:[w,h,dpr], ctx, noise, touch} */
  S.page = async function (label, url, opts) {
    opts = opts || {};
    const vp = opts.vp || [390, 844, 2];
    const ctx = opts.ctx || await S.browser.newContext({ viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: vp[2] || 1, hasTouch: !!opts.touch });
    const page = await ctx.newPage();
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const t = m.text();
      if (opts.noise && NETWORK_NOISE.test(t)) return;
      S.errors.push(label + ': ' + t);
    });
    page.on('pageerror', (e) => S.errors.push(label + ' pageerror: ' + e.message));
    page._ctx = ctx;
    if (url) await S.goto(page, url);
    return page;
  };
  S.goto = async function (page, url) {
    await page.goto(url.indexOf('://') > 0 ? url : BASE + url);
    await page.waitForFunction(() => window.UB && UB.App && UB.UI && document.querySelector('.scr.on'), null, { timeout: 15000 });
  };
  S.finish = async function () {
    S.check(S.errors.length === 0, 'zero console errors / page errors', S.errors.length ? S.errors.slice(0, 8).join(' | ') : 0);
    try { if (S.browser) await S.browser.close(); } catch (e) { /* ignore */ }
    if (S.server) S.server.kill();
    const fail = S.results.filter((r) => !r.ok);
    console.log('\n' + S.name + ': ' + (S.results.length - fail.length) + '/' + S.results.length + ' checks passed in ' +
      ((Date.now() - S.t0) / 1000).toFixed(1) + ' s' + (fail.length ? '  FAILED: ' + fail.map((f) => f.label).join('; ') : ''));
    process.exitCode = fail.length ? 1 : 0;
    return fail.length === 0;
  };
  S.run = function (fn) {
    (async () => {
      await S.ensureServer();
      await S.launch();
      try { await fn(); } catch (e) { S.check(false, 'exception: ' + (e && e.stack || e).toString().split('\n').slice(0, 3).join(' / ')); }
      await S.finish();
    })().catch((e) => { console.error(e); process.exit(1); });
  };
  return S;
}

// ── page helpers ──
const H = {
  app: (page) => page.evaluate(() => UB.App.state()),
  screen: (page) => page.evaluate(() => UB.UI.current()),
  waitFor: (page, fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 100 }),
  /** CSS-px centre of a slot on the canvas (Render.slotRect) */
  slotXY: (page, p, s) => page.evaluate(([p, s]) => { const r = UB.Render.slotRect(p, s); return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null; }, [p, s]),
  tapSlot: async (page, p, s) => { const c = await H.slotXY(page, p, s); await page.mouse.click(c.x, c.y); return c; },
  dragSlot: async (page, p, from, to) => {
    const a = await H.slotXY(page, p, from), b = await H.slotXY(page, p, to);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await sleep(16); }
    await page.mouse.up();
  },
  /** first slot holding unit id (or any unit when id null) on player p's board */
  findSlot: (page, p, id, n) => page.evaluate(([p, id, n]) => {
    const g = UB.App.game(); if (!g || !g.players[p]) return -1;
    return g.players[p].slots.findIndex((s) => s.u && (!id || s.u === id) && (!n || s.n >= n));
  }, [p, id || null, n || 0]),
  emptySlot: (page, p) => page.evaluate((p) => UB.App.game().players[p].slots.findIndex((s) => !s.u), p),
  board: (page, p) => page.evaluate((p) => UB.App.game().players[p].slots.map((s) => s.u ? s.u + (s.n > 1 ? 'x' + s.n : '') : '-').join(' '), p),
  toastText: (page) => page.evaluate(() => Array.from(document.querySelectorAll('#ui .toast')).map((t) => t.textContent).join(' | ')),
  bannerText: (page) => page.evaluate(() => Array.from(document.querySelectorAll('#ui .bn')).map((t) => t.textContent).join(' | ')),
  /** start recording every toast / banner that appears (they are short-lived) → H.seen(page) */
  record: (page) => page.evaluate(() => {
    if (window.__seen) return;
    window.__seen = { toasts: [], banners: [] };
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) {
        if (!n.classList) continue;
        if (n.classList.contains('toast')) window.__seen.toasts.push(n.textContent);
        else if (n.classList.contains('bn')) window.__seen.banners.push(n.className + ': ' + n.textContent);
      }
    }).observe(document.getElementById('ui'), { childList: true, subtree: true });
  }),
  seen: (page) => page.evaluate(() => window.__seen || { toasts: [], banners: [] }),
  visible: (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; }, sel),
  /** title → (solo|ai) difficulty → start; resolves when the game screen is up */
  startFromTitle: async (page, mode, diff) => {
    await page.click(mode === 'ai' ? '[data-act="title-ai"]' : '[data-act="title-solo"]');
    await H.waitFor(page, () => UB.UI.current() === 'difficulty');
    const card = '.df-card[data-arg="' + (diff || 'normal') + '"]';
    if (!(await page.evaluate((sel) => document.querySelector(sel).classList.contains('on'), card))) await page.click(card);
    await page.click('[data-act="diff-start"]');
    await H.waitFor(page, () => UB.App.state() === 'game' && UB.App.game() && UB.App.game().players.length > 0);
  },
  shotsDir: (name) => {
    const d = process.argv.find((a) => a.startsWith('--shots='));
    const dir = d ? d.slice(8) : path.join(os.tmpdir(), 'ubzm-e2e', name);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }
};

module.exports = { Suite, H, BASE, PORT, ROOT, sleep, chromium };
