# Module: UI (`js/ui/ui.js` → `UB.UI` + `UB.Save`, `js/ui/input.js` → `UB.Input`, `css/style.css`)

DOM UI for every screen, the in-game HUD/dock, bottom-sheet panels, banners and toasts; localStorage save; canvas
pointer + keyboard input. Classic scripts, `UB` namespace; both files load in Node without a DOM (every call is
then a safe no-op, `UB.Save` works in memory). **The UI never touches the sim**: it reads the game (or the guest
view) in `update()` and talks to the app only through `hooks.command(cmd)` and `hooks.action(name, data)`.
Owned files: `css/style.css`, `js/ui/ui.js`, `js/ui/input.js`, `dev/ui-test.html`, `tests/ui-test.js`,
`tests/ui-shots.js`, `docs/modules/ui.md`.

## Integration (copy-paste for `main.js`)

```js
UB.Save.load();                                         // before anything reads UB.Save.data (NET uses .name)
UB.UI.init(document.getElementById('ui'), {
  command: function (cmd) { return runCommand(game, myIdx, cmd); },   // guest: net.s.sendCmd(cmd)
  action:  function (name, data) { /* see table below */ }
});
UB.Input.init(canvas, { getGame: () => game || view, myIdx: () => myIdx, command: (c) => uiHooks.command(c),
                        select: (s) => UB.UI.select(s) });            // UI.select also calls Render.setSelection
UB.bus.on('ui:layout', function (res) { UB.Render.resize(innerWidth, innerHeight, dpr, res); });   // HUD height changed
UB.UI.show('title');
// new game:   UB.UI.show('game', { mode: game.mode, game: game, myIdx: myIdx });  then Render.resize(..., UB.UI.reserved())
// every frame: UB.UI.update(game || view, myIdx, dtReal);
// every sim event (after Render/Audio): UB.UI.onEvent(ev, myIdx);
// game over (after the 'end' event, ~1 s later for drama): UB.UI.show('result', { game: game, myIdx: myIdx });
// co-op ping (≈1×/s): UB.UI.setNet({ rtt: net.s.rtt, unstable: net.s.snapAge() > 1500 });   // stored only (the renderer plate shows it)
// lobby: UB.UI.lobby(partialViewModel) exactly as in docs/modules/net.md (partial updates are merged)
// ?join=CODE deep link: UB.UI.show('lobby', { join: code, method: 'peer'|'local' }) pre-fills the join box
```

### Actions emitted (`hooks.action(name, data)`; also `UB.bus.emit('ui:action', {name, data})`)
| action | data | when / what main does |
|---|---|---|
| `startSolo` / `startAI` | `{diff}` | difficulty picker → create the game, `show('game')` |
| `p2pHost` | `{method}` | 방 만들기 (`'peer'│'manual'│'local'`). UI already switched the lobby to `role:'host'` |
| `p2pJoin` | `{method, code}` | 참가 — `code` is the normalised 5-char code, or the pasted offer blob (manual) |
| `p2pAcceptAnswer` | `{blob}` | manual host pasted the guest's answer |
| `lobbyDiff` / `lobbyReady` / `lobbyStart` / `lobbyLeave` | `{diff}` / `{v}` / – / – | lobby buttons (UI resets its own lobby model on leave) |
| `pause` | `{v}` | ⏸ / 계속하기 / Esc / P (solo & ai) → `command({c:'pause', v})`. **P2P never emits it**: the menu opens locally and the game keeps running |
| `restart` | – | pause menu (after confirm) or result 다시하기 (p2p label is "대기실로" → `net.s.toLobby()`) |
| `quit` | – | pause menu 나가기 (after confirm). **UI does not navigate** — main ends/leaves the game and calls `show('title')` (no result screen for `reason:'quit'`) |
| `menu` | – | result 메인. UI already shows the title; main just tears down |
| `settings` | `{master, music, sfx, muted, dmgNumbers, shake, quality, name}` | any settings change. UI already applied it to `UB.Audio` / `UB.Render.settings` and saved |

