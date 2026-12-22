# Hoodie — `hoodie`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/hoodie.bbmodel`
- Export: `public/assets/models/character/hoodie.glb`
- Textures: `public/assets/textures/character/hoodie/`
- Preview: `public/assets/models/character/previews/hoodie.png`

## Geometry and attachment

30 cubes, 360 triangles, 3 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

## Materials

| Material    | Bitmap |
| ----------- | ------ |
| `grey`      | 32×32  |
| `charcoal`  | 32×32  |
| `cord_dark` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `assault-backpack`, `back-plate`, `balaclava`, `ballistic-vest`, `cargo-pants`, `chest-rig`, `combat-pants`, `combat-shirt`, `combat-shorts`, `dog-tags`, `elbow-pads`, `field-jacket`, `fingerless-gloves`, `flag-patch`, `folding-shovel`, `forearm-guards`, `gas-mask`, `hard-knuckle-gloves`, `holster`, `hydration-pack`, `id-holder`, `knife-sheath`, `military-helmet`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `rain-poncho`, `reflective-band`, `shemagh`, `side-plates`, `t-shirt`, `tactical-gloves`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`, `thigh-pads`, `unit-patch`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
