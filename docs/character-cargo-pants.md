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

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/cargo-pants-male.png` and
`cargo-pants-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
