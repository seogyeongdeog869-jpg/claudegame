# RIFTLINE — Asset Specification (Blender → Unity)

Game: **RIFTLINE**, a Valorant-style 5v5 tactical hero shooter (single player vs bots, Unity 6 URP).
Art direction: *stylized tactical sci-fi, dark-neon accents*. Clean readable silhouettes, generous
bevels that catch light, flat-ish PBR materials with subtle texture, emissive neon accents
(cyan `#00F0FF`, magenta `#FF2E88`, amber `#FFB020`). Think Valorant/Overwatch readability, not realism.

All geometry is generated **procedurally by Python scripts** using `BlenderTools/riftlib.py`
(read it first — it contains the helpers and the export/preview functions). Scripts must be
re-runnable end-to-end (`python build_xxx.py` with the bpy venv) and deterministic (seeded RNG).

## 1. Global conventions (MANDATORY)

| Item | Rule |
|---|---|
| Units | 1 BU = 1 m. Real-world scale. |
| Axes | Model forward = **Blender −Y**, up = **+Z**, right = **−X** (→ Unity +Z fwd, +Y up, +X right). Unity (x,y,z) ↔ Blender (−x, −z, y); `riftlib.U(x,y,z)` converts Unity → Blender. |
| Export | only via `riftlib.export_fbx(name, [root], subdir)` (FBX, apply transform, FBX_SCALE_ALL). |
| Hierarchy | One root Empty per asset, named exactly like the file (e.g. `W_Talon`). Everything else is a descendant. |
| Markers | Empties, zero rotation unless the spec says otherwise. Exact names below are read by C#. |
| Materials | Only through `riftlib.mat()`. Names `M_<Group>_<Part>` (unique per group). At the end call `riftlib.save_material_defs("<group>")`. |
| Shading | Use `bevel=` on hard-surface parts (0.002–0.01 m on weapons, 0.01–0.03 m on characters, 0.02–0.06 m on level geometry). `smooth()` handles sharp edges. |
| Budget | Weapon ≤ 15k tris, FP arm ≤ 8k tris, character ≤ 25k tris, whole map ≤ 1.5M tris. No n-gons with holes; booleans only with EXACT solver (lib does this). |
| Previews | Render previews to `BlenderTools/previews/` with `riftlib.render_preview()` and LOOK at them (Read the PNG). Iterate until they look good. |
| Determinism | `random.seed(…)` for any randomness. |

Output folders (created by `riftlib.ensure_dirs()`):
* Models → `RIFTLINE/Assets/_Project/Art/Resources/Models/<subdir>/*.fbx`
* Textures → `RIFTLINE/Assets/_Project/Art/Resources/Textures/*.png`
* UI images → `RIFTLINE/Assets/_Project/Art/Resources/UI/*.png`
* Data JSON → `RIFTLINE/Assets/_Project/Data/Resources/Data/*.json`

Material JSON (`materials_<group>.json`) is produced automatically by `save_material_defs`.
Texture references in `mat(albedo=..., normal=...)` are PNG base names in the Textures folder.
Normal maps: OpenGL convention (+Y up, what Unity expects), file suffix `_N`. Albedo suffix `_A`.

## 2. Weapons (group `weapons`, subdir `Weapons`)

Files: `W_Knife, W_Dart, W_Warden, W_Hornet, W_Breaker, W_Talon, W_Wraith, W_Longshot` + `P_Spike` (subdir `Props`).

**Origin = right-hand grip point**: the top-center of the pistol grip, where the web between thumb and
index finger sits (just under the receiver/slide, behind the trigger).
The pistol grip extends from the origin **down and back**, axis direction (Blender) `(0, +0.259, −0.966)`
(15° from vertical), cross-section ≈ 0.030 (X) × 0.050 (Y), length 0.10–0.12. Trigger ≈ `(0, −0.035, −0.02)`.
Every firearm must respect this so the shared first-person hand fits all guns.

