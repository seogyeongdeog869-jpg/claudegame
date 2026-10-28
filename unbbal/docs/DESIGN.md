# 운빨존망겜 — Design & Technical Spec (source of truth)

> Random-summon / merge / myth-recipe tower defense in the style of the Google Play hit genre
> ("운빨존많겜"-like), with **1x/2x/3x speed** and **P2P co-op**. All content (names, art, numbers)
> is ORIGINAL. Every module author reads this file first. If you must deviate from a contract,
> document it in `docs/modules/<module>.md` (see §11).

---

## 0. Pillars

1. **운빨 (luck) is the drama.** Every summon/gamble is a tiny slot machine: anticipation → reveal → big
   reaction (fanfare for 전설/신화, sad trombone for 꽝). Players should laugh at bad luck and scream at good luck.
2. **Juicy, readable chaos.** Hundreds of cute monsters looping a track, dozens of chibi heroes firing
   arrows/fireballs/lightning, crisp damage numbers, screen shake on bosses — but the board state stays readable.
3. **Simple inputs, deep decisions.** One big 소환 button. Tap a slot → 합성/판매. Drag to move.
   Depth comes from: which 3 to merge, which commons to keep for 신화 recipes, coins vs. upgrades, stones vs. gamble.
4. **Mobile-first, works everywhere.** Portrait phone primary; desktop/landscape supported. Touch + mouse + keyboard.
5. **Zero-install.** Open `unbbal/index.html` (even via `file://`). No build step. Classic `<script>` files.

---

## 1. Repository layout, ownership, conventions

```
unbbal/
  index.html                 page shell (exists; INTEGRATION may edit)
  css/style.css              UI agent
  js/boot.js                 namespace + UB.bus event bus (exists — do not change API)
  js/vendor/peerjs.min.js    PeerJS 1.5.5 (vendored, exposes window.Peer)
  js/core/util.js            CORE  — seeded RNG, math helpers
  js/core/data.js            CORE  — all content tables + balance constants
  js/core/sim.js             CORE  — deterministic simulation, commands, events, snapshot
  js/core/bot.js             CORE  — AI player (AI partner, disconnect fallback, headless tests)
  js/art/sprites.js          SPRITES — procedural art for every unit/monster/icon (+ portraits)
  js/art/fx.js               RENDER — particles, floaters, beams, screen shake helpers
  js/render/renderer.js      RENDER — world rendering, layout, hit testing, VFX from sim events
  js/audio/audio.js          AUDIO — WebAudio procedural SFX + music
  js/net/transport.js        NET   — PeerJS / manual WebRTC / BroadcastChannel transports
  js/net/session.js          NET   — lobby + in-game protocol (host-authoritative)
  js/ui/ui.js                UI    — DOM screens, HUD, panels, banners, toasts, UB.Save
  js/ui/input.js             UI    — canvas pointer input (tap/drag slots), keyboard shortcuts
  js/main.js                 INTEGRATION — app state machine, main loop, wiring
  tools/serve.js             static dev server (exists): `node unbbal/tools/serve.js 8080`
  tools/headless.js          CORE  — Node bot-vs-game runner for balance & regression
  tools/build.js             INTEGRATION — inline everything into dist/unbbal.html
  tests/                     e2e (Playwright) + unit tests
  dev/                       module test harness pages (sprites gallery, render test, net test)
  docs/DESIGN.md             this file
  docs/modules/*.md          per-module final API notes (each agent writes its own)
```

### Module pattern (mandatory)
Every JS file is a classic script wrapped like this (no ES modules, no bundler):
```js
(function (UB) {
  'use strict';
  // ...
  UB.Sim = { /* public API */ };
})(typeof window !== 'undefined' ? (window.UB = window.UB || {}) : (globalThis.UB = globalThis.UB || {}));
```
- `js/core/*` must be **DOM-free** and runnable in Node via `require()` (in this load order:
  `boot.js, core/util.js, core/data.js, core/sim.js, core/bot.js`). Never use `Math.random` or `Date` in core —
  only the seeded RNG — so a (seed, command log) pair reproduces a game exactly.
- Client modules may assume a browser, but must not throw at load time if another client module is missing
  (check `UB.X && UB.X.fn` before calling across modules at runtime).
- No external network requests other than Google Fonts (already in index.html) and PeerJS signaling.
- Wrap per-frame cross-module calls in try/catch and report with `UB.reportError(err, where)`.
- Agents: **do not `git commit`**; the orchestrator commits. Only edit files you own (listed above).
  Tests/harness files you create go in `tests/` or `dev/` with your module name as prefix.

### Script load order (index.html)
`vendor/peerjs → boot → core/util → core/data → core/sim → core/bot → art/sprites → art/fx → render/renderer →
audio/audio → net/transport → net/session → ui/ui → ui/input → main`

---

## 2. Game rules (GDD)

### 2.1 Board & path
- Each player owns a **field**: a 6×3 grid of **slots** (18 total) surrounded by a looping **path**.
- Monsters spawn at the portal (top-left corner of the path) and walk **clockwise forever** until killed.
- A slot holds **0–3 copies of the same unit** (a "stack"). All copies attack independently.
- **Lose:** a field has **≥ 100 monsters** alive (`BAL.MONSTER_LIMIT`), or a **boss survives** its timer.
- **Win:** kill the final boss of the chosen difficulty (endless mode never ends).
- Co-op: two fields (mine at the bottom, partner on top). Each field has its own monsters, same waves.
  Team loses if **either** field overflows or either boss survives. Shared wave timer and game speed.

