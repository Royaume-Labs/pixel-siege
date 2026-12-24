# Rank chevron — `rank-chevron`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/rank-chevron.bbmodel`
- Export: `public/assets/models/character/rank-chevron.glb`
- Textures: `public/assets/textures/character/rank-chevron/`
- Preview: `public/assets/models/character/previews/rank-chevron.png`

## Geometry and attachment

16 cubes, 192 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `nylon_dark` | 32×32  |
| `hi_vis`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/rank-chevron-male.png` and
`rank-chevron-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
