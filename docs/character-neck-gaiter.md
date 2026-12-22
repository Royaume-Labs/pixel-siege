# Neck gaiter — `neck-gaiter`

Slot: head / face / neck (catalogue section 2).

- Source: `public/assets/models/character/sources/neck-gaiter.bbmodel`
- Export: `public/assets/models/character/neck-gaiter.glb`
- Textures: `public/assets/textures/character/neck-gaiter/`
- Preview: `public/assets/models/character/previews/neck-gaiter.png`

## Geometry and attachment

38 cubes, 456 triangles, 5 materials.

Follows: `attach_neck`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `fleece_olive`  | 32×32  |
| `fleece_crease` | 32×32  |
| `rib_olive`     | 32×32  |
| `cord_dark`     | 32×32  |
| `polymer_dark`  | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `shemagh`, `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `ballistic-vest`, `chest-rig`, `combat-shirt`, `face-mask`, `field-jacket`, `gas-mask`, `hoodie`, `hydration-pack`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `rain-poncho`, `shemagh`, `t-shirt`, `tactical-headset`, `tactical-jacket`, `thermal-sweater`, `ushanka`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
