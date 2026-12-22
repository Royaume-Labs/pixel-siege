# T-shirt — `t-shirt`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/t-shirt.bbmodel`
- Export: `public/assets/models/character/t-shirt.glb`
- Textures: `public/assets/textures/character/t-shirt/`
- Preview: `public/assets/models/character/previews/t-shirt.png`

## Geometry and attachment

19 cubes, 228 triangles, 2 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `olive`      | 32×32  |
| `olive_dark` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 5. Overlapping: `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `balaclava`, `ballistic-vest`, `cargo-pants`, `combat-pants`, `combat-shirt`, `combat-shorts`, `dog-tags`, `field-jacket`, `flag-patch`, `gas-mask`, `hoodie`, `neck-gaiter`, `rain-poncho`, `reflective-band`, `side-plates`, `tactical-jacket`, `thermal-sweater`, `unit-patch`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
