# Combat pants — `combat-pants`

Slot: legs (catalogue section 10).

- Source: `public/assets/models/character/sources/combat-pants.bbmodel`
- Export: `public/assets/models/character/combat-pants.glb`
- Textures: `public/assets/textures/character/combat-pants/`
- Preview: `public/assets/models/character/previews/combat-pants.png`

## Geometry and attachment

21 cubes, 252 triangles, 3 materials.

Follows: `hips`, `leg_upper_right`, `leg_upper_left`, `leg_lower_right`, `leg_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `olive`         | 32×32  |
| `olive_dark`    | 32×32  |
| `camo_woodland` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
