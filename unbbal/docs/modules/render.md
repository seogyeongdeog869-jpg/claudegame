# Module RENDER — `js/render/renderer.js` (`UB.Render`) + `js/art/fx.js` (`UB.FX`)

Everything drawn on the game canvas under the DOM HUD: layout, static layers, the animated world, units and monsters
(via `UB.Sprites`), and every VFX driven by sim events. Classic scripts, `UB` namespace, no dependencies; both files
load without a DOM (no-ops). Owned files: `js/art/fx.js`, `js/render/renderer.js`, `dev/render-test.html`,
`tests/render-test.js`, `tests/render-shots.js`, `tests/render-prof.js`, `docs/modules/render.md`.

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
| `slotRect(p, s)` / `fieldRect(p)` / `fieldToScreen(p, x, y)` | per §6.2; `fieldRect` is the 760×460 play area (island margin/cliff extend beyond it); `null` for a field that is not laid out. |
| `screenToField(sx, sy) → {p, x, y} \| null` | extra: inverse of `fieldToScreen`. |
| `setSelection(sel)` | pulsing white tile + dashed rotating range circle (`UB.Sim.unitStats(...).range`, cached 0.5 s). |
| `setDrag(d)` | source copies fade to 32 %, ghost stack follows `(sx, sy)` with a rarity glow, `over` slot glows green. |
| `settings` | `{dmgNumbers, shake, quality}` — read live every frame; UI may mutate it or replace the object. |
| `clear()` | drop all VFX/particles/floaters/pending impacts (e.g. on restart). |
| `stats()` | `{ms, effects, projectiles, deferred, particles, floaters, fields, layout, dpr, quality, sprites}`. |
| `layout()` | `{mode:'solo'|'stack'|'side', cssW, cssH, dpr, reserved, fields:[{p, mine, x, y, w, h, scale, plate}]}`. |
| `profile(true/false)`, `profile()` | dev: per-section timing (avg ms). `_dbg`, `_fx()` are dev-only probes used by the harness/tests. |

## Layout
- Reserved HUD bands are never covered by a field. Solo: one centred field (scale ≤ 1.9). Co-op: **stacked** (partner
  top, mine bottom) unless side-by-side gives a ≥ 4 % bigger scale (wide screens: mine left). 390×844 → stack at scale
  0.487; 1280×800 → side at 0.789 (solo 1.24).
- Each co-op field has a canvas label plate (name, ★ on mine, monster icon + count, yellow→orange→pulsing red gauge),
  22 CSS px above it, drawn under the world so tall bosses overlap it naturally.
- Each co-op field is clipped to its own half of the screen, so meteors, pillars and rays never spill into the partner.
- Field origins are snapped to device pixels; the island layer is a 1:1 blit (crisp at any DPR).

