# Module: INTEGRATION (`js/main.js`, `index.html`, `tools/build.js`, `tests/e2e-*.js`)

`main.js` is the app: state machine, rAF loop, event fan-out, AI partner, P2P host/guest plumbing, deep link,
visibility handling and the `?debug=1` helpers. It only talks to other modules through their documented APIs
(+ the small additions listed under *Cross-module edits*). Every cross-module call is wrapped (`safe()` →
`UB.reportError`), so one module's exception never kills the loop.

## App states
```
boot → menu (title · difficulty · codex · settings · lobby)  ──startSolo/startAI──▶ game ──end (+1.3 s)──▶ result
                 lobby ──lobbyStart (host) / 'start' (guest)──▶ game (p2p)          result ──다시하기──▶ game | lobby (p2p)
                                                                                     result ──메인──▶ menu
game ──pause menu 나가기──▶ menu (solo/ai: Sim.quit → no result; p2p: leave the session)
```
`UB.App = { state(), mode(), myIdx(), game(), isGuest() }` (read-only, always present).

## Loop (`loop` → `tick`)
- `dt` = rAF delta, clamped to 0.1 s (tab switches / stalls never fast-forward).
- Authoritative game: `acc += dt × speed`; `while (acc ≥ TICK && n < 12)`: `Sim.step`, bots every 15 ticks
  (`Bot.think` for every player that has a bot memory), drain. Backlog beyond 12 steps is dropped.
- Drain after every step / command → `Render.onEvent` → `Audio.onEvent(ev, myIdx)` → `UI.onEvent(ev, myIdx)` →
  `bus.emit('sim', ev)`; `end` schedules the result screen (1.3 s).
- Render: `Render.frame(game|view, alpha, dt)` with `alpha = acc / TICK` (guest: `session.alpha()`), then
  `UI.update(game|view, myIdx, dt)`. On menu screens the canvas is drawn only for ~0.5 s after a transition (the menu
  screens are opaque), saving battery.
- Resize: `window resize`, `orientationchange`, `visualViewport resize` and `ui:layout` set a flag; the next frame calls
  `Render.resize(innerWidth, innerHeight, dpr, UI.reserved())` (deduped by size + bands). Game start resizes immediately.
- `ui:sheet` → `Render.setFocus(freeRect)` (solo only): the field glides/zooms into the area the sheet leaves free
  (bottom / top sheet or side card), restoring on close. Min zoom 62 %; below that the sheet may cover the far edge.
- Audio: unlocked on the first pointer/touch/key gesture (capture listeners); music: menu screens by UI, `game` on
  entering a game, the rest automatic from events (`UB.Audio.autoMusic === false` → main also sets victory/defeat).
- Sprites: monster + boss buckets for the current field scale are warmed with `Sprites.warmAsync` during the 3-2-1
  countdown (the renderer warms units on layout).
- Visibility: hidden tab → solo/ai auto-pause (stays paused with the menu when back). A hidden **P2P host** keeps
  simulating on a 200 ms timer (browsers throttle it to ~1 Hz; up to 90 steps per tick) so the guest never freezes.

## Modes
- **solo / ai**: `Sim.create({mode, diff, seed: random, names: [Save name, 'AI 냥이']})`; ai → `bots[1] = {skill: .75}`.
- **P2P host** (player 0): `Net.host(method)` → `onConnection` → `Session(host, {snapshot: hostSnapshot})`. Lobby view
  model mirrors session events; `lobbyStart` → `session.start()` → `host.setAccepting(false)` (room locked) → game.
  Guest commands → `Sim.command(game, 1, cmd)` (`pause` ignored). Every frame `session.hostFrame(game)`.
  `end` → `session.end(result, game)` (final snapshot + end). Result "대기실로" → `session.toLobby()`.
  Guest leaves mid-game → `bots[1]` takes over + toast "친구 연결이 끊겨 AI가 대신합니다" + plate badge "AI 대신".
  Guest leaves in the lobby → room reopened (`setAccepting(true)`; a manual offer is single-use → a new one is made).
- **P2P guest** (player 1): never simulates. `start` → `Sim.createView()`; each `snap` → `applySnapshot` → unpacked
  events dispatched with myIdx 1. Commands go through `session.sendCmd`. Host lost (game/result) → one-button dialog
  `UI.alert('호스트와 연결이 끊겼어요', …, '메인으로')` → title. Host back to lobby → guest follows.
  `snapAge > 1.5 s` → "연결이 불안정해요" toast + "불안정" badge. Version mismatch → session error text in the lobby.
- **Deep link** `?join=CODE` (method `peer`), `?join=CODE&m=local|manual` (manual: the raw offer blob) → lobby + join.

## Host → guest traffic shaping (`packEvents` / `unpackEvents`)
The session calls main's `snapshot` hook right before it reads its event batch, so packing sees exactly the
snapshot state. On the wire only (the host keeps full events locally):
- `hit` coalesced per (monster, unit) per snapshot (damage summed, crit kept) unless that monster dies in the batch
  (the renderer ties the kill pop to the landing projectile); a hit on a live monster is a bare `[m, d, code]`.
- `atk / hit / chain / aoe / kill / spawn` → short arrays; unit / monster / fx ids → table indices; target positions
  of live monsters and default shooter positions / fx are dropped and recomputed on the guest from the view.
