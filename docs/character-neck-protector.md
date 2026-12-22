# Neck protector — `neck-protector`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/neck-protector.bbmodel`
- Export: `public/assets/models/character/neck-protector.glb`
- Textures: `public/assets/textures/character/neck-protector/`
- Preview: `public/assets/models/character/previews/neck-protector.png`

## Geometry and attachment

9 cubes, 108 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `web_dark`     | 32×32  |
| `plate`        | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `field-jacket`, `tactical-jacket`, `hoodie`, `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `balaclava`, `ballistic-vest`, `binoculars`, `chest-rig`, `dog-tags`, `face-mask`, `field-jacket`, `gas-mask`, `hoodie`, `hydration-pack`, `military-helmet`, `neck-gaiter`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `rain-poncho`, `shemagh`, `tactical-helmet`, `tactical-jacket`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
