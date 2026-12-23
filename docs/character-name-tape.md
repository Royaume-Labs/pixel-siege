# Name tape — `name-tape`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/name-tape.bbmodel`
- Export: `public/assets/models/character/name-tape.glb`
- Textures: `public/assets/textures/character/name-tape/`
- Preview: `public/assets/models/character/previews/name-tape.png`

## Geometry and attachment

52 cubes, 624 triangles, 2 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `white`       | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `neck-protector`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/name-tape-male.png` and
`name-tape-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