- Adaptive snapshot rate: 20 Hz ≤ 140 monsters total, 15 Hz ≤ 220, 12 Hz above (guest interpolation hides it).
- Main also caps its own backlog at 6000 events (cosmetic ones dropped first) if the channel stays congested.

Measured (two pages, `local`, wave 35, both boards 18 legends/myths, ~2×85 monsters kept topped up, 3x):
**raw 20 Hz ≈ 220 KB/s → shaped ≈ 90 KB/s** (snapshot ≈ 4 KB × 15 Hz ≈ 60 KB/s, events ≈ 30 KB/s; ~1400 hit/s
on the host → ~1100/s on the guest). Normal co-op play in the e2e runs: 25 KB/s average, ≤ 41 KB/s peak.

## `?debug=1` → `UB.debug`
`game() view() app() myIdx() cmd(c, p?) coins(n, p?) stones(n, p?) give(id, n?, p?) wave(n) spawn(type, n, p?)
win() lose() speed(v) step(n) bot(p, on) net() resetBw() netRaw(bool) evBytes() evCount() errors() render()`
(`UB.Sim.debug` underneath; modifiers work on the local authoritative game only). `?mute=1` starts muted.

## Cross-module edits (integration fixes, all marked `INTEGRATION` in the source)
| file | change | why |
|---|---|---|
| `js/render/renderer.js` | name plates: **my** field = compact "★ name" tag (no gauge — the HUD pill owns my count); **partner** = name + connection badge (signal bars + ms / "불안정" / "AI 대신") + monster gauge. New `Render.setNet({rtt, unstable, ai, takeover})` | renderer plate and UI partner chip showed the same name/count twice |
| `css/style.css` | `.gl.coop .hud-r3 { display: none }` | the partner chip row is replaced by the plate; co-op fields gain ~36 px |
| `js/render/renderer.js` | `Render.setFocus(rect|null, snap)`: eased 0.42 s pan/zoom of the solo field into a free rect; static layers blitted scaled while moving, island rebuilt crisp at the end (2-entry island cache) | tall phone sheets hid 40–60 % of the solo field |
| `js/ui/ui.js` | `measure()` uses the dock's layout position (`offsetHeight`) instead of its animated rect | measuring during the 0.5 s `dockIn` entry under/over-reserved the bottom band by up to 40 px |
| `js/ui/ui.js` | `resetGame()` hides the 이모트 dock button before measuring in solo | the 6th button wrapped the solo tray at show time (+68 px dock) |
| `js/ui/ui.js` | `toast()` trims only *live* toasts | `while (children > 3) drop(first)` spun forever when > 3 toasts arrived within 120 ms (page freeze in busy late game) |
| `js/ui/ui.js` | `UI.alert(title, text, okLabel, cb)` one-button modal (cb runs however it is dismissed) | host-disconnect dialog |
| `css/style.css` | `.dk-summon.full .ds-ico { display: none }`; `.gl.ended .dock { animation: none }` | "자리 없음" clipped on phones; the dock stayed visible under the result card (animation fill pinned opacity 1) |
| `index.html` | inline SVG favicon, `<noscript>` | no favicon 404, friendly no-JS message |

`tests/ui-test.js` (UI-owned) still asserts the old partner chip: **"co-op partner chip shown"** and **"co-op reserves an
extra HUD row"** now fail by design (136/138); everything else passes. `tests/render-test.js` 30/30.

## Build
`node unbbal/tools/build.js` → `unbbal/dist/unbbal.html` (~1.1 MB: CSS + 15 scripts inlined, Google Fonts link
kept, build stamp). Fails loudly if a local reference is left un-inlined. Runs from `file://` (solo/ai, local P2P
between two file:// tabs, saves) and from any static host.

## Tests (Playwright, `PORT` default 8110, start `tools/serve.js` themselves when needed)
```
node unbbal/tests/e2e-all.js [--quick] [--shots=DIR]   # everything below + summary
node unbbal/tests/e2e-solo.js  [--secs 90]   # 34 checks: real-click solo run, panels, myth, sheet re-fit, pause, hidden tab, result, 다시하기, 나가기
node unbbal/tests/e2e-ai.js    [--secs 60]   # 31 checks (2 viewports): both fields active, gift, emote, read-only partner panel, win
node unbbal/tests/e2e-p2p.js   [--only local|manual] [--secs 60]   # lobby, lock, version mismatch, guest commands, bandwidth, hidden host, rematch, both disconnects
node unbbal/tests/e2e-peer.js                # PeerJS cloud unreachable → Korean errors, recovery
node unbbal/tests/e2e-dist.js                # build + file:// + served dist + file:// local P2P
node unbbal/tests/e2e-shots.js [--only bands|scenes]   # HUD bands on 360×640 / 390×844 / 430×932 / 844×390 / 1280×800 + all key screenshots
```
`tests/e2e-lib.js` = shared helpers (server, pages with console-error capture, slot taps / drags, toast recorder).

## Known limitations
- Short phones (≤ 640 px tall): the 56 vh sheets leave ~100 px; the field shrinks to 62 % and shows its top rows.
- A backgrounded **phone** browser freezes JS entirely; the host-side timer helps desktop tabs only.
- No mid-game rejoin (a dropped guest is replaced by the bot for the rest of that game).
