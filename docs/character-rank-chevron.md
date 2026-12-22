# Rank chevron — `rank-chevron`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/rank-chevron.bbmodel`
- Export: `public/assets/models/character/rank-chevron.glb`
- Textures: `public/assets/textures/character/rank-chevron/`
- Preview: `public/assets/models/character/previews/rank-chevron.png`

## Geometry and attachment

16 cubes, 192 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `hi_vis`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `ballistic-vest`, `plate-carrier`, `rain-poncho`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
