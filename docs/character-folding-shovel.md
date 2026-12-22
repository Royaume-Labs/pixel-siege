# Folding shovel — `folding-shovel`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/folding-shovel.bbmodel`
- Export: `public/assets/models/character/folding-shovel.glb`
- Textures: `public/assets/textures/character/folding-shovel/`
- Preview: `public/assets/models/character/previews/folding-shovel.png`

## Geometry and attachment

8 cubes, 96 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `gunmetal`     | 32×32  |
| `steel`        | 32×32  |
| `web_dark`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 8. Overlapping: `ballistic-vest`, `assault-backpack`, `hydration-pack`, `radio-backpack`, `patrol-pack`, `back-plate`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `back-plate`, `ballistic-vest`, `bedroll`, `canteen`, `hoodie`, `hydration-pack`, `patrol-pack`, `radio-backpack`, `rain-poncho`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
