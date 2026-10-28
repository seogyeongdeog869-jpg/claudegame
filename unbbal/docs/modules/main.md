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
Leaving the co-op flow for the title (result 메인, pause 나가기, the guest's host-lost dialog) = `netLeave()` (close the
link / room) **+ `UI.lobby(null)`**, so the next 친구와 협동 starts on a fresh lobby (no dead room code, no peer that
looks connected). The reset is not inside `netLeave()`: `p2pHost` / `p2pJoin` call it first and keep the lobby's
difficulty.
`UB.App = { state(), mode(), myIdx(), game(), isGuest() }` (read-only, always present).

## Loop (`loop` → `tick`)
- `dt` = rAF delta, clamped to 0.1 s (tab switches / stalls never fast-forward).
- Authoritative game: `acc += dt × speed`; `while (acc ≥ TICK && n < 12)`: `Sim.step`, bots every 15 ticks
  (`Bot.think` for every player that has a bot memory), drain. Backlog beyond 12 steps is dropped.
- Drain after every step / command → `Render.onEvent` → `Audio.onEvent(ev, myIdx)` → `UI.onEvent(ev, myIdx)` →
  `bus.emit('sim', ev)`; `end` schedules the result screen (1.3 s).
- Render: `Render.frame(game|view, alpha, dt)` with `alpha = acc / TICK` (guest: `1` — the playout already placed
  every monster for this frame, see *Guest playout*), then `UI.update(game|view, myIdx, dt)` and
  `Audio.setField(monsterCount(my field), myIdx)` (exact count for the music's danger layers). On menu screens the canvas is drawn only for ~0.5 s after a transition (the menu
  screens are opaque), saving battery.
- Resize: `window resize`, `orientationchange`, `visualViewport resize` and `ui:layout` set a flag; the next frame calls
  `Render.resize(innerWidth, innerHeight, dpr, UI.reserved())` (deduped by size + bands). Game start resizes immediately.
- `ui:sheet` → `Render.setFocus(freeRect)` (solo only): the field glides/zooms into the area the sheet leaves free
  (bottom / top sheet or side card), restoring on close. Min zoom 62 %; below that the sheet may cover the far edge.
- Audio: unlocked on the first pointer/touch/key gesture (capture listeners); music: menu screens by UI, `game` on
  entering a game, the rest automatic from events (`UB.Audio.autoMusic === false` → main also sets victory/defeat).
  Verified in the real game by `tests/e2e-audio.js`: title `menu` → countdown `game` → boss wave `boss` → next wave
  `game` → pause muffled → 나가기 `menu` (un-muffled, no defeat stinger) · `victory` / `defeat` → 다시하기 `game` →
  메인 `menu`; hidden tab suspends the context. All 30 sim event types reach `Audio.onEvent` and route to a sound.
- Sprites: monster + boss buckets for the current field scale are warmed with `Sprites.warmAsync` during the 3-2-1
  countdown (the renderer warms units on layout).
- Visibility: hidden tab → **offline** games auto-pause (stays paused with the menu when back): solo / ai, and a P2P
  host game whose guest was replaced by the bot (`game.offline`). A hidden **P2P host that still serves a guest**
  (`net.s`, no takeover) keeps simulating on a 200 ms timer (browsers throttle it to ~1 Hz; up to 90 steps per tick) so
  the guest never freezes; when the guest drops while the tab is hidden the timer stops and the run pauses.

## Modes
- **solo / ai**: `Sim.create({mode, diff, seed: random, names: [Save name, 'AI 냥이']})`; ai → `bots[1] = {skill: .75}`.
- **P2P host** (player 0): `Net.host(method)` → `onConnection` → `Session(host, {snapshot: hostSnapshot})`. Lobby view
  model mirrors session events; `lobbyStart` → `session.start()` → `host.setAccepting(false)` (room locked) → game.
  Guest commands → `Sim.command(game, 1, cmd)` (`pause` ignored). Every frame `session.hostFrame(game)`.
  `end` → `session.end(result, game)` (final snapshot + end). Result "대기실로" → `session.toLobby()`.
  Guest leaves mid-game → `bots[1]` takes over + toast "친구 연결이 끊겨 AI가 대신합니다" + plate badge "AI 대신", and
  `game.offline = true`: from then on the game is local like solo — `pause` is accepted (sim + the `pause` action),
  a hidden tab auto-pauses, no background timer. The UI's ⏸ / `P` / `Esc` and its pause card treat a P2P game as
  "online" only while `!G.offline` (ui.md), so the host gets the real 일시정지 / 계속하기 card after a takeover.
  Guest leaves in the lobby / on the result → room reopened (`setAccepting(true)`; a manual offer is single-use → a new
  one is made back in the lobby). A guest that rejoins the reopened room while the host is still on the result is
  kept: "대기실로" then shows it (`session.state === 'lobby'` → peer, ready flag, "친구가 들어왔어요!") instead of
  calling `toLobby()` (which only applies to a session in `game`/`ended`).
