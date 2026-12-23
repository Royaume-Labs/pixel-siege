# Back protection plate — `back-plate`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/back-plate.bbmodel`
- Export: `public/assets/models/character/back-plate.glb`
- Textures: `public/assets/textures/character/back-plate/`
- Preview: `public/assets/models/character/previews/back-plate.png`

## Geometry and attachment

13 cubes, 156 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `plate_dark` | 32×32  |
| `plate`      | 32×32  |
| `web_dark`   | 32×32  |
| `polymer`    | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 13. Refused as a combination: `assault-backpack`, `hydration-pack`, `radio-backpack`, `patrol-pack`.

Cannot be worn with: `assault-backpack`, `hydration-pack`, `neck-protector`, `patrol-pack`, `radio-backpack`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/back-plate-male.png` and
`back-plate-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
