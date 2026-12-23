# Neck protector — `neck-protector`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/neck-protector.bbmodel`
- Export: `public/assets/models/character/neck-protector.glb`
- Textures: `public/assets/textures/character/neck-protector/`
- Preview: `public/assets/models/character/previews/neck-protector.png`

## Geometry and attachment

9 cubes, 108 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `web_dark`     | 32×32  |
| `plate`        | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. Refused as a combination: `hoodie`.

Cannot be worn with: `back-plate`, `hoodie`, `name-tape`.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/neck-protector-male.png` and
`neck-protector-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
