# Tactical belt — `tactical-belt`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/tactical-belt.bbmodel`
- Export: `public/assets/models/character/tactical-belt.glb`
- Textures: `public/assets/textures/character/tactical-belt/`
- Preview: `public/assets/models/character/previews/tactical-belt.png`

## Geometry and attachment

10 cubes, 120 triangles, 4 materials.

Follows: `hips`.

Child nodes: `mount_pouch_front_right`, `mount_pouch_front_left`, `mount_side_right`, `mount_side_left`, `mount_back_right`, `mount_back_left`.

## Materials

| Material    | Bitmap |
| ----------- | ------ |
| `web_dark`  | 32×32  |
| `polymer`   | 32×32  |
| `gunmetal`  | 32×32  |
| `web_olive` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/tactical-belt-male.png` and
`tactical-belt-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