- **P2P guest** (player 1): never simulates. `start` → `Sim.createView()`; each `snap` is queued in the playout buffer
  (below), applied on its clock and its events dispatched at their own ticks with myIdx 1. Commands go through `session.sendCmd`. Host lost (game/result) → one-button dialog
  `UI.alert('호스트와 연결이 끊겼어요', …, '메인으로')` → title. Host back to lobby → guest follows (also when the guest
  pressed 대기실로 first and waits in the lobby: the session's `state` event lobby ← ended/game updates the status to
  "방장이 대기실로 돌아왔어요. 준비를 눌러 주세요").
  Connection hint (every 1 s): **only while the game is live** (app `game` and session `game`) a snapshot older than
  1.5 s → "연결이 불안정해요" toast (once per stall) + "불안정" badge; before a game's first snapshot the age counts from
  the game start (`snapAge()` is Infinity then). After `end` (the 1.3 s before the result, the result screen) the host
  sends no snapshots on purpose → no hint, and `{unstable:false}` keeps being pushed so the badge clears.
  Version mismatch → session error text in the lobby.
  **In-flight one-shot commands** (`box`, `hunt`): the view only shows a command's result once a snapshot that
  includes it is applied (RTT + playout delay), so a quick second tap would act on the stale view and earn the host's
  refusal (error toast + sfx + shake). Every snapshot carries the session ack `a` (last guest command handled); until
  the *applied* snapshot's ack reaches the first command's number (`session.cmdN`), repeats are dropped silently and
  return `{ok:true, pending:true, dup:true}` (3 s safety cap). Summon is not guarded: its refusal explains itself and
  also happens in solo.
- **Deep link** `?join=CODE` (method `peer`), `?join=CODE&m=local|manual` (manual: the raw offer blob) → lobby + join.

## Host → guest traffic shaping (`packEvents` / `unpackEvents`)
The session calls main's `snapshot` hook right before it reads its event batch, so packing sees exactly the
snapshot state. On the wire only (the host keeps full events locally):
- **Tick markers**: `drain()` puts a bare number (the sim tick) before each tick's events; packed relative to the
  snapshot tick (`-3 … 0`). The guest plays every event back at its own tick.
- **Hit folding (kill-aware, per monster)**: a live monster gets one `hit` per snapshot (damage summed, crit kept,
  the first hit's unit). A monster that dies in the batch keeps its *killing blow* exactly where it is (the renderer
  ties the kill pop to that landing projectile); all its earlier hits fold into its first one.
- **Known monsters carry no coordinates**: alive in this snapshot or in the previous one the guest received (it
  still holds the object — as a ghost until the kill plays). `atk` becomes `[−code, m]` when the slot still holds the
  unit, fx is the default and the shooter is at its stack spot; `spawn` → `['S', p, m]`, `kill` → `['K', p, m, g]`,
  `hit` → `[m, d, code]`. Everything else passes through. Unknown wire tags are ignored (own-property lookup).
- Adaptive snapshot rate: 20 Hz ≤ 140 monsters total, 15 Hz ≤ 220, 12 Hz above.
- Main caps its own backlog at 6000 events (cosmetic first); the session's congestion trim recognises the packed
  cosmetic arrays too.

**`UB.Sim.compactEvents` — measured, not used.** `tests/net-bw.js` (two pages, `local`, variants interleaved in 4 s
windows ×3, tick-windowed so damage parity is exactly 1.000):

| scenario (KB/s host→guest) | 1x | 3x | kill-pop sync (guest / host) |
|---|---|---|---|
| normal (W12, ~8 slots/board) — previous packing | 21.9 | 34.1 | = host |
| late (W35, 2 × 18×3 legends/myths, 2 × 85 monsters) — previous packing | 80.9 | 114.9 | = host (81 / 87 %) |
| late — `compactEvents` per tick + packing | 75.3 | 100.1 | **34 / 41 %** vs 77 / 83 % |
| late — shipped (kill-aware fold + coordinate-free known monsters) | **71.0** | **84.0** | = host (83 / 87 %) |
| normal — shipped | 22.5 | 32.8 | = host |

