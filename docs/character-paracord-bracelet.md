# Paracord bracelet — `paracord-bracelet`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/paracord-bracelet.bbmodel`
- Export: `public/assets/models/character/paracord-bracelet.glb`
- Textures: `public/assets/textures/character/paracord-bracelet/`
- Preview: `public/assets/models/character/previews/paracord-bracelet.png`

## Geometry and attachment

9 cubes, 108 triangles, 3 materials.

Follows: `hand_right`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `cord_olive`  | 32×32  |
| `cord_orange` | 32×32  |
| `polymer`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `tactical-gloves`, `hard-knuckle-gloves`, `fingerless-gloves`, `winter-gloves`. The compatibility item stays unticked for these.

All overlapping assets: `fingerless-gloves`, `hard-knuckle-gloves`, `tactical-gloves`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
