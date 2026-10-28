# Module: SPRITES (`js/art/sprites.js` → `UB.Sprites`)

Procedural canvas art for all 28 units, 19 monsters (incl. 3 hunt monsters + 6 bosses), 16 required icons (+10 extras),
unit/monster portrait cards. No image files, no emoji, no dependencies. Classic script, `UB` namespace, loads in Node
without a DOM (every call is then a safe no-op / returns `null`).

## Conventions (read this first)

| thing | convention |
|---|---|
| `x, y` | **visual centre** of the character box, in the ctx's *current* user units |
| `size` | **character height** in the same units (units: feet→top of head; hats/props/pedestal may extend ~15 % beyond). Feet / ground point = `y + size/2`. |
| monsters `size` | full visual height ≈ `2 × UB.Data.MONSTERS[t].size × fieldScale` |
| DPR / ctx scaling | **automatic.** The effective device scale is read from `ctx.getTransform()` on every call, so the ctx may be pre-scaled by DPR and/or the field scale; bodies are always cached at real device resolution. No `setDPR` needed. |
| facing | art faces **right**. `drawUnit o.flip` mirrors. `drawMonster o.dir`: `'r'`/`'d'` face right, `'l'`/`'u'` face left (continuous facing on the clockwise loop); a negative number also faces left. |
| `portrait/icon(…, px)` | canvases of **exactly px × px pixels**. For crisp HiDPI ask for `px × devicePixelRatio` and size the `<img>`/draw via CSS units. |

## API

```js
UB.Sprites.init(opts?)                      // optional; with opts = warm(opts)
UB.Sprites.drawUnit(ctx, id, x, y, size, o) // o: { t (s), atk (0..1), flip, alpha, sel, lite? }
UB.Sprites.drawMonster(ctx, type, x, y, size, o) // o: { t, dir, flash (0..1), fx (bitmask), alpha, id?, lod?, mono? }
UB.Sprites.portrait(id, px, {silhouette}?) → HTMLCanvasElement   // cached, shared — don't append the same canvas twice
UB.Sprites.portraitURL(id, px, {silhouette}?) → dataURL           // cached; silhouette = codex "undiscovered" card
UB.Sprites.monsterPortrait(type, px) / monsterPortraitURL(type, px)
UB.Sprites.icon(name, px) → canvas ; UB.Sprites.iconURL(name, px) → dataURL
UB.Sprites.warm({units:[cssSize], monsters:[cssSize…], bosses:[cssSize…], pairs:[[type, cssSize]…], dpr?}) → count   // synchronous precache
UB.Sprites.warmAsync(spec) → Promise<count>                       // same, in ≤8 ms slices (use on resize / during "ready")
UB.Sprites.stats() / clearCache() / setBuildBudget(ms)
UB.Sprites.has(id) / hasMonster(t) / hasIcon(name)
UB.Sprites.monsterHalfWidth(t) → number               // horizontal reach of the drawn art from x, × size (see below)
UB.Sprites.UNIT_IDS / MONSTER_IDS / ICONS            // ordered lists (units by rarity then line A–E,M)
UB.Sprites.UNITS[id] = {id,name,r,line} ; MONSTERS[t] = {id,name,boss,hunt} ; RARITY[] ; FX {SLOW:1,…,ENRAGED:128}
```

* `o.t` — any monotonically increasing seconds value (real or sim time). Idle bob / sparkles / rims animate from it.
* `o.atk` — attack envelope: **1 at the moment of the shot, decaying to 0** (≈0.25 s linear decay works best).
  Gives squash → stretch → settle + recoil away from the facing direction.
