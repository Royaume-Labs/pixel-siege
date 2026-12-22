# Side plates — `side-plates`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/side-plates.bbmodel`
- Export: `public/assets/models/character/side-plates.glb`
- Textures: `public/assets/textures/character/side-plates/`
- Preview: `public/assets/models/character/previews/side-plates.png`

## Geometry and attachment

8 cubes, 96 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `plate_dark`  | 32×32  |
| `nylon_olive` | 32×32  |
| `web_olive`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 7. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
