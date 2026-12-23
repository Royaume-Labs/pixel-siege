# Radio unit — `radio-unit`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/radio-unit.bbmodel`
- Export: `public/assets/models/character/radio-unit.glb`
- Textures: `public/assets/textures/character/radio-unit/`
- Preview: `public/assets/models/character/previews/radio-unit.png`

## Geometry and attachment

10 cubes, 120 triangles, 5 materials.

Follows: `chest`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer`       | 32×32  |
| `polymer_olive` | 32×32  |
| `rubber`        | 32×32  |
| `gunmetal`      | 32×32  |
| `glass`         | 8×8    |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/radio-unit-male.png` and
`radio-unit-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
