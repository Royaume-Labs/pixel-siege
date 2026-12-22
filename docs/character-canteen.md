# Canteen — `canteen`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/canteen.bbmodel`
- Export: `public/assets/models/character/canteen.glb`
- Textures: `public/assets/textures/character/canteen/`
- Preview: `public/assets/models/character/previews/canteen.png`

## Geometry and attachment

6 cubes, 72 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `canvas_olive`  | 32×32  |
| `web_olive`     | 32×32  |
| `polymer_olive` | 32×32  |
| `steel`         | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 8. Overlapping: `tactical-belt`. The compatibility item stays unticked for these.

All overlapping assets: `bedroll`, `folding-shovel`, `rain-poncho`, `tactical-belt`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
