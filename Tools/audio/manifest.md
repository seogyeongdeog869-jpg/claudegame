# RIFTLINE audio manifest

Every sound and music track is synthesized procedurally by `Tools/audio/gen_audio.py`
(numpy/scipy only: no samples, no copyrighted material). Deterministic -- each sound is seeded
from its own name. Regenerate everything (about 1 minute) with:

```
python Tools/audio/gen_audio.py            # add --only "wpn_*" to rebuild a subset, --list to list
```

## Format

* **SFX** `RIFTLINE/Assets/_Project/Audio/Resources/Audio/SFX/<name>.wav`: 44.1 kHz 16-bit PCM (TPDF
  dither). **Mono** for 3D sources; `ui_*` / `amb_*` are **stereo**. One-shots: DC-free, start and end on
  digital silence (2 ms fade-in, 5 ms fade-out; weapon shots use a sub-ms fade so the crack stays
  instant), peak **-1 dBFS**. Loops: peak **-3 dBFS**, seamless (seam = wrap jump / 99th-pct sample
  step, verified < 1).
* **Music** `.../Audio/Music/<name>.ogg`: Vorbis q0.5, stereo 44.1 kHz, mastered to about -1.5 dBFS.
  Loops are sample-exact (tails folded onto the start); set `AudioSource.loop = true`.
* Load with `Resources.Load<AudioClip>("Audio/SFX/<name>")` or `"Audio/Music/<name>"`.

## Loudness

`LK100` = max 100 ms K-weighted loudness (LUFS-style units; stereo sums both channels). It tracks how
loud a short one-shot feels better than peak does. Hierarchy: main guns -8 to -10 (loudest), UI
stingers -10 to -12.5 (kill confirms escalate 1 -> 5), small UI blips -13 to -20, everything else
never above -8.5, footsteps about -20.5 to -22 (quiet but crisp). Files whose loudness at -1 dBFS peak
would break that hierarchy (mostly UI and sustained tones) are turned down to their family cap instead,
so their peak is below -1 dBFS
(33 files: `ui_hitmarker`, `ui_headshot_ding`, `ui_kill_1`, `ui_kill_2`, `ui_kill_3`, `ui_kill_4`, `ui_kill_5`, `ui_ace`, `foot_concrete_2`, `foot_metal_1`, `foot_metal_3`, `foot_metal_4`, `abl_flash_warn`, `abl_reveal_ping`, `abl_equip`, `ui_ult_ready`, `spike_beep`, `ui_hover`, `ui_click`, `ui_back`, `ui_buy`, `ui_deny`, `ui_tick`, `ui_ping`, `ui_lockin`, `ui_round_start`, `ui_round_win`, `ui_round_lose`, `ui_match_win`, `ui_buy_phase_end`, `ui_spike_alert`, `ui_switch_sides`, `ui_clutch`).
Suggested mixer groups: Weapons 0 dB, Impacts -3, Abilities -2, UI -4, Footsteps 0, Ambience -12, Music -8.

**Total: 120 files, 4.3 min of audio, 17.4 MB.**

