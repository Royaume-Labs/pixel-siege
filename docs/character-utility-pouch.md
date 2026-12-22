# Utility pouch — `utility-pouch`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/utility-pouch.bbmodel`
- Export: `public/assets/models/character/utility-pouch.glb`
- Textures: `public/assets/textures/character/utility-pouch/`
- Preview: `public/assets/models/character/previews/utility-pouch.png`

## Geometry and attachment

4 cubes, 48 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
