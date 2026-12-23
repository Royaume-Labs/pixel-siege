# Elbow pads — `elbow-pads`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/elbow-pads.bbmodel`
- Export: `public/assets/models/character/elbow-pads.glb`
- Textures: `public/assets/textures/character/elbow-pads/`
- Preview: `public/assets/models/character/previews/elbow-pads.png`

## Geometry and attachment

20 cubes, 240 triangles, 3 materials.

Follows: `arm_lower_right`, `arm_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `polymer`    | 32×32  |
| `web_dark`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/elbow-pads-male.png` and
`elbow-pads-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
