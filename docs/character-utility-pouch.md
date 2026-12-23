# Utility pouch — `utility-pouch`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/utility-pouch.bbmodel`
- Export: `public/assets/models/character/utility-pouch.glb`
- Textures: `public/assets/textures/character/utility-pouch/`
- Preview: `public/assets/models/character/previews/utility-pouch.png`

## Geometry and attachment

4 cubes, 48 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/utility-pouch-male.png` and
`utility-pouch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
