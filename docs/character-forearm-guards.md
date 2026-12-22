# Forearm guards — `forearm-guards`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/forearm-guards.bbmodel`
- Export: `public/assets/models/character/forearm-guards.glb`
- Textures: `public/assets/textures/character/forearm-guards/`
- Preview: `public/assets/models/character/previews/forearm-guards.png`

## Geometry and attachment

22 cubes, 264 triangles, 3 materials.

Follows: `arm_lower_right`, `arm_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `web_dark`      | 32×32  |
| `polymer`       | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: `id-holder`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
