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

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

The catalogue names no equipment neighbour for this asset.

All overlapping assets: `assault-backpack`, `balaclava`, `ballistic-vest`, `bandana`, `beanie`, `beret`, `chest-rig`, `face-mask`, `field-hat`, `gas-mask`, `helmet-cover`, `hydration-pack`, `military-cap`, `military-helmet`, `neck-gaiter`, `neck-protector`, `night-vision-goggles`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `tactical-headset`, `tactical-helmet`, `traffic-cone-hat`, `ushanka`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