Markers (children of the root):
| Name | Meaning |
|---|---|
| `Muzzle` | barrel tip (flash/tracer origin) |
| `Eject` | ejection port on the right side (−X) |
| `LeftHand` | support-hand grip point = center of the handguard cylinder the left hand wraps (see FP_Arm_L). Pistols: slightly left/below the grip so the left hand cups the right. Omit on knife. |
| `SightCam` | where the eye sits when aiming down sights: on the sight line, ~0.12–0.18 m behind the rear sight |

Separate moving meshes (children, pivots placed sensibly): `Mag` (magazine; origin at its seating top-center),
`Slide` (pistol slide / charging handle; translates along +Y when firing), `Bolt` (Longshot bolt handle,
origin on the bolt axis). Optional but recommended: `Accent` emissive parts as separate objects.

| File | Role (Valorant analogue) | Length / notes |
|---|---|---|
| `W_Knife` | melee | origin at top of the fist; handle along the grip axis (down/back, 0.10 m); blade goes **up** from the guard along the same axis (0.20 m), glowing edge strip. C# rotates the knife pose. |
| `W_Dart` | default pistol (Classic) | compact polymer pistol, muzzle y≈−0.16, slide top z≈+0.045, `Slide`, `Mag` in grip |
| `W_Warden` | heavy revolver (Sheriff) | muzzle y≈−0.24, chunky frame; `Mag` = cylinder (pivot on its axis), `Slide` = hammer |
| `W_Hornet` | suppressed SMG (Spectre) | 0.55 m total (stock y≈+0.20 … suppressor end y≈−0.35), mag in front of trigger, small reflex sight |
| `W_Breaker` | auto shotgun (Judge) | 0.75 m, bulky, box mag under receiver, wide muzzle |
| `W_Talon` | 1-tap rifle (Vandal) | 0.90 m (stock y≈+0.30, muzzle y≈−0.60), curved mag at y≈−0.08, iron/red-dot sight, aggressive angular style, amber accents |
| `W_Wraith` | suppressed rifle (Phantom) | 0.95 m, long integrated suppressor, straight mag, sleek, cyan accents |
| `W_Longshot` | bolt sniper (Operator) | 1.20 m (stock y≈+0.35, muzzle y≈−0.85), big scope (axis z≈+0.09) with separate `ScopeLens` glass object, `Bolt` on right side, bipod folded |
| `P_Spike` | the bomb | ≈0.40 m tall device, origin at **bottom center**; child meshes `Core` (glowing crystal, emissive magenta `#FF2E88`) and `Ring` (rotating ring, pivot on vertical axis), marker `Handle` (grip point, same convention as a weapon grip: where the right hand holds it) |

Also render **UI icons**: `riftlib.render_silhouette(UI_DIR/Icon_<File>.png, [root], res=(512,192))`
for every weapon (barrel pointing right, tightly framed, white on transparent). Spike icon too.

