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
