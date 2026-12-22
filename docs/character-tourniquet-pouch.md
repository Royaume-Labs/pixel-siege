# Tourniquet pouch — `tourniquet-pouch`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/tourniquet-pouch.bbmodel`
- Export: `public/assets/models/character/tourniquet-pouch.glb`
- Textures: `public/assets/textures/character/tourniquet-pouch/`
- Preview: `public/assets/models/character/previews/tourniquet-pouch.png`

## Geometry and attachment

5 cubes, 60 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `red`        | 32×32  |
| `web_dark`   | 32×32  |
| `white`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `ballistic-vest`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `rain-poncho`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
