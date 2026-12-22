# Holster — `holster`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/holster.bbmodel`
- Export: `public/assets/models/character/holster.glb`
- Textures: `public/assets/textures/character/holster/`
- Preview: `public/assets/models/character/previews/holster.png`

## Geometry and attachment

9 cubes, 108 triangles, 4 materials.

Follows: `leg_upper_right`.

## Materials

| Material     | Bitmap |
| ------------ | ------ |
| `polymer`    | 32×32  |
| `nylon_dark` | 32×32  |
| `web_dark`   | 32×32  |
| `gunmetal`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
