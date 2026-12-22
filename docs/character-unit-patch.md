# Unit patch — `unit-patch`

Slot: patches (catalogue section 14).

- Source: `public/assets/models/character/sources/unit-patch.bbmodel`
- Export: `public/assets/models/character/unit-patch.glb`
- Textures: `public/assets/textures/character/unit-patch/`
- Preview: `public/assets/models/character/previews/unit-patch.png`

## Geometry and attachment

2 cubes, 24 triangles, 2 materials.

Follows: `arm_upper_right`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `web_dark` | 32×32  |
| `emblem`   | 8×8    |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

The catalogue names no equipment neighbour for this asset.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