## Public API — `UB.UI`
| call | notes |
|---|---|
| `init(rootEl, hooks)` | builds all DOM into `rootEl` (`#ui`), loads `UB.Save` if needed, applies saved settings to Audio/Render |
| `show(screen, data)` | `'title'│'difficulty'│'lobby'│'game'│'result'│'codex'│'settings'`. `difficulty`: `{mode:'solo'│'ai', diff}`. `game`: `{mode, game, myIdx}` (resets HUD state, sets the co-op row before the first frame). `result`: `{game, myIdx}` or explicit `{win, reason, wave, time, kills, summons, dmgByUnit, diff, mode}`; records best/stats/codex into `UB.Save` once per game (`noRecord:true` to skip). `settings`/`codex` while in game (or `{overGame:true}`) open as overlays above the paused game. Menu screens call `UB.Audio.music('menu')` |
| `update(game, myIdx, dt)` | per frame; works on a game **or** a guest view. Diffs every value, writes DOM only on change (≈0.03 ms, ~0 mutations/frame at steady state) |
| `onEvent(ev, myIdx)` | banners, toasts, codex discovery, gamble reel results, selection follow-ups (move/merge/sell) |
| `select(null│{p, slot})` | opens/closes the unit panel (partner slot → read-only) and calls `UB.Render.setSelection` |
| `selection()` | current `{p, slot}` or `null` |
| `lobby(partial)` | merges into the lobby view model `{role, method, code, answer, status, peer, diff, ready:{host,guest}, rtt, error}`; a new `role` resets the rest; `lobby(null)` → back to create/join; returns the model |
| `reserved()` | `{top, bottom}` CSS px covered by the HUD and dock (safe-area insets and the raised 소환 button included). With the **side dock** (short landscape, solo) `bottom` is only the safe area — or just enough that the centred field never reaches under the dock. Changes (rotation, fonts, side dock) are announced with `UB.bus.emit('ui:layout', {top, bottom})` |
| `toast(msg, kind, opts)` | kinds `info│good│err│warn│gift│emote`; `opts.icon` (sprite icon) / `opts.por` (unit portrait) / `opts.dur`; identical consecutive toasts collapse into "×N" |
| `banner(kind, data)` | `countdown{n}`, `wave{n,name}`, `bossWave{n,type}`, `bossWarn{n,type}`, `legend{u,title}`, `myth{u,title}`, `myth-summon`, `myth-gamble`, `double`, `fail{sub}`, `trap{v}`, `timestop`, `bossKill{g}` — priority queue, one at a time |
| `panel(name│null, opts)`, `togglePanel(name)`, `panelOpen()` | `'gamble'│'upgrade'│'myth'│'hunt'│'unit'`; `panel('myth', {focus:'dragon'})` scrolls to + flashes a recipe |
| `back()` | Esc / hardware-back semantics: modal → codex detail → overlay → emote picker → panel → selection → pause toggle; menus go back to title |
| `setNet({rtt, unstable, ai})` | stored for the UI; the partner's name / ping / monster gauge are drawn by the renderer's field plate (no HUD chip any more) |
| `requestPause(v)`, `pauseMenuOpen()`, `summon()`, `pulse(name)`, `current()`, `isTyping()`, `applySettings()` | helpers used by Input / main |

Bus events emitted: `ui:action`, `ui:screen` (name), `ui:layout` ({top,bottom}), `ui:sheet` (`{panel, mode, h, w}` when a
panel opens/moves, `null` on close; main pans the solo field with it). `w` = width covered **from that screen edge** — with
the side dock the drawer sits next to the dock, so `w` = drawer + dock.

## `UB.Save` (localStorage `'ubzm.v1'`, every access in try/catch, corrupt JSON → defaults)
`data = { v:1, name, settings:{master, music, sfx (0..1), muted, dmgNumbers, shake, quality:'high'│'low', lastDiff,
method}, best:{easy|normal|hard|hell:{wave, win, time, wins, plays}}, codex:{units:{id:1}, monsters:{id:1}},
stats:{games, wins, kills, summons, myths, time, gambles}, tut:{seen:{summon|merge|myth|gamble|boss|speed: 1}} }`;
`settings.tips` (default `true`) switches the coach marks. A save from before coach marks with `stats.games > 0` loads with
every tip already seen (not a new player).
`load()`, `save()`, `saveSoon()` (debounced 0.4 s), `discover(unitId)`, `discoverMonster(type)`, `isDiscovered`,
`isMonsterSeen`, `best(diff)`, `recordResult({diff, wave, win, time, kills, summons, myths, gambles}) → {newBest, prev, best}`,
`setName(v)` (sanitised, ≤ 12 chars), `tipSeen(k)`, `markTip(k)`, `resetTips()`, `reset()`. Default nickname `운빨러####`; `shake` defaults off under
`prefers-reduced-motion`. **main does not need to save anything**: the UI discovers units/monsters from events (own
field) and records the result in `show('result')`.

## `UB.Input`
`init(canvas, {getGame, myIdx, command, select})`, `setEnabled(bool)`, `cancel()`, `destroy()`, `dragging()`.
Pointer Events with capture (mouse/touch/pen, a 2nd finger cancels): tap own unit → select (tap again / empty slot /
off-field → deselect), drag own unit > 8 px → `UB.Render.setDrag({p, from, sx, sy, over})` ghost, drop on another own
slot → `{c:'move', from, to}` (selection follows the unit), long-press 430 ms → select (+ vibrate), tap partner unit →
read-only panel, tap own lucky box → `{c:'box'}`. Desktop hover cursor: `grab` own unit, `pointer` partner unit / box.
Keyboard (`event.code`, so Korean IME layouts work; ignored while typing): Space/S 소환 (with button feedback,
≤ 8/s when held), Q 도박, W 강화, E 신화, R 사냥, F cycle speed, 1/2/3 speed, M 합성, X 판매, G 선물 (co-op),
P pause; **Esc is handled by `UB.UI.back()`** (works on every screen, not only in game).