### First-person arms (group `fparms`, subdir `FP`)
Two files: `FP_Arm_R`, `FP_Arm_L`. Stylized armored tactical gloves with segmented fingers (android-ish),
knuckle plates, wrist cuff, forearm sleeve with an armored bracer and a thin emissive accent line.
Materials: `M_FP_Glove`, `M_FP_Sleeve`, `M_FP_Armor`, `M_FP_Accent` (emissive; C# tints it per agent).

* `FP_Arm_R`: origin **= the weapon grip origin**. The hand is posed wrapping the pistol grip defined above
  (grip axis `(0,+0.259,−0.966)`), index finger on the trigger at `(0,−0.035,−0.02)`, thumb wrapped on the
  left side (+X). Child `Hand` (mesh(es)). Child `Forearm`: an Empty/mesh with pivot at the **wrist**
  (≈ `(0, +0.05, −0.05)`), whose mesh extends from the pivot along **Blender +Y** (toward the shoulder) for 0.32 m.
  C# re-aims `Forearm` toward the shoulder, so the forearm mesh must be built straight along +Y from its pivot.
* `FP_Arm_L`: origin = center of a horizontal handguard cylinder (radius 0.028, axis along Y) that the hand
  wraps from below: palm up under it, fingers curling over the right side (−X), thumb on the left side (+X).
  Child `Hand`, child `Forearm` (pivot at wrist ≈ `(+0.03, +0.06, −0.04)`, mesh along +Y, 0.32 m).
Preview-render each arm together with `W_Talon` (arms placed at the grip / `LeftHand` markers) to verify the fit.

## 3. Characters (group `characters`, subdir `Characters`)

Four agents, **segmented armored androids/soldiers** (rigid parts, no skinning): `A_Jolt, A_Ember, A_Mist, A_Aegis`.
Faces hidden by helmets with emissive visors. Human proportions, heroic but not cartoony. ~1.82 m tall.
Every agent uses the **same joint Empties** at the **same positions** (Blender coords, character faces −Y):

```
A_<Name>            (0, 0, 0)        root at the feet
└ Hips              (0, 0, 0.95)
  ├ Spine           (0, 0, 1.05)
  │ └ Chest         (0, 0, 1.28)
  │   ├ Neck        (0, 0, 1.50)
  │   │ └ Head      (0, 0, 1.58)     head volume center ≈ (0, −0.02, 1.70), radius ≈ 0.13
  │   ├ UpperArm_L  (+0.19, 0, 1.44)  (left = +X)
  │   │ └ LowerArm_L (+0.21, 0, 1.16)
  │   │   └ Hand_L   (+0.22, 0, 0.90)
  │   └ UpperArm_R  (−0.19, 0, 1.44)
  │     └ LowerArm_R (−0.21, 0, 1.16)
  │       └ Hand_R   (−0.22, 0, 0.90)
  ├ UpperLeg_L      (+0.10, 0, 0.92)
  │ └ LowerLeg_L    (+0.10, 0, 0.50)
  │   └ Foot_L      (+0.10, 0, 0.08)
  └ UpperLeg_R      (−0.10, 0, 0.92)
    └ LowerLeg_R    (−0.10, 0, 0.50)
      └ Foot_R      (−0.10, 0, 0.08)
```
Rest pose: standing straight, arms hanging straight down, feet forward (−Y). Joint Empties have zero rotation.
Mesh parts are parented to the joint they move with (thigh plate → UpperLeg, shin → LowerLeg, boot → Foot,
etc.). Parts must not visibly separate when joints rotate ±90° (use ball-joint spheres / overlapping shells).
Materials per agent: `M_<Agent>_Suit`, `M_<Agent>_Armor`, `M_<Agent>_Trim`, `M_<Agent>_Accent` (emissive, agent color),
plus the **shared** `M_TeamGlow` (emissive white-ish, C# recolors per team: allies cyan, enemies red) used on
a chest stripe, armbands and visor rim, and shared `M_Visor` (dark glossy with faint emission).

| Agent | Role | Look |
|---|---|---|
| `A_Jolt` | Duelist (wind/electric) | slim, light armor, white/pale-gray plates, navy suit, cyan `#00E5FF` accents, swept fin helmet with V visor, collar fins |
| `A_Ember` | Duelist (fire) | bulky shoulders with glowing vents, charcoal suit, burnt-orange plates, orange `#FF6A1A` accents, crest on helmet |
| `A_Mist` | Controller (smoke/void) | tall, layered hood-like plates over the helmet, long rigid coat panels hanging from hips (parent to UpperLeg_L/R so they swing), dark violet, `#A45CFF` accents |
| `A_Aegis` | Sentinel (shield/heal) | heavy armor, wide pauldrons, shield-emitter bracer on left forearm, olive/teal, `#2BFFB0` accents |

Also deliver (group `characters` script):
* `UI/Portrait_<Agent>.png` 512×512, transparent bg, head+shoulders ¾ view, dramatic key+rim light.
* `UI/Agent_<Agent>_Full.png` 768×1152, transparent, full body hero render (slight low angle).
* `UI/Ability_<Agent>_<Slot>.png` 128×128 white-on-transparent vector-style icons (PIL drawing is fine) for
  slots C, Q, E, X of each agent (abilities in section 6).

## 4. Map `HANSEONG` (group `map`, subdir `Map`)

A Valorant-style 2-site attack/defense map set in a **near-future Seoul district at golden hour**:
concrete, plaster, red brick, metal, glass storefronts, Hangul neon signs (편의점, 노래방, PC방, 치킨, 24시,
분식, 약국 …; use the Pretendard font — see §7), a hanok-style giwa roof pavilion in defender territory,
shipping containers, market stalls, subway entrance, rooftop AC units. Namsan-tower-like silhouette on the skyline.

### Gameplay layout (Unity coordinates in meters; +Z = north = defender side)
* Playable area ≈ 120 × 120 m. Attacker spawn south (z≈−55), defender spawn north (z≈+55).
* Sites: **A** west (x≈−35, z≈+25), **B** east (x≈+35, z≈+25). Mid connects both.
* Attackers reach each site through **two** routes: the site's *Main* (outer lane) and a *Mid link*.
  Defenders enter sites from the north (1–2 entrances each) and control mid from *Mid Top*.
* Timings at 6.75 m/s run speed: attacker spawn → site 12–15 s (≈80–100 m path);
  defender spawn → site 5–7 s (≈35–45 m); site ↔ site rotation via defender side 15–18 s.
* Engagements mostly 10–30 m; at most two 45–55 m lines (sniper lanes). Sites ~18×16 m with cover:
  crates 1.0 m (crouch cover), 1.5 m, 2.0 m+ (full), stacked boxes, a raised platform, pillars.
* Verticality: at least one elevated position per site (≈3 m "heaven"/balcony reachable by stairs from the
  defender side), a sunken mid courtyard (−1.5 m) with stairs, ramps ≤ 30°.
* Walls ≥ 4.5 m where players must not see over; outer boundary ≥ 8 m and fully closed (no holes, no void falls).
* Clearances: passages ≥ 1.4 m wide and ≥ 2.6 m high. No geometry the player (capsule r=0.35 m, h=1.8 m)
  can get stuck in. Floors are continuous (no cracks).
* Each spawn is a closed room/yard with 1–3 exits (these exits get barrier walls during buy phase).

### Geometry & collision
* Root Empty `Map_Hanseong`. Visual meshes merged **by material per region** (≤ ~300 objects total).
* **Collision is separate**: objects named `COL_<Surface>_<n>` where Surface ∈ `Concrete, Metal, Wood,
  Glass, Brick, Dirt`. Simple closed boxes/convex hulls, invisible in game. Stairs collide as smooth ramps.
  Every walkable/blocking surface must have collision; decorative trims/props that stick out < 10 cm don't.
  Invisible player clips (e.g. keep players off rooftops) are `COL_Clip_<n>`.
* UVs: level geometry uses `riftlib.box_uv(obj, scale=…)` (world space) so textures tile consistently.
* Emissive neon signs/strips as separate objects with emissive materials.

### Textures (you create them with numpy/PIL, 1024², tileable, stylized — soft value variation, edge wear, no photo noise)
`T_Concrete, T_Plaster, T_Brick, T_Tile, T_Asphalt, T_Metal, T_Wood, T_Roof` each with `_A.png` and `_N.png`
(plus anything else you need). Saved in the Textures folder; used via `mat(albedo='T_Concrete_A', normal='T_Concrete_N', tiling=(1,1))`.
Box-UV scale defines texel density (≈ 0.5 UV/m).

### Map data JSON → `Data/Resources/Data/map_hanseong.json` (Unity coordinates!)
```jsonc
{
  "name": "HANSEONG",
  "model": "Map/Map_Hanseong",                    // Resources path of the FBX (no extension)
  "minimap": { "image": "Minimap_Hanseong", "min": [x, z], "max": [x, z] },   // world XZ at image corners (min=bottom-left)
  "environment": {
    "sunEuler": [pitchDeg, yawDeg], "sunColor": "#FFD6A0", "sunIntensity": 1.6,
    "ambientSky": "#8FA6C8", "ambientEquator": "#C7A58A", "ambientGround": "#3A332E",
    "fogColor": "#C9B8A6", "fogDensity": 0.004, "skyTop": "#3C6EA8", "skyHorizon": "#F4B37A"
  },
  "spawns": { "attack": [[x, y, z, yawDeg] x6], "defend": [[x, y, z, yawDeg] x6] },
  "spawnBarriers": { "attack": [{ "center": [x,y,z], "size": [x,y,z] }], "defend": [ … ] },
  "sites": [ {
      "id": "A", "center": [x,y,z],
      "plantZone": { "center": [x,y,z], "size": [x,y,z] },
      "plantSpots":     [[x,y,z], …3+],          // default plant positions
      "defenderHolds":  [[x,y,z,yawDeg], …4+],   // spots defenders hold with look direction
      "attackerStaging":[[x,y,z], …2+],          // where attackers group before an execute (out of site sight)
      "entryPoints":    [[x,y,z], …2+],          // chokes attackers push through
      "smokeTargets":   [[x,y,z], …2+],          // where attacker smokes block defender sightlines
      "postPlant":      [[x,y,z,yawDeg], …3+],   // attacker post-plant positions
      "retakeStaging":  [[x,y,z], …2+]           // defender regroup points before a retake
  }, { "id": "B", … } ],
  "zones": [ { "name": "A Main", "center": [x,y,z], "size": [x,y,z] }, … ],   // callout names, ~15 zones
  "midHolds":  [[x,y,z,yawDeg], …],               // defender/attacker mid control spots
  "lurkSpots": [[x,y,z,yawDeg], …],
  "rangeTargets": [[x,y,z], …6],                  // open floor spots with 20–30 m of clear LOS from a firing line (practice range)
  "rangeFiringLine": [x,y,z,yawDeg],
  "lights":  [ { "type": "point", "pos": [x,y,z], "color": "#FF2E88", "intensity": 3.0, "range": 8 } … ≤ 24 ],
  "probes":  [ { "pos": [x,y,z], "size": [x,y,z] } … ≤ 8 ],
  "killY": -20
}
```
All positions are on walkable floor (y = floor height). Everything must be reachable on foot.

### Minimap
`UI/Minimap_Hanseong.png` 1024×1024 top-down orthographic, Valorant-style: light floors (brighter = higher),
dark walls/outlines, site letters **A**/**B**, spawns tinted. Transparent outside the playable area.
The JSON `minimap.min/max` must map exactly to the image edges.

## 5. Audio (Tools/audio) → `Audio/Resources/Audio/SFX/*.wav`, `Audio/Resources/Audio/Music/*.ogg`

Procedurally synthesized with numpy/scipy (no samples downloaded). SFX: 44.1 kHz, 16-bit PCM WAV, **mono**
(3D positional) except UI/stingers (stereo ok). Peak −1 dBFS, no DC offset, 2–5 ms fade in/out (no clicks),
loops seamless. Music: OGG Vorbis stereo 44.1 kHz via `soundfile`. Name list and character are in §5 of the
audio task prompt.

## 6. Agents & abilities (for icons)
| Agent | C | Q | E (signature) | X (ultimate) |
|---|---|---|---|---|
| Jolt | Static Veil – small smoke | Surge – updraft | Slipstream – dash | Voltstorm – throwing knives |
| Ember | Firewall – fire wall | Flare – flash orb | Hot Hands – fire zone | Rekindle – respawn marker |
| Mist | Echo Dart – recon pulse | Blindside – nearsight line | Dark Cover – long smokes | Orbital Lance – laser strike |
| Aegis | Bulwark – barrier wall | Stasis – slow orb | Mend – heal | Revival – resurrect ally |

## 7. Fonts
`Art/Resources/Fonts/` will contain `Pretendard-Bold.ttf` (Korean + Latin), `BebasNeue-Regular.ttf`,
`BarlowCondensed-SemiBold.ttf`, `BarlowCondensed-Bold.ttf` (OFL). For Blender text use Pretendard
(`bpy.data.fonts.load(path)`).
