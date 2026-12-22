# Field jacket — `field-jacket`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/field-jacket.bbmodel`
- Export: `public/assets/models/character/field-jacket.glb`
- Textures: `public/assets/textures/character/field-jacket/`
- Preview: `public/assets/models/character/previews/field-jacket.png`

## Geometry and attachment

37 cubes, 444 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`, `mount_patch_arm_right`, `mount_patch_arm_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `olive_dark`   | 32×32  |
| `polymer`      | 32×32  |
| `web_olive`    | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
