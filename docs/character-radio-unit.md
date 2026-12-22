# Radio unit — `radio-unit`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/radio-unit.bbmodel`
- Export: `public/assets/models/character/radio-unit.glb`
- Textures: `public/assets/textures/character/radio-unit/`
- Preview: `public/assets/models/character/previews/radio-unit.png`

## Geometry and attachment

10 cubes, 120 triangles, 5 materials.

Follows: `chest`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer`       | 32×32  |
| `polymer_olive` | 32×32  |
| `rubber`        | 32×32  |
| `gunmetal`      | 32×32  |
| `glass`         | 8×8    |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `ballistic-vest`, `binoculars`, `chest-rig`, `hydration-pack`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `shemagh`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
