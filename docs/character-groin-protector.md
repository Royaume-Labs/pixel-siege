# Groin and abdominal protector — `groin-protector`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/groin-protector.bbmodel`
- Export: `public/assets/models/character/groin-protector.glb`
- Textures: `public/assets/textures/character/groin-protector/`
- Preview: `public/assets/models/character/previews/groin-protector.png`

## Geometry and attachment

8 cubes, 96 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/groin-protector-male.png` and
`groin-protector-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
