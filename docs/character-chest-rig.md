# Chest rig — `chest-rig`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/chest-rig.bbmodel`
- Export: `public/assets/models/character/chest-rig.glb`
- Textures: `public/assets/textures/character/chest-rig/`
- Preview: `public/assets/models/character/previews/chest-rig.png`

## Geometry and attachment

20 cubes, 240 triangles, 3 materials.

Follows: `chest`.

Child nodes: `mount_radio`, `mount_patch_front`, `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
