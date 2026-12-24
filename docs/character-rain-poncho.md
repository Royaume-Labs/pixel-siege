# Rain poncho — `rain-poncho`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/rain-poncho.bbmodel`
- Export: `public/assets/models/character/rain-poncho.glb`
- Textures: `public/assets/textures/character/rain-poncho/`
- Preview: `public/assets/models/character/previews/rain-poncho.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `nylon_dark`  | 32×32  |
| `brass`       | 32×32  |
| `cord_dark`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 4. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/rain-poncho-male.png` and
`rain-poncho-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