## Behaviour notes
- **Panels** are bottom sheets above the dock (the dock stays usable). Placement adapts to the renderer's
  `fieldRect`: in co-op portrait the sheet flips to a *top* sheet when that hides less of the field it is about
  (my panels → top, partner unit → bottom); on landscape screens ≥ 640 px wide panels become a side card on the
  right/left (whichever hides less of the target field; on short landscape phones it sizes to its content).
  Phone sheets are capped at 47 vh (myth list 42 vh). **Solo phones where that would hide the field** (short screens,
  or the renderer's tall upright board): the cap is computed so the field above the sheet keeps ≥ 74 % of its
  unfocused size (sampled from `Render.fieldRect` while no sheet is open; `--sheet-max`; 360×640 classic board → ≈ 300 px),
  lists scroll, and `.sheet.compact` shrinks every panel (reel 58 px, upgrade/hunt/myth rows −20 %, unit portrait 52 px).
  The unit panel and the gamble cards never go below their content height (합성/판매 and the 3 cards always visible —
  the field then shrinks further, to the renderer's 62 % floor). Dismiss: ✕, tap outside (non-unit panels), swipe toward the edge, Esc, or the dock
  button again. Banners/toasts re-centre in the space left free.
- **Layout bands**: phones ≤ 700 px tall get a slimmer HUD (44 + 32 px rows) and dock (56 px buttons, 68 px 소환) →
  360×640 bands 91/84 px (were 104/102). **Short landscape (≤ 500 px tall)**: one slim HUD row (42 px, top band 50 px);
  solo → a **vertical side dock** on the right (2×2 buttons + full-width 소환, 132 px wide) — the field gets the full height
  (844×390: scale 0.375 → 0.59) and panels open as a drawer beside the dock; co-op → a slim one-row bar (44 px buttons,
  icon + label in a row, 54 px 소환, band 66 px) since both fields span the width side by side.
- **Summon** (core `canSummon` / `summonRoom`): enabled whenever the next roll can land (empty slot *or* a same-unit
  partial stack). Full board: the button shows a hint line instead of the icon — `겹치기 N%` (chance the roll stacks),
  `<유닛> 대기` (the kept roll fits) or `자리 없음` + `<유닛>` (it doesn't); nothing can land → `자리 없음` + `합성·판매 필요`, greyed.
  A blocked press sends the command once so the sim's own `err` ("코인이 부족해요!" / "자리가 없어요! (…)") explains it;
  holds stop at the first refusal. 행운 상자 free summon → toast with the unit's portrait.
- **Gamble 천장**: each card's gauge is `pity / ceil` (영웅 4 · 전설 8 · 신화 12 from `gambleOdds`), text
  `확정까지 N회` → `다음은 확정!` (gold pulsing card, 100 %). `room:false` → that tier greys out with "자리 없음".
  The 꽝 result line and the closed-sheet 꽝 banner say how many fails are left; the rule line under the cards is built
  from `BAL` (`꽝마다 +2%p · 연속 꽝 4/8/12회면 다음은 확정!`).
- **Hunt**: reward chips show the live coins (`huntInfo().coins`, wave-scaled); the win toast uses `ev.g` / `ev.n`;
  the escape toast uses a proper particle (`미믹이 도망갔어요…`). The cooldown ring hugs the icon (no longer cuts the label).
- **보스 집중** (`bossFocus` event / `wave.focus`): centre banner "보스 집중! · 마지막 15초 · 모든 영웅이 보스를 노려요"
  (crosshair, priority 8) + HUD state: wave panel pulses faster, spinning crosshair next to a bigger gold timer,
  label "보스 집중!".
- **First-play coach marks** (new save, `settings.tips`): one tip at a time, a pulsing ring on the real target + a speech
  bubble with 복냥이: 소환 (until the first summon) → 같은 영웅 3개 → 합성! (ring on the 3-stack slot; with its unit panel
  open it moves to the 합성 button) → 신화 조합 가능 (→ the 조합 button inside the myth panel) → 보스 (after the BOSS banner,
  7 s) → 행운석/도박 (until the gamble panel opens) → 배속 (wave 3 at 1x, 8 s). The coach layer has `pointer-events:none`
  (only its ✕ is clickable), waits while a big centre banner is up, hides dock tips while a sheet is open and never
  covers the field it talks about (bubble above/below the island, in the side margin, over the partner field, or it
  waits). ✕ dismisses one tip (first time: toast pointing at 설정 › 초보 도움말); turning the setting back on replays them.
- Resource "+N" pops float **below** their pill (above they collided with the wave bar / top edge) and aggregate a burst
  (0.3 s); spends never net against gains. The HUD stacks above toasts so pops stay visible.
- Difficulty picker: a "처음이라면 추천!" badge on 쉬움 until the first game. Result screen: stat tiles with icons,
  신화 / 합성 / 도박 (wins/tries) chips, and on a defeat one "팁 ·" line chosen by the reason (overflow / boss).
- **Gamble reel** starts spinning on tap, lands `UB.Audio.REVEAL` (0.95 s) after the click on the server's result
  (works with P2P latency), then 성공 glow + sparks or 꽝 shake; 전설/신화 wins also fire a centre banner. If the sheet is
  closed mid-spin the outcome is shown as a banner. Buttons lock while spinning; an `err` aborts the reel.
- Selection follows `move` events, jumps to the merge result when merged from the panel, and clears when the slot
  empties (sell/gift/myth). `myth` (own) closes panels for the cinematic.
- Summon: tap, or hold 420 ms → repeat (170 ms → 85 ms). Failed presses shake the button that caused the `err` toast.
- No emoji in key UI: all imagery is `UB.Sprites.iconURL/portraitURL/monsterPortraitURL` (× DPR) or inline SVG.
  Without `UB.Sprites` the UI falls back to lettered rarity tiles.
- `prefers-reduced-motion`: animations collapse to fades, no shakes/spins/confetti.

## Deviations from DESIGN.md
- Esc lives in `UB.UI.back()` (all screens) rather than `UB.Input`; Input adds G (gift) and P (pause).
- `quit` does not navigate (main decides); `menu` navigates to title itself.
- In P2P the ⏸ button opens a non-pausing menu and never emits `pause`.
- Extra API: `selection, setNet, banner, panel/togglePanel/panelOpen, back, requestPause, pauseMenuOpen, summon,
  pulse, current, isTyping, applySettings`; extra bus events `ui:layout`, `ui:sheet`, `ui:screen`, `ui:action`.
- UI applies settings to `UB.Audio`/`UB.Render.settings` itself (idempotent if main does too) and sets the menu music.
- The co-op partner chip of §6.4 (name, count, ping) lives on the renderer's field plate; the HUD has no third row.
- Short landscape solo uses a vertical side dock (DESIGN only describes the bottom dock).

## Limitations
- Co-op portrait keeps the old sheet caps (the top sheet covers the partner field by design).
- With the renderer's upright solo board on short phones (360×640) an open gamble/unit sheet still hides the board's
  lower rows (its 62 % zoom floor is reached) — see the RENDER request in the hand-off report.
- Side dock: on very narrow landscape phones (< 700 px) the bottom band grows a little so the field stays clear of the
  dock (667×375: field scale 0.48). Tips anchored to the side dock sit left of it, over the field's right margin.
- `navigator.share` is used only on touch devices; desktop "링크 공유" copies the `?join=CODE[&m=method]` link.
- Clipboard paste needs permission; on denial the textarea is focused with a "길게 눌러 붙여넣기" hint.

Results: `ui-test.js` 185/185 (stub renderer; phone, desktop, rules + onboarding, 360×640 + 844×390 layout suites);
`ui-shots.js` 0 console errors, 0 overflow on 390×844@2x and 1280×800 (+ `--only short|land`). Real-game sessions
(index.html, solo/AI, 2x→3x, W1→W45 with debug jumps) at 390×844@2, 1280×800, 844×390, 667×375, 360×640.
`UI.update` < 0.25 ms per frame on a full co-op board with the myth panel open (test bound), < 60 DOM mutations / 600 frames.

## How to test
```
node unbbal/tools/serve.js 8103 &
node unbbal/tests/ui-test.js 8103 [--real]        # functional: navigation, summon/long-press, all panels, gamble,
                                                   # upgrade, myth craft, unit panel merge/sell, drag move, keyboard,
                                                   # hunt, box, pause, result+save, lobby actions, co-op gift/emote,
                                                   # read-only partner panel, settings persistence, perf; phone + desktop;
                                                   # summonRoom hint/자리 없음, 천장 gauge, live hunt coins, 보스 집중,
                                                   # coach marks (targets, ✕, persistence), 360×640 sheets, 844×390 docks
node unbbal/tests/ui-shots.js 8103 out/ [--real] [--only phone|desktop|short|land] [--filter panel]   # 56 scenes
open http://localhost:8103/dev/ui-test.html?dbg=1   (harness: ?stub=1 stub renderer, ?dbg=1 debug drawer incl. 보스 집중 /
                                                    천장 / 꽉 찬 칸 / 팁 다시, ?screen=codex)
```
