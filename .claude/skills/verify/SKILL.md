---
name: verify
description: Build/launch/drive recipe to verify changes to the SMASH ARENA canvas game (index.html) end-to-end in headless Chromium.
---

# Verifying SMASH ARENA (index.html)

Single-file HTML5 canvas game. No build step. Surface = the browser page.

## Launch

1. Serve `index.html` over http (localStorage is flaky on `file://`):
   `node -e "require('http').createServer((q,s)=>{s.setHeader('content-type','text/html');s.end(require('fs').readFileSync('index.html'))}).listen(8931)"`
2. Drive with Playwright. The npm `playwright` package may pin a browser
   build that isn't in `/opt/pw-browsers` — always launch with
   `chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })`.
3. Collect `page.on('pageerror')` and console errors for every run —
   an exception thrown inside the rAF callback silently kills the whole
   game loop (no re-schedule), so a single pageerror means "game frozen".

## Drive

- Start: `page.click('#title')` (title overlay covers the screen).
- Game internals are top-level `let`/`function` in a classic script, so
  `page.evaluate(() => state.score)` etc. works for observation, and
  `makeEnemy('shooter'|'boss')` can stage scenarios.
- Combat: hold `mouse.down()` near the canvas center and sweep the mouse
  in a circle — hold-to-attack kills chasing enemies within ~15s.
- Gotchas learned the hard way:
  - Keep the player alive during staged tests (`state.player.maxHp =
    state.player.hp = 100000`), otherwise it dies to leftover enemies
    mid-test and a later raw `mouse.down()` lands on the game-over
    `#title` overlay and silently restarts the game.
  - Aim relative to the *actual* player position (it drifts from
    knockback): pageX = box.x + p.x * (box.width / 960).
  - While `state.choosing` (upgrade overlay) update() is frozen, so
    `swingT` etc. hold stale pre-overlay values — compare before/after,
    don't assert absolute values.
  - Raw clicks while the upgrade overlay is open can land on a card and
    pick it; click at box corner (15,15) to test the overlay background.

## Flows worth driving

start → combat/kills → shooter fires (telegraph, hostile bullet) →
deflect (stage a bullet in front of player, swing at it → hostile=false)
→ wave quota → upgrade overlay (3 cards, game frozen, P blocked) → pick
card (stat applied, wave 5 spawns boss) → boss bullet ring → game over
(best persisted to localStorage `smash_arena_best`) → restart resets all.

A full working driver script exists in the session scratchpad as
`verify.js`; re-create from this recipe if gone.
