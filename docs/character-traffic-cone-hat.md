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

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `baby-bonnet-propeller`, `balaclava`, `beanie`, `beret`, `field-hat`, `gas-mask`, `helmet-cover`, `military-cap`, `military-helmet`, `night-vision-goggles`, `tactical-headset`, `tactical-helmet`, `ushanka`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
