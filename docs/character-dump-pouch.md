# Dump pouch — `dump-pouch`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/dump-pouch.bbmodel`
- Export: `public/assets/models/character/dump-pouch.glb`
- Textures: `public/assets/textures/character/dump-pouch/`
- Preview: `public/assets/models/character/previews/dump-pouch.png`

## Geometry and attachment

4 cubes, 48 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `web_dark`     | 32×32  |
| `cord_dark`    | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 7. Overlapping: `tactical-belt`. The compatibility item stays unticked for these.

All overlapping assets: `bedroll`, `rain-poncho`, `tactical-belt`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
