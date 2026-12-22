# Light shoes — `light-shoes`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/light-shoes.bbmodel`
- Export: `public/assets/models/character/light-shoes.glb`
- Textures: `public/assets/textures/character/light-shoes/`
- Preview: `public/assets/models/character/previews/light-shoes.png`

## Geometry and attachment

18 cubes, 216 triangles, 3 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material    | Bitmap |
| ----------- | ------ |
| `charcoal`  | 32×32  |
| `white`     | 32×32  |
| `cord_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
