# Bandana — `bandana`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/bandana.bbmodel`
- Export: `public/assets/models/character/bandana.glb`
- Textures: `public/assets/textures/character/bandana/`
- Preview: `public/assets/models/character/previews/bandana.png`

## Geometry and attachment

11 cubes, 132 triangles, 2 materials.

Follows: `attach_head`.

## Materials

| Material | Bitmap |
| -------- | ------ |
| `brown`  | 32×32  |
| `sand`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `gas-mask`, `helmet-cover`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/bandana-male.png` and
`bandana-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
