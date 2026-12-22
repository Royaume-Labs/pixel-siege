# Name tape — `name-tape`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/name-tape.bbmodel`
- Export: `public/assets/models/character/name-tape.glb`
- Textures: `public/assets/textures/character/name-tape/`
- Preview: `public/assets/models/character/previews/name-tape.png`

## Geometry and attachment

52 cubes, 624 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `white`       | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `ballistic-vest`, `plate-carrier`, `rain-poncho`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
