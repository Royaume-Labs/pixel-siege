# Thigh protection pads — `thigh-pads`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/thigh-pads.bbmodel`
- Export: `public/assets/models/character/thigh-pads.glb`
- Textures: `public/assets/textures/character/thigh-pads/`
- Preview: `public/assets/models/character/previews/thigh-pads.png`

## Geometry and attachment

14 cubes, 168 triangles, 3 materials.

Follows: `leg_upper_right`, `leg_upper_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 4. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/thigh-pads-male.png` and
`thigh-pads-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
