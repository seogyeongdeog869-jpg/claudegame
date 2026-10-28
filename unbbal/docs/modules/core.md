# Module `core` — deterministic simulation, content, bot, headless runner

Files: `js/core/util.js`, `js/core/data.js`, `js/core/sim.js`, `js/core/bot.js`, `tools/headless.js`,
`tests/core-test.js`, `tests/core-perf.js`, `tests/core-calib.js`.
All four core scripts follow DESIGN §1 (classic scripts, `UB` namespace, DOM-free, Node `require()`-able in the
order boot → util → data → sim → bot). No `Math.random` / `Date` anywhere in core.

## Public API

### `UB.Util`
RNG state is **one int32 stored on a holder object** (`game.rng`, `botMem.rng`, …); every helper takes the holder
first and advances it in place (mulberry32). `seed(v)` (number/string → non-zero int), `makeRng(seed)` → `{rng}`,
`rand(o)`, `int(o, lo, hi)` (inclusive), `chance(o, p)`, `pick(o, arr)`, `weighted(o, weights) → index|-1`,
`weightedPick(o, items, weightFn)`, `shuffle(o, arr)`, `clamp`, `lerp`, `dist2`, `isInt`, `has(obj, key)` (own-prop,
prototype-safe), `hashStr`, `fmt(n)` (UI helper: `12345 → "1.2만"`).

### `UB.Data`
Everything from DESIGN §3/§5.2 with the exact ids: `RARITY[]`, `LINES{A..E,M}`, `UNITS{id→def}`, `UNIT_LIST[]`
(rarity, then line), `UNIT_INDEX{id→i}`, `BY_RARITY[r][]`, `RECIPES`, `MYTH_LIST[]`, `USED_IN{unitId→[mythIds]}`
(for "신화 재료" tags), `MONSTERS`, `MON_LIST`, `MON_INDEX`, `BOSS_ORDER`, `HUNTS[]`, `DIFFICULTY`, `DIFF_LIST`,
`WAVES[]` (templates) + `WAVE_BY_ID` + `WAVE_SCRIPT`, `GEOM` (+ `PATH_LEN`, `STACK`, `PLACE_ORDER`), `BAL`, `EMOTES`.
Unit defs carry `role` (2–6 chars), `desc` (one Korean sentence) and `look` (art brief); special fields are
documented at the top of `UNIT_DEFS`. Monster defs: `{id,name,hpMul,speed,armor,size,boss,hunt,slowImmune,desc,look,
…gimmick fields}`. Hunts: `{tier,id,name,cd,stones,coins,coinsW,color,desc}` — coin reward = `coins + coinsW × wave`
(**new** `coinsW`). Difficulty: `{id,name,final(0=endless),endless,hpMul,hpRamp,startCoins,startStones,color,desc}`.
`BAL.GAMBLE[tier]` has a **new** `ceil` (천장). New BAL keys: `BOSS_FOCUS_T`, `EARLY_WAVES`, `EARLY_WAVE_TIME`,
`EARLY_SPAWN_WINDOW`.

