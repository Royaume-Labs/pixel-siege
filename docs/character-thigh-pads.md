# Thigh protection pads — `thigh-pads`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/thigh-pads.bbmodel`
- Export: `public/assets/models/character/thigh-pads.glb`
- Textures: `public/assets/textures/character/thigh-pads/`
- Preview: `public/assets/models/character/previews/thigh-pads.png`

## Geometry and attachment

14 cubes, 168 triangles, 3 materials.

Follows: `leg_upper_right`, `leg_upper_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 4. Overlapping: `combat-pants`, `cargo-pants`, `combat-shorts`, `holster`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-pants`, `combat-shorts`, `field-jacket`, `holster`, `hoodie`, `knife-sheath`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
