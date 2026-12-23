# Canteen — `canteen`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/canteen.bbmodel`
- Export: `public/assets/models/character/canteen.glb`
- Textures: `public/assets/textures/character/canteen/`
- Preview: `public/assets/models/character/previews/canteen.png`

## Geometry and attachment

6 cubes, 72 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `canvas_olive`  | 32×32  |
| `web_olive`     | 32×32  |
| `polymer_olive` | 32×32  |
| `steel`         | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 8. All clear.

Cannot be worn with: `bedroll`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/canteen-male.png` and
`canteen-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
