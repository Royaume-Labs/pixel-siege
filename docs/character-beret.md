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

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `baby-bonnet-propeller`, `balaclava`, `bandana`, `beanie`, `field-hat`, `gas-mask`, `helmet-cover`, `military-cap`, `military-helmet`, `night-vision-goggles`, `tactical-headset`, `tactical-helmet`, `traffic-cone-hat`, `ushanka`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
