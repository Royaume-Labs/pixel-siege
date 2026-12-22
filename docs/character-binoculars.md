# Binoculars — `binoculars`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/binoculars.bbmodel`
- Export: `public/assets/models/character/binoculars.glb`
- Textures: `public/assets/textures/character/binoculars/`
- Preview: `public/assets/models/character/previews/binoculars.png`

## Geometry and attachment

13 cubes, 156 triangles, 5 materials.

Follows: `chest`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `rubber`        | 32×32  |
| `glass`         | 8×8    |
| `web_dark`      | 32×32  |
| `gunmetal`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `chest-rig`, `gas-mask`, `neck-protector`, `plate-carrier`, `radio-unit`, `rain-poncho`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
