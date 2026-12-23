# Custom logo patch — `custom-logo-patch`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/custom-logo-patch.bbmodel`
- Export: `public/assets/models/character/custom-logo-patch.glb`
- Textures: `public/assets/textures/character/custom-logo-patch/`
- Preview: `public/assets/models/character/previews/custom-logo-patch.png`

## Geometry and attachment

2 cubes, 24 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `web_dark` | 32×32  |
| `logo`     | 8×8    |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/custom-logo-patch-male.png` and
`custom-logo-patch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
