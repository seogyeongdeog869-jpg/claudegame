# Module RENDER — `js/render/renderer.js` (`UB.Render`) + `js/art/fx.js` (`UB.FX`)

Everything drawn on the game canvas under the DOM HUD: layout, static layers, the animated world, units and monsters
(via `UB.Sprites`), and every VFX driven by sim events. Classic scripts, `UB` namespace, no dependencies; both files
load without a DOM (no-ops). Owned files: `js/art/fx.js`, `js/render/renderer.js`, `dev/render-test.html`,
`tests/render-test.js`, `tests/render-shots.js`, `tests/render-game-shots.js`, `tests/render-prof.js`,
`docs/modules/render.md`.

## Integration (main.js)

```js
UB.Render.init(canvas);                                    // once; canvas = #game
UB.Render.resize(innerWidth, innerHeight, devicePixelRatio, UB.UI.reserved());   // on load / resize / HUD change
UB.Render.setView({ myIdx, mode });                        // 'solo' | 'ai' | 'p2p'; guest: myIdx 1
// every sim event, after each step()/command() drain (same place as Audio/UI):
UB.Render.onEvent(ev);
// every rAF:
UB.Render.frame(game /* or guest view, or null on menus */, acc / UB.Sim.TICK /* or net.alpha() */, dtRealSeconds);
// input / UI:
UB.Render.hitTest(x, y) → {p, slot} | {p, box:true} | {p, field:true} | null
UB.Render.setSelection({p, slot} | null);  UB.Render.setDrag({p, from, sx, sy, over} | null);
```
All coordinates are **CSS px relative to the canvas' top-left corner** (subtract `canvas.getBoundingClientRect()`
if the canvas is not at 0,0). `resize()` sets the canvas backing store to `css × min(dpr, 2)` and its
`style.width/height`. `frame(null)` draws only the animated night-sky backdrop (title/menu screens sit on it).

## Public API (`UB.Render`)

| call | notes |
|---|---|
| `init(canvas) → bool` | 2D context with `alpha:false`; builds the VFX sprite library; reads `prefers-reduced-motion` (shake ×0.3, flashes ×0.4, vignettes ×0.6). |
| `resize(cssW, cssH, dpr, {top, bottom})` | relayout + rebuild cached layers (sky, island, glow layers); warms unit sprites with `UB.Sprites.warmAsync`. |
| `setView({myIdx, mode})` | `solo` → 1 field; co-op → mine + partner. The field count is also clamped to `game.players.length`. |
| `frame(game, alpha, dt)` | `alpha` ∈ [0,1] interpolates monsters between `px,py` and `x,y`. Never throws (errors → `UB.reportError`, rate-limited). Detects a new game object and resets all VFX state. Paused games freeze world VFX; the sky keeps twinkling. |
| `onEvent(ev)` | any §5.6 event; garbage-safe. |
| `hitTest(sx, sy)` | my field first; lucky box (radius ≥ 24 CSS px) beats slots; `{p, field:true}` for the island outside the grid; `null` elsewhere. |
| `slotRect(p, s)` / `fieldRect(p)` / `fieldToScreen(p, x, y)` | per §6.2, orientation-aware. `fieldRect` is the play area **as drawn**: 760×460 field units × scale, or 460×760 when the board is upright (`rot: true`); the island margin/cliff extend beyond it. `null` for a field that is not laid out. Sim coordinates stay landscape (`fieldToScreen` rotates them). |
| `screenToField(sx, sy) → {p, x, y} \| null` | extra: inverse of `fieldToScreen` (returns sim coordinates). |
| `setSelection(sel)` | pulsing white tile + dashed rotating range circle (`UB.Sim.unitStats(...).range`, cached 0.5 s). |
| `setDrag(d)` | source copies fade to 32 %, ghost stack follows `(sx, sy)` with a rarity glow, `over` slot glows green. |
| `settings` | `{dmgNumbers, shake, quality:'high'\|'low', autoQuality:true, rotate?}` — read live every frame; UI may mutate it or replace the object. `autoQuality:false` pins the chosen quality; `rotate:false` keeps the solo portrait board landscape. |
| `clear()` | drop all VFX/particles/floaters/pending impacts (e.g. on restart). |
| `stats()` | `{ms, effects, projectiles, deferred, particles, floaters, fields, layout, dpr, quality, auto, frameEma, autoDrops, focus, rot, sprites}` — `quality` is the effective one; `auto` = adaptive quality currently holding it at low; `focus` = fields showing the 보스 집중 lock-on. |
| `layout()` | `{mode:'solo'|'stack'|'side', cssW, cssH, dpr, reserved, fields:[{p, mine, x, y, w, h, scale, plate, rot}]}` (`w/h` as drawn). |
| `profile(true/false)`, `profile()` | dev: per-section timing (avg ms). `_dbg`, `_fx()` are dev-only probes used by the harness/tests. |

