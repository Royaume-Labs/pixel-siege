# Elbow pads — `elbow-pads`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/elbow-pads.bbmodel`
- Export: `public/assets/models/character/elbow-pads.glb`
- Textures: `public/assets/textures/character/elbow-pads/`
- Preview: `public/assets/models/character/previews/elbow-pads.png`

## Geometry and attachment

20 cubes, 240 triangles, 3 materials.

Follows: `arm_lower_right`, `arm_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `polymer`    | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 6. Overlapping: `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `chest-rig`, `combat-shirt`, `field-jacket`, `forearm-guards`, `hoodie`, `plate-carrier`, `side-plates`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
