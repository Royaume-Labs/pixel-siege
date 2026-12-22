# Dog tags — `dog-tags`

Slot: tactical gear (catalogue section 9).

- Source: `public/assets/models/character/sources/dog-tags.bbmodel`
- Export: `public/assets/models/character/dog-tags.glb`
- Textures: `public/assets/textures/character/dog-tags/`
- Preview: `public/assets/models/character/previews/dog-tags.png`

## Geometry and attachment

11 cubes, 132 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `steel`    | 32×32  |
| `gunmetal` | 32×32  |
| `rubber`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `shemagh`, `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`, `plate-carrier`, `ballistic-vest`. The compatibility item stays unticked for these.

All overlapping assets: `balaclava`, `ballistic-vest`, `combat-shirt`, `field-jacket`, `hoodie`, `military-helmet`, `neck-protector`, `plate-carrier`, `rain-poncho`, `shemagh`, `t-shirt`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
