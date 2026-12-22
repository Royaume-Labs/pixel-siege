# Armband — `armband`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/armband.bbmodel`
- Export: `public/assets/models/character/armband.glb`
- Textures: `public/assets/textures/character/armband/`
- Preview: `public/assets/models/character/previews/armband.png`

## Geometry and attachment

14 cubes, 168 triangles, 3 materials.

Follows: `arm_upper_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `hi_vis`   | 32×32  |
| `charcoal` | 32×32  |
| `white`    | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 6. Overlapping: `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `combat-shirt`, `field-jacket`, `flag-patch`, `hoodie`, `plate-carrier`, `reflective-band`, `side-plates`, `t-shirt`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
