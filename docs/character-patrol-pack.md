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

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/patrol-pack-male.png` and
`patrol-pack-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
