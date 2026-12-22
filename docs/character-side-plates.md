# Side plates — `side-plates`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/side-plates.bbmodel`
- Export: `public/assets/models/character/side-plates.glb`
- Textures: `public/assets/textures/character/side-plates/`
- Preview: `public/assets/models/character/previews/side-plates.png`

## Geometry and attachment

8 cubes, 96 triangles, 3 materials.

Follows: `chest`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `plate_dark`  | 32×32  |
| `nylon_olive` | 32×32  |
| `web_olive`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 7. Overlapping: `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `combat-shirt`, `elbow-pads`, `field-jacket`, `hoodie`, `reflective-band`, `t-shirt`, `tactical-jacket`, `thermal-sweater`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
