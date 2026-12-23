# Shemagh — `shemagh`

Slot: head / face / neck (catalogue section 2).

- Source: `public/assets/models/character/sources/shemagh.bbmodel`
- Export: `public/assets/models/character/shemagh.glb`
- Textures: `public/assets/textures/character/shemagh/`
- Preview: `public/assets/models/character/previews/shemagh.png`

## Geometry and attachment

30 cubes, 360 triangles, 3 materials.

Follows: `attach_neck`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `cloth_woven`  | 32×32  |
| `cloth_fold`   | 32×32  |
| `cloth_fringe` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 5. Refused as a combination: `gas-mask`.

Cannot be worn with: `baby-bonnet-propeller`, `gas-mask`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/shemagh-male.png` and
`shemagh-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
