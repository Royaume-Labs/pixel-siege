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

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: `bedroll`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
