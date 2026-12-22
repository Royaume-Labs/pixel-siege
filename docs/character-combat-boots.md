# Combat boots — `combat-boots`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/combat-boots.bbmodel`
- Export: `public/assets/models/character/combat-boots.glb`
- Textures: `public/assets/textures/character/combat-boots/`
- Preview: `public/assets/models/character/previews/combat-boots.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `leather_tan`   | 32×32  |
| `rubber`        | 32×32  |
| `cord_dark`     | 32×32  |
| `leather_brown` | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `combat-pants`, `cargo-pants`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-pants`, `flip-flops`, `gaiters`, `light-shoes`, `shin-guards`, `tactical-sneakers`, `winter-boots`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
