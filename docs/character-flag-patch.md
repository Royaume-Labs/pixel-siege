# Flag patch — `flag-patch`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/flag-patch.bbmodel`
- Export: `public/assets/models/character/flag-patch.glb`
- Textures: `public/assets/textures/character/flag-patch/`
- Preview: `public/assets/models/character/previews/flag-patch.png`

## Geometry and attachment

2 cubes, 24 triangles, 2 materials.

Follows: `arm_upper_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `web_dark` | 32×32  |
| `flag`     | 8×8    |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `armband`, `combat-shirt`, `field-jacket`, `hoodie`, `t-shirt`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
