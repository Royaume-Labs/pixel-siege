# Back protection plate — `back-plate`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/back-plate.bbmodel`
- Export: `public/assets/models/character/back-plate.glb`
- Textures: `public/assets/textures/character/back-plate/`
- Preview: `public/assets/models/character/previews/back-plate.png`

## Geometry and attachment

13 cubes, 156 triangles, 4 materials.

Follows: `chest`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `plate_dark` | 32×32  |
| `plate`      | 32×32  |
| `web_dark`   | 32×32  |
| `polymer`    | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 13. Overlapping: `field-jacket`, `tactical-jacket`, `hoodie`, `plate-carrier`, `ballistic-vest`, `chest-rig`, `assault-backpack`, `hydration-pack`, `radio-backpack`, `patrol-pack`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `balaclava`, `ballistic-vest`, `chest-rig`, `field-jacket`, `folding-shovel`, `hoodie`, `hydration-pack`, `military-helmet`, `neck-gaiter`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `rain-poncho`, `shemagh`, `tactical-helmet`, `tactical-jacket`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
