# Flag patch — `flag-patch`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/flag-patch.bbmodel`
- Export: `public/assets/models/character/flag-patch.glb`
- Textures: `public/assets/textures/character/flag-patch/`
- Preview: `public/assets/models/character/previews/flag-patch.png`

## Geometry and attachment

2 cubes, 24 triangles, 2 materials.

Follows: `arm_upper_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `web_dark` | 32×32  |
| `flag`     | 8×8    |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/flag-patch-male.png` and
`flag-patch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