### 2.2 Waves
- Normal wave: `BAL.WAVE_TIME` = 20 s. Monsters of the wave spawn during the first ~13 s (≈ 30 per field,
  scaled by wave template). When the timer hits 0 the next wave starts **regardless** of survivors (they accumulate).
- Every 10th wave is a **boss wave**: one boss per field, `BAL.BOSS_TIME` = 60 s timer (shown big & red).
  If the boss dies early, the remaining timer shrinks to `min(timer, 3 s)`. If the timer ends with the boss
  alive → lose (`reason: 'boss'`). A **BOSS WARNING** event fires 3 s before a boss wave.
- Wave templates add variety: rush waves (bats/imps), armored waves (turtles/golemites), split waves
  (mushrooms), ghost waves (slow-immune), mixed waves. Monster HP grows ~exponentially with wave.
- Start: phase `ready` 3 s countdown (3,2,1,GO!), then wave 1. Players can act during `ready`.

### 2.3 Economy
- **Coins (🪙)**: start `DIFF.startCoins` (≈100). +1 per normal kill (+ more in later waves), wave-start bonus,
  boss kill bonus, lucky boxes, luck-line unit effects. Spent on 소환, 강화.
- **Luck stones (💎 행운석)**: from bosses, hunts, selling 영웅+ units, lucky boxes. Spent on 도박 and 소환확률 강화.
- **소환 (summon)**: cost = `BAL.SUMMON_BASE (20) + summonCount * BAL.SUMMON_STEP (1)`, per player.
  Random rarity by the player's luck level (table in data.js). 1% **"럭키 더블!"** chance → two units.
  Placement: stack onto an existing slot with the same unit id and count < 3 (lowest index first); otherwise
  the first empty slot (scan order: middle row first, then top, then bottom — keeps units central/visible).
  No space → error toast `"자리가 없어요!"`.
- **합성 (merge)**: a slot with **3 identical** units of rarity 일반/희귀/영웅 → removes the 3 → places **1 random unit of
  the next rarity** (normal placement rules; the freed slot is eligible). 전설 and 신화 cannot be merged.
- **신화 조합 (myth craft)**: if all ingredients of a recipe exist on the player's board (any slots), the 신화 button
  glows; crafting consumes 1 copy of each ingredient (taking from the smallest stacks first) and places the myth.
- **판매 (sell)**: removes 1 copy. 일반 +8🪙, 희귀 +20🪙, 영웅 +1💎, 전설 +2💎, 신화 +4💎.
- **이동 (move)**: drag a slot onto another slot of your own field → swap the two slots' contents.
- **도박 (gamble)** with stones: 영웅 도박 (1💎, 50%), 전설 도박 (2💎, 20%), 신화 도박 (3💎, 7%).
  Failure = 꽝. **Pity**: each consecutive failure on a tier adds +2%p to that tier (resets on success), shown as
  "행운 게이지". Success places a random unit of that rarity (fails with refund if no space — check space first).
- **강화 (upgrade)**: 4 tracks per player:
  - `basic` 일반·희귀 공격력 (coins), `epic` 영웅 공격력 (coins), `legend` 전설·신화 공격력 (coins) — each level +X% damage.
  - `luck` 소환 확률 (stones), max level 6 — shifts summon odds toward higher rarity.
- **사냥 (hunt)**: summon a challenge monster onto your own field: tier 0 황금 고블린, tier 1 미믹, tier 2 행운룡.
  Each tier has a cooldown and a 30 s escape timer. Kill it → stones/coins. It escapes → nothing. It counts toward
  the monster limit while alive.
- **행운 상자 (lucky box)**: every 4–6 waves a glowing gift box pops onto a random spot of each field for 8 s.
  Tap it: 50% coins (30–100), 25% +1💎, 15% free summon, 10% "꽝! 몬스터 5마리 추가" (spawns 5 monsters).
- **선물 (gift, co-op only)**: send 1 copy from one of your slots to the partner's board (their placement rules).
- **이모트 (co-op)**: quick chat bubbles over a field: `ㅋㅋㅋ`, `살려줘!`, `나이스!`, `운빨ㅠㅠ`, `GG`, `고마워!`.

### 2.4 Speed
- `game.speed ∈ {1, 2, 3}`, toggled by the ⏩ button (cycles 1→2→3→1) or keys 1/2/3/F. Sim stays fixed-step;
  speed = more sim steps per real second. Co-op: either player can change it (host applies, broadcasts).
- Pause (solo/AI modes only): freezes the sim. P2P co-op cannot pause.

### 2.5 Modes & difficulties
- Modes: `solo` (1 field), `ai` (co-op with local AI partner = UB.Bot on player 1), `p2p` (co-op online, host = player 0).
- Difficulties (`UB.Data.DIFFICULTY`): `easy` 쉬움 (final wave 40, HP×0.6), `normal` 보통 (60, ×1.0),
  `hard` 어려움 (80, ×1.6), `hell` 지옥 (endless, ×2.2, keeps scaling). Best wave per difficulty is saved.

### 2.6 Combat model
- Each unit copy has its own cooldown `1/aspd`. When ready it picks a target among monsters **within range** of the
  slot center (targeting: default = monster furthest along the path (highest total distance travelled);
  `sniper` = highest current HP; bosses/hunts are normal targets).
- Damage: `dmg = atk × upgradeMul × buffMul × critMul`. Armor: `effArmor = max(0, armor − shred)`;
  physical takes `100/(100+effArmor)`, magic takes `100/(100+effArmor/2)`, true ignores armor.
- Status: slow (strongest active slow applies; ghosts immune; bosses take half slow), stun/freeze (bosses take
  half duration), burn & poison DoTs (tick 4×/s), armor shred (strongest active, some stack to a cap),
  field-wide aura slow (chrono). Damage to dead monsters is ignored; no overkill chains.
