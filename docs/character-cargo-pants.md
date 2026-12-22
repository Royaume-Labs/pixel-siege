# Cargo pants — `cargo-pants`

Slot: legs (catalogue section 10).

- Source: `public/assets/models/character/sources/cargo-pants.bbmodel`
- Export: `public/assets/models/character/cargo-pants.glb`
- Textures: `public/assets/textures/character/cargo-pants/`
- Preview: `public/assets/models/character/previews/cargo-pants.png`

## Geometry and attachment

21 cubes, 252 triangles, 3 materials.

Follows: `hips`, `leg_upper_right`, `leg_upper_left`, `leg_lower_right`, `leg_lower_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_khaki` | 32×32  |
| `brown`        | 32×32  |
| `sand`         | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 1. Overlapping: `knee-pads`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `combat-boots`, `combat-pants`, `combat-shirt`, `combat-shorts`, `field-jacket`, `gaiters`, `holster`, `hoodie`, `knee-pads`, `knife-sheath`, `reflective-band`, `shin-guards`, `t-shirt`, `tactical-jacket`, `tactical-sneakers`, `thermal-sweater`, `thigh-pads`, `winter-boots`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
