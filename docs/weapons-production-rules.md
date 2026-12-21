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
  through `AssetManager`, and the gameplay animation system that will drive the
  clips and events.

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