`compactEvents` folds the dying monster's hits too, so the guest's kill pops stop waiting for the projectile
(sync −45 points); with the shipped packing on top it no longer saves bytes (85.2 vs 86.5 KB/s). Late 3x events
fell 62 → 32 KB/s; the rest (≈ 52 KB/s) is the snapshot itself (core format). Normal play is snapshot-bound.

## Guest playout (jitter buffer)
Snapshots are queued and applied on a smooth clock `pt` (sim ticks) that runs behind the newest snapshot by an
adaptive delay = max(EMA interval + 2.5 × EMA jitter, decaying peak gap) + 12 ms, clamped 40–400 ms (≈ 70–110 ms on
a clean link). The clock rate follows the buffer level gently (±12 %), skips ahead when ≥ 1 s behind, and stops
`EXTRA_S` (150 ms) past the newest snapshot (extrapolation cap).
- Monsters move along the **path distance**, not x/y: a per-monster tracker follows a predicted walk (catalogue
  speed) and only corrects what falls outside the snapshot's whole-unit rounding band (±0.5 = ±15 % of a tick's
  walk at 1x), retuning its velocity; stun/freeze stop at once, teleports snap. Late snapshot → keep walking at the
  tracked speed (≤ 150 ms).
- Events of tick t are dispatched when the display reaches t − 1 → t (threshold centred on the frame), so
  projectiles leave when the target is where the host showed it.
- Monsters killed (or escaped) inside a segment stay as `dead` ghosts until their kill plays (no vanish-then-pop);
  `monsterCount()` skips them, so HUD numbers are the snapshot's.
- Hidden tab / backlog > 40 / game end → catch up (apply all, dispatch all). The `end` message waits for the final
  snapshot's own `end` event to play.

Measured with `tests/net-smooth.js` (guest field with no units: every monster walks at catalogue speed; ratio =
per-frame path distance / expected; host renderer CV 0.004–0.015 is the reference):

| link (one side: ?lag/jitter/loss) | speed | CV before → after | stall % before → after | jump % before → after | aim error (ticks) before → after |
|---|---|---|---|---|---|
| none | 1x | 0.49 → **0.03** | 4.2 → 0 | 4.1 → 0 | 0.49 → 0.51 |
| none | 3x | 0.33 → **0.04** | 1.9 → 0.01 | 2.2 → 0 | 1.39 → 0.56 |
| 80 / 30 / 0 (RTT ≈ 160) | 1x | 0.89 → **0.06** | 10.3 → 0 | 8.1 → 0 | 0.47 → 0.46 |
| 80 / 30 / 0 | 3x | 0.60 → **0.04** | 7.1 → 0 | 7.5 → 0 | 1.72 → 0.41 |
| 200 / 60 / 1 % (RTT ≈ 330) | 1x | 0.89 → **0.11** | 18.5 → 0.7 | 12.7 → 0 | 0.47 → 0.31 |
| 200 / 60 / 1 % | 3x | 0.78 → **0.06** | 16.6 → 0.07 | 10.9 → 0 | 1.87 → 0.55 |

Guest numbers (coins, stones, monster count, wave, wave timer ±1 tick) equal the host's at the same snapshot tick
(8/8 samples per row), HUD monster text = view count.

## `?debug=1` → `UB.debug`
`game() view() app() myIdx() cmd(c, p?) coins(n, p?) stones(n, p?) give(id, n?, p?) wave(n) spawn(type, n, p?)
win() lose() speed(v) step(n) bot(p, on) net() resetBw() netRaw(bool) netPack('mon'|'unit'|'unit0'|'core') evBytes()
evCount() errors() render() playout() playoutTrace(on) pt()` — `playout()`: guest buffer stats (command ack of the applied snapshot, lag/delay/jitter ms,
extrapolated / starved frame %, jumps, catch-ups, ghosts, dispatch timing); `pt()`: playout clock (guest) / tick (host).
(`UB.Sim.debug` underneath; modifiers work on the local authoritative game only). `?mute=1` starts muted.
`?lag=L&jitter=J&loss=P` turns on the `local` transport's link simulator (see net.md).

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

