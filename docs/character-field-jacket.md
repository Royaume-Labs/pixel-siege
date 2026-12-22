# Field jacket — `field-jacket`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/field-jacket.bbmodel`
- Export: `public/assets/models/character/field-jacket.glb`
- Textures: `public/assets/textures/character/field-jacket/`
- Preview: `public/assets/models/character/previews/field-jacket.png`

## Geometry and attachment

37 cubes, 444 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `olive_dark`   | 32×32  |
| `polymer`      | 32×32  |
| `web_olive`    | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `back-plate`, `balaclava`, `ballistic-vest`, `cargo-pants`, `chest-rig`, `combat-pants`, `combat-shirt`, `combat-shorts`, `dog-tags`, `elbow-pads`, `face-mask`, `fingerless-gloves`, `flag-patch`, `forearm-guards`, `gas-mask`, `hard-knuckle-gloves`, `holster`, `hoodie`, `id-holder`, `knife-sheath`, `magazine-pouches`, `neck-gaiter`, `neck-protector`, `plate-carrier`, `rain-poncho`, `reflective-band`, `shemagh`, `side-plates`, `t-shirt`, `tactical-gloves`, `tactical-jacket`, `thermal-sweater`, `thigh-pads`, `unit-patch`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
