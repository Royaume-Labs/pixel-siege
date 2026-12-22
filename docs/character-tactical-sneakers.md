# Tactical sneakers — `tactical-sneakers`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/tactical-sneakers.bbmodel`
- Export: `public/assets/models/character/tactical-sneakers.glb`
- Textures: `public/assets/textures/character/tactical-sneakers/`
- Preview: `public/assets/models/character/previews/tactical-sneakers.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `rubber_tan`   | 32×32  |
| `cord_dark`    | 32×32  |
| `leather_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
