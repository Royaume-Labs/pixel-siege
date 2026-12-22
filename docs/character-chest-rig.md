# Chest rig — `chest-rig`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/chest-rig.bbmodel`
- Export: `public/assets/models/character/chest-rig.glb`
- Textures: `public/assets/textures/character/chest-rig/`
- Preview: `public/assets/models/character/previews/chest-rig.png`

## Geometry and attachment

20 cubes, 240 triangles, 3 materials.

Follows: `chest`.

Child nodes: `mount_radio`, `mount_patch_front`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 6. Overlapping: `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `ballistic-vest`, `binoculars`, `combat-shirt`, `elbow-pads`, `field-jacket`, `gas-mask`, `hoodie`, `hydration-pack`, `military-helmet`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `radio-unit`, `rain-poncho`, `shemagh`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
