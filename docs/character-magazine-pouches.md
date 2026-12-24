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

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/magazine-pouches-male.png` and
`magazine-pouches-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
