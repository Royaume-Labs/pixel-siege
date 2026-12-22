# Field hat — `field-hat`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/field-hat.bbmodel`
- Export: `public/assets/models/character/field-hat.glb`
- Textures: `public/assets/textures/character/field-hat/`
- Preview: `public/assets/models/character/previews/field-hat.png`

## Geometry and attachment

20 cubes, 240 triangles, 4 materials.

Follows: `attach_head`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `olive`      | 32×32  |
| `olive_dark` | 32×32  |
| `web_dark`   | 32×32  |
| `brass`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: `balaclava`, `gas-mask`, `helmet-cover`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
