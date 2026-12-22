# Hydration pack — `hydration-pack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/hydration-pack.bbmodel`
- Export: `public/assets/models/character/hydration-pack.glb`
- Textures: `public/assets/textures/character/hydration-pack/`
- Preview: `public/assets/models/character/previews/hydration-pack.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `rubber`       | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `hoodie`, `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `ballistic-vest`, `bedroll`, `chest-rig`, `folding-shovel`, `gas-mask`, `hoodie`, `military-helmet`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `radio-unit`, `rain-poncho`, `shemagh`, `tactical-helmet`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
