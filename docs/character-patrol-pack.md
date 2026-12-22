# Patrol pack — `patrol-pack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/patrol-pack.bbmodel`
- Export: `public/assets/models/character/patrol-pack.glb`
- Textures: `public/assets/textures/character/patrol-pack/`
- Preview: `public/assets/models/character/previews/patrol-pack.png`

## Geometry and attachment

14 cubes, 168 triangles, 4 materials.

Follows: `chest`.

Child nodes: `mount_bedroll`, `mount_shovel`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_dark`  | 32×32  |
| `nylon_olive` | 32×32  |
| `web_dark`    | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. Refused as a combination: `back-plate`.

Cannot be worn with: `back-plate`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
