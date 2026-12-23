# Armband — `armband`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/armband.bbmodel`
- Export: `public/assets/models/character/armband.glb`
- Textures: `public/assets/textures/character/armband/`
- Preview: `public/assets/models/character/previews/armband.png`

## Geometry and attachment

14 cubes, 168 triangles, 3 materials.

Follows: `arm_upper_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `hi_vis`   | 32×32  |
| `charcoal` | 32×32  |
| `white`    | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/armband-male.png` and
`armband-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
