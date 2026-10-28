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
documented at the top of `UNIT_DEFS` (splash, slow, stun, burn, poison, shred, crit, coinHit/Kill, multi, chain,
every-Nth, auras, time stop, black hole, dice, execute). Monster defs: `{id,name,hpMul,speed,armor,size,boss,hunt,
slowImmune,desc,look,…gimmick fields}`. Hunts: `{tier,id,name,cd,stones,coins,color,desc}`. Difficulty:
`{id,name,final(0=endless),endless,hpMul,hpRamp,startCoins,startStones,color,desc}`.
Wave templates (`WAVES`): 슬라임 행진, 고블린 습격, 혼합 부대, 돌진!, 철갑 부대, 포자 폭발, 유령 행렬, 떼거리, 악마 소굴, 거인의 진격.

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
summonOdds(g,p) → [5]   gambleOdds(g,p) → {epic|legend|myth: {cost,chance,base,pity,r,name}}
upgradeInfo(g,p,track) → {k,name,lvl,max,cost,currency,effect,next}     // luck: effect '영웅↑ 2.5%' (epic-or-better odds)
sellValue(id) · monsterCount(g,p) · canSummon(g,p) · huntInfo(g,p) → [{tier,id,name,cd,maxCd,stones,coins,hp,ready}]
emptyCount(P) · findPlace(P,u) · owned(P,u) · luckLevel(P) · neighbours(slot)
waveHP(g,w) · bossFor(n,diff) · killCoin(w) · waveBonus(n)
snapshot(g) → compact object · createView() → view · applySnapshot(view, snap) → bool
pathPos(dist) → {x,y,dir} · slotCenter(i) → {x,y} · unitPos(i,n,k) → {x,y}
debug.give(g,p,id) · debug.coins/stones(g,p,n) · debug.wave(g,n) · debug.spawn(g,p,type,n) · debug.win/lose(g)
```
All query helpers read only fields that the view also has, so the guest UI can call them on a view.

### `UB.Bot`
`think(game, p, mem) → [cmd…]` (call every 15 ticks ≈ 2×/s sim time; keep one `mem` object per player).
`mem.skill` 0..1 (default **0.75 = balance reference**). Own RNG in `mem.rng` (never touches `game.rng`).
Plays: lucky box, myth craft (priority list), merges (keeps rare+ ingredients of a recipe one step from done),
co-op gifting of a partner's single missing ingredient, emotes (ㅋㅋㅋ on myth, 살려줘! at 80, 나이스! on boss kill,
운빨ㅠㅠ on a fail streak), stack pouring + coverage-aware positioning (`move`), summon-vs-upgrade by value per
coin, luck upgrades then 영웅 도박 (occasional 신화 shot), hunts when its coverage-weighted single-target dps can
kill in time, boss preparation (re-values single-target ~8–18 s before boss waves and during the fight, goes all-in
on gambles when losing), selling the weakest loose unit when the board is full. `mem.opts` = ablation switches used
only by `--botopt` (`noMove, noReserve, noSell, gamble:'epic'|'legend'|'myth'|'greedy', luck:n, hunt:'never'|
'reckless', wST, react, mergeF`). Also exports `POWER`, `ST`, `COV`, `boardPower`, `recalc` (tools).

## State additions (all JSON-able; renderer/UI may read them)
- `game.wave`: `tpl` (template id or `'boss'`), `name` (template / boss Korean name for banners), `bossType`,
  `bossDown`, `every`, `hpMul`, `warned`. `game.cs` (chain stamp), `game.quiet`.
- player: `emoteCd`, `tstop` (seconds of TIME STOP remaining on that field — for the clock overlay), `warn` bits.
- slot: `sk[3]` (per-copy active-skill timers). Monster: `w` (spawn wave), `dir` ('r','d','l','u' facing),
  internal status fields (`slowP/slowT/stunT/frzT/shrV/shrT/burn*/pois*/dotT/hasteT/shT/enr/split/skT…`).

## Events — exactly §5.6, notes
- `create()` already pushes `{t:'ready', n:3}`; then `n:2,1,0` on ticks 30/60/90, wave 1 starts on tick 90 (its first
  monster spawns on the next tick). `wave` is pushed **before** that wave's spawn events.
- `summon.dbl`: only the *extra* unit of a 럭키 더블 has `dbl:true` (the first one has `false`).
- `gift` has an extra field `ds` = destination slot on the partner board (`s` = sender's slot).
- `aoe.fx` used: explode, frostnova, freeze, meteor, poison, smite (paladin 5th hit), blackhole, dice6, dragonfire
  (`holy` is the paladin projectile fx in `atk`). Meteor's 3rd attack has `atk.fx:'meteor'`.
- Boss / hunt coin rewards are in `kill.g`; their stones come as a `stone` event. `coin` = non-kill gains (복냥이,
  행운의 여신, 6-dice, box). Dice god: `bossSkill k:'dice' v:1..6` first, then the effect (`regen`/`shield`/`summon`).
- Multishot emits one `atk` per arrow; chain units emit `atk` + `chain` (pts start at the shooter).
- Hunt escape: `hunt st:'fail'` and the monster silently leaves `mons` (no `kill`).

## Deviations from DESIGN (deliberate)
1. **move** onto a slot holding the *same* unit pours copies into it (fills to 3) instead of swapping — a swap
   would be a no-op; this lets players rebuild a 3-stack for 합성. Otherwise it swaps (cooldowns travel along).
2. **summon** needs an empty slot (a random result can't be guaranteed to stack). Box "free summon" turns into
   coins if the board is full. Gamble: refused (no charge) only if no unit of that rarity could be placed.
3. **Difficulty ramp**: hard (×1.6) and hell (×2.2) ease their HP multiplier in over `hpRamp` waves (40 / 25) — at
   full strength from wave 1 the bot died at W10–20 in >40 % of hard runs. **Co-op** fields use `BAL.COOP_HP_MUL`
   0.85 (two fields must both survive). Hard's final wave (80) boss is the dice god (any final wave > 60);
   beyond W60 bosses cycle with ×1.25 per cycle.
4. Bosses take ½ slow and ½ stun/freeze/time-stop duration; the lich takes ×0.25 (stun-resistant). Boss skill timers
   pause while the boss is stunned. Ghosts ignore all slows incl. chrono's aura. Black hole pulls bosses ½ distance.
5. DoTs: burn = magic (armour applies), poison = true damage (the anti-golem tool along with shred and 암살자).
6. `hunt` is refused during the ready countdown; any command except `pause`/`speed` is refused while paused.
7. Chrono got a damage buff (atk 800, single target) — at the listed 300 it was a downgrade from its ingredients.
8. Snapshot view: monster `d` is the loop position (`0..2199`, not total distance), `hp`/`sh` are ceil'd ints, `dir`
   is derived; `px,py` = previous `x,y` (new monsters: `px,py = x,y`); objects kept by id. `view.events` stays `[]`.

## Snapshot format (`UB.Sim.snapshot`, protocol 1)
`{v,k(tick),sd,md,df,sp,pa,ph(0 ready|1 playing|2 won|3 lost),rd(ready ticks),r:[win,reasonIdx,wave,time]|0,
w:[n,tTicks,dur,boss,spawnLeft,final,tplIdx|-1,bossDown],nb,ni,H:[distinct mhp…],P:[{i,n,c,s,sm,sc,u:[4],pt:[3],
b:[unitIdx+1,n ×18],m:[idΔ,typeIdx,d,hp,mhpKey,fx ×N],sh:[id,sh…],h:[cd0,cd1,cd2 (ticks),activeId,tier,tTicks],
x:[id,x,y,tTicks]|0,e:[e,tTicks]|0,ts,st:[kills,dmg,summons,merges,myths,gambles,gambleWins],du:[unitIdx,dmg…]}]}`.
Measured: **10.3 KB** JSON for 2 fields × 200 monsters, full 3-stacked boards, huge stat numbers (test asserts < 12 KB).

## Balance (final numbers, all in `UB.Data.BAL` / unit & monster tables)
- Monster HP: `HP_BASE 55 × Π growth`, growth/wave interpolated over knots W1 1.24 → W12 1.20 → W22 1.12 → W40 1.09
  → W60 1.075, then ×1.075/wave (hell ×1.085). W1 55 · W10 ≈ 340 · W20 ≈ 1.8k · W30 ≈ 5.4k · W40 ≈ 13.9k ·
  W50 ≈ 32k · W60 ≈ 68k (normal, solo). 30 monsters/wave × template count (0.5–1.7) over 13 s.
- Bosses (× that wave's normal HP): 킹슬라임 3.5, 스톤 골렘 2.1 (armour 120), 뱀파이어 2.0 (1 %/s regen, 2 bats/7 s),
  리치 3.0 (3 skeletons/8 s, stun ×0.25), 마왕 3.8 (enrage ≤30 %: +80 % speed), 주사위신 1.8 (die every 5 s).
  Boss rewards 60+6·wave 🪙 and 2/3/3/4/4/5 💎. Minions ×0.5 HP. Hunts ×16 / ×34 / ×72 wave HP.
- Economy: kill 1 + ⌊w/10⌋ 🪙 (sporelings 0), wave bonus 15 + 2w, summon 20 + n, sells 8/20/1💎/2💎/4💎,
  upgrades +12 %/lvl (basic 30+20·lvl, epic 60+30·lvl, legend 100+45·lvl coins; luck 1–6 💎, max 6).
  Summon odds L0 80/17.5/2.2/0.3/0 % … L7 53/29.7/13/3.8/0.5 %.

### Results — `node unbbal/tools/headless.js --runs 200 --seed 10000 …` (reference bot, skill 0.75)
| diff / mode | mean wave | median | win % | first rare / epic / legend / myth | main deaths |
|---|---|---|---|---|---|
| normal solo | 46.1 | 50 | **24 %** | 1.7 / 6.2 / 19.3 / 15.6 | W40 lich 48, W50 29, W60 23, W20 14, W30 13, overflow 25 |
| normal ai (2 bots) | 52.4 | 60 | 37 % | 1.2 / 4.5 / 16.7 / 9.8 | W60 47, W40 20, W50 19, overflow 27 |
| easy solo | 40.0 | 40 | **100 %** (skill 0: 97 %) | 1.4 / 3.1 / 13.3 / 10.5 | — |
| hard solo | 38.4 | 40 | 0 % — **81 % die in W30–70** | 1.7 / 6.3 / 17.3 / 14.4 | W40 53, W30 37, W50 28, W20 20 |
| hell solo | 27.4 | 27 | endless | 1.7 / 6.2 / 16.1 / 13.1 | W20 40, W30 40, W40 22 |
Skill matters monotonically on normal: skill 0 → 9 % win, 0.4 → 20 %, 0.75 → 24 %, 1.0 → 27 %.
Win time on normal ≈ **20.0 min at 1x** (10 min at 2x). Average max-field monster count by wave decile (normal):
13 | 12 | 20 | 17 | 23 | 20 | 24 | 26 | 22 | 37 — pressure builds; when a myth lands under pressure the count drops
29 → 21 on average. First *legend-recipe* myth averages W23.8; the earlier "first myth" (W15.6) is 성기사/역병 박사,
whose recipes need no legend (fixed by the recipe table). Bot command failure rate 0.0 % (≈30k cmds).
MVP damage share (normal): dragon 19.7 %, plague 19 %, paladin 11.8 %, casinoking 9.5 %, zeus 8 %, voidmage 6.3 %,
assassin 5.9 %, meteor 4.3 %, chrono 3.3 %. Ablations (100 runs): no positioning −14 pp win, no luck upgrades −22 pp,
no hunts −9 pp, no boss-prep valuation −8 pp — the decisions matter.

### Unit roles — `node unbbal/tests/core-calib.js` (1 copy, no upgrades; dps vs 60-crowd / lone target / 120-armour)
common archer 13/7/3 · bomber 24/3/2 · frost 7/4 (slow) · hammer 13/6 · luckycat 8/4 (+coins) —
rare crossbow 38/23 · pyro 101/14 · witch 119/8 (20 % of crowd slowed) · knight 34/16 · gambler 36/19 —
epic sniper 121/**121**/55 · cannon 275/34 · blizzard 530/21 (29 % slowed) · thunder 206/43 · toad 106/49/**40** —
legend windarcher 765/200 · meteor 1677/172 · icequeen 587/78 (freeze) · stormlord 736/128 · fortune 120/78 (+aura) —
myth dragon 9658/733 · chrono 800/700 (+aura/time stop) · zeus 2942/378 · assassin 2064/**1609/1609** ·
casinoking 3180/1210 (+coins, +1 luck) · plague 2073/202 (−60 armour) · paladin 1233/273 (+15/15 % all) ·
voidmage 13088/863.

## Performance (`node unbbal/tests/core-perf.js`)
2 fields × 220 monsters, both boards 18×3 myths/legends, fx events on: **avg 0.033 ms / step**, p99 0.13 ms,
worst 1.3–2.4 ms (GC / black-hole scan). Headless full games: 0.004–0.011 ms/tick. No per-tick array allocation in
hot loops (scratch `Float64Array`s, in-place compaction, top-N buffer); events are the only per-attack objects.

## How to test
```
node unbbal/tests/core-test.js                 # 30 tests: data, geometry, rng, waves/boss/lose/win, every command,
                                               # statuses, gimmicks, specials, event schema, determinism, 45k-cmd fuzz,
                                               # snapshot round-trip + size, bot sanity   (≈2 s; CORE_TEST=name filter)
node unbbal/tests/core-perf.js                 # step timing, exits 1 if avg ≥ 0.6 ms
node unbbal/tests/core-calib.js                # unit role table
node unbbal/tools/headless.js --runs 20 --diff normal --mode solo|ai --seed 123 [--check] [--verbose] [--skill 0.75]
     [--jobs 4] [--fx] [--json] [--set BAL.HP_BASE=60] [--botopt '{"noMove":true}']
```
`--check` asserts invariants every tick (finite numbers, coins/stones ≥ 0 ints, stacks 0–3, u/n consistency, unique
monster ids, hp ∈ (0, mhp], positions inside the field, no dead monsters left, limit respected, hunt bookkeeping).

## Known limitations
- Balance is tuned against the bot; humans who neglect merges/positioning will find normal harder (easy stays ~97 %
  for a skill-0 bot). Bosses are binary walls by design (timer loss); leftover monsters soak fire because default
  targeting is "furthest along the path".
- Cosmetic `hit` events can reach ~40/tick in late co-op games; NET should batch/trim them for the wire if needed.
- `applySnapshot` trusts the host's ids/order (malformed snapshots are ignored safely but not repaired).