## Weapons

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `wpn_dart_fire` | 0.50 | no | 1 | -1.0 | -10.9 | Light pistol: snappy bright crack, small slide clack, short slap tail |
| `wpn_warden_fire` | 0.90 | no | 1 | -1.0 | -9.3 | Heavy revolver: big boom, deep thump, cylinder clank, rolling slap-back |
| `wpn_hornet_fire` | 0.35 | no | 1 | -1.0 | -14.1 | Suppressed SMG: soft 'thup' + airy puff, crisp bolt clack, tiny tail (fast-fire safe) |
| `wpn_breaker_fire` | 0.90 | no | 1 | -1.0 | -8.6 | Shotgun: wide low-mid blast with scattered attack, heavy boom, long slap tail |
| `wpn_talon_fire` | 0.70 | no | 1 | -1.0 | -10.0 | Hero rifle: sharp crack over a deep punchy thump, bolt clack, slap-back tail |
| `wpn_wraith_fire` | 0.45 | no | 1 | -1.0 | -14.1 | Suppressed rifle: snappy descending 'thwip' + crisp 'clack', short tail |
| `wpn_longshot_fire` | 1.60 | no | 1 | -1.0 | -9.0 | Sniper: massive supersonic crack + sub boom, rolling-thunder echo tail |
| `wpn_fire_distant` | 1.20 | no | 1 | -1.0 | -12.0 | Generic far-away gunshot: dull low-passed pop with long reflective rumble |
| `wpn_dryfire` | 0.14 | no | 1 | -1.0 | -22.0 | Empty trigger: small plastic click then crisp striker 'tick' |
| `wpn_mag_out` | 0.38 | no | 1 | -1.0 | -12.0 | Magazine release click, slide-out scrape and free clack |
| `wpn_mag_in` | 0.32 | no | 1 | -1.0 | -17.8 | Magazine scrape-in, solid seating 'chunk' and latch click |
| `wpn_bolt_pull` | 0.30 | no | 1 | -1.0 | -17.4 | Rifle charging handle pulled back: grab click, metal slide, rear clack |
| `wpn_bolt_release` | 0.23 | no | 1 | -1.0 | -20.2 | Bolt released: quick slide then heavy forward slam |
| `wpn_slide_rack` | 0.33 | no | 1 | -1.0 | -20.4 | Pistol slide racked: back clack and snappy forward slam |
| `wpn_sniper_bolt` | 0.60 | no | 1 | -1.0 | -15.5 | Bolt-action cycle: lift, pull back, push forward, lock down |
| `wpn_equip_rifle` | 0.59 | no | 1 | -1.0 | -18.9 | Rifle draw: gear rustle, handling rattle, charging-handle cycle |
| `wpn_equip_pistol` | 0.40 | no | 1 | -1.0 | -20.7 | Pistol draw: holster swish, grip slap, light slide click |
| `wpn_equip_knife` | 0.75 | no | 1 | -1.0 | -12.4 | Knife draw: bright metallic 'shing' with ringing blade |
| `wpn_scope_in` | 0.26 | no | 1 | -1.0 | -12.4 | Scope in: quick optic 'fwip' with a soft servo whirr and click |
| `wpn_scope_out` | 0.22 | no | 1 | -1.0 | -13.0 | Scope out: click and short descending 'fwoop' |
| `wpn_shell_1` | 0.42 | no | 1 | -1.0 | -14.1 | Brass casing bouncing and tinkling on concrete (var 1/3) |
| `wpn_shell_2` | 0.45 | no | 1 | -1.0 | -15.9 | Brass casing bouncing and tinkling on concrete (var 2/3) |
| `wpn_shell_3` | 0.40 | no | 1 | -1.0 | -14.7 | Brass casing bouncing and tinkling on concrete (var 3/3) |
| `wpn_knife_swing_1` | 0.30 | no | 1 | -1.0 | -15.5 | Fast knife slash whoosh with a faint blade whistle (var 1/2) |
| `wpn_knife_swing_2` | 0.30 | no | 1 | -1.0 | -12.0 | Fast knife slash whoosh with a faint blade whistle (var 2/2) |
| `wpn_knife_hit` | 0.25 | no | 1 | -1.0 | -17.1 | Knife strike on an armored body: meaty thump, fabric hit, short slice |
| `wpn_pickup` | 0.35 | no | 1 | -1.0 | -16.5 | Weapon pickup: grab, sling rustle, metallic handling rattle |
| `wpn_drop` | 0.62 | no | 1 | -1.0 | -16.5 | Weapon dropped on the floor: heavy clatter with two bounces and a settle |

## Impacts

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `imp_concrete_1` | 0.39 | no | 1 | -1.0 | -19.9 | Bullet into concrete: sharp crack, chip burst, gritty crumble (var 1/3) |
| `imp_concrete_2` | 0.43 | no | 1 | -1.0 | -19.8 | Bullet into concrete: sharp crack, chip burst, gritty crumble (var 2/3) |
| `imp_concrete_3` | 0.42 | no | 1 | -1.0 | -21.6 | Bullet into concrete: sharp crack, chip burst, gritty crumble (var 3/3) |
| `imp_metal_1` | 0.46 | no | 1 | -1.0 | -14.7 | Bullet hitting metal: hard spark crack and ringing clang (var 1/3) |
| `imp_metal_2` | 0.53 | no | 1 | -1.0 | -14.1 | Bullet hitting metal: hard spark crack and ringing clang (var 2/3) |
| `imp_metal_3` | 0.53 | no | 1 | -1.0 | -16.6 | Bullet hitting metal: hard spark crack and ringing clang (var 3/3) |
| `imp_wood_1` | 0.36 | no | 1 | -1.0 | -20.1 | Bullet into wood: hollow knock with splintering crackle (var 1/2) |
| `imp_wood_2` | 0.36 | no | 1 | -1.0 | -19.7 | Bullet into wood: hollow knock with splintering crackle (var 2/2) |
| `imp_glass_1` | 0.61 | no | 1 | -1.0 | -13.9 | Bullet through glass: bright crack and a shower of tinkling shards |
| `imp_dirt_1` | 0.45 | no | 1 | -1.0 | -16.1 | Bullet into dirt: dull thud and a soft debris spray |
| `imp_body_1` | 0.23 | no | 1 | -1.0 | -17.1 | Bullet into armored body: dull punchy thud with a faint metal ring (var 1/3) |
| `imp_body_2` | 0.24 | no | 1 | -1.0 | -16.3 | Bullet into armored body: dull punchy thud with a faint metal ring (var 2/3) |
| `imp_body_3` | 0.24 | no | 1 | -1.0 | -14.4 | Bullet into armored body: dull punchy thud with a faint metal ring (var 3/3) |
| `imp_head` | 0.41 | no | 1 | -1.0 | -16.9 | Headshot: sharp bright metallic 'tink' over a crunchy punch (iconic confirm) |
| `bullet_whiz_1` | 0.38 | no | 1 | -1.0 | -15.9 | Supersonic bullet passing the ear: sharp crack and quick Doppler whizz (var 1/2) |
| `bullet_whiz_2` | 0.38 | no | 1 | -1.0 | -13.5 | Supersonic bullet passing the ear: sharp crack and quick Doppler whizz (var 2/2) |

