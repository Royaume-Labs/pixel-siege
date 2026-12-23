# Tactical jacket — `tactical-jacket`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/tactical-jacket.bbmodel`
- Export: `public/assets/models/character/tactical-jacket.glb`
- Textures: `public/assets/textures/character/tactical-jacket/`
- Preview: `public/assets/models/character/previews/tactical-jacket.png`

## Geometry and attachment

30 cubes, 360 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`, `mount_patch_arm_right`, `mount_patch_arm_left`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `charcoal`   | 32×32  |
| `nylon_dark` | 32×32  |
| `web_dark`   | 32×32  |
| `gunmetal`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/tactical-jacket-male.png` and
`tactical-jacket-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