## Layout
- Reserved HUD bands are never covered by a field; fields are fitted as large as possible between them.
- **Solo, portrait screens: upright board.** When a 90°-clockwise board scales ≥ 15 % bigger than the landscape one
  it is drawn upright (portal top-right, path running clockwise down the right side; the sim is untouched — every sim
  coordinate is converted at read time, the island/tile/glow layers are built per orientation). 390×844 → scale
  **0.774 (upright) instead of 0.485: 2.5× the board area**. `settings.rotate = false` opts out.
- **Co-op**: stacked (partner top, mine bottom) unless side-by-side gives a ≥ 8 % bigger scale. Side-by-side is
  **asymmetric** — my board is up to 1.4× the partner's (partner ≥ 72 % of mine): 1280×800 → mine 0.918 / partner
  0.661 (was 0.789 / 0.789; my board +35 % area). Phone portrait co-op stays stacked at 0.485 (width-limited).
- Sheets: the UI shrinks `reserved.bottom` while a sheet is open, the field slides/re-fits above it and returns after.
- Each co-op field has a canvas label plate (name, ★ on mine, monster icon + count, yellow→orange→pulsing red gauge),
  22 CSS px above it, drawn under the world so tall bosses overlap it naturally.
- Each co-op field is clipped to its own part of the screen, so meteors, pillars and rays never spill into the partner.
- **Big sprites stay whole at the visible edge.** The path runs 46 field units inside the island's outer edge, but a
  boss's art reaches 0.59–0.77 × its sprite size sideways (`UB.Sprites.monsterHalfWidth`) — on the upright phone board
  (3 CSS px side margin), in stacked phone co-op and at the side-by-side clip the screen / clip edge used to cut off
  the golem's arm, the vampire's cape or the dice god's orbiting die (≈ 10–20 CSS px). Bosses and hunt monsters are now
  drawn pulled inward just far enough that their art ends ≥ 2 CSS px inside the field's visible horizontal range
  (canvas, or the field's clip): 390×844 upright → 스톤 골렘 / 주사위신 ≈ 24 CSS px in, 킹슬라임 ≈ 4 px, nothing
  when the boss is away from the edge. The offset is continuous along the path (the boss cuts the corner a little) and
  follows the focus pan/zoom. Everything anchored to the monster uses the drawn position: hunt ring and timer, HP and
  boss bar, 보스 집중 reticle and focus lines, projectile / beam targets and homing, hit sparks, damage numbers, boss
  skill FX, hunt "도망!", death pop and death burst. Area effects and chain-bolt points stay at their sim position.
  Ordinary monsters fit inside the island and are never moved. Vertical overflow is not corrected (a boss's crown on
  the top lane may rise into the HUD band, or in stacked co-op be cut at the clip between the two boards).
- Field origins are snapped to device pixels; the island layer is a 1:1 blit (crisp at any DPR).

## Rendering pipeline (per frame)
sky (cached gradient/nebula/moon/hills + parallax clouds, twinkling stars, rising sparkles, shooting stars) → plates →
per field: island (cached: drop shadow, earth cliff with strata/roots, textured grass, flowers, sand path with pebbles
and wheel ruts, slot tiles, portal stone) → path flow chevrons (cyan + slower when 시간술사's aura is up) → portal
swirl (red during boss entrance, pulses on spawns) → ground decals (scorch/frost/poison, capped) → tile layer (cached
rarity glows for 일반–영웅, live pulsing 전설, rainbow-cycling 신화, fortune 3×3 aura, paladin grid aura, chrono dial,
selection, drag target, dashed rainbow outline on ingredients of a craftable myth) → ground FX (shadows of lobbed shots,
meteor target shadow, black-hole disc) → monsters (counting-sorted by y, interpolated, hunt timer ring, hit flash,
death-pop corpses; LOD by crowd size, below) → time stop: a pre-built grey copy of the island cross-fades in and
monsters switch to cached monochrome bodies (no full-screen blend pass) → units (stack glide, drop-in
pop + landing squash, attack squash, facing the last target, idle bob desynced per copy, merge badge) → lucky box
(rays, glow, timer ring, wobble, "터치!") → projectiles/beams → particles (normal, additive) → chains, meteors, pillars,
rays, smite, black hole, dice, slashes → 보스 집중 focus lines + lock-on reticle → HP bars (batched, 4 fills; one bar
per ½–1 monster-tall screen cell in crowds > 36 so packed columns don't form "ladders") + boss bar (name, % inside
the bar, damage trail, shield, enrage flash, 집중! tag; clamped inside the field clip/screen, flips below the boss on
the top path) → damage numbers → time-stop clock → screen:
myth spotlight dim, gift flights, drag ghost, emote bubbles, red vignette (danger ≥70/≥90, warn pulse, boss warning
siren, boss entrance), flashes.

## Events → visuals
- `atk`: per-copy attack timer + facing; projectile by `fx` (arrow, bolt, wind arrow + leaves, ice shard, frost orb,
  snow wisp, spinning hammer/mace, flipping coin, card, lobbed bomb with fuse sparks, cannonball + muzzle smoke,
  fireballs with flame trails, poison/plague globs, star, rolling die, holy orb, void orb, clock, shuriken), all homing
  on the live monster; `snipe` = tracer + muzzle flash; `icebeam` = beam; `dragonfire` = breath stream; `meteor` = falls
  from the sky (fades in) with a growing ground shadow; `lightning/storm/zeus` = charge glow (the `chain` draws).
- **Impact deferral**: `hit`/`aoe`/`kill`/`coin`/`skill dice` events belonging to an attack with a travelling
  projectile are queued until it lands (typed queue, no closures); killed monsters stay as a frozen "corpse" until then,
  so explosions, numbers and death pops line up with the projectile.
- `aoe`: explode (bomber/pyro/cannon/meteor tinted), frostnova, freeze (ice spikes), meteor (heavy + scorch + shake),
  poison (lingering cloud zone with bubbles/skulls), smite/holy (pillar of light + crosses), dice6 (gold burst + coins),
  dragonfire; `blackhole` is drawn from the `skill` event (swirl, violet ring, pull streaks, implosion).
- `chain`: jagged flickering bolt (re-seeded at 30 Hz) — cyan (천둥술사), violet (폭풍군주), gold + sky bolt + shock ring (천둥신).
- `hit`: white flash on the monster; damage number (phys white, magic cyan, true pink, crit gold + "!" + bigger).
- `kill`: squash/flash/fade corpse, puffs + sparks in the monster's colour, coin fly-up + "+g"; hunts: confetti + shock;
  bosses: white flash, big shake, 3 shockwaves, rays, coin shower, confetti, scorch.
- `summon`/`gamble ok`: light pillar by rarity (전설/신화: tall pillar, rays, shockwaves, sparkle burst, screen flash,
  shake; 신화 adds rainbow pillars + confetti); 럭키 더블 = clover burst. The unit drops in after the pillar.
- `merge`: vortex with the three old copies spiralling in → flash → orb to the destination → pillar.
- `myth`: ingredient orbs fly from the consumed slots (board diff), rainbow rings contract, screen dims to a spotlight,
  then burst (rays, shockwaves, rainbow pillar, confetti, flash, shake); the myth drops in at the burst.
- `spawn` boss: portal turns red, red shockwave + smoke, shake, red vignette; hunt spawn: golden flare.
- `skill timestop`: huge shockwave + flash; while `P.tstop > 0` the field is desaturated with a spinning-then-frozen
  golden clock. `skill dice`: die tumbles and lands on ×v (6 = gold). `bossSkill`: split goo, regen "+HP", summon
  circle, enrage burst, giant boss die, shield ring.
- `coin`/`stone`/`sell`/`box`/`hunt fail`/`upgrade`/`gift`/`emote`/`warn`/`bossWarn`/`wave`/`end`: coin/gem
  fly-ups with numbers, box open by reward (coin shower / gems / sparkles / "꽝!" skulls), "도망!", rising arrows on
  upgraded units, card flying between fields (unit portrait) + arrival burst, bubbles, vignette pulses, portal pulse,
  win confetti / lose red flash.
- `bossFocus` (`{t:'bossFocus', n, v}`, also read live from `game.wave.focus` so guests and late joins show it): a
  red ring contracts onto the boss (lock-on snap), sparks + shake + flash; while focus lasts the boss carries a
  pulsing, slowly turning reticle (pre-rotated sprite, scale-in), every unit that is firing draws a dashed moving
  focus line to it (soft glow + `[9, 11]` dash), and its bar gets a red halo, a blinking outline and a "집중!" tag.
- Board changes are also detected by diffing the board every frame (works identically for host games and guest views).

## FX toolkit (`UB.FX`, internal to RENDER)
`sid(name, color, color2) → id` procedural sprite library (glow, soft, spark, twinkle, puff, ring, shock, disc, shard,
flame, star5, confetti, bubble, snow, leaf, debris, streak, ray, pillar, shadow, swirl, crescent, cross, skull,
chevron, scorch/frost/puddle decals, clock dial, dice faces, coin, gem, clover, arrowUp, 15 projectile sprites);
`emit(...)` struct-of-arrays particles (additive/rotate/streak/pop/hold/ground flags); `number(...)` glyph-atlas damage
numbers (Black Han Sans, 8 styles, 만/억 abbreviations); `drawGlyphs`, `textSprite` (cached text), `bolt` (lightning),
`shake`/`flash`, `setQuality`, `setPressure`, `n(count, big)`; caches `rimg(id, a)` (pre-rotated copies, 24–32
angles), `simg(id, px)` (pre-scaled small sprites for 1:1 blits); `setCull(rect)` (off-clip particles skipped);
`setFieldMetrics(f, glyphUnits, rate, minY, minX, maxX)` (number footprint / spawn budget / top clamp / island edges per
field).

**Damage-number policy** (readability on a crowded path): hits on the same monster merge; a new number never lands
on another one — it folds into any number whose on-screen footprint (glyph count × size, at its current risen and
clamped position, *or where both will be once the older one stops rising*) it would overlap, which then pops and keeps
counting up from where it is; damage folds into damage, coin pops into coin pops; each field spawns at most 3–7 numbers
per 0.15 s (scaled with board size), the rest fold into the nearest fresh number or are dropped (chip damage < 10
first when busy); coin pops that would sit on a damage number on a crowded field are skipped (the coin still flies to
the HUD); otherwise a number that would land on one of the other kind (coin pop vs damage — e.g. at the portal, where
monsters die as they spawn) steps sideways next to it, staying on the island (a coin pop with no room is skipped), and
a damage number that grows over coin pops swallows them; a folded number re-rises at most 8 units (a hot number that
re-rose its full height every fold climbed into its neighbours and piled up with them on the top clamp line); a
boss's damage numbers start above its name + HP bar, not on them; numbers never rise above the field top / name
plate. Pool 160, ≤ 90 alive. `UB.FX._fstats()` lists the live numbers (dev probe).
Fonts: the atlas is rebuilt and text sprites re-rendered once `document.fonts.load()` resolves (3.5 s fallback).

## Performance design
The target is a CPU-rasterized 2D canvas (what a headless/low-end browser does), where the cost is dominated by the
*kind* of blit: measured in headless Chromium, a rotated `drawImage` ≈ 35 µs, scaled ≈ 8 µs, fractional 1:1 ≈ 15 µs,
integer 1:1 ≈ 4 µs, `lighter` ×1.7, a full-field `saturation` blend ≈ 1.2 ms. So:
- **No per-frame rotation**: projectiles (32 pre-rotated angles × device scale, body + additive trail/glow per kind),
  particles (`rimg`: streaks 32 angles, rotating sprites 24), portal swirls, black hole, vortices, meteors, crescents,
  myth swirls, dice, reticle, lucky-box ray wheel and the time-stop dial use quantized pre-rotated copies;
  `UB.Sprites` caches pre-rotated part copies for unit/monster rigs (see sprites.md).
- **1:1 integer blits** for small particles, stars, sparkles, chevrons and number glyphs (pre-scaled atlases); big
  soft sprites (glows/puffs > 150 px) are drawn with nearest sampling (≈ 3× cheaper, invisible on soft gradients).
- **Cached layers per field and scale** (≤ 3 scales each, so asymmetric co-op doesn't thrash): island (+ grey
  copy for time stop), tile-glow layer (rarity glows 일반–전설, fortune aura, paladin holy bed), 12 myth-hue frames,
  15 chrono-dial frames, pre-scaled chevrons; sky stars/sparkles skipped where the island covers them.
- **Crowd LOD** (per field, by live monsters; high: > 45 / > 100, low: > 26 / > 60, earlier for tiny monsters):
  level 1 uses the light status overlays and keeps the 2 most telling (freeze > stun > shield > enraged > burn >
  poison > slow > shred), level 2 keeps 1, drops shadows/glints and path chevrons and shortens hit flashes (0.13 →
  0.06 s); bosses always render in full. Hit flashes are rate-limited per monster (≥ 0.16 s apart).
- **Emission budget**: particle cap 720 high / 250 low, emission tapers from 28 % pool fill and with screen crowding;
  the big moments (전설/신화 pillars, myth burst, boss death, end, hunt kills) are exempt. Decals ≤ 1 per 0.3 s per
  field (≤ 110 units, life ≤ 1.6 s); impact glows landing on a hot spot within 0.3 s dim each other (×0.5 each);
  repeating impact rings stop at 240 units; one 천둥신 sky bolt and one smite pillar standing per field at a time.
- **Adaptive quality** (`settings.autoQuality`, default on): an EMA of the real frame time above 20.5 ms for 1.2 s
  switches to `low`; it returns to `high` after the frame time is < 15.5 ms *and* the monster load has dropped to
  < 60 % of what triggered it, for 4 s (back-off ×1.6 per drop, ≤ 30 s) — no flapping during a flood.
  `quality:'low'` halves emission, caps particles at 250, drops projectile trails/glows, sky sparkles, decals,
  lightning glow/forks.

Measured with `dev/render-test.html` (real `UB.Sim` + `UB.Bot` on **both** fields, 3× speed, headless Chromium with
**software raster**, forced raster flush per frame, wall ms per frame, 200 frames, best of 2 runs; *early* = wave 3
calm, *busy* = ≈ 85 monsters per field + legends/myths firing, *flood* = ≈ 230 monsters per field):

| viewport | quality | scene | before avg / p95 | after avg / p95 |
|---|---|---|---|---|
| 390×844 @2 | high | early | 7.1 / 9.8 | **5.6 / 7.5** |
| 390×844 @2 | high | busy | 28.0 / 40.4 | **21.2 / 28.3** |
| 390×844 @2 | high | flood | 33.2 / 44.9 | **22.0 / 33.6** |
| 1280×800 @1 | high | early | 5.0 / 9.1 | **5.2 / 7.9** (my board +35 % area) |
| 1280×800 @1 | high | busy | 22.8 / 32.4 | **16.9 / 24.9** |
| 1280×800 @1 | high | flood | 27.1 / 39.6 | **19.3 / 28.3** |
| 390×844 @2 | low | busy / flood | 22.4 / 38.9 · 32.8 / 41.3 | **16.8 / 22.8 · 19.3 / 25.9** |
| 1280×800 @1 | low | busy / flood | 20.0 / 27.9 · 28.0 / 36.5 | **13.4 / 17.3 · 17.8 / 24.4** |

(The machine is shared, so single runs vary ±10 %; the harness' `__rt.record(n)` / `__rt.replay(rec)` replays the same
frames for a deterministic A/B.) `UB.Sprites`' own 54 units + 250 monsters bench, best run: 2.3 ms JS / 4.9 ms with
raster (was 2.6 / 5.7).

## Deviations from DESIGN §6.2
- Pop-ins are a drop-in + landing squash (+ pillar) rather than a 0→1.15→1 scale, so sprite size buckets are not churned.
- Status overlays are LOD-limited on crowded fields (above). HP bars: every damaged monster, except that in crowds
  (> 36) only one bar is drawn per small screen cell.
- Damage numbers fold at hot spots and are rate-limited per field (policy above).
- Solo portrait boards are drawn upright; desktop co-op boards are asymmetric (mine bigger).
- Time stop desaturates through cached grey layers/bodies instead of a `saturation` blend.
- Adaptive quality may hold `low` while the frame time is high (`settings.autoQuality = false` to pin).
- In co-op each field is clipped to its own screen part (no cross-field spill); my myth spotlight dims the whole screen.
- Bosses / hunt monsters near the visible left/right edge are drawn up to ≈ 31 field units inward of their sim position
  so their art is never cut (Layout above).
- Extras: `screenToField`, `clear`, `stats`, `layout`, `profile`, label plates with a monster gauge.

## Harness & tests
```
node unbbal/tools/serve.js 8102 &
open http://localhost:8102/dev/render-test.html        # ?mode=solo|ai &scene=early|mid|late|busy|boss|bossfocus|myth|
                                                       #   timestop|blackhole|flood|showcase &speed=1..3 &q=low &clean
                                                       #   &bot=0 &aq=0 (pin adaptive quality off)
node unbbal/tests/render-test.js 8102 [--only=edges,hit,focus,guest,flood,run]
                                                       # 77 checks: bosses on outer lanes drawn whole inside the
                                                       #   visible field + damage numbers on them (pixel diff, 9
                                                       #   layouts), hitTest round-trips (both orientations), layout
                                                       #   shapes, 60 s 3x run, flood bench, guest view, adaptive
                                                       #   quality drop/restore/opt-out, bossFocus lock-on
node unbbal/tests/render-shots.js 8102 <outDir> [filter]       # harness shots 390×844@2 + 1280×800@1 of every moment
node unbbal/tests/render-game-shots.js 8102 <outDir> [filter] [--low]   # REAL index.html shots, phone + desktop,
                                                       #   solo + AI co-op: early, mid, myth, danger, boss10–60,
                                                       #   focus10–60, sheets, flood (+ render stats, console errors)
node unbbal/tests/render-prof.js 1280 800 1 flood ai   # per-section profile + bench of one scene
```
The harness runs a real `UB.Sim` game with `UB.Bot` on both fields, has buttons for every showcase moment (coins,
stones, ×10 summons, legends, each myth recipe crafted live, boss waves, 보스 집중, lucky boxes, hunts, gifts, emotes,
meteors, merges, sells, quality/dmg/shake toggles), tap-to-select / drag-to-move input through `hitTest`, a mock HUD
for the reserved bands, a frame-time overlay (fps, render avg/p95, sim ms, counts) and `__rt.record(n)` /
`__rt.replay(rec)` for deterministic A/B timing of the same frames.

## Known limitations
- Software-raster headless numbers are pessimistic; on real devices the flood case is dominated by sprite blits.
- Monster draw order is sorted by y in 4-unit buckets (ties keep spawn order).
- A 4-myth hot spot at the front of a 200+ monster flood still reads as a bright impact zone (dimmed, not removed);
  additive glows are clipped to the field rect, not the island shape, so they can spill a little past the island edge.
- A brand-new game object resets all VFX, so events delivered before the first `frame()` of a new game are dropped
  (only the `ready` countdown in practice, which UI owns).
