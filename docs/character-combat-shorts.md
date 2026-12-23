# Combat shorts — `combat-shorts`

Slot: legs (catalogue section 10).

- Source: `public/assets/models/character/sources/combat-shorts.bbmodel`
- Export: `public/assets/models/character/combat-shorts.glb`
- Textures: `public/assets/textures/character/combat-shorts/`
- Preview: `public/assets/models/character/previews/combat-shorts.png`

## Geometry and attachment

15 cubes, 180 triangles, 2 materials.

Follows: `hips`, `leg_upper_right`, `leg_upper_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `khaki`      | 32×32  |
| `olive_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/combat-shorts-male.png` and
`combat-shorts-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
