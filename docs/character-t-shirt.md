# T-shirt — `t-shirt`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/t-shirt.bbmodel`
- Export: `public/assets/models/character/t-shirt.glb`
- Textures: `public/assets/textures/character/t-shirt/`
- Preview: `public/assets/models/character/previews/t-shirt.png`

## Geometry and attachment

19 cubes, 228 triangles, 2 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`, `mount_patch_arm_right`, `mount_patch_arm_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `olive`      | 32×32  |
| `olive_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/t-shirt-male.png` and
`t-shirt-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