## Combat feedback (2D, stereo)

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `ui_hitmarker` | 0.09 | no | 2 | -1.1 | -13.0 | Hit confirm: soft, short tonal tick |
| `ui_headshot_ding` | 0.45 | no | 2 | -3.6 | -11.0 | Headshot confirm: bright crystalline ding |
| `ui_kill_1` | 0.50 | no | 2 | -4.6 | -12.5 | Kill confirm #1: single bright synth chime |
| `ui_kill_2` | 0.60 | no | 2 | -3.7 | -12.0 | Kill confirm #2: higher chime with a fifth and sub weight |
| `ui_kill_3` | 0.75 | no | 2 | -3.8 | -11.5 | Kill confirm #3: minor-chord hit with octave sheen and swoosh |
| `ui_kill_4` | 0.90 | no | 2 | -3.4 | -11.0 | Kill confirm #4: bright chord, sparkle arpeggio, delay throw |
| `ui_kill_5` | 1.30 | no | 2 | -3.3 | -10.5 | Kill confirm #5 (ace-level): triumphant major stab, full sparkle, big space |
| `ui_ace` | 2.20 | no | 2 | -3.9 | -10.0 | ACE stinger: impact, rising arpeggio, bVII -> I heroic brass resolution |

## Movement & player

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `foot_concrete_1` | 0.22 | no | 1 | -1.0 | -20.5 | Tactical boot on concrete: soft heel thud + crisp gritty toe scuff (var 1/4) |
| `foot_concrete_2` | 0.22 | no | 1 | -2.9 | -20.5 | Tactical boot on concrete: soft heel thud + crisp gritty toe scuff (var 2/4) |
| `foot_concrete_3` | 0.22 | no | 1 | -1.0 | -21.9 | Tactical boot on concrete: soft heel thud + crisp gritty toe scuff (var 3/4) |
| `foot_concrete_4` | 0.22 | no | 1 | -1.0 | -20.9 | Tactical boot on concrete: soft heel thud + crisp gritty toe scuff (var 4/4) |
| `foot_metal_1` | 0.26 | no | 1 | -1.6 | -20.5 | Boot on metal plate/grate: heel clank with short hollow ring + toe tick (var 1/4) |
| `foot_metal_2` | 0.26 | no | 1 | -1.0 | -21.5 | Boot on metal plate/grate: heel clank with short hollow ring + toe tick (var 2/4) |
| `foot_metal_3` | 0.26 | no | 1 | -1.6 | -20.5 | Boot on metal plate/grate: heel clank with short hollow ring + toe tick (var 3/4) |
| `foot_metal_4` | 0.26 | no | 1 | -1.9 | -20.5 | Boot on metal plate/grate: heel clank with short hollow ring + toe tick (var 4/4) |
| `foot_land` | 0.33 | no | 1 | -1.0 | -16.9 | Landing from a jump: heavy double-foot impact with gear rattle |
| `jump` | 0.38 | no | 1 | -1.0 | -15.2 | Jump take-off: push-off scuff, gear rustle and small equipment jingle |
| `pl_hurt_1` | 0.39 | no | 1 | -1.0 | -16.4 | Player hit: armor impact thud with an electric crackle (no voice) (var 1/2) |
| `pl_hurt_2` | 0.41 | no | 1 | -1.0 | -15.1 | Player hit: armor impact thud with an electric crackle (no voice) (var 2/2) |
| `pl_death` | 1.25 | no | 1 | -1.0 | -13.8 | Player death: impact then a glitching electronic power-down |
| `pl_heal` | 1.25 | no | 1 | -1.0 | -10.4 | Healing received: soft rising shimmer (major chord glide + sparkles) |