### `UB.Sim`
```
TICK = 1/30, TPS = 30
create({mode, diff, seed, names, quiet?}) → game        // quiet: skip cosmetic events (atk/hit/aoe/chain) — headless only
step(game)                                              // one tick; no-op if paused/ended/garbage
command(game, p, cmd) → {ok:true} | {ok:false, err}     // never throws; failures also push {t:'err', p, msg}
quit(game)                                              // ends with {reason:'quit'} (main's 나가기 / forfeit)
canCraft(g,p,id) · craftable(g,p) · recipeStatus(g,p,id) → [{id, have}]
unitStats(g,p,unitId,slot?) → {id,name,r,line,role,desc,dmg,atk,baseAtk,aspd,baseAspd,range,dps,dmgMul,aspdMul,
                               crit,critMul,splash,targets,buffs[],usedIn[],sell}
summonOdds(g,p) → [5]
gambleOdds(g,p) → {epic|legend|myth: {cost,chance,base,pity,r,name, ceil,left,sure,room}}      // ceil… room NEW
upgradeInfo(g,p,track) → {k,name,lvl,max,cost,currency,effect,next}     // luck: effect '영웅↑ 2.5%' (epic-or-better odds)
canSummon(g,p) → bool                     // CHANGED: coins ≥ cost AND the next summon can land (see "Summon")
summonRoom(g,p) → {empty, stacks, chance, pending}                                               // NEW
huntInfo(g,p) → [{tier,id,name,cd,maxCd,stones,coins (live: at the current wave),hp,ready}]
sellValue(id) · monsterCount(g,p)
emptyCount(P) · findPlace(P,u) · owned(P,u) · luckLevel(P) · neighbours(slot)
waveHP(g,w) · bossFor(n,diff) · killCoin(w) · waveBonus(n)
snapshot(g) → compact object · createView() → view · applySnapshot(view, snap) → bool
compactEvents(events) → events                                                                   // NEW (net helper)
pathPos(dist) → {x,y,dir} · slotCenter(i) → {x,y} · unitPos(i,n,k) → {x,y}
debug.give(g,p,id) · debug.coins/stones(g,p,n) · debug.wave(g,n) · debug.spawn(g,p,type,n) · debug.win/lose(g)
```
Every query helper reads only fields the snapshot view also has; `tests/core-test.js` ("view parity") runs **all** of
them (incl. `findPlace/owned/emptyCount/luckLevel`, every unit id, every slot, every myth, every upgrade track) on a
view rebuilt from a JSON snapshot at ~250 moments of a co-op game (pending rolls, hunts, boxes, myths, full boards,
보스 집중 included) and compares them with the game: identical, except `huntInfo.cd` (±1 tick).

