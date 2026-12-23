# Knife sheath — `knife-sheath`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/knife-sheath.bbmodel`
- Export: `public/assets/models/character/knife-sheath.glb`
- Textures: `public/assets/textures/character/knife-sheath/`
- Preview: `public/assets/models/character/previews/knife-sheath.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `leg_upper_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `leather_dark` | 32×32  |
| `web_dark`     | 32×32  |
| `brass`        | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/knife-sheath-male.png` and
`knife-sheath-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
