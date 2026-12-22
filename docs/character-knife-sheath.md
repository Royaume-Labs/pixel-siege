# Knife sheath — `knife-sheath`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/knife-sheath.bbmodel`
- Export: `public/assets/models/character/knife-sheath.glb`
- Textures: `public/assets/textures/character/knife-sheath/`
- Preview: `public/assets/models/character/previews/knife-sheath.png`

## Geometry and attachment

11 cubes, 132 triangles, 4 materials.

Follows: `leg_upper_left`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `leather_dark` | 32×32  |
| `web_dark`     | 32×32  |
| `brass`        | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 7. Overlapping: `combat-pants`, `cargo-pants`, `combat-shorts`. The compatibility item stays unticked for these.

All overlapping assets: `cargo-pants`, `combat-pants`, `combat-shirt`, `combat-shorts`, `field-jacket`, `fingerless-gloves`, `hard-knuckle-gloves`, `hoodie`, `id-holder`, `tactical-gloves`, `tactical-jacket`, `tactical-watch`, `thermal-sweater`, `thigh-pads`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
