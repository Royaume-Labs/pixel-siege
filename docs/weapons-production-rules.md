# Weapon production rules

Conventions applied to every weapon of the 56-weapon arsenal tracked in issue
#105. They complement `docs/asset-pipeline.md` (rendering layer) and the art
direction of the tracker.

## Asset layout

- Export: `public/assets/models/weapons/<slug>.glb`
- Blockbench source: `public/assets/models/weapons/sources/<slug>.bbmodel`
- Textures: `public/assets/textures/weapons/<slug>/<slug>.png`, plus one atlas
  per rarity variant (`<slug>-<rarity>.png`) when the weapon carries variant
  materials.
- Slugs are English, kebab-case and ASCII (`toilet-paper-launcher`).

## Blockbench source

- Free format (`model_format: "free"`), one root group named after the weapon,
  one child group per mechanical part (sights, grip, trigger, magazine or roll,
  reloading mechanism).
- Group origins are the pivots used by the animations (`roll`, `trigger`,
  `plunger`, `cradle`, ...).
- Every cube is a plain box; rounded parts use a stepped union of two or three
  boxes, never stacked duplicates. Overlapping end caps are kept at least
  `0.02` unit apart to avoid z-fighting.
- Faces are packed by hand into a single `128×128` atlas, nearest-neighbour
  sampling, one texture per weapon.

## Materials and variants

- Material families: metal (steel), painted metal (olive, charcoal), polymer
  and rubber, wood, paper and cardboard, accent (safety markings).
- The `.glb` exports one PBR material per family, all sharing the atlas.
- Rarity variants only change the paper/cardboard colour ramp of the atlas, not
  the model: `common` (white), `uncommon` (pink), `rare` (blue), `epic`
  (violet), `legendary` (gold). The same variant atlases are shared by the
  weapon, the roll projectile, the unrolled paper and the wrap effect.

## Animation clips

- First person: `idle`, `equip`, `unequip`, `fire`, `reload`, `inspect`.
- Third person: `tp_idle`, `tp_equip`, `tp_unequip`, `tp_fire`, `tp_reload`.
- Clips are exported inside the `.glb` (glTF animations, linear interpolation)
  so a `THREE.AnimationMixer` can play them once the gameplay animation system
  exists.
- Key events to synchronise with gameplay: trigger pull (`trigger` rotation),
  projectile release (`plunger` translation), roll swap (`roll` rotation),
  reload end (`plunger` back to rest).

## Toilet paper launcher (`toilet-paper-launcher`)

- Launcher: 85 cubes, 15 groups, 11 clips, atlas `128×128`.
- Projectile `toilet-paper-roll`: roll shell, cardboard core and three nested
  paper strip segments unfurled by the `unroll` clip (`spin` and `wrap` clips
  included), 96 triangles.
- Both models share the paper and cardboard materials and the five variant
  atlases.
- Still to verify in game: collision and wrap effect behaviour, in-game loading
  through `AssetManager`, the rarity variant wiring and the gameplay animation
  system that will drive the clips and events.

### Blockbench verification pass (2026-12-21)

- Source reloaded in Blockbench 5.2.4 (free format): 85 cubes, 15 groups, one
  `128x128` atlas, 11 clips. Every cube face samples painted texels (9084 atlas
  texels covered, 0 face texels on the `#800080` background).
- `check_model` still reports 28 coplanar face pairs within `0.01` unit (most
  of them hidden inside the receiver: cradle crossbar, receiver bolts, barrel
  rings, muzzle brake). They sit inside the `0.02` end-cap tolerance of the
  rules above but under the stricter Blockbench gate, and were left untouched:
  the suggested `fix_z_fighting` pass inflates 25 cubes by up to `0.08` and
  still leaves 8 pairs. To resolve them, the geometry pass has to be done by
  hand on the affected cubes.
