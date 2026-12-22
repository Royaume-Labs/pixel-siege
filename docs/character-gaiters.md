# Gaiters — `gaiters`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/gaiters.bbmodel`
- Export: `public/assets/models/character/gaiters.glb`
- Textures: `public/assets/textures/character/gaiters/`
- Preview: `public/assets/models/character/previews/gaiters.png`

## Geometry and attachment

16 cubes, 192 triangles, 4 materials.

Follows: `leg_lower_right`, `leg_lower_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_khaki` | 32×32  |
| `web_dark`     | 32×32  |
| `brass`        | 32×32  |
| `leather_dark` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 7. Overlapping: `combat-pants`, `cargo-pants`, `combat-boots`, `tactical-sneakers`, `light-shoes`, `winter-boots`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-boots`, `combat-pants`, `light-shoes`, `reflective-band`, `shin-guards`, `tactical-sneakers`, `winter-boots`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
