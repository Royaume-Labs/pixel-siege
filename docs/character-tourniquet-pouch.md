# Tourniquet pouch — `tourniquet-pouch`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/tourniquet-pouch.bbmodel`
- Export: `public/assets/models/character/tourniquet-pouch.glb`
- Textures: `public/assets/textures/character/tourniquet-pouch/`
- Preview: `public/assets/models/character/previews/tourniquet-pouch.png`

## Geometry and attachment

5 cubes, 60 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `red`        | 32×32  |
| `web_dark`   | 32×32  |
| `white`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/tourniquet-pouch-male.png` and
`tourniquet-pouch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