- `fire` clip previewed at 0.00 / 0.06 / 0.14 / 0.30 / 0.55 s: trigger, plunger,
  roll and cradle motion is visible and returns to rest. `analyze_animation`
  flags `all_linear` interpolation and amplitudes under 0.5 unit: the legacy
  viewmodel kicks the gun by `0.09` units and `0.25` rad on a `0.8`-unit long
  rifle, while this model is 15 units long and its `fire` clip moves the root
  by `0.38` units and `4.5` degrees, so amplitudes should be raised before
  in-game playback.

### Geometry and animation pass (2026-12-21)

- Hand pass on the source resolves every coplanar face pair reported by
  `check_model`: same-facing overlapping faces are now at least `0.02` unit
  apart (0 pair under `0.02`, 13 stepped-union pairs exactly at `0.02`).
  Receiver bolts and the left slot embed into the receiver, the cradle crossbar
  is inset from the arms and rests inside the receiver top, the arms start on
  the crossbar top, the paper feed strip is lifted `0.02`, the spindle rod top
  stops `0.02` under the arm top, the barrel rings protrude `0.03` instead of
  `0.0028`, the muzzle bore sits `0.02` in front of the brake mouth, the
  trigger guard rear post is inset `0.02` and the trigger blade tip `0.04`.
- The three roll paper strip segments were coincident (21 pairs); they are now
  nested with a `0.02` step so the tail layers no longer z-fight during `spin`.
- Animation amplitudes are raised to the weapon scale: `fire` and `tp_fire`
  kick the root by `13` and `15` degrees and `1.1` / `1.3` unit, `equip`,
  `unequip`, `tp_equip` and `tp_unequip` start `1.0` to `1.85` unit away from
  the rest pose, `reload` / `tp_reload` tilt `22` / `18` degrees and dip `0.7`
  / `0.55` unit, the plunger travel reaches `0.46` and `0.5`, the cradle opens
  to `24` degrees. Interpolation stays linear on purpose (glTF `LINEAR`).
- Both `.glb` files were regenerated from the fixed sources; UV orientation,
  material families, node hierarchy and atlas pixels are unchanged.
- Blockbench re-check (2026-12-21, session reopened): the source reloaded in
  Blockbench 5.2.4 reports `check_model` geometry_issues 0 and `check_sides`
  issue_count 0. Nine face pairs that landed on the `0.02` tolerance through
  float rounding were pushed to `0.03`-`0.04` (nested barrels at the muzzle,
  ring steps on `y` and `z`, muzzle brake rear face), and `cradle_arm_r` /
  `cradle_arm_l` were renamed to `cradle_arm_right` / `cradle_arm_left` so the
  left/right audit pairs them. `analyze_animation` still reports
  `no_visible_motion` (its motion map is empty: the rig has no limb tips to
  track) and `all_linear` (intentional for glTF LINEAR clips); `fire` moves the
  root by 13 degrees and 1.1 unit with the plunger at 0.46.
- Still blocked without the game: in-game loading, the animation system,
  unrolling in flight, collision and wrapping, and the rarity variant wiring
  (atlases exist for both assets).

## Character-rig handling profiles

`tools/weapons/weapon-rig-animations.mjs` adapts the shouldered long-gun states
per weapon (`PROFILES`): melee and thrown weapons are held one-handed with a
swing or throw on `fire`, grenades pull the pin with the left hand, the baseball
bat keeps both hands stacked on the handle, and the semi-automatic shotgun
loads shell by shell. Every other weapon uses the default long-gun states.

Thrown weapons also carry `throw_ready`, `throw_hold`, `throw_release`,
`lob_ready`, `lob_hold` and `lob_release` (36 clips instead of 24). The item
leaves the hand 0.14 s into a `*_release` clip; `*_hold` loops while the button
is down.

In first person the guns share one viewmodel framing (`FP_GRIP`, `FP_ROT`), and
`fp_ads` puts the sight line on the camera axis with the shoulders moved in
(`ADS_SHOULDERS`). `tp_idle` stays the rest pose of the Blockbench companion.
