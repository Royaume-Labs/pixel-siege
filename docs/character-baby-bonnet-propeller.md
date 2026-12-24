# Baby bonnet with propeller — `baby-bonnet-propeller`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/baby-bonnet-propeller.bbmodel`
- Export: `public/assets/models/character/baby-bonnet-propeller.glb`
- Textures: `public/assets/textures/character/baby-bonnet-propeller/`
- Preview: `public/assets/models/character/previews/baby-bonnet-propeller.png`

## Geometry and attachment

17 cubes, 204 triangles, 6 materials.

Follows: `attach_head`.

Child nodes: `propeller`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `white`    | 32×32  |
| `burgundy` | 32×32  |
| `red`      | 32×32  |
| `navy`     | 32×32  |
| `hi_vis`   | 32×32  |
| `steel`    | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `face-mask`, `gas-mask`, `helmet-cover`, `neck-gaiter`, `night-vision-goggles`, `shemagh`, `tactical-goggles`, `tactical-headset`.

## Clips

`propeller_spin`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/baby-bonnet-propeller-male.png` and
`baby-bonnet-propeller-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
