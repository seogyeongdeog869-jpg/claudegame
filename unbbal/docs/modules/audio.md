# Module: audio (`js/audio/audio.js` → `UB.Audio`)

Fully procedural WebAudio: 105 SFX (132 tested variants) and a 5-state soundtrack. There are no audio files and no
dependencies. The file is a classic script, safe to load in Node or without a DOM (every call is then a no-op).
Owned files: `js/audio/audio.js`, `dev/audio-test.html`, `tests/audio-test.js`, `docs/modules/audio.md`.

## Integration (copy-paste)

```js
// 1) Unlock. Audio also unlocks itself on the first pointer/touch/key gesture, so this call is optional.
//    It is cheap and safe to call many times.
canvas.addEventListener('pointerdown', () => UB.Audio.unlock());

// 2) Forward every sim event after each step()/command() drain (same place as Render/UI):
for (const ev of game.events) {
  try { UB.Audio.onEvent(ev, myIdx); } catch (e) { UB.reportError(e, 'audio'); }
}

// 3) Music per screen. The game/boss/victory/defeat switches also happen automatically from events (see below).
UB.Audio.music('menu');      // title / difficulty / lobby / codex / settings
UB.Audio.music('game');      // entering the game screen
UB.Audio.music(null);        // fade to silence

// 4) Settings (the values come from UB.Save; audio never touches localStorage). All are 0..1 slider values.
UB.Audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });   // partial objects are fine
UB.Audio.setMuted(!!s.muted);

// 5) Optional, per frame: drive the danger layers. Without this call they follow spawn/kill events automatically.
UB.Audio.setIntensity(Math.max(UB.Sim.monsterCount(game, 0), game.players[1] ? UB.Sim.monsterCount(game, 1) : 0) / 100);

// 6) UI sounds
UB.Audio.play('click');   // also: open close error coin toggle countdown go select drop (any library name works)

// 7) Gamble panel: run the slot-reel animation for UB.Audio.REVEAL seconds (0.95), then reveal the result.
//    onEvent({t:'gamble'}) plays the reel ticks at once and the fanfare or sad trombone exactly REVEAL s later.

// 8) Optional: tie audio quality to the graphics setting. 'auto' (default) adapts by itself.
UB.Audio.setQuality(UB.Render.settings.quality === 'low' ? 'low' : 'auto');
```

## Public API

| call | notes |
|---|---|
| `unlock() → bool` | Lazily creates the `AudioContext`, resumes it from `suspended` or `interrupted`, and plays a 1-sample silent buffer inside the gesture (iOS/Safari trick). Idempotent. Starts any music requested before the unlock. |
| `onEvent(ev, myIdx)` | Plays SFX for every §5.6 event. `ev.p !== myIdx` goes to the partner bus (×0.35 plus a 2.4 kHz low-pass). Throttled (see below). Also updates the automatic music and intensity state, even before unlock. |
| `play(name, opts?) → bool` | Plays a UI sound or any library sound. Returns false only when the context is locked, muted, deduped or capped. |
| `music(name)` | `'menu'│'game'│'boss'│'victory'│'defeat'│null`. Crossfades; calling it again with the current state is a no-op. Unknown names are treated as `null`. Calls made before unlock are remembered. |
| `setVolumes({master,music,sfx})` | Slider values 0..1 with a perceptual curve (gain = v²) and a 40 ms smooth ramp. Non-finite values are ignored. `getVolumes()` returns the current values. |
| `setMuted(bool)` / `isMuted()` | Ramps the master to 0. New SFX are skipped while muted, and the music keeps its position. |
| `setIntensity(0..1)` | Fades music layers in or out over about 0.7 s. Calling it switches off the automatic intensity. |
| `setQuality('auto'│'high'│'low')` | `low` drops optional music layers (16th hats, intensity arp, danger layer) and caps SFX at 18 voices. `auto` switches to low if the audio clock runs slower than about 0.93× real time for 4 s. |
| `isReady()`, `currentMusic()`, `stats()`, `list()` | Diagnostics. `stats()` returns `{state, voices, nodes, sfxNodes, musicNodes, tracks, music, intensity, played, dropped, stolen, deduped, peakVoices, peakNodes, lowPower, clockRatio, …}`. |
| `REVEAL` | 0.95: the gamble reel length in seconds. |
| `autoMusic` | `true` by default. Set it to `false` to drive the music entirely by hand. |
| `_test` | `renderSfx(name, opts) → Promise<{data: Float32Array(L), right: Float32Array, sampleRate, end, nodes}>`, `renderMusic(name, seconds, {intensity, skip (bars), cycle}) → Promise<{data, right, …}>`, `list()`, `cases()` (all names × variants), `analyze(res)`, `route(ev, me)` (dry-run routing), `validateSongs()`, `breakdown()`, `tap()` (an AnalyserNode on the output), `resetThrottle()`, `synth` (primitives). |

