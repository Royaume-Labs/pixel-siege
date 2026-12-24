# Hoodie — `hoodie`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/hoodie.bbmodel`
- Export: `public/assets/models/character/hoodie.glb`
- Textures: `public/assets/textures/character/hoodie/`
- Preview: `public/assets/models/character/previews/hoodie.png`

## Geometry and attachment

30 cubes, 360 triangles, 3 materials.

Follows: `chest`, `spine`, `hips`, `arm_upper_right`, `arm_upper_left`, `arm_lower_right`, `arm_lower_left`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`, `mount_patch_arm_right`, `mount_patch_arm_left`.

## Materials

| Material    | Bitmap |
| ----------- | ------ |
| `grey`      | 32×32  |
| `charcoal`  | 32×32  |
| `cord_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: `neck-protector`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/hoodie-male.png` and
`hoodie-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
