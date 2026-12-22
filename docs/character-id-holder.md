# ID holder — `id-holder`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/id-holder.bbmodel`
- Export: `public/assets/models/character/id-holder.glb`
- Textures: `public/assets/textures/character/id-holder/`
- Preview: `public/assets/models/character/previews/id-holder.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `arm_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `glass`      | 8×8    |
| `white`      | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `field-jacket`, `forearm-guards`, `hoodie`, `knife-sheath`, `tactical-jacket`, `thermal-sweater`, `utility-pouch`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
