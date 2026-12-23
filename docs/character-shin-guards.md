# Shin guards — `shin-guards`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/shin-guards.bbmodel`
- Export: `public/assets/models/character/shin-guards.glb`
- Textures: `public/assets/textures/character/shin-guards/`
- Preview: `public/assets/models/character/previews/shin-guards.png`

## Geometry and attachment

20 cubes, 240 triangles, 3 materials.

Follows: `leg_lower_right`, `leg_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer`       | 32×32  |
| `polymer_olive` | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/shin-guards-male.png` and
`shin-guards-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
