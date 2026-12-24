# Ushanka — `ushanka`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/ushanka.bbmodel`
- Export: `public/assets/models/character/ushanka.glb`
- Textures: `public/assets/textures/character/ushanka/`
- Preview: `public/assets/models/character/previews/ushanka.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `attach_head`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `charcoal`     | 32×32  |
| `fur`          | 32×32  |
| `leather_dark` | 32×32  |
| `brass`        | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `gas-mask`, `helmet-cover`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/ushanka-male.png` and
`ushanka-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
