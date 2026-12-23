# Ballistic vest — `ballistic-vest`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/ballistic-vest.bbmodel`
- Export: `public/assets/models/character/ballistic-vest.glb`
- Textures: `public/assets/textures/character/ballistic-vest/`
- Preview: `public/assets/models/character/previews/ballistic-vest.png`

## Geometry and attachment

19 cubes, 228 triangles, 4 materials.

Follows: `chest`, `spine`.

Child nodes: `mount_patch_chest_right`, `mount_patch_chest_left`, `mount_patch_name`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 6. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/ballistic-vest-male.png` and
`ballistic-vest-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
