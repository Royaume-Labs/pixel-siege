# Dump pouch — `dump-pouch`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/dump-pouch.bbmodel`
- Export: `public/assets/models/character/dump-pouch.glb`
- Textures: `public/assets/textures/character/dump-pouch/`
- Preview: `public/assets/models/character/previews/dump-pouch.png`

## Geometry and attachment

4 cubes, 48 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `web_dark`     | 32×32  |
| `cord_dark`    | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: `bedroll`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/dump-pouch-male.png` and
`dump-pouch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