Current state of the other owners' suites with this integration: `tests/ui-test.js` 185/185, `tests/render-test.js` 40/40,
`tests/core-test.js` 34/34.

## Build
`node unbbal/tools/build.js` → `unbbal/dist/unbbal.html` (~1.25 MB: CSS + 15 scripts inlined, Google Fonts link
kept, build stamp). Fails loudly if a local reference is left un-inlined. Runs from `file://` (solo/ai, local P2P
between two file:// tabs, saves) and from any static host.

## Tests (Playwright, `PORT` default 8110, start `tools/serve.js` themselves when needed)
```
node unbbal/tests/e2e-all.js [--quick] [--shots=DIR]   # everything below + summary
node unbbal/tests/e2e-solo.js  [--secs 90]   # 34 checks: real-click solo run, panels, myth, sheet re-fit, pause, hidden tab, result, 다시하기, 나가기
node unbbal/tests/e2e-ai.js    [--secs 60]   # 31 checks (2 viewports): both fields active, gift, emote, read-only partner panel, win
node unbbal/tests/e2e-p2p.js   [--only local|manual] [--secs 60]   # lobby, lock, version mismatch, guest commands, bandwidth, hidden host, rematch, both disconnects
node unbbal/tests/e2e-coop.js                # 23 checks, one browser profile (same nickname), guest ?lag=120&jitter=40: "name 2P",
                                             #   "불안정" timing (held first snapshots, never on the result), box / hunt double taps, guest
                                             #   lobby status, guest 메인 + rejoin during the host's result, fresh lobbies after 메인 /
                                             #   나가기 / host-lost dialog, takeover → pause (sim + the real ⏸ / 계속하기 / P UI: solo
                                             #   pause card) + hidden auto-pause (also dropped while hidden)
node unbbal/tests/e2e-peer.js                # PeerJS cloud unreachable → Korean errors, recovery
node unbbal/tests/e2e-dist.js                # build + file:// + served dist + file:// local P2P
node unbbal/tests/e2e-shots.js [--only bands|scenes]   # HUD bands on 360×640 / 390×844 / 430×932 / 844×390 / 1280×800 (landscape solo:
                                                        #   side dock rail → field must stay left of it) + all key screenshots
node unbbal/tests/e2e-audio.js [--secs 20]  # 17 checks: audio in the real game (event coverage, music states, my-field intensity,
                                            #   partner bus, 3x late co-op voice/node stats, myth ducks combat + music)
node unbbal/tests/e2e-robust.js [--loops 10] # 17 checks: restart/rematch loops (solo/ai/p2p) without leaks, hidden-tab pause,
                                            #   resize storm, deep links, guest command spam + forged messages, quits, protocol mismatch
node unbbal/tests/net-smooth.js [--check] [--links "0/0/0,80/30/0,200/60/0.01"]   # guest motion / aim / numbers table
node unbbal/tests/net-bw.js [--modes unit0,unit,mon,core]                           # KB/s + kill-pop sync per packing
```
`e2e-all.js` runs solo · ai · p2p · coop · peer · audio · robust (`--loops 4` with `--quick`) · net-smooth --check (2 links)
· dist · shots.
`tests/e2e-lib.js` = shared helpers (server, pages with console-error capture, slot taps / drags, toast recorder).

## Robustness (measured by `e2e-robust.js`, loop 2 → loop 10)
Solo / AI (다시하기 and 메인 → title alternated) and P2P rematch: window/DOM listeners 78 → 78, intervals 1–2 → same,
UB.bus handlers 3 → 3, rAF one main loop (+ the title lineup), open connections 1 → 1, audio tracks ≤ 2, heap after
gc +0.7–0.8 MB (caches), DOM nodes ±8, zero errors. Guest spamming 650 commands + forged `snap/start/end/welcome`
and a 200 KB command: flood guard drops ~545, host never errors, link stays up, next command works.

## Known limitations
- Short phones (≤ 640 px tall): the 56 vh sheets leave ~100 px; the field shrinks to 62 % and shows its top rows.
- A backgrounded **phone** browser freezes JS entirely; the host-side timer helps desktop tabs only.
- No mid-game rejoin (a dropped guest is replaced by the bot for the rest of that game).
- The guest's display runs ≈ 70–110 ms behind the newest snapshot on a clean link (up to 400 ms on a spiky one):
  the price of zero stutter. Its own commands therefore show after RTT + that delay.
