# Beret — `beret`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/beret.bbmodel`
- Export: `public/assets/models/character/beret.glb`
- Textures: `public/assets/textures/character/beret/`
- Preview: `public/assets/models/character/previews/beret.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `attach_head`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `burgundy`     | 32×32  |
| `leather_dark` | 32×32  |
| `brass`        | 32×32  |
| `gunmetal`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `gas-mask`, `helmet-cover`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/beret-male.png` and
`beret-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
