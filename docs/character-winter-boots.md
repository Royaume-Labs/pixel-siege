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

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 4. Overlapping: `combat-pants`, `cargo-pants`, `gaiters`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-boots`, `combat-pants`, `flip-flops`, `gaiters`, `light-shoes`, `reflective-band`, `shin-guards`, `tactical-sneakers`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
