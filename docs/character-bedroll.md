# Bedroll — `bedroll`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/bedroll.bbmodel`
- Export: `public/assets/models/character/bedroll.glb`
- Textures: `public/assets/textures/character/bedroll/`
- Preview: `public/assets/models/character/previews/bedroll.png`

## Geometry and attachment

13 cubes, 156 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `web_dark`     | 32×32  |
| `brass`        | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 13. All clear.

Cannot be worn with: `canteen`, `dump-pouch`, `folding-shovel`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
