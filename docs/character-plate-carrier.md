# Plate carrier — `plate-carrier`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/plate-carrier.bbmodel`
- Export: `public/assets/models/character/plate-carrier.glb`
- Textures: `public/assets/textures/character/plate-carrier/`
- Preview: `public/assets/models/character/previews/plate-carrier.png`

## Geometry and attachment

28 cubes, 336 triangles, 3 materials.

Follows: `chest`.

Child nodes: `mount_patch_front`, `mount_radio`, `mount_back_panel`, `mount_side_left`, `mount_side_right`, `mount_neck`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `web_olive`   | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 8. Overlapping: `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `ballistic-vest`, `binoculars`, `chest-rig`, `combat-shirt`, `custom-logo-patch`, `dog-tags`, `elbow-pads`, `field-jacket`, `gas-mask`, `hoodie`, `hydration-pack`, `military-helmet`, `name-tape`, `neck-gaiter`, `neck-protector`, `radio-unit`, `rain-poncho`, `rank-chevron`, `reflective-band`, `shemagh`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
