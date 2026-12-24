# Hard-knuckle gloves — `hard-knuckle-gloves`

Slot: hands (catalogue section 7).

- Source: `public/assets/models/character/sources/hard-knuckle-gloves.bbmodel`
- Export: `public/assets/models/character/hard-knuckle-gloves.glb`
- Textures: `public/assets/textures/character/hard-knuckle-gloves/`
- Preview: `public/assets/models/character/previews/hard-knuckle-gloves.png`

## Geometry and attachment

48 cubes, 576 triangles, 4 materials.

Follows: `hand_right`, `f_index_1_right`, `f_index_2_right`, `f_index_3_right`, `f_middle_1_right`, `f_middle_2_right`, `f_middle_3_right`, `f_ring_1_right`, `f_ring_2_right`, `f_ring_3_right`, `f_pinky_1_right`, `f_pinky_2_right`, `f_pinky_3_right`, `thumb_1_right`, `thumb_2_right`, `thumb_3_right`, `hand_left`, `f_index_1_left`, `f_index_2_left`, `f_index_3_left`, `f_middle_1_left`, `f_middle_2_left`, `f_middle_3_left`, `f_ring_1_left`, `f_ring_2_left`, `f_ring_3_left`, `f_pinky_1_left`, `f_pinky_2_left`, `f_pinky_3_left`, `thumb_1_left`, `thumb_2_left`, `thumb_3_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `polymer`    | 32×32  |
| `gunmetal`   | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/hard-knuckle-gloves-male.png` and
`hard-knuckle-gloves-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