* `o.sel` — pulsing dashed selection ring under the feet (in addition to the renderer's own highlight).
* `o.flash` — white hit flash (precomputed white silhouette blended by `flash`).
* `o.fx` — bitmask per DESIGN §5.3: 1 slow (icy tint + frost flakes) · 2 stun (orbiting stars, animation stops)
  · 4 poison (green tint + bubbles) · 8 burn (flames) · 16 shred (cracked-shield mark) · 32 freeze (ice block, pose frozen)
  · 64 shield (bubble) · 128 enraged (red aura + red pulse). Any combination.
* `o.id` (optional, extra) — monster id; desyncs animation phases. Walk cycles are driven by travelled distance
  (`x + y`), so walkers step in proportion to their speed and stop when stunned/frozen.
* `o.lod` (monsters, crowd level of detail; bosses ignore it) — `0` full; `1` every status is one unscaled,
  pixel-snapped sprite (no orbiting/pulsing copies; slow/poison show through the body tint only); `2` also no ground
  shadow and no prop glints. The renderer picks it per field from the monster count.
* `o.mono` (monsters, 0..1) — blends a desaturated, slightly blue copy of the sprite over it (time stop). Grey
  variants are built lazily with a pixel read-back, ≤ 10 per ~frame, so the first time stop never hitches.
* `o.lite` (units) — the renderer's low / auto-low quality: no orbiting myth sparkles or legend twinkles and no
  cross-fade blits of the myth pedestal / rainbow rim (one frame each).
* `monsterHalfWidth(t)` — how far a monster's art reaches sideways from the `x` it is drawn at, as a multiple of
  `size` (the same for both facings): body + outline at small sizes, gait sway / squash, animated parts (orbiting dice,
  capes) and status overlays (shield bubble, enrage aura). Most monsters are wider than the nominal `size` box —
  bosses reach 0.59 (킹슬라임) to 0.77 (뱀파이어 백작) × size, the bat 0.86. Each monster def declares it as `hw`
  (art units = % of size), measured from real draws; `tests/sprites-test.js` re-measures every monster at 64 and
  180 px over both facings, 14 poses and the shield / enrage / freeze overlays and fails when the art exceeds the value
  (+0.012) or sits more than 0.05 inside it — so re-measure and update `hw` when the art changes. A def without `hw`
  gets one estimated from its boxes. The renderer uses it to keep bosses and hunt monsters inside the visible field.
* Unknown unit id → hooded "???" figure; unknown monster → slime; unknown icon → star. Nothing throws;
  per-call errors are caught and reported via `UB.reportError`, and the caller's transform/alpha are restored.

Icons: `coin stone sword summon gamble upgrade myth hunt speed pause skull crown clock heart gift box`
+ extras `monster star gear chat play merge sell lock sound mute`.

## Rendering / performance design

* Each unit/monster is drawn once per size bucket into offscreen canvases: vector art in "art units" (height 100,
  origin at the feet, light from top-left) → soft cel shading (shadow crescent, gradient, highlight, inner ink lines)
  → uniform dark outline by alpha dilation (`#1b1030`, width ∝ size) → rarity glow (영웅+) / 8-frame rainbow holo rim
  + halo (신화) → transparent margins trimmed.
* Rarity: pedestal ring per rarity (myth ring animated), epic purple glow, legend gold glow + twinkles, myth rainbow
  rim (cross-faded frames), soft aura, 3 orbiting sparkles (drawn in front/behind by depth).
* Units are live rigs (body + animated parts: fairy wings, clock hands, fortune wheel, capes, storm cloud, void
  swirl…). Normal monsters are **baked**: parts (bat/imp wings, mimic lid) are flattened into 6 animation frames,
  waddles use 2 pre-tilted poses, hops use pre-scaled squash poses → one axis-aligned blit per monster. Bosses stay
  fully live (smooth rotation, rune pulses, flicker) since ≤2 are on screen.
* Runtime blits that end up 1:1 are snapped to whole device pixels (fast raster path, crisp); flips use cached
  mirror canvases. No `shadowBlur`, gradients or paths in the hot loop (bosses' tiny live overlays excepted).
* **Rotating parts** (wings, clock hands, fortune wheel, orbiting dice, …) are drawn from copies pre-rotated around
  their pivot in ~4° steps (cached per part, ≤ 200), built within a 1.5 ms per-frame budget (the live rotated blit
  covers the rest) and pre-built by `warm`/`warmAsync` from 12 s of the idle animation. A rotated `drawImage` costs
  ~35 µs vs ~4 µs for an axis-aligned 1:1 one on a CPU rasterizer: idle myths went from ~55–150 µs to ~32–48 µs.
  Flipped rotated copies are drawn with a negative scale (no mirror cache).
* `warm`/`warmAsync({pairs})` builds only the (monster, size) buckets that will really be drawn (the renderer passes
  each monster at its own size for every field scale) instead of every type at every size.
* Builds are lazy and budgeted (6 ms per ~frame); over budget the nearest already-cached bucket is reused and the
  exact one is built on a later frame (no hitches during pop-in scale animations). Rig cache is LRU-capped (900).

**Benchmark** (gallery → "필드 벤치마크", or `tests/sprites-bench.js`), headless Chromium, 1x DPR, 760×460 field,
54 units (all 28 ids mixed) + 250 monsters (with slow/stun/burn/flash mix) + 1 boss per frame, best of 6 runs on the
shared sandbox: draw calls **2.3 ms avg** (was 2.56), including a forced software-raster flush **4.9 ms** (was 5.65).
`tests/sprites-test.js` takes the best of 3 runs (the first one also builds the rotated part copies).
Worst case 54 myth units ≈5 ms incl. raster. Cold build: all 28 units at 40 px ≈130 ms, a myth ≈15–18 ms, a normal unit
≈5 ms → call `warmAsync` after layout/resize (e.g. during the 3-2-1 countdown).

## Deviations from DESIGN.md

* Size buckets are ~5 % steps (≈2 px at 40 px, 4 px at 80 px device size) instead of a flat 4 px, and requests within
  ±3.5 % of a bucket are drawn 1:1 (not resampled) — crisper and ~3–4× cheaper to rasterize in software.
* Extras beyond the spec: `portrait(…, {silhouette:true})`, `warm/warmAsync`, `stats/clearCache/setBuildBudget`,
  `has*`, `monsterHalfWidth`, metadata tables, `o.id`, 10 extra icons, `'???'` fallback unit.
* `'u'`/`'d'` directions map to left/right facing (no back views).

## Limitations

* `icon()`/`portrait()` return shared cached canvases (draw them, or use the URL variants for `<img>`).
* Monster rotation is quantized (3-pose waddle) for performance; bosses rotate smoothly.
* Myth units cost ~3× a common unit to draw (aura + cross-faded rim); fine for realistic boards (≤ ~10 myths).

## How to test

```
node unbbal/tools/serve.js 8101 &
node unbbal/tests/sprites-test.js 8101      # 31 checks: API, coverage, every id×size×option×fx, ctx restore,
                                            # anchor/size, DPR, flip, flash, distinctness@40px, portraits/icons,
                                            # monsterHalfWidth vs the measured art of every monster, bench
node unbbal/tests/sprites-bench.js 8101     # benchmark JSON (cold builds, 54+250 frame, all-myth worst case)
node unbbal/tests/sprites-shot.js 8101 out 2 1.3   # screenshots of every gallery section at 2x
open http://localhost:8101/dev/sprites-gallery.html   (?t=1.3 freezes time, ?bench=240 runs the benchmark)
```
