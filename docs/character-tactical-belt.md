# Tactical belt — `tactical-belt`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/tactical-belt.bbmodel`
- Export: `public/assets/models/character/tactical-belt.glb`
- Textures: `public/assets/textures/character/tactical-belt/`
- Preview: `public/assets/models/character/previews/tactical-belt.png`

## Geometry and attachment

10 cubes, 120 triangles, 4 materials.

Follows: `hips`.

Child nodes: `mount_pouch_front_right`, `mount_pouch_front_left`, `mount_side_right`, `mount_side_left`, `mount_back_right`, `mount_back_left`.

## Materials

| Material    | Bitmap |
| ----------- | ------ |
| `web_dark`  | 32×32  |
| `polymer`   | 32×32  |
| `gunmetal`  | 32×32  |
| `web_olive` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. None overlaps.

All overlapping assets: `canteen`, `carabiners`, `dump-pouch`, `magazine-pouches`, `rain-poncho`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
