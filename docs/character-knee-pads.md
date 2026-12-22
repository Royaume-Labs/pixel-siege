# Knee pads — `knee-pads`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/knee-pads.bbmodel`
- Export: `public/assets/models/character/knee-pads.glb`
- Textures: `public/assets/textures/character/knee-pads/`
- Preview: `public/assets/models/character/previews/knee-pads.png`

## Geometry and attachment

22 cubes, 264 triangles, 3 materials.

Follows: `leg_lower_right`, `leg_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `nylon_dark`    | 32×32  |
| `polymer_olive` | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 3. Overlapping: `combat-pants`, `cargo-pants`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-pants`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
