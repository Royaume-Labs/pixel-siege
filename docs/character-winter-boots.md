# Winter boots — `winter-boots`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/winter-boots.bbmodel`
- Export: `public/assets/models/character/winter-boots.glb`
- Textures: `public/assets/textures/character/winter-boots/`
- Preview: `public/assets/models/character/previews/winter-boots.png`

## Geometry and attachment

26 cubes, 312 triangles, 5 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_dark`   | 32×32  |
| `rubber`       | 32×32  |
| `cord_dark`    | 32×32  |
| `leather_dark` | 32×32  |
| `fur`          | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 4. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
