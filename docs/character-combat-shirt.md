# Combat shirt — `combat-shirt`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/combat-shirt.bbmodel`
- Export: `public/assets/models/character/combat-shirt.glb`
- Textures: `public/assets/textures/character/combat-shirt/`
- Preview: `public/assets/models/character/previews/combat-shirt.png`

## Geometry and attachment

26 cubes, 312 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `olive`         | 32×32  |
| `camo_woodland` | 32×32  |
| `nylon_dark`    | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `plate-carrier`, `ballistic-vest`, `chest-rig`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `balaclava`, `ballistic-vest`, `cargo-pants`, `chest-rig`, `combat-pants`, `combat-shorts`, `dog-tags`, `elbow-pads`, `field-jacket`, `fingerless-gloves`, `flag-patch`, `forearm-guards`, `gas-mask`, `hard-knuckle-gloves`, `holster`, `hoodie`, `knife-sheath`, `neck-gaiter`, `plate-carrier`, `rain-poncho`, `reflective-band`, `shemagh`, `side-plates`, `t-shirt`, `tactical-gloves`, `tactical-jacket`, `thermal-sweater`, `unit-patch`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
