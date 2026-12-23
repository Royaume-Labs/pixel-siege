# Holster — `holster`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/holster.bbmodel`
- Export: `public/assets/models/character/holster.glb`
- Textures: `public/assets/textures/character/holster/`
- Preview: `public/assets/models/character/previews/holster.png`

## Geometry and attachment

9 cubes, 108 triangles, 4 materials.

Follows: `leg_upper_right`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `polymer`    | 32×32  |
| `nylon_dark` | 32×32  |
| `web_dark`   | 32×32  |
| `gunmetal`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/holster-male.png` and
`holster-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
