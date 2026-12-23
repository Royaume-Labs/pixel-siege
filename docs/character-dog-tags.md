# Dog tags — `dog-tags`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/dog-tags.bbmodel`
- Export: `public/assets/models/character/dog-tags.glb`
- Textures: `public/assets/textures/character/dog-tags/`
- Preview: `public/assets/models/character/previews/dog-tags.png`

## Geometry and attachment

11 cubes, 132 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `steel`    | 32×32  |
| `gunmetal` | 32×32  |
| `rubber`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/dog-tags-male.png` and
`dog-tags-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
