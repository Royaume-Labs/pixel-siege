# Shoulder pads — `shoulder-pads`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/shoulder-pads.bbmodel`
- Export: `public/assets/models/character/shoulder-pads.glb`
- Textures: `public/assets/textures/character/shoulder-pads/`
- Preview: `public/assets/models/character/previews/shoulder-pads.png`

## Geometry and attachment

10 cubes, 120 triangles, 3 materials.

Follows: `arm_upper_right`, `arm_upper_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `plate`      | 32×32  |
| `plate_dark` | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/shoulder-pads-male.png` and
`shoulder-pads-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
