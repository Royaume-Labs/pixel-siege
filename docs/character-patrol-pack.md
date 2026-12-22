# Patrol pack — `patrol-pack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/patrol-pack.bbmodel`
- Export: `public/assets/models/character/patrol-pack.glb`
- Textures: `public/assets/textures/character/patrol-pack/`
- Preview: `public/assets/models/character/previews/patrol-pack.png`

## Geometry and attachment

14 cubes, 168 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_dark`  | 32×32  |
| `nylon_olive` | 32×32  |
| `web_dark`    | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `hoodie`, `chest-rig`, `back-plate`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `chest-rig`, `folding-shovel`, `hoodie`, `hydration-pack`, `neck-gaiter`, `neck-protector`, `radio-backpack`, `radio-unit`, `rain-poncho`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
