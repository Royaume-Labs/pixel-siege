# Custom logo patch — `custom-logo-patch`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/custom-logo-patch.bbmodel`
- Export: `public/assets/models/character/custom-logo-patch.glb`
- Textures: `public/assets/textures/character/custom-logo-patch/`
- Preview: `public/assets/models/character/previews/custom-logo-patch.png`

## Geometry and attachment

2 cubes, 24 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `web_dark` | 32×32  |
| `logo`     | 8×8    |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `ballistic-vest`, `plate-carrier`, `rain-poncho`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
