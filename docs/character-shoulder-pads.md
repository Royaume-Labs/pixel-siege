# Shoulder pads — `shoulder-pads`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/shoulder-pads.bbmodel`
- Export: `public/assets/models/character/shoulder-pads.glb`
- Textures: `public/assets/textures/character/shoulder-pads/`
- Preview: `public/assets/models/character/previews/shoulder-pads.png`

## Geometry and attachment

10 cubes, 120 triangles, 3 materials.

Follows: `arm_upper_right`, `arm_upper_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `plate`      | 32×32  |
| `plate_dark` | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. None overlaps.

All overlapping assets: `rain-poncho`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
