# Reflective band — `reflective-band`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/reflective-band.bbmodel`
- Export: `public/assets/models/character/reflective-band.glb`
- Textures: `public/assets/textures/character/reflective-band/`
- Preview: `public/assets/models/character/previews/reflective-band.png`

## Geometry and attachment

32 cubes, 384 triangles, 2 materials.

Follows: `arm_upper_right`, `arm_upper_left`, `leg_lower_right`, `leg_lower_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `reflective` | 32×32  |
| `hi_vis`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/reflective-band-male.png` and
`reflective-band-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