### Automatic behaviour (from `onEvent`)
- `ready` (n≥3) → `music('game')` and the monster counters reset. `wave{boss:true}` → `'boss'`. The next normal wave →
  `'game'`, resuming at a new cycle (different key and lead instrument). `end` → `'victory'` or `'defeat'`. The
  switch only happens if the current state is not already right.
- `pause{v}` muffles the music (700 Hz low-pass) and plays a tape-stop or tape-start sound.
- Intensity follows the larger field's monster count (spawn/kill/hunt-fail), plus 0.25 during boss waves, until
  `setIntensity` is called.
- Big moments duck the music (myth 85%, 신화 summon 80%, sad trombone 55%, boss warning 50%, …). Time-stop also
  muffles the music for 1.5 s.
- A hidden tab or `pagehide` suspends the context, and `visible` resumes it. Any later gesture re-resumes it (iOS
  interruptions).

## Sound map (event → sound)
`atk` → `atk_<fx>` for all 29 fx keys. These are tiny, ±5% pitch, panned by x, and get quieter as the attack rate
rises. Unknown fx fall back to arrow/frostorb. · `chain` → `chain` / `chain_big` (zeus, stormlord) · `hit` →
`hit`/`hit_magic`/`hit_true` by the unit's damage type, `crit` when `cr` · `aoe` → `aoe_<fx>` for all 10 (size
scales with `r`; the black hole is deduped against `skill`) · `kill` → per-monster pop (squish, rock, ghost, bone,
gold, squeak) or `kill_boss` (explosion, brass chord, coin shower) · `spawn` → soft portal blip (own field only,
≤1 per 0.3 s) or `spawn_boss` · `summon` → `summon_0..4`. The arpeggio rises with rarity: 전설 gets a riser and
brass "da-da-DAAA", 신화 gets a reverse swell, sub drop, bVI→I chord and shimmer. `dbl` adds `lucky_double` ·
`merge` (whoosh-rise, pitch by rarity) · `myth` (강림: 0.7 s reverse swell → sub boom, gong, choir chord, brass
motif, bell cascade) · `sell` (cha-ching, plus crystal if stones) · `move` · `gift` (+ `gift_recv` when the gift
is for me) · `gamble` → `gamble_reel`, then after REVEAL `gamble_win_epic/legend/myth` (jackpot bells) or
`gamble_fail`. **꽝 = a sad trombone with plunger wah**: Bb3–A3–Ab3, then a long G3 with growing vibrato, a
filter wobble and a final droop; pitch-verified in the tests. · `upgrade` / `upgrade_luck` · `wave` /
`wave_boss` · `bossWarn` → "WOOP WOOP WOOP" siren · `ready` → `countdown` (3, 2, 1) / `go` · `skill` →
`skill_timestop` (tick-tock + reverse whoosh + gong + tape-stop), `skill_blackhole` (deep suck → implosion),
`skill_dice` (roll + result pip) · `bossSkill` → `boss_split/regen/summon/enrage/dice/shield` · `coin`, `stone` ·
`hunt` → `hunt_spawn` (horn call) / `hunt_win` / `hunt_fail` ("womp womp") · `box` → `box_spawn` / `box_open`
(coins, stones, summon variants) / `box_trap` (boing + "nyeh-heh-heh") / `box_expire` · `emote` → 6 distinct
chirps · `speed` (1–3 rising chirps) · `pause` / `unpause` · `warn` → heartbeat alarm (n≥90 is faster) · `end` →
`end_win` / `end_lose` impacts (the stinger music follows) · `err` → `error` (own player only).

## Throttling and mix
- Families: `atk` (≤5 voices, ≥28 ms apart), `atk2` (legend/myth/heavy, ≤4, 50 ms), `hit` (≤4, 40 ms), `crit`,
  `kill`, `aoe`, `aoeBig`, `chain`, `coin`, `spawn`, `dice`. Partner families get half the voices and twice the
  gap. Priority 2–3 sounds (summons, merges, gambles, waves, UI, …) are never dropped. They steal the oldest
  low-priority voice if needed, and an exact re-trigger within 40 ms is offset by 50 ms. `once` windows dedupe
  repeats (`countdown` from both the sim and the UI plays once).
- Global cap: 30 voices (40 hard cap for priority sounds). Each voice is one gain node (plus a wet send and an
  optional panner), disconnected about 60 ms after it ends.
