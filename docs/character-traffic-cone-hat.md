# Traffic cone hat — `traffic-cone-hat`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/traffic-cone-hat.bbmodel`
- Export: `public/assets/models/character/traffic-cone-hat.glb`
- Textures: `public/assets/textures/character/traffic-cone-hat/`
- Preview: `public/assets/models/character/previews/traffic-cone-hat.png`

## Geometry and attachment

7 cubes, 84 triangles, 3 materials.

Follows: `attach_head`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `orange`     | 32×32  |
| `reflective` | 32×32  |
| `rubber`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `gas-mask`, `helmet-cover`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/traffic-cone-hat-male.png` and
`traffic-cone-hat-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
