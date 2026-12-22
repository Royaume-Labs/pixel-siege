# Shemagh — `shemagh`

Slot: head / face / neck (catalogue section 2).

- Source: `public/assets/models/character/sources/shemagh.bbmodel`
- Export: `public/assets/models/character/shemagh.glb`
- Textures: `public/assets/textures/character/shemagh/`
- Preview: `public/assets/models/character/previews/shemagh.png`

## Geometry and attachment

30 cubes, 360 triangles, 3 materials.

Follows: `attach_neck`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `cloth_woven`  | 32×32  |
| `cloth_fold`   | 32×32  |
| `cloth_fringe` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 5. Overlapping: `gas-mask`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `back-plate`, `ballistic-vest`, `binoculars`, `chest-rig`, `combat-shirt`, `custom-logo-patch`, `dog-tags`, `field-jacket`, `gas-mask`, `hoodie`, `hydration-pack`, `name-tape`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `radio-unit`, `rain-poncho`, `rank-chevron`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
