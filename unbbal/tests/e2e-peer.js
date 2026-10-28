#!/usr/bin/env node
/* e2e — 'peer' (자동 / PeerJS cloud) must fail gracefully: the PeerJS cloud is unreachable in this sandbox, so making a
 * room and joining one both have to end in a clear Korean error inside the lobby (no exception, no hang), and the
 * player can leave and pick another method. Browser-level network noise (WebSocket failures) is tolerated here only.
 *   node unbbal/tests/e2e-peer.js */
'use strict';
const { Suite, H, sleep } = require('./e2e-lib');
const S = Suite('e2e-peer');
const HANGUL = /[가-힣]/;

S.run(async () => {
  const page = await S.page('peer', '?debug=1&mute=1', { noise: true, vp: [390, 844, 2] });
  await page.click('[data-act="title-p2p"]');
  await H.waitFor(page, () => UB.UI.current() === 'lobby');
  await page.click('[data-act="lb-method"][data-arg="peer"]');
  // host
  const t0 = Date.now();
  await page.click('[data-act="lb-host"]');
  await H.waitFor(page, () => !!UB.UI.lobby().error, null, 30000);
  const hostErr = await page.evaluate(() => UB.UI.lobby().error);
  S.check(HANGUL.test(hostErr), 'host (peer): Korean error in the lobby', hostErr + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  S.check(await H.visible(page, '.scr-lobby [data-ref="error"]'), 'error banner visible');
  const shots = H.shotsDir('peer');
  await page.screenshot({ path: shots + '/peer-host-error-390.png' });
  await page.click('.scr-lobby [data-act="lb-leave"]');
  await H.waitFor(page, () => !UB.UI.lobby().role, null, 5000);
  S.check(true, '나가기 returns to create/join');
  // guest
  await page.fill('.scr-lobby [data-ref="joinCode"]', 'ABCDE');
  const t1 = Date.now();
  await page.click('.lb-join-code [data-act="lb-join"]');
  await H.waitFor(page, () => !!UB.UI.lobby().error, null, 30000);
  const joinErr = await page.evaluate(() => UB.UI.lobby().error);
  S.check(HANGUL.test(joinErr), 'guest (peer): Korean error in the lobby', joinErr + ' (' + ((Date.now() - t1) / 1000).toFixed(1) + ' s)');
  await page.click('.scr-lobby [data-act="lb-leave"]');
  // a bad code never reaches the network
  await page.fill('.scr-lobby [data-ref="joinCode"]', 'A1');
  await page.click('.lb-join-code [data-act="lb-join"]');
  await sleep(300);
  S.check(await page.evaluate(() => !UB.UI.lobby().role), 'malformed code is rejected locally (toast)');
  // other methods still work afterwards
  await page.click('[data-act="lb-method"][data-arg="local"]');
  await page.click('[data-act="lb-host"]');
  await H.waitFor(page, () => !!UB.debug.net().code, null, 10000);
  S.check(/^[A-Z2-9]{5}$/.test(await page.evaluate(() => UB.debug.net().code)), 'switching to 같은 기기 after the failure works');
  // deep link with the default method 'peer' also fails gracefully
  const p2 = await S.page('peer-deeplink', '?debug=1&mute=1&join=ZZZZZ', { noise: true, vp: [390, 844, 2] });
  await H.waitFor(p2, () => UB.UI.current() === 'lobby' && !!UB.UI.lobby().error, null, 30000);
  S.check(HANGUL.test(await p2.evaluate(() => UB.UI.lobby().error)), '?join=CODE (peer) deep link → Korean error', await p2.evaluate(() => UB.UI.lobby().error));
  S.check(await page.evaluate(() => UB.errors.length) === 0 && await p2.evaluate(() => UB.errors.length) === 0, 'UB.errors empty');
});