## Rendering pipeline (per frame)
sky (cached gradient/nebula/moon/hills + parallax clouds, twinkling stars, rising sparkles, shooting stars) → plates →
per field: island (cached: drop shadow, earth cliff with strata/roots, textured grass, flowers, sand path with pebbles
and wheel ruts, slot tiles, portal stone) → path flow chevrons (cyan + slower when 시간술사's aura is up) → portal
swirl (red during boss entrance, pulses on spawns) → ground decals (scorch/frost/poison, capped) → tile layer (cached
rarity glows for 일반–영웅, live pulsing 전설, rainbow-cycling 신화, fortune 3×3 aura, paladin grid aura, chrono dial,
selection, drag target, dashed rainbow outline on ingredients of a craftable myth) → ground FX (shadows of lobbed shots,
meteor target shadow, black-hole disc) → monsters (counting-sorted by y, interpolated, hunt timer ring, hit flash,
death-pop corpses) → time-stop desaturation (`saturation` blend + blue tint, high quality) → units (stack glide, drop-in
pop + landing squash, attack squash, facing the last target, idle bob desynced per copy, merge badge) → lucky box
(rays, glow, timer ring, wobble, "터치!") → projectiles/beams → particles (normal, additive) → chains, meteors, pillars,
rays, smite, black hole, dice, slashes → HP bars (batched, 4 fills) + boss bar (name, %, damage trail, shield, enrage
flash; clamped inside the island, flips below the boss on the top path) → damage numbers → time-stop clock → screen:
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
- Board changes are also detected by diffing the board every frame (works identically for host games and guest views).

## FX toolkit (`UB.FX`, internal to RENDER)
`sid(name, color, color2) → id` procedural sprite library (glow, soft, spark, twinkle, puff, ring, shock, disc, shard,
flame, star5, confetti, bubble, snow, leaf, debris, streak, ray, pillar, shadow, swirl, crescent, cross, skull,
chevron, scorch/frost/puddle decals, clock dial, dice faces, coin, gem, clover, arrowUp, 15 projectile sprites);
`emit(...)` struct-of-arrays particles (additive/rotate/streak/pop/hold/ground flags); `number(...)` glyph-atlas damage
numbers (Black Han Sans, 8 styles, 만/억 abbreviations, merge per monster, hot-spot folding, stagger);
`drawGlyphs`, `textSprite` (cached text), `bolt` (lightning), `shake`/`flash`, `setQuality`, `setPressure`, `n()`.
Fonts: the atlas is rebuilt and text sprites re-rendered once `document.fonts.load()` resolves (3.5 s fallback).

## Performance design
Pools for effects/projectiles (no per-frame allocation in hot loops), particle caps **800 high / 250 low**, adaptive
emission as the pool fills and when the screen is crowded (`setPressure`), ≤ 8 decals/s per field, cached tile-glow
layer (1 blit), pre-rotated chevrons, pre-scaled clouds, 4-band vignette, batched HP bars, projectile cap 180/70.
**Status-overlay LOD**: each status costs `UB.Sprites` 1–4 extra blits per monster, so a field with > 60 monsters keeps
the 2 most telling statuses and > 120 keeps 1 (freeze > stun > shield > enraged > burn > poison > slow > shred);
bosses always show all. `quality:'low'` halves emission, caps particles at 250, drops projectile trails/glows, sky
sparkles, decals, lightning glow/forks and the desaturation pass.

Measured (`node tests/render-test.js`, headless Chromium with **software raster**, forced raster flush per frame,
co-op, both bots, 3x): calm early game ≈ 5 ms/frame; 60 s real-time 3x run ≈ 52 fps at 390×844@2 with 1.7 ms JS per
frame. **220-monster flood on BOTH fields (≈ 450 monsters, 24 myths/legends firing):**

| viewport | quality | avg | p50 | p95 |
|---|---|---|---|---|
| 390×844 @2 | high | 35–38 ms | 33–36 | 52 |
| 390×844 @2 | low | 32 ms | 31 | 43 |
| 1280×800 @1 | high | 28–32 ms | 28–31 | 37–45 |
| 1280×800 @1 | low | 26 ms | 25 | 41 |

JS-side work in the flood is ≈ 8–10 ms; the rest is the CPU rasterizer drawing ~560 sprites plus VFX (a
GPU-composited mobile browser rasterizes this far faster). For reference, `UB.Sprites`' own 54 + 250 sprite bench
costs 5.7–6.4 ms with raster in the same environment.

## Deviations from DESIGN §6.2
- Pop-ins are a drop-in + landing squash (+ pillar) rather than a 0→1.15→1 scale, so sprite size buckets are not churned.
- Status overlays are LOD-limited on crowded fields (above). HP bars are drawn for every damaged monster as specified.
- Damage numbers fold into nearby fresh numbers at hot spots (in addition to per-monster aggregation when > 40 alive).
- In co-op each field is clipped to its own screen half (no cross-field spill); my myth spotlight dims the whole screen.
- Extras: `screenToField`, `clear`, `stats`, `layout`, `profile`, label plates with a monster gauge.

## Harness & tests
```
node unbbal/tools/serve.js 8102 &
open http://localhost:8102/dev/render-test.html        # ?mode=solo|ai &scene=early|mid|late|boss|myth|timestop|
                                                       #   blackhole|flood|showcase &speed=1..3 &q=low &clean &bot=0
node unbbal/tests/render-test.js 8102                  # hitTest round-trips, 60 s 3x run, flood bench, guest view
node unbbal/tests/render-shots.js 8102 <outDir> [filter]   # screenshots 390×844@2 + 1280×800@1 of every moment
node unbbal/tests/render-prof.js 1280 800 1 flood ai   # per-section profile + bench of one scene
```
The harness runs a real `UB.Sim` game with `UB.Bot` on both fields, has buttons for every showcase moment (coins,
stones, ×10 summons, legends, each myth recipe crafted live, boss waves, lucky boxes, hunts, gifts, emotes, meteors,
merges, sells, quality/dmg/shake toggles), tap-to-select / drag-to-move input through `hitTest`, a mock HUD for the
reserved bands and a frame-time overlay (fps, render avg/p95, sim ms, counts).

## Known limitations
- Software-raster headless numbers are pessimistic; on real devices the flood case is dominated by sprite blits.
- Monster draw order is sorted by y in 4-unit buckets (ties keep spawn order).
- A brand-new game object resets all VFX, so events delivered before the first `frame()` of a new game are dropped
  (only the `ready` countdown in practice, which UI owns).
