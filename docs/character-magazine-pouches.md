# Magazine pouches — `magazine-pouches`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/magazine-pouches.bbmodel`
- Export: `public/assets/models/character/magazine-pouches.glb`
- Textures: `public/assets/textures/character/magazine-pouches/`
- Preview: `public/assets/models/character/previews/magazine-pouches.png`

## Geometry and attachment

12 cubes, 144 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `web_olive`   | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `field-jacket`, `tactical-belt`. The compatibility item stays unticked for these.

All overlapping assets: `carabiners`, `decorative-grenade`, `field-jacket`, `groin-protector`, `rain-poncho`, `tactical-belt`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
