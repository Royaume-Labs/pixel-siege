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

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `combat-pants`, `cargo-pants`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-boots`, `combat-pants`, `flip-flops`, `gaiters`, `light-shoes`, `winter-boots`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
