# Gaiters — `gaiters`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/gaiters.bbmodel`
- Export: `public/assets/models/character/gaiters.glb`
- Textures: `public/assets/textures/character/gaiters/`
- Preview: `public/assets/models/character/previews/gaiters.png`

## Geometry and attachment

16 cubes, 192 triangles, 4 materials.

Follows: `leg_lower_right`, `leg_lower_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_khaki` | 32×32  |
| `web_dark`     | 32×32  |
| `brass`        | 32×32  |
| `leather_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/gaiters-male.png` and
`gaiters-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