## Abilities

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `abl_throw` | 0.36 | no | 1 | -1.0 | -12.3 | Ability throw: arm whoosh with a small release click |
| `abl_bounce` | 0.28 | no | 1 | -1.0 | -17.4 | Thrown orb bouncing: glassy metallic clink with a small knock |
| `abl_smoke_deploy` | 1.50 | no | 1 | -1.0 | -13.4 | Smoke deploy: canister pop, airy whoomph, long pressurized hiss |
| `abl_flash_warn` | 0.30 | no | 1 | -6.0 | -8.5 | Flash about to pop: short rising electric whine |
| `abl_flash_pop` | 1.20 | no | 1 | -1.0 | -13.3 | Flash detonation: sharp bright burst with a crystalline ringing tail |
| `abl_fire_ignite` | 1.00 | no | 1 | -1.0 | -11.6 | Fire ignition: rushing 'fwoomp' that blooms into crackling flame |
| `abl_fire_loop` | 3.00 | yes | 1 | -3.0 | -14.1 | Burning fire zone: roaring flame bed with crackles and pops |
| `abl_dash` | 0.50 | no | 1 | -1.0 | -12.3 | Dash: fast wind whoosh with a thin electric zip |
| `abl_updraft` | 0.80 | no | 1 | -1.0 | -10.8 | Updraft: low whoomph and a rising burst of wind |
| `abl_wall_build` | 1.25 | no | 1 | -1.0 | -13.2 | Barrier forming: rising crystalline chimes over a building rumble, ends in a lock |
| `abl_wall_break` | 0.78 | no | 1 | -1.0 | -15.1 | Barrier shattering: heavy crash and a cascade of crystal shards |
| `abl_heal` | 1.50 | no | 1 | -1.0 | -9.8 | Heal cast: warm major-chord swell with soft shimmering sparkles |
| `abl_slow_deploy` | 1.00 | no | 1 | -1.0 | -14.1 | Slow orb burst: low sub pulses under a fizzing, crackling field |
| `abl_reveal_ping` | 1.20 | no | 1 | -1.3 | -8.5 | Recon pulse: sonar ping with receding echoes |
| `abl_nearsight` | 1.20 | no | 1 | -1.0 | -13.7 | Nearsight wave: dark, low whoosh with a dissonant shadowy drone |
| `abl_knife_throw` | 0.32 | no | 1 | -1.0 | -11.4 | Energy knife throw: sharp whoosh with a zinging blade |
| `abl_knife_ready` | 1.00 | no | 1 | -1.0 | -12.8 | Energy blades materialize: ascending metallic shings over an electric hum |
| `abl_orbital_charge` | 2.50 | no | 1 | -1.0 | -13.5 | Orbital strike charging: rising, accelerating energy build (2.5 s) |
| `abl_orbital_beam` | 2.00 | yes | 1 | -3.0 | -13.7 | Orbital laser beam: steady searing buzz with sub rumble and crackle |
| `abl_revive` | 2.00 | no | 1 | -1.0 | -11.7 | Revive: rising major chord and ascending sparkles blooming to a bright finish |
| `abl_rekindle` | 1.50 | no | 1 | -1.0 | -13.6 | Rekindle: sucking fire swell, ignition burst and a rising fiery tone |
| `abl_ult_cast` | 1.50 | no | 1 | -1.0 | -10.9 | Ultimate cast: heavy impact, outward energy whoosh and a shimmering minor chord |
| `abl_equip` | 0.20 | no | 1 | -1.7 | -8.5 | Ability equip: short two-tone tech beep |
| `ui_ult_ready` | 1.40 | no | 2 | -5.0 | -11.0 | Ultimate ready: shimmering three-note bell arpeggio (stereo) |

