# Assault backpack — `assault-backpack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/assault-backpack.bbmodel`
- Export: `public/assets/models/character/assault-backpack.glb`
- Textures: `public/assets/textures/character/assault-backpack/`
- Preview: `public/assets/models/character/previews/assault-backpack.png`

## Geometry and attachment

22 cubes, 264 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `nylon_dark`  | 32×32  |
| `web_olive`   | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `hoodie`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `baby-bonnet-propeller`, `back-plate`, `balaclava`, `bedroll`, `chest-rig`, `folding-shovel`, `gas-mask`, `hoodie`, `hydration-pack`, `military-helmet`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `radio-backpack`, `radio-unit`, `rain-poncho`, `shemagh`, `tactical-helmet`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