**Summon (DESIGN §2.3, changed).** The roll comes first; the unit lands on a same-id partial stack (lowest index) or
the first empty slot (PLACE_ORDER). If it fits nowhere: **no charge, summon count unchanged**, `err`
`"자리가 없어요! (<유닛 이름> 놓을 곳이 없어요)"`, and the roll is kept in **`P.pend`** — the next summon re-uses it
(so a full board can't be spammed for free rerolls until something that stacks comes up). If no unit could land at
all (full board, no partial stack of a rollable rarity) it is refused before rolling: `"자리가 없어요!"`. A 럭키 더블's
bonus unit appears only if it fits. `canSummon` = coins ≥ cost && `summonRoom().chance > 0`.
`summonRoom` → `empty` (empty slots), `stacks` (partial stacks of a rarity the current odds can roll), `chance`
(probability the next summon lands: 1 with an empty slot; full board Σ odds[r] × share of that rarity's units holding a
partial stack; a pending roll 1/0), `pending` (unit id or null). Myth stacks count only once luck ≥ 2 can roll myths.
Box 🎁 free summon: rolled at open; lands on a partial stack or an empty slot, otherwise the reward becomes coins.
Gamble: refused (no charge, `"자리가 없어요! (영웅 유닛 놓을 곳이 없어요)"`) only if no unit of that rarity fits; a win
picks among the units that fit, so it always lands (`gambleOdds[tier].room`).

**`compactEvents(events)`** — optional wire compaction for the host → guest event batch: returns a NEW array where
every `hit` on the same (field, monster) is folded into the first one (`d` summed, `cr` = any, extra `n` = hits
merged); `atk`, `chain`, `aoe`, `kill` and everything else stay untouched and in order (the renderer pairs impacts
with the preceding `atk`). Never mutates its input — the host's own renderer keeps the originals. Measured on a late
co-op fight (36 × 3 legend/myth copies, 2 × 90 monsters, 3-tick windows): hits 26.8 → 5.9 per tick, events
10.6k → 4.3k, JSON 816 → 375 KB per 10 s (46 %). Usage: `s.hostFrame(game, UB.Sim.compactEvents(drained))` (or
inside `flush`).

### `UB.Bot`
`think(game, p, mem) → [cmd…]` (call every 15 ticks ≈ 2×/s sim time; keep one `mem` object per player).
`mem.skill` 0..1 (default **0.75 = balance reference**). Own RNG in `mem.rng` (never touches `game.rng`).
Plays: lucky box, myth craft (priority list), merges (keeps rare+ ingredients of a recipe one step from done — but
not the 영웅 of a recipe that still waits on its 전설: three of a kind merge into a random legend), co-op gifting of a
partner's single missing ingredient (if it fits there), emotes, stack pouring + coverage-aware positioning (`move`),
summon-vs-upgrade by value per coin (uses `summonRoom`; with a full board at most one long-shot try per think,
otherwise it sells the weakest loose unit), luck upgrades then 영웅 도박 / **전설 도박 when a recipe only misses its
전설 or the 천장 is near** / occasional 신화 shot (only tiers with `room`), hunts when its coverage-weighted
single-target dps can kill in time, boss preparation, selling when the board is full. `mem.opts` = ablation switches
used only by `--botopt` (`noMove, noReserve, noSell, gamble:'epic'|'legend'|'myth'|'greedy', luck:n, hunt:'never'|
'reckless', wST, react, mergeF`). Also exports `POWER`, `ST`, `COV`, `boardPower`, `recalc` (tools).
Bot command failure rate: **0 / 34k** (normal) and **0 / 74k** (co-op).

## State additions (all JSON-able; renderer/UI may read them)
- `game.wave`: `tpl` (template id or `'boss'`), `name`, `bossType`, `bossDown`, `every`, `hpMul`, `warned`,
  **`focus`** (보스 집중 active). `game.cs` (chain stamp), `game.quiet`.
- player: **`pend`** (pending summon roll, unit id | null), `emoteCd`, `tstop`, `warn` bits.
- slot: `sk[3]` (per-copy active-skill timers). Monster: `w` (spawn wave), `dir`, internal status fields.

## Events — exactly §5.6, notes
- `create()` already pushes `{t:'ready', n:3}`; then `n:2,1,0` on ticks 30/60/90, wave 1 starts on tick 90 (its first
  monster spawns on the next tick). `wave` is pushed **before** that wave's spawn events.
- **NEW `{t:'bossFocus', n, v}`** — once per boss wave when its timer reaches `v` = `BAL.BOSS_FOCUS_T` (15 s) with the
  boss alive (UI: banner "보스 집중!"; renderer: optional crosshair on the boss). Unknown-event-safe for old clients.
- `hunt st:'win'` now also carries `g` (coins) and `n` (stones) — the actual reward (coins scale with the wave).
- `summon.dbl`: only the *extra* unit of a 럭키 더블 has `dbl:true`. `gift` has an extra `ds` (partner slot).
- `aoe.fx` used: explode, frostnova, freeze, meteor, poison, smite, blackhole, dice6, dragonfire (`holy` = paladin
  projectile fx in `atk`). Meteor's 3rd attack has `atk.fx:'meteor'`.
- Boss / hunt coin rewards are in `kill.g`; their stones come as a `stone` event. `coin` = non-kill gains.
  Dice god: `bossSkill k:'dice' v:1..6` first, then the effect.
- Multishot emits one `atk` per arrow; chain units emit `atk` + `chain` (pts start at the shooter).
- Hunt escape: `hunt st:'fail'` and the monster silently leaves `mons` (no `kill`).
- Failed summons/gambles push `err` with the messages above (UI toasts them and shakes the button).

## Deviations from DESIGN (deliberate)
1. **move** onto a slot holding the *same* unit pours copies into it (fills to 3) instead of swapping.
2. **summon / box / gamble placement** — see "Summon" above (roll first, partial stacks count, refund + sticky
   pending roll; DESIGN said "no space → 자리가 없어요!" and the old build required an empty slot).
3. **Recipes (§3.3)**: every recipe now needs a 전설. `plague` = **windarcher** + toad + pyro + frost (cannon → the
   wind carries the poison cloud), `paladin` = **fortune** + thunder + knight + luckycat (sniper → the goddess blesses
   a knight). Before, these two needed no legend and the first myth averaged W15.6.
4. **보스 집중**: during the last `BOSS_FOCUS_T` = 15 s of a boss wave every unit that has the boss in range shoots the
   boss (multishot keeps it among its arrows; chains start on it; splash centres on it). Leftover monsters keep
   walking (they still count toward the 100 limit). Flag `wave.focus` + `bossFocus` event.
5. **Gamble 천장**: after `ceil` consecutive fails (영웅 4 · 전설 8 · 신화 12) the next try is a sure win (pity still +2 %p
   per fail before that). `gambleOdds` exposes `ceil/left/sure` — UI gauge should be `pity / ceil` (it uses `/10`).
6. **Opening waves** 1–3 last 16 s (spawn window 12 s) instead of 20 s/13 s (same monsters and income per wave).
7. **Difficulty ramp**: hard (×1.6) and hell (×2.2) ease in over `hpRamp` waves (40 / 25). Co-op fields use
   `BAL.COOP_HP_MUL` **0.88**. Hard's final wave (80) boss is the dice god; beyond W60 bosses cycle ×1.25 per cycle.
8. Bosses take ½ slow and ½ stun/freeze/time-stop duration; the lich ×0.25. Boss skill timers pause while stunned.
   Ghosts ignore all slows incl. chrono's aura. Black hole pulls bosses ½ distance.
9. DoTs: burn = magic (armour applies), poison = true damage.
10. `hunt` is refused during the ready countdown; any command except `pause`/`speed` is refused while paused.
    `pause` is refused in `mode:'p2p'` unless **`game.offline`** is true (field on every game / view, default `false`):
    the app sets it on a P2P host game once the bot replaced the dropped guest (nobody left to serve), so the host can
    pause like solo. Not part of the snapshot (a guest never sees an offline game).
11. Chrono got a damage buff (atk 800, single target).
12. Snapshot view: monster `d` is the loop position, `hp`/`sh` ceil'd ints, `dir` derived; `px,py` = previous `x,y`;
    objects kept by id. Hunt cooldowns are rounded **up** to ticks (a running cooldown never reads as ready).
    `view.events` stays `[]`.

## Snapshot format (`UB.Sim.snapshot`, protocol 1 — additive fields only)
`{v,k(tick),sd,md,df,sp,pa,ph(0 ready|1 playing|2 won|3 lost),rd(ready ticks),r:[win,reasonIdx,wave,time]|0,
w:[n,tTicks,dur,boss,spawnLeft,final,tplIdx|-1,bossDown,focus],nb,ni,H:[distinct mhp…],P:[{i,n,c,s,sm,sc,pd,u:[4],
pt:[3],b:[unitIdx+1,n ×18],m:[idΔ,typeIdx,d,hp,mhpKey,fx ×N],sh:[id,sh…],h:[cd0,cd1,cd2 (ticks, ceil),activeId,tier,
tTicks],x:[id,x,y,tTicks]|0,e:[e,tTicks]|0,ts,st:[kills,dmg,summons,merges,myths,gambles,gambleWins],
du:[unitIdx,dmg…]}]}`. New: `w[8]` focus, `P.pd` = pending summon unit index + 1 (0 = none). Old views ignore them;
a new view reading an old snapshot gets `focus:false, pend:null`. Measured **10.3 KB** JSON for 2 fields × 200
monsters, full 3-stacked boards (test asserts < 12 KB).

## Fun pass — what changed and why (validated with 200-run headless tables, numbers below)
- **Full board summons felt bad** ("자리 없음" with partial stacks on the board). Now partial stacks count. Free
  refunds alone would have been an exploit (hold 소환 on a full board = free rerolls until a stack-filler appears), hence
  the sticky `P.pend`: the error names the unit, and making room for *that* unit is the player's call.
- **First myth too early** (W15.6, two legend-free recipes) → recipes #3. Measured alone this cost −18 pp win and
  created a W26–29 "no legend yet" overflow cliff (20 % of runs), so the HP curve got a W18–30 breather and a steeper
  W30–45 climb (myths are the answer there), and the bot learnt to merge epics / chase legends for a waiting recipe.
  Result: first legend W17.7, first myth **W20.0 avg / W21 median** (2nd seed block W18.4 / W20.1).
- **Boss all-or-nothing**: 65 % of all runs ended on a boss timer, the boss typically at 40–90 % HP while units
  shot leftover slimes. 보스 집중 (#4) turns the last 15 s into a visible, dramatic DPS race; boss losses now spread
  from 0.4 % to 83 % remaining HP (median 25 %; 21 of 72 within 10 % — close races, not hopeless walls).
  Ablation: −13 pp win without it. Bosses got a little tougher to stay walls: golem ×2.1 → 2.6, lich ×3.0 → 3.4.
- **Gamble pity** +2 %p/fail never "arrived"; the 천장 (#5) gives the gauge an end (reached by ≈5–9 % of streaks).
- **Hunts**: 행운룡 was killed 0.1×/game and 황금 고블린 dropped no gold. Now 황금 고블린 💎1 + 20+2·w 🪙,
  미믹 HP ×34 → 30, 💎2 + 60+3·w 🪙, 행운룡 HP ×72 → 60, 💎4 → 5. Per run: goblin 4.8 / mimic 1.6 / dragon 0.4 hunts
  (was 3.5 / 0.8 / 0.1); skipping hunts now costs −16 pp win (was −9) — worth doing, still optional.
- **Lucky boxes** were ~1 per 6 waves; now first on W3, then every 3–5 normal waves (11.6 per normal run, was 7.8).
- **Dead time early**: measured empty-field time is small (≈1 s/wave), the real issue was few decisions. Opening
  waves 1–3 are 16 s (#6), start coins +20 (5–6 summons before W1: easy 140, others 120), first box on W3. Making all 5 opening
  waves 15 s/10 s was tried and rejected (W1–10 peak monster count p90 75, 11 % of runs ≥ 70). Now median 30 / p90 49.
- **Easy too passive** (100 % win even for a skill-0 bot, ≤ 5 monsters on the field): HP ×0.6 → 0.9, 2 starting
  stones (first gamble right away). Bot 94 %, skill 0: 88 %, monster pressure ≈ half of normal.
- Economy: wave bonus 15 + 2n → 8 + 2n (pays for the richer hunts/boxes/starting coins without speeding up myths).

## Balance (final numbers, all in `UB.Data.BAL` / unit & monster tables)
- Monster HP: `HP_BASE 55 × Π growth`, knots W1 1.24 → W10 1.19 → W18 1.125 → W24 1.10 → W34 1.12 → W45 1.115 →
  W60 1.075, then ×1.075/wave (hell ×1.085). W1 55 · W10 324 · W20 1.35k · W30 3.7k · W40 11.3k · W50 33k · W60 78k
  (normal, solo). 30 monsters/wave × template count (0.5–1.7) over 13 s (W1–3: 12 s).
- Bosses (× that wave's normal HP): 킹슬라임 3.5, 스톤 골렘 2.6 (armour 120), 뱀파이어 2.0, 리치 3.4, 마왕 3.8,
  주사위신 1.8. Boss rewards 60+6·wave 🪙 and 2/3/3/4/4/5 💎. Minions ×0.5 HP. Hunts ×16 / ×30 / ×60 wave HP.
- Economy: kill 1 + ⌊w/10⌋ 🪙, wave bonus 8 + 2w, summon 20 + n, sells 8/20/1💎/2💎/4💎, upgrades +12 %/lvl
  (basic 30+20·lvl, epic 60+30·lvl, legend 100+45·lvl coins; luck 1–6 💎, max 6). Summon odds unchanged.

### Results — `node unbbal/tools/headless.js --runs 200 --seed 10000 …` (reference bot, skill 0.75)
| diff / mode | mean | median | win | first rare / epic / legend / myth | top deaths |
|---|---|---|---|---|---|
| normal solo | 51.2 | 54.5 | **31 %** | 1.5 / 6.2 / 17.7 / **20.0** | W50 boss 37, W60 boss 17, W40 boss 13 · only 4.5 % die before W30 |
| normal ai (2 bots) | 49.4 | 58 | 40 % | 1.1 / 4.2 / 15.7 / 12.8 | W50 boss 20, W60 boss 12, W20 boss 11 |
| easy solo | 39.7 | 40 | **94 %** (skill 0: 88 %) | 1.3 / 2.3 / 14.0 / 14.7 | — |
| hard solo | 40.7 | 40 | 0 % — **74 % die in W30–70** | 1.5 / 6.2 / 17.1 / 18.9 | W50 boss 47, W40 boss 20, W20 boss 11 |
| hell solo | 29.4 | 26 | endless | 1.5 / 6.2 / 16.7 / 18.3 | W20 boss 30, W40 boss 23, W50 boss 16 |
Normal win time ≈ **19.7 min at 1x**. Skill matters monotonically: skill 0 → 16 %, 0.4 → 20 %, 0.75 → 31 %, 1.0 → 36 %.
Ablations (200 runs): no positioning −7 pp, no luck upgrades −11 pp, no hunts −16 pp, no 보스 집중 −13 pp; the bot's
boss-prep valuation no longer matters (+4 pp, noise) because 보스 집중 does that job for everyone. Avg max-field
monster count by wave decile (normal): 16 | 11 | 19 | 17 | 23 | 18 | 20 | 28 | 25 | 43. Co-op per-player first myth
≈ W14.9 (6.5 gifts/run). MVP damage share (normal): dragon 37 %, casinoking 11 %, zeus 10 %, voidmage 7 %,
assassin 6 %, plague 6 %, paladin 4 %.

### Unit roles — `node unbbal/tests/core-calib.js` (unchanged; 1 copy, no upgrades; dps vs 60-crowd / lone / 120-armour)
common archer 13/7/3 · bomber 24/3/2 · frost 7/4 · hammer 13/6 · luckycat 8/4 — rare crossbow 38/23 · pyro 101/14 ·
witch 119/8 · knight 34/16 · gambler 36/19 — epic sniper 121/121/55 · cannon 275/34 · blizzard 530/21 · thunder 206/43 ·
toad 106/49/40 — legend windarcher 765/200 · meteor 1677/172 · icequeen 587/78 · stormlord 736/128 · fortune 120/78 —
myth dragon 9658/733 · chrono 800/700 · zeus 2942/378 · assassin 2064/1609/1609 · casinoking 3180/1210 · plague 2073/202 ·
paladin 1233/273 · voidmage 13088/863.

## Performance (`node unbbal/tests/core-perf.js`)
2 fields × 220 monsters, both boards 18×3 myths/legends, fx events on: **avg 0.046–0.055 ms / step**, p99 0.22–0.26 ms,
worst 1.4–2.1 ms (GC). Headless full games: 0.007–0.015 ms/tick. No per-tick array allocation in hot loops; 보스 집중 adds one
linear boss lookup per field per tick only while active.

## How to test
```
node unbbal/tests/core-test.js                 # 34 tests: data (recipes need a 전설, USED_IN), geometry, rng, waves/boss/
                                               # lose/win, every command incl. full-board summon + pending roll, 천장,
                                               # box free summon, 보스 집중, statuses, gimmicks, specials, event schema,
                                               # determinism, 45k-cmd fuzz, snapshot round-trip + size, view parity of
                                               # every query helper, compactEvents, bot sanity  (≈4 s; CORE_TEST=name)
node unbbal/tests/core-perf.js                 # step timing, exits 1 if avg ≥ 0.6 ms
node unbbal/tests/core-calib.js                # unit role table
node unbbal/tools/headless.js --runs 20 --diff normal --mode solo|ai --seed 123 [--check] [--verbose] [--skill 0.75]
     [--jobs 4] [--fx] [--json] [--set BAL.HP_BASE=60] [--botopt '{"noMove":true}']
```
`--check` asserts invariants every tick (finite numbers, coins/stones ≥ 0 ints, stacks 0–3, u/n consistency, valid
pending roll, pity ≤ 천장, unique monster ids, hp ∈ (0, mhp], positions inside the field, no dead monsters left, limit
respected, hunt bookkeeping). Verified: 8 runs × every diff × solo/ai/p2p with `--check --fx`, 0 violations.

## Integration notes for other modules (core is backward compatible; these make the new rules visible)
- UI summon button: use `UB.Sim.canSummon(G, ME)` / `summonRoom()` instead of `emptyCount(P) > 0` — today a full
  board with partial stacks shows "자리 없음" and the pointer handler never sends the command (keyboard still works).
  `summonRoom().pending` can label the button (e.g. "석궁 사수 대기").
- Gamble gauge: `pity / ceil` and `left` ("확정까지 N회", `sure` → "다음 확정!"); `room:false` → disable that tier.
- Hunt panel/toast: show `huntInfo()[i].coins` (live) / `ev.g` & `ev.n` of the `hunt` win event (static
  `HUNTS[i].coins` is only the base).
- `bossFocus` event → banner "보스 집중!"; NET: `UB.Sim.compactEvents(batch)` before sending.

## Known limitations
- Balance is tuned against the bot; humans who neglect merges/positioning/hunts will find normal harder.
- The first myth averages W20.0 (median 21): lucky early legends (merge of three identical 영웅) still give ~25 % of
  runs a myth by W15 — that's the 운빨 the genre sells; the low-luck tail no longer dies at W27.
- Co-op myths come earlier (gifts): team-first myth W12.8, per player ≈ W14.9.
- Cosmetic `hit` events reach ~27–40/tick in late co-op; `compactEvents` folds them (≈ 5–6/tick).
- `applySnapshot` trusts the host's ids/order (malformed snapshots are ignored safely but not repaired).
