# Reflective band — `reflective-band`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/reflective-band.bbmodel`
- Export: `public/assets/models/character/reflective-band.glb`
- Textures: `public/assets/textures/character/reflective-band/`
- Preview: `public/assets/models/character/previews/reflective-band.png`

## Geometry and attachment

32 cubes, 384 triangles, 2 materials.

Follows: `arm_upper_right`, `arm_upper_left`, `leg_lower_right`, `leg_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `reflective` | 32×32  |
| `hi_vis`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 6. Overlapping: `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `ballistic-vest`, `cargo-pants`, `combat-pants`, `combat-shirt`, `field-jacket`, `gaiters`, `hoodie`, `plate-carrier`, `shin-guards`, `side-plates`, `t-shirt`, `tactical-jacket`, `thermal-sweater`, `winter-boots`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
