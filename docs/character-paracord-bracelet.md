# Paracord bracelet — `paracord-bracelet`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/paracord-bracelet.bbmodel`
- Export: `public/assets/models/character/paracord-bracelet.glb`
- Textures: `public/assets/textures/character/paracord-bracelet/`
- Preview: `public/assets/models/character/previews/paracord-bracelet.png`

## Geometry and attachment

9 cubes, 108 triangles, 3 materials.

Follows: `hand_right`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `cord_olive`  | 32×32  |
| `cord_orange` | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/paracord-bracelet-male.png` and
`paracord-bracelet-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