- Attacks are **hitscan** in the sim (instant damage). The renderer draws a travelling projectile for flavour
  (short flight 0.08–0.25 s) — it's fine that visuals lag damage slightly.

---

## 3. Content

### 3.1 Rarities (`UB.Data.RARITY[r]`)
| r | key | 이름 | color | glow |
|---|-----|------|-------|------|
| 0 | common | 일반 | `#c9d1d9` | `#ffffff` |
| 1 | rare | 희귀 | `#4da3ff` | `#8fd0ff` |
| 2 | epic | 영웅 | `#b46bff` | `#e0b8ff` |
| 3 | legend | 전설 | `#ffb526` | `#ffe9a8` |
| 4 | myth | 신화 | `#ff4d6d` | `#ffb3c1` (render myths with an animated rainbow/holo rim) |

### 3.2 Units — 5 lines × 4 rarities + 8 myths (ids are contracts; art is keyed by id)
Lines: **A 사수** (single-target), **B 폭발** (splash), **C 냉기** (slow/control), **D 번개·기절** (stun/chain), **E 행운** (economy/support).
Starting numbers below are guidance; CORE tunes them via headless sims (keep roles distinct!).

| id | 이름 | r | line | atk | aspd | range | type | special | fx | look (for SPRITES) |
|----|------|---|------|-----|------|-------|------|---------|----|------|
| archer | 꼬마 궁수 | 0 | A | 10 | 1.2 | 260 | phys | — | arrow | small kid, green hood, wooden bow |
| bomber | 폭탄병 | 0 | B | 12 | 0.7 | 230 | phys | splash r55 | bomb | round tin helmet, holds black bomb w/ lit fuse |
| frost | 눈꽃요정 | 0 | C | 6 | 1.0 | 250 | magic | slow 25% 1.5s | ice | tiny fairy, ice-blue, wings, snowflake wand |
| hammer | 망치돌이 | 0 | D | 16 | 0.75 | 200 | phys | stun 10% 0.4s | hammer | stocky kid, orange cap, huge wooden mallet |
| luckycat | 복냥이 | 0 | E | 7 | 1.0 | 240 | magic | 8%/hit +1🪙 | coin | white beckoning cat, red collar, gold bell, raised paw |
| crossbow | 석궁 사수 | 1 | A | 22 | 1.6 | 280 | phys | — | bolt | steel helmet, crossbow, blue tabard |
| pyro | 화염술사 | 1 | B | 25 | 0.8 | 250 | magic | splash r65 + burn | fire | red robe, flame-tipped staff |
| witch | 서리마녀 | 1 | C | 18 | 1.0 | 260 | magic | slow 35% 2s, splash r50 | frostorb | pointy blue hat, ice orb |
| knight | 철퇴기사 | 1 | D | 40 | 0.8 | 210 | phys | stun 15% 0.6s | mace | armored knight, spiked mace, blue plume |
| gambler | 타짜냥 | 1 | E | 18 | 1.2 | 260 | phys | crit 25% ×3; kill 20% +2🪙 | card | cat in black fedora + vest, fan of cards |
| sniper | 저격수 | 2 | A | 220 | 0.45 | 600 | phys | targets highest HP; crit 20% ×2 | snipe | ghillie hood, long rifle, scope glint |
| cannon | 대포장군 | 2 | B | 90 | 0.6 | 300 | phys | splash r90 | cannon | mustached general riding a small cannon |
| blizzard | 눈보라 정령 | 2 | C | 45 | 1.0 | 280 | magic | AoE r100 at target, slow 40% 2s | frostnova | swirling ice elemental with crystal core |
| thunder | 천둥술사 | 2 | D | 70 | 0.9 | 300 | magic | chain 4 (×0.85 each), stun 20% 0.5s | lightning | wizard, spiky yellow hair, lightning staff |
| toad | 황금두꺼비 | 2 | E | 50 | 1.0 | 270 | magic | poison DoT + shred −15 (stack to −45); kill +1🪙 | poison | fat golden toad, coin in mouth |
| windarcher | 바람의 궁수 | 3 | A | 140 | 1.5 | 340 | phys | multishot 3 targets | windarrow | elf archer, flowing green cape, glowing bow |
| meteor | 메테오 마법사 | 3 | B | 160 | 0.8 | 330 | magic | splash r70; every 3rd attack meteor ×5 r140 | fireball/meteor | archmage, star-spangled purple hat, orange robe |
| icequeen | 빙결여왕 | 3 | C | 110 | 1.0 | 320 | magic | slow 50%; every 4th attack freeze r120 1s | icebeam | queen, ice crown, white-blue gown |
| stormlord | 폭풍군주 | 3 | D | 150 | 1.0 | 340 | magic | chain 6, stun 25% 0.6s | storm | armored lord, storm cloud floating above |
| fortune | 행운의 여신 | 3 | E | 90 | 1.0 | 320 | magic | aura: 8-neighbour slots +20% aspd; 10%/hit +3🪙 | star | goddess with golden halo + fortune wheel |
| dragon | 드래곤 로드 | 4 | M | 700 | 0.7 | 380 | magic | splash r160 + strong burn | dragonfire | baby red dragon w/ knight helmet rider, horns, wings |
| chrono | 시간술사 | 4 | M | 300 | 1.0 | 400 | magic | aura: all monsters on own field −25% speed; every 8s TIME STOP (stun all 1.5s) | clock | hooded mage with giant golden clock behind |
| zeus | 천둥신 | 4 | M | 420 | 0.9 | 420 | magic | chain 12 (×0.92), stun 30% 0.7s | zeus | bearded sky god, white toga, golden bolt |
| assassin | 그림자 암살자 | 4 | M | 650 | 1.3 | 360 | true | crit 40% ×4; execute non-boss <12% HP | slash | ninja, purple scarf, twin daggers, glowing eyes |
| casinoking | 카지노 킹 | 4 | M | 400 | 1.0 | 360 | magic | dice ×1–6 each hit; a 6 = +5🪙 + splash r100; while on board +1 luck level | dice | portly king, gold suit, crown, giant dice |
| plague | 역병 박사 | 4 | M | 200 | 1.0 | 360 | magic | poison cloud r110 (DoT); shred −60 (strongest) | plague | plague-doctor beak mask, green lantern |
| paladin | 성기사 | 4 | M | 250 | 1.0 | 350 | phys | aura: ALL own units +15% aspd & +15% dmg (doesn't stack); every 5th attack holy smite ×3 r130 | holy | golden armored paladin, shield + glowing sword |
| voidmage | 공허술사 | 4 | M | 500 | 0.8 | 400 | magic | every 6s BLACK HOLE at densest spot: ×10 dmg r150 + pulls monsters back 150 along path | void | dark-violet robed mage, swirling void orb, starry cloak |

### 3.3 Myth recipes (`UB.Data.RECIPES`, consumed 1 copy each)
| myth | ingredients |
|------|-------------|
| dragon | meteor + cannon + pyro + bomber |
| chrono | icequeen + blizzard + witch + frost |
| zeus | stormlord + thunder + knight + hammer |
| assassin | windarcher + sniper + crossbow + archer |
| casinoking | fortune + toad + gambler + luckycat |
| plague | toad + cannon + pyro + frost |
| paladin | thunder + sniper + knight + luckycat |
| voidmage | meteor + stormlord + blizzard |

### 3.4 Monsters (`UB.Data.MONSTERS`)
| id | 이름 | hpMul | speed | armor | notes | look |
|----|------|-------|-------|-------|-------|------|
| slime | 슬라임 | 1.0 | 100 | 0 | basic | green jelly blob, shiny highlight, cute eyes |
| bat | 박쥐 | 0.6 | 170 | 0 | fast | purple bat, flapping wings |
| goblin | 고블린 | 1.1 | 115 | 5 | — | green goblin, pointy ears, tiny dagger |
| turtle | 거북기사 | 1.6 | 70 | 30 | armored | turtle with steel shell/helmet |
| ghost | 유령 | 0.9 | 110 | 0 | slow-immune, semi-transparent | white sheet ghost, wavy bottom |
| mushroom | 독버섯 | 1.2 | 90 | 0 | on death splits into 2 sporelings | red-cap mushroom with white dots |
| sporeling | 포자 | 0.35 | 140 | 0 | only spawned by mushroom | tiny pink spore puff |
| imp | 꼬마악마 | 0.9 | 150 | 15 | fast + armor | red imp, horns, little trident |
| golemite | 바위돌이 | 2.2 | 60 | 60 | very armored (late waves) | grey rock creature with moss |
| skeleton | 해골병사 | 0.8 | 120 | 10 | lich minion | skull soldier, bone shield |
| goldgoblin | 황금 고블린 | hunt0 | 120 | 0 | hunt tier 0 | gold-skinned goblin with loot sack |
| mimic | 미믹 | hunt1 | 80 | 20 | hunt tier 1 | treasure chest with teeth + tongue |
| luckydragon | 행운룡 | hunt2 | 90 | 30 | hunt tier 2 | golden-green eastern dragon w/ coin |
| kingslime | 킹슬라임 | boss | 70 | 10 | W10: at 50% HP spawns 6 slimes | giant slime with golden crown |
| stonegolem | 스톤 골렘 | boss | 55 | 120 | W20: huge armor → needs shred/true dmg | big rock golem with glowing runes |
| vampire | 뱀파이어 백작 | boss | 85 | 30 | W30: regenerates 1%/s, spawns bats | count with cape, fangs |
| lich | 리치 | boss | 65 | 40 | W40: every 6s summons 3 skeletons; stun-resistant | robed skeleton mage with green flame |
| demonlord | 마왕 | boss | 80 | 60 | W50: enrages at 30% HP (+80% speed) | horned demon king, dark armor |
| dicegod | 운명의 주사위신 | boss | 60 | 50 | W60+: every 5s rolls a die: heal 10% / shield / haste / summon imps / nothing / self-damage 5% | floating giant dice with a face and crown |
Waves beyond 60 cycle the bosses with extra scaling. Boss/hunt HP are multiples of the wave's normal HP (CORE tunes).

### 3.5 Hunts (`UB.Data.HUNTS`)
tier 0 황금 고블린: cooldown 40 s, reward 1💎 · tier 1 미믹: 60 s, 2💎 + 60🪙 · tier 2 행운룡: 90 s, 4💎.
30 s escape timer. HP scales with current wave.

---

## 4. Balance targets (CORE validates with `tools/headless.js`)
- 60 waves on normal ≈ 22 min at 1x (≈ 11 min at 2x).
- The reference bot (`UB.Bot`, sensible greedy play) on **normal** should usually reach wave 30–55, win ~20–40%;
  on **easy** win > 70%; on **hard** usually die between 30–70. Bosses (esp. W20 golem, W40 lich, W50 demon) are
  the walls; armor shred / true damage / myths are the answers. Luck must matter but not decide everything.
- Early game: wave 1–5 survivable with ~5–8 summons; first merge to 희귀 within ~wave 3; first 영웅 ~wave 6–10;
  first 전설 ~wave 15–25; first 신화 ~wave 20–35 for decent play.
- Monster count should creep up during difficult stretches (tension!) and visibly drop when a myth lands.

---

## 5. Simulation contract (`UB.Sim`, `UB.Data`, `UB.Util`, `UB.Bot`)

### 5.1 Geometry (`UB.Data.GEOM`)
```
W: 760, H: 460                       // field local units
GX: 80, GY: 80, CELL: 100, COLS: 6, ROWS: 3
PATH: [[30,30],[730,30],[730,430],[30,430]] // closed loop, clockwise (y down). Length 2200.
slot i = row*6 + col ; center = (GX + CELL*(col+.5), GY + CELL*(row+.5))
stack offsets (relative to slot center), by count n, copy k:
  n=1: [0,0]   n=2: [-20,4],[20,4]   n=3: [0,-16],[-22,16],[22,16]
```
Helpers: `UB.Sim.pathPos(dist) → {x, y, dir}` (dir ∈ 'r','d','l','u'), `UB.Sim.slotCenter(i) → {x,y}`,
`UB.Sim.unitPos(i, n, k) → {x,y}` (slot center + stack offset). Range is measured from the slot center.

### 5.2 Data API (`UB.Data`)
`RARITY[]`, `UNITS{id→def}`, `UNIT_LIST[]` (ordered by rarity then line), `BY_RARITY[r][]`, `RECIPES{myth→[ids]}`,
`MONSTERS{id→def}`, `BOSS_ORDER[]`, `HUNTS[]`, `DIFFICULTY{id→def}`, `DIFF_LIST[]`, `BAL{...}`, `GEOM`, `EMOTES[]`,
`LINES{A..E,M → {name, color}}`.
Unit def: `{id, name, r, line, atk, aspd, range, dmg:'phys'|'magic'|'true', fx, role, desc, ...specials}` where
`role` is a 2–6 char Korean tag (e.g. `'단일 딜러'`, `'광역'`, `'감속'`, `'기절'`, `'재화'`, `'방깎'`, `'버프'`) and
`desc` is a one-sentence Korean skill description shown in the UI.
Monster def: `{id, name, hpMul, speed, armor, size (visual radius in field units, ~14–22 normal, 40–55 boss),
boss:bool, hunt:-1|0|1|2, slowImmune:bool, desc}`.

### 5.3 Game state (plain JSON-able objects; renderer/UI READ ONLY)
```js
game = {
  v: 1, seed, rng: <rng state>, mode: 'solo'|'ai'|'p2p', diff: 'normal',
  tick: 0, time: 0,              // sim seconds
  speed: 1, paused: false,
  phase: 'ready'|'playing'|'won'|'lost', readyT: 3, result: null | {win, reason, wave, time},
  wave: { n: 0, t: 20, dur: 20, boss: false, spawnLeft: 0, spawnT: 0, final: 60 },
  nextBoxIn: 5,                  // waves until next lucky box
  players: [P0, P1?],
  nextId: 1,
  events: []                     // filled during step()/command(); main drains it after each call
}
P = {
  idx, name, coins, stones, summons: 0, summonCost: 20,
  up: { basic: 0, epic: 0, legend: 0, luck: 0 },
  pity: { epic: 0, legend: 0, myth: 0 },        // consecutive gamble failures
  slots: [ /* 18 */ { u: 'archer'|null, n: 0..3, cd: [0,0,0], ac: [0,0,0] } ],
  mons: [ Monster... ],          // monsters on this player's field
  hunt: { cd: [0,0,0], active: null | {id, tier, t} },
  box: null | { id, x, y, t },   // lucky box on field
  emote: null | { e, t },
  stats: { kills: 0, dmg: 0, summons: 0, merges: 0, myths: 0, gambles: 0, gambleWins: 0, dmgByUnit: {} }
}
Monster = { id, t: 'slime', hp, mhp, armor, speed, d /*path distance*/, x, y, px, py /*prev tick pos*/,
            boss: bool, hunt: -1|0|1|2, fx: <bitmask>, size,
            /* internal: slowT, slowP, stunT, burns[], poisons[], shredT, shredV, ... */ }
// fx bitmask: 1 slow · 2 stun · 4 poison · 8 burn · 16 shred · 32 freeze · 64 shield · 128 enraged
```

### 5.4 API
```js
UB.Sim.create({ mode, diff, seed, names: ['나','친구'] }) → game
UB.Sim.step(game)                    // advance exactly one fixed tick (UB.Sim.TICK = 1/30 s). No-op if paused/ended.
UB.Sim.command(game, p, cmd) → {ok:true} | {ok:false, err:'한국어 메시지'}   // also pushes events (incl. 'err')
UB.Sim.canCraft(game, p, mythId) → bool ;  UB.Sim.craftable(game, p) → [mythIds]
UB.Sim.unitStats(game, p, unitId, slot?) → { atk, aspd, range, dps, dmgMul, ... }   // effective numbers for UI
UB.Sim.summonOdds(game, p) → [pCommon, pRare, pEpic, pLegend, pMyth]
UB.Sim.gambleOdds(game, p) → { epic: {cost, chance}, legend: {...}, myth: {...} }
UB.Sim.upgradeInfo(game, p, track) → { lvl, max, cost, currency:'coins'|'stones', effect:'+12%', next:'+24%' }
UB.Sim.sellValue(unitId) → { coins, stones }
UB.Sim.monsterCount(game, p) → n
UB.Sim.snapshot(game) → compact JSON-able object (no events)        // for the network (host → guest)
UB.Sim.createView() → empty view object;  UB.Sim.applySnapshot(view, snap)  // guest: view has same READ shape as game
UB.Sim.pathPos / slotCenter / unitPos   (see §5.1)
UB.Bot.think(game, p, memory?) → [cmd, ...]   // call ~2×/s sim time; returns commands to apply for player p
```
`applySnapshot` must preserve object identity of monsters by id where practical and set `px,py` = old `x,y`
so the renderer can interpolate between snapshots exactly like between ticks.

### 5.5 Commands (`cmd.c`)
| cmd | fields | notes |
|-----|--------|-------|
| `summon` | — | |
| `merge` | `s` | slot with 3 identical, rarity ≤ 2 |
| `myth` | `id` | craft myth by id |
| `sell` | `s` | sells 1 copy |
| `move` | `from, to` | swap own slots |
| `gamble` | `tier: 'epic'|'legend'|'myth'` | |
| `upgrade` | `k: 'basic'|'epic'|'legend'|'luck'` | |
| `hunt` | `tier: 0|1|2` | |
| `box` | — | open own lucky box |
| `gift` | `s` | co-op only: 1 copy → partner |
| `emote` | `e` (index into EMOTES) | co-op only |
| `speed` | `v: 1|2|3` | global |
| `pause` | `v: bool` | solo/ai only |

### 5.6 Events (`game.events`, each has `t`; `p` = field/player index when relevant)
```
{t:'atk',   p,s,k,u,fx, x,y (shooter pos), tx,ty (target pos), m}       // one per attack (for projectiles)
{t:'chain', p,s,u, pts:[[x,y],...]}                                    // lightning chain path (starts at shooter)
{t:'hit',   p,m, x,y, d (int dmg), cr (crit bool), u}                  // direct hits only (no DoT ticks)
{t:'aoe',   p, x,y,r, fx, u}                                           // fx: explode|frostnova|freeze|meteor|poison|holy|blackhole|dice6|dragonfire|smite
{t:'kill',  p,m,mt, x,y, g (coins), boss, hunt}
{t:'spawn', p,m,mt, boss, hunt}
{t:'summon',p,s,u,r, dbl}                                              // dbl = 럭키 더블
{t:'merge', p,s,from,u,r}  {t:'myth', p,s,u}  {t:'sell', p,s,u,coins,stones}  {t:'move', p,from,to}
{t:'gamble',p,tier,ok,u,s}  {t:'upgrade',p,k,lvl}  {t:'gift', p,to,u,s}
{t:'wave',  n, boss}  {t:'bossWarn', n}  {t:'ready', n:3|2|1|0}
{t:'skill', p, u, k:'timestop'|'blackhole'|'dice', x,y, v}              // myth actives (dice v = 1..6)
{t:'bossSkill', p, m, k:'split'|'regen'|'summon'|'enrage'|'dice'|'shield', v}
{t:'coin',  p, x,y, g}  {t:'stone', p, x,y, n}                          // resource gains with a world position
{t:'hunt',  p, tier, st:'spawn'|'win'|'fail', m}
{t:'box',   p, st:'spawn'|'open'|'expire', x,y, reward:{k:'coins'|'stones'|'summon'|'trap', v}}
{t:'emote', p, e}  {t:'speed', v}  {t:'pause', v}
{t:'warn',  p, n}                                                      // monster count crossed 70 / 90 upward
{t:'end',   win, reason:'overflow'|'boss'|'final'|'quit', wave}
{t:'err',   p, msg}                                                    // command failure (toast for that player)
```
Events must be cheap; at most one `atk` per attack. Main drains `game.events` after every `step`/`command`
and forwards each to Render, Audio and UI (`UB.bus.emit('sim', ev)` as well).

---

## 6. Client contracts

### 6.1 Sprites (`UB.Sprites`) — procedural, no image files
```js
UB.Sprites.init()                                         // optional precache
UB.Sprites.drawUnit(ctx, id, x, y, size, o)              // o: {t (s), atk (0..1 attack anim), flip, alpha, sel}
UB.Sprites.drawMonster(ctx, type, x, y, size, o)         // o: {t, dir, flash (0..1 white hit flash), fx bitmask, alpha}
UB.Sprites.portrait(id, px) → HTMLCanvasElement           // cached; unit on rarity-coloured card background
UB.Sprites.portraitURL(id, px) → dataURL                  // cached (for <img> in UI)
UB.Sprites.icon(name, px) → canvas ; UB.Sprites.iconURL(name, px)
   icons: coin, stone, sword, summon, gamble, upgrade, myth, hunt, speed, pause, skull, crown, clock, heart, gift, box
UB.Sprites.monsterPortraitURL(type, px)
```
`size` = character height in screen px. Units are chibi (big head, ~2-head-tall), readable at 28–60 px, with a
rarity-coloured outline/base ring (myth: animated rainbow rim + sparkles). Draw from cached pre-rendered layers
(offscreen canvases keyed by id+size bucket) — must be fast enough for 54 units + 250 monsters at 60 fps.

### 6.2 Renderer (`UB.Render`) + FX (`UB.FX`, internal to RENDER)
```js
UB.Render.init(canvas)
UB.Render.resize(cssW, cssH, dpr, reserved:{top, bottom})   // reserved px covered by DOM HUD
UB.Render.setView({ myIdx, mode })                          // co-op: my field bottom, partner top (landscape: side by side)
UB.Render.frame(game, alpha, dtReal)                        // alpha ∈[0,1] interpolation between px,py and x,y
UB.Render.onEvent(ev)                                       // spawn VFX/SFX-synced visuals for a sim event
UB.Render.hitTest(sx, sy) → {p, slot} | {p, box:true} | {p, field:true} | null   // CSS px
UB.Render.slotRect(p, slot) → {x,y,w,h}   UB.Render.fieldRect(p) → {x,y,w,h,scale}   (CSS px)
UB.Render.fieldToScreen(p, x, y) → {x,y}
UB.Render.setSelection(null | {p, slot})                    // highlight + range circle
UB.Render.setDrag(null | {p, from, sx, sy, over})           // drag ghost + target highlight
UB.Render.settings = { dmgNumbers: true, shake: true, quality: 'high'|'low' }
```
Required visuals: animated background, field "island" (grass, path with flow arrows, portal swirl), slot tiles
with rarity glow, mergeable-stack sparkle (3 identical), craftable-myth ingredient hint, unit idle bob + attack
squash, per-fx projectiles (arrows/bolts with trails, lobbed bombs, fireballs, ice shards, cards, coins, lightning
chains, sniper tracers, meteors falling from sky with shadow, black hole swirl, time-stop clock overlay & desaturate
field, dice rolls), hit flashes, damage numbers (crits bigger/yellow), death pops + coin fly-ups, summon light pillar
by rarity (전설/신화 → big pillar + shockwave + screen flash), merge vortex, myth craft cinematic burst, boss
entrance (shake + red vignette), boss HP bar above boss, status visuals (slow tint/ice, stun stars, poison
bubbles, burn flames, shred crack icon), lucky box bobbing/glowing, monster-count danger vignette (≥70 / ≥90),
emote bubbles over fields, gift flight between fields. Particle cap ~800 high / 250 low. DPR capped at 2.

### 6.3 Audio (`UB.Audio`)
```js
UB.Audio.unlock()                    // call from first user gesture; creates AudioContext lazily
UB.Audio.onEvent(ev, myIdx)          // SFX for sim events (partner's field quieter); internal throttling
UB.Audio.play(name)                  // UI: click, open, close, error, coin, toggle, countdown, go, select, drop
UB.Audio.music(name)                 // 'menu' | 'game' | 'boss' | 'victory' | 'defeat' | null  (crossfade)
UB.Audio.setVolumes({master, music, sfx}) ; UB.Audio.setMuted(bool) ; UB.Audio.setIntensity(0..1)
```

### 6.4 UI (`UB.UI`, `UB.Save`) + Input (`UB.Input`)
```js
UB.UI.init(rootEl, hooks)   // hooks: { command(cmd), action(name, data) }  — UI never touches the sim directly
   actions emitted: 'startSolo'{diff} 'startAI'{diff} 'p2pHost'{method} 'p2pJoin'{method, code} 'p2pAcceptAnswer'{blob}
                    'lobbyDiff'{diff} 'lobbyReady'{v} 'lobbyStart' 'lobbyLeave' 'pause'{v} 'quit' 'restart'
                    'settings'{...} 'menu'
UB.UI.show(screen, data)    // 'title'|'difficulty'|'lobby'|'game'|'result'|'codex'|'settings'
UB.UI.update(game, myIdx, dtReal)   // per frame; diff DOM writes (no layout thrash)
UB.UI.onEvent(ev, myIdx)            // banners, toasts, panel refreshes
UB.UI.select(null | {p, slot})      // opens/closes the unit panel
UB.UI.lobby(state)                  // lobby view model: {role, method, code, answer, status, peer, diff, ready:{host,guest}, rtt, error}
UB.UI.reserved() → {top, bottom}    // px covered by HUD (renderer avoids these)
UB.UI.toast(msg, kind)
UB.Save.load() / UB.Save.save() / UB.Save.data   // localStorage 'ubzm.v1', try/catch everything
UB.Input.init(canvas, hooks)        // hooks: { getGame(), myIdx(), command(cmd), select(sel) }
```
- HUD (portrait): top bar — ⏸, WAVE n/final + timer bar (boss: red, big countdown), ⏩ speed; second row —
  monster gauge `👾 37/100` (fills yellow→red, pulses ≥70), 🪙 coins, 💎 stones; co-op: partner chip (name, count, ping).
- Bottom dock — `[도박] [강화] [ 소환 · 23🪙 (BIG) ] [신화] [사냥]` (+ 이모트 in co-op). Badges: 신화 dot when craftable,
  사냥 cooldown ring. Buttons disabled/greyed when unaffordable.
- Panels are bottom sheets: Gamble (3 cards w/ chance + pity gauge + slot-reel reveal), Upgrade (4 rows),
  Myth (8 recipe rows with owned/missing ingredient portraits + 조합 button), Hunt (3 tiers + cooldowns),
  Unit panel (portrait, rarity, name, role, stats, desc, 합성/판매/선물 buttons, "신화 재료" tags).
- Banners (center): `WAVE 12`, `⚠ BOSS ⚠ 킹슬라임`, `★ 전설 소환! ★ 바람의 궁수`, `✦ 신화 강림 ✦ 드래곤 로드`,
  `럭키 더블!`, `꽝!`, `TIME STOP`, countdown 3-2-1-GO.
- Screens: title (animated logo, 혼자 하기 / AI와 협동 / 친구와 협동(P2P) / 도감 / 설정), difficulty picker (best wave
  shown), lobby (create/join, method tabs 자동·수동·같은 기기, code + copy + share link `?join=CODE`, ready/start,
  status, ping), result (승리/패배, wave, time, kills, MVP unit by damage, best record, 다시하기/메인), codex (all
  units, undiscovered = silhouette, myth recipes), settings (volumes, mute, dmg numbers, shake, quality, nickname).
- Input: tap own slot → select (tap again/empty → deselect); drag own slot → drop on own slot = `move`;
  tap partner slot → read-only panel; tap lucky box → `box`. Keyboard: Space/S 소환, Q 도박, W 강화, E 신화, R 사냥,
  F or 1/2/3 speed, M 합성(selected), X 판매(selected), Esc close/pause.

### 6.5 Net (`UB.Net`) — host-authoritative
```js
UB.Net.available(method) → bool              // 'peer' needs window.Peer; 'manual' needs RTCPeerConnection; 'local' BroadcastChannel
UB.Net.host(method, {onStatus}) → Promise<{ code, acceptAnswer(blob)?, onConnection(fn(conn)), close() }>
UB.Net.join(method, code, {onStatus}) → Promise<{ answer?: string, conn: Promise<Conn> }>
Conn: { send(obj), onMessage(fn), onClose(fn), close(), rtt (ms), open (bool) }
UB.Net.Session(conn, {role, name}) → session with on(type, fn) / send helpers (NET documents the final API)
```
- 'peer': PeerJS with id `ubzm-<CODE>` (CODE = 5 chars of `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), default PeerJS cloud,
  STUN `stun:stun.l.google.com:19302`. 'manual': raw RTCPeerConnection, offer/answer blobs (compressed base64,
  wait for ICE gathering complete). 'local': BroadcastChannel `ubzm-<CODE>` (two tabs, same browser).
- Protocol: `hello{ver,proto,name}` → `welcome{idx:1,name}` → `lobby{diff,ready:{host,guest}}` ↔ `ready{v}` →
  `start{seed,diff,names}`; in game guest sends `cmd{cmd}`, host sends `snap{s, ev}` ~20 Hz (snapshot + events since
  last send) and `end{...}`; both `ping/pong` every 1 s (rtt), `bye`. Version mismatch → friendly error.
- Guest never simulates: it renders `UB.Sim.applySnapshot` views, interpolating between snapshots.
- Guest disconnect → host continues, partner field driven by `UB.Bot` (toast "친구 연결이 끊겨 AI가 대신합니다").
  Host disconnect → guest sees "호스트와 연결이 끊겼어요" + back to menu.

### 6.6 Main (`js/main.js`, INTEGRATION)
App state machine (title → difficulty/lobby → game → result), rAF loop with fixed-step accumulator
(`acc += dtReal * game.speed`, step while `acc ≥ TICK`, max 12 steps/frame), drains events → Render/Audio/UI,
AI partner (`UB.Bot.think` every 0.5 sim s for p1 in `ai` mode), P2P host/guest plumbing, `?join=CODE` deep link,
visibility handling (auto-pause solo when hidden), save best records + codex, `?debug=1` → `UB.debug` helpers
(`game()`, `cmd(c)`, `coins(n)`, `stones(n)`, `give(unitId)`, `wave(n)`, `win()`, `lose()`).

---

## 7. Visual style guide
- Mood: bright candy-fantasy at night — deep indigo/purple backdrop (`#140b2e → #2a1458`) with soft stars & floating
  sparkles; the fields are lush green islands (`#3fbf6f / #2e9c58`) with warm sand paths (`#e9c58b`, edge `#b88a4c`).
- Fonts: titles/numbers `'Black Han Sans'`, body `'Jua'`, fallback `system-ui, sans-serif`. Wait for
  `document.fonts.ready` before drawing canvas text that matters.
- Buttons: chunky, glossy, rounded (14–20 px radius), 3D bottom edge (4–6 px darker shadow), press = translateY(3px).
  소환 = gold→orange `#ffd84a→#ff9a1f` with dark-brown text; 도박 = purple `#a86bff`; 강화 = cyan/blue `#3ec5ff`;
  신화 = hot pink/red `#ff4d8d` with rainbow shimmer when craftable; 사냥 = green `#4fd36b`.
- Rarity colours per §3.1 everywhere (slot glow, card borders, banners, text).
- Motion: spring/elastic easing for pop-ins (scale 0→1.15→1), everything feels bouncy. Respect `prefers-reduced-motion`
  by reducing shake/flash.
- Readability first: HP bars on every monster (tiny, only when damaged), boss bar big; damage numbers capped
  (aggregate/skip small hits when > ~40 floaters).

## 8. Audio style guide
Bright, cute, punchy. Master compressor/limiter; per-sound throttling (max ~6 voices per sfx family, ≥30 ms apart);
pitch-randomise ±5% to avoid fatigue. Summon chime arpeggio rises with rarity; 전설/신화 get a fanfare;
gamble reel ticks then fanfare or **sad trombone** (꽝). Music: upbeat chiptune-pop loop (bass, chords, lead, drums)
procedurally sequenced; boss layer = faster drums, minor key, alarm stabs. Never clip.

## 9. Performance budget
60 fps on a mid phone with 250 monsters + 54 units at 3x. No per-frame allocations in hot loops where avoidable,
cache static layers, avoid `shadowBlur` in hot paths (pre-render glows), cap DPR 2, `quality:'low'` halves particles.

## 10. Testing & definition of done
- `node --check` every JS file. Core: `node unbbal/tools/headless.js --runs 20 --diff normal` runs w/o exceptions,
  invariants hold (no NaN, counts 0–3, coins ≥ 0), reports wave distribution. Deterministic: same seed+cmds = same result.
- Browser: `node unbbal/tools/serve.js 8080` then Playwright (`require('playwright')`, `chromium.launch()`, no install)
  — zero console errors; screenshots reviewed by eye (Read the PNG) at 390×844 (phone) and 1280×800 (desktop).
- P2P: two Playwright pages, `local` and `manual` methods must connect and play (PeerJS cloud may be unreachable
  from CI — it must fail gracefully with a clear message).

## 11. Module notes
Each module author writes `unbbal/docs/modules/<module>.md`: final public API, any deviations from this spec,
known limitations, and how to test. Keep it short and precise — the integrator relies on it.
