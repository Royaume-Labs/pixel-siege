# Fingerless gloves — `fingerless-gloves`

Slot: hands (catalogue section 7).

- Source: `public/assets/models/character/sources/fingerless-gloves.bbmodel`
- Export: `public/assets/models/character/fingerless-gloves.glb`
- Textures: `public/assets/textures/character/fingerless-gloves/`
- Preview: `public/assets/models/character/previews/fingerless-gloves.png`

## Geometry and attachment

18 cubes, 216 triangles, 3 materials.

Follows: `hand_right`, `f_index_1_right`, `f_middle_1_right`, `f_ring_1_right`, `f_pinky_1_right`, `thumb_1_right`, `hand_left`, `f_index_1_left`, `f_middle_1_left`, `f_ring_1_left`, `f_pinky_1_left`, `thumb_1_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `leather_brown` | 32×32  |
| `leather_dark`  | 32×32  |
| `brass`         | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/fingerless-gloves-male.png` and
`fingerless-gloves-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
