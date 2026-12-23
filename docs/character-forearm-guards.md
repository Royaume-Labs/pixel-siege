# Forearm guards — `forearm-guards`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/forearm-guards.bbmodel`
- Export: `public/assets/models/character/forearm-guards.glb`
- Textures: `public/assets/textures/character/forearm-guards/`
- Preview: `public/assets/models/character/previews/forearm-guards.png`

## Geometry and attachment

22 cubes, 264 triangles, 3 materials.

Follows: `arm_lower_right`, `arm_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `web_dark`      | 32×32  |
| `polymer`       | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: `id-holder`.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/forearm-guards-male.png` and
`forearm-guards-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
