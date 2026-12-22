# Fingerless gloves — `fingerless-gloves`

Slot: hands (catalogue section 7).

- Source: `public/assets/models/character/sources/fingerless-gloves.bbmodel`
- Export: `public/assets/models/character/fingerless-gloves.glb`
- Textures: `public/assets/textures/character/fingerless-gloves/`
- Preview: `public/assets/models/character/previews/fingerless-gloves.png`

## Geometry and attachment

18 cubes, 216 triangles, 3 materials.

Follows: `hand_right`, `f_index_1_right`, `f_middle_1_right`, `f_ring_1_right`, `f_pinky_1_right`, `thumb_1_right`, `hand_left`, `f_index_1_left`, `f_middle_1_left`, `f_ring_1_left`, `f_pinky_1_left`, `thumb_1_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `leather_brown` | 32×32  |
| `leather_dark`  | 32×32  |
| `brass`         | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 1. None overlaps.

All overlapping assets: `combat-shirt`, `field-jacket`, `hard-knuckle-gloves`, `holster`, `hoodie`, `knife-sheath`, `paracord-bracelet`, `tactical-gloves`, `tactical-jacket`, `tactical-watch`, `thermal-sweater`, `utility-pouch`, `winter-gloves`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
