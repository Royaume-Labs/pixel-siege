# Helmet cover — `helmet-cover`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/helmet-cover.bbmodel`
- Export: `public/assets/models/character/helmet-cover.glb`
- Textures: `public/assets/textures/character/helmet-cover/`
- Preview: `public/assets/models/character/previews/helmet-cover.png`

## Geometry and attachment

57 cubes, 684 triangles, 2 materials.

Follows: `attach_head`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `camo_woodland` | 32×32  |
| `web_olive`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 2. Overlapping: `military-helmet`, `tactical-helmet`. The compatibility item stays unticked for these.

All overlapping assets: `baby-bonnet-propeller`, `balaclava`, `bandana`, `beanie`, `beret`, `field-hat`, `gas-mask`, `military-cap`, `military-helmet`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`, `tactical-helmet`, `traffic-cone-hat`, `ushanka`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
