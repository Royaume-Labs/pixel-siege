# Groin and abdominal protector — `groin-protector`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/groin-protector.bbmodel`
- Export: `public/assets/models/character/groin-protector.glb`
- Textures: `public/assets/textures/character/groin-protector/`
- Preview: `public/assets/models/character/previews/groin-protector.png`

## Geometry and attachment

8 cubes, 96 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 9. Overlapping: `ballistic-vest`. The compatibility item stays unticked for these.

All overlapping assets: `ballistic-vest`, `carabiners`, `magazine-pouches`, `rain-poncho`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
