# Carabiners — `carabiners`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/carabiners.bbmodel`
- Export: `public/assets/models/character/carabiners.glb`
- Textures: `public/assets/textures/character/carabiners/`
- Preview: `public/assets/models/character/previews/carabiners.png`

## Geometry and attachment

10 cubes, 120 triangles, 3 materials.

Follows: `hips`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `steel`    | 32×32  |
| `gunmetal` | 32×32  |
| `web_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: `decorative-grenade`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
