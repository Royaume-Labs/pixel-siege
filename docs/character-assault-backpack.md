# Assault backpack — `assault-backpack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/assault-backpack.bbmodel`
- Export: `public/assets/models/character/assault-backpack.glb`
- Textures: `public/assets/textures/character/assault-backpack/`
- Preview: `public/assets/models/character/previews/assault-backpack.png`

## Geometry and attachment

22 cubes, 264 triangles, 4 materials.

Follows: `chest`.

Child nodes: `mount_bedroll`, `mount_shovel`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `nylon_dark`  | 32×32  |
| `web_olive`   | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: `back-plate`.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/assault-backpack-male.png` and
`assault-backpack-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