- Master chain: buses → glue compressor (−10 dB, 2.5:1) → limiter (−1.5 dB, 20:1) → trim 0.75 (cancels the
  compressors' automatic makeup gain, so quiet material passes at about unity) → tanh soft clipper with a hard
  ceiling of 0.97. Reverb is a ConvolverNode with a synthesised 1.7 s stereo IR on a send bus.
- **Level calibration.** Each sound has a trim in the `GAIN` table, measured offline as the maximum 20 ms RMS after
  the master chain, against per-category targets: atk ≈0.035, hits ≈0.03, UI ≈0.07, summons 0.13→0.40, myth
  0.42. The SFX bus adds ×3.5 and the music bus sits at 0.4. Game music runs at about 0.07–0.09 RMS at full
  volume, so SFX sit clearly on top.

## Music
A lookahead step sequencer on AudioContext time: a 25 ms timer schedules 0.18 s ahead and resyncs after stalls.
There are 16th-note patterns with swing and parsed melody strings, and every section bar sums to 16
(`validateSongs()`).
- **menu** (100 BPM, F major, swing). Intro, then A/B/A/B2 over maj7 chords: FM e-piano, music-box arpeggio, a soft
  triangle or bell lead and brushed drums.
- **game** (132 BPM, G major). One cycle is intro → A → A′ → B → D (chorus) → C (bridge: pad, bell lead, riser) →
  D lifted +2 semitones → break, about 100 s. Every section's last bar has one of four drum fills, with a crash
  on the next downbeat. Each cycle changes key (0, +2, −2, +1) and rotates the lead (pulse, triangle, saw). Each
  return from a boss starts the next cycle.
- **boss** (152 BPM, D minor, harmonic V). Four-on-the-floor hard kick, 16th hats, octave-pumping saw bass,
  tritone alarm stabs, and a break with a snare build and riser.
- **victory** (a brass fanfare stinger followed by a soft music-box outro loop) and **defeat** (a descending minor
  sting with timpani, then a soft loop). These continue quietly until the next `music()` call.
- Intensity layers: 16th hats (≥0.2), counter-arp (≥0.35), and a danger layer (≥0.6: open hats, shaker, pickup
  kick, staccato root ostinato). Intensity 1 adds about +40% high-frequency drive. Crossfades: menu↔game
  1.0/1.2 s, →boss 0.6/0.4 s, boss→game 1.6/2.0 s, stingers cut in at 0.4 s.

## Deviations from DESIGN.md
- The API is extended (all additive): `play(name, opts)`, `setQuality`, `isReady`, `getVolumes`, `isMuted`,
  `currentMusic`, `stats`, `list`, `REVEAL`, `autoMusic`. `_test.renderSfx` resolves to an object whose `data`
  is the Float32Array (left channel) plus `right`, instead of a bare array.
- Music switches automatically from sim events unless `UB.Audio.autoMusic = false`.
- On the partner field, rare moments (myth, legend summons, gamble results, hunt and boss events) play at about
  50% instead of 35%. Partner emotes play at 75%, unfiltered and a tone lower (they are communication). Partner
  `spawn`, box spawn/expire, `move` and `err` are silent.
- Victory and defeat continue into a quiet outro loop rather than ending in silence.

## Limitations
- Nobody has listened to this: the sound design was checked by measurement only (levels, peaks, clicks, tails,
  DC, pitch contours, layer energy). It is worth one listening pass on a phone speaker using `dev/audio-test.html`.
- iOS mutes Web Audio when the ringer switch is off (platform behaviour, deliberately not overridden).
- Offline renders of long music take about 1/12 of real time in headless Chromium. Live cost is about 8% of one
  core in this sandbox at maximum intensity, and the `auto` quality mode guards slower devices.

## How to test
- `node unbbal/tests/audio-test.js` (port 8105; it starts or reuses `tools/serve.js`; `--keep-server` leaves it
  running). This runs 239 checks: Node load, API, 132 offline SFX renders (no NaN, peak ≤ 0.98, loudness floor,
  length, click-free onset, decayed tail, no DC, no soft-clip engagement), 2 pitch-signature checks, 15 music
  renders, routing coverage for all 29 event types and all fx keys, live unlock, crossfades, auto music, dedupe,
  mute/volume, visibility, a 300 atk/hit-per-second stress test, and a 3× full-game mix (voice and node caps,
  priority sounds never dropped, no leaks, the audio clock keeping real time). It prints the tables and exits
  non-zero on failure.
- `http://localhost:8105/dev/audio-test.html` has buttons for every sound and sim event, music states, mixer,
  intensity and mute controls, a partner-field toggle, a live scope and stats panel, the stress buttons and
  "render all + analyse".