## Spike

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `spike_plant_loop` | 1.00 | yes | 1 | -3.0 | -12.5 | Planting: keypad code beeps over a whirring arming mechanism |
| `spike_planted` | 2.00 | no | 1 | -1.0 | -14.0 | Spike planted: heavy latch clunk, lock click and a rising power-up hum |
| `spike_beep` | 0.12 | no | 1 | -6.6 | -8.5 | Spike countdown beep: single short clean tone |
| `spike_defuse_loop` | 1.00 | yes | 1 | -3.0 | -13.2 | Defusing: spinning electronic whirr with soft ticking |
| `spike_defused` | 1.50 | no | 1 | -1.0 | -10.1 | Spike defused: descending power-down with a release click and hiss |
| `spike_explode` | 3.87 | no | 1 | -1.0 | -10.4 | Spike detonation: massive crack, sub boom, energy shockwave, debris, long rolling tail |
| `spike_pickup` | 0.45 | no | 1 | -1.0 | -14.4 | Spike picked up: mechanical grab and a short rising tech chirp |
| `spike_drop` | 0.50 | no | 1 | -1.0 | -14.1 | Spike dropped: heavy thud, small bounce and a descending tech blip |

## UI & stingers (stereo)

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `ui_hover` | 0.06 | no | 2 | -10.1 | -20.0 | Menu hover: very soft high tick |
| `ui_click` | 0.11 | no | 2 | -3.1 | -16.0 | Menu click: crisp confirm tick with a small body |
| `ui_back` | 0.22 | no | 2 | -6.9 | -13.0 | Menu back: two quick descending blips |
| `ui_buy` | 0.40 | no | 2 | -6.0 | -13.0 | Buy confirm: bright ascending two-note chime with a sparkle |
| `ui_deny` | 0.25 | no | 2 | -8.0 | -13.0 | Denied: two short low buzzes |
| `ui_tick` | 0.08 | no | 2 | -1.8 | -16.0 | Countdown tick: dry woodblock-like tock |
| `ui_ping` | 0.45 | no | 2 | -7.8 | -13.0 | Map ping: short sonar blip with a stereo echo |
| `ui_lockin` | 1.60 | no | 2 | -2.5 | -11.0 | Agent lock-in: cinematic impact, metallic clang, dark shimmering chord tail |
| `ui_round_start` | 1.50 | no | 2 | -4.9 | -11.0 | Round start: quick reverse swell into a punchy power-chord hit with echoes |
| `ui_round_win` | 2.50 | no | 2 | -2.4 | -11.0 | Round won: bVI-bVII-I brass stabs resolving to a bright D-major chord |
| `ui_round_lose` | 2.49 | no | 2 | -2.6 | -11.0 | Round lost: dark minor pad with a slow descending key motif |
| `ui_match_win` | 3.97 | no | 2 | -1.6 | -11.0 | Match victory: big fanfare, rising arpeggio, IV-V then bVI-bVII-I resolution |
| `ui_match_lose` | 3.98 | no | 2 | -1.0 | -11.1 | Match defeat: slow somber minor progression with falling keys and a low drone |
| `ui_buy_phase_end` | 0.90 | no | 2 | -3.6 | -11.0 | Buy phase over: short tense low hit with a dissonant stab |
| `ui_spike_alert` | 2.00 | no | 2 | -5.2 | -11.0 | Spike planted alert: two-tone synth siren with low pulses |
| `ui_switch_sides` | 2.00 | no | 2 | -2.8 | -11.0 | Switch sides: panning whoosh and rising sus chord into an impact |
| `ui_clutch` | 2.00 | no | 2 | -2.8 | -11.0 | Clutch (last alive): heartbeat thumps under a tense, rising dissonant cluster |

## Ambience

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `amb_city_loop` | 20.00 | yes | 2 | -3.0 | -12.6 | Rooftop city ambience: distant hum, wind gusts, faint traffic passes, occasional birds |

## Music (OGG Vorbis)

| Name | Duration (s) | Loop | Ch | Peak (dBFS) | LK100 | Description |
|---|---:|:---:|:---:|---:|---:|---|
| `mus_menu` | 96.00 | yes | 2 | -1.7 | -9.3 | Main menu theme: dark synthwave, 100 BPM D minor, arps/pads/drums + the RIFTLINE motif (96 s) |
| `mus_buy` | 32.00 | yes | 2 | -1.4 | -8.9 | Buy-phase tension loop: pulsing E-phrygian bass, ticking hats, taiko toms, low drones (32 s, 120 BPM) |
| `mus_victory` | 8.00 | no | 2 | -1.3 | -9.2 | Victory stinger (8 s): driving drums, major-key motif, IV-V and bVI-bVII-I brass finale |
| `mus_defeat` | 8.00 | no | 2 | -1.5 | -12.7 | Defeat stinger (8 s): slow somber D-minor pads, falling electric-piano motif, fading drone |
