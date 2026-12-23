# ID holder — `id-holder`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/id-holder.bbmodel`
- Export: `public/assets/models/character/id-holder.glb`
- Textures: `public/assets/textures/character/id-holder/`
- Preview: `public/assets/models/character/previews/id-holder.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `arm_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `glass`      | 8×8    |
| `white`      | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: `forearm-guards`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/id-holder-male.png` and
`id-holder-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
