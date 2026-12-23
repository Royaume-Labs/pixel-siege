# Binoculars — `binoculars`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/binoculars.bbmodel`
- Export: `public/assets/models/character/binoculars.glb`
- Textures: `public/assets/textures/character/binoculars/`
- Preview: `public/assets/models/character/previews/binoculars.png`

## Geometry and attachment

13 cubes, 156 triangles, 5 materials.

Follows: `chest`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `rubber`        | 32×32  |
| `glass`         | 8×8    |
| `web_dark`      | 32×32  |
| `gunmetal`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/binoculars-male.png` and
`binoculars-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
