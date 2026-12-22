# Tactical watch — `tactical-watch`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/tactical-watch.bbmodel`
- Export: `public/assets/models/character/tactical-watch.glb`
- Textures: `public/assets/textures/character/tactical-watch/`
- Preview: `public/assets/models/character/previews/tactical-watch.png`

## Geometry and attachment

7 cubes, 84 triangles, 4 materials.

Follows: `hand_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `rubber`   | 32×32  |
| `gunmetal` | 32×32  |
| `glass`    | 8×8    |
| `polymer`  | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 10. Overlapping: `tactical-gloves`, `hard-knuckle-gloves`, `fingerless-gloves`, `winter-gloves`. The compatibility item stays unticked for these.

All overlapping assets: `fingerless-gloves`, `hard-knuckle-gloves`, `knife-sheath`, `tactical-gloves`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
