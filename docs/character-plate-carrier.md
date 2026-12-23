# Plate carrier — `plate-carrier`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/plate-carrier.bbmodel`
- Export: `public/assets/models/character/plate-carrier.glb`
- Textures: `public/assets/textures/character/plate-carrier/`
- Preview: `public/assets/models/character/previews/plate-carrier.png`

## Geometry and attachment

28 cubes, 336 triangles, 3 materials.

Follows: `chest`.

Child nodes: `mount_patch_front`, `mount_radio`, `mount_back_panel`, `mount_side_left`, `mount_side_right`, `mount_neck`, `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `web_olive`   | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/plate-carrier-male.png` and
`plate-carrier-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
