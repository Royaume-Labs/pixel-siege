# Radio backpack — `radio-backpack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/radio-backpack.bbmodel`
- Export: `public/assets/models/character/radio-backpack.glb`
- Textures: `public/assets/textures/character/radio-backpack/`
- Preview: `public/assets/models/character/previews/radio-backpack.png`

## Geometry and attachment

25 cubes, 300 triangles, 5 materials.

Follows: `chest`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `gunmetal`      | 32×32  |
| `rubber`        | 32×32  |
| `web_dark`      | 32×32  |
| `glass`         | 8×8    |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `hoodie`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `bedroll`, `chest-rig`, `folding-shovel`, `gas-mask`, `hoodie`, `hydration-pack`, `military-helmet`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `radio-unit`, `rain-poncho`, `shemagh`, `tactical-helmet`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
