# Combat shirt — `combat-shirt`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/combat-shirt.bbmodel`
- Export: `public/assets/models/character/combat-shirt.glb`
- Textures: `public/assets/textures/character/combat-shirt/`
- Preview: `public/assets/models/character/previews/combat-shirt.png`

## Geometry and attachment

26 cubes, 312 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`, `mount_patch_arm_right`, `mount_patch_arm_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `olive`         | 32×32  |
| `camo_woodland` | 32×32  |
| `nylon_dark`    | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
