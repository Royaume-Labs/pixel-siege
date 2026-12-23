# Combat pants — `combat-pants`

Slot: legs (catalogue section 10).

- Source: `public/assets/models/character/sources/combat-pants.bbmodel`
- Export: `public/assets/models/character/combat-pants.glb`
- Textures: `public/assets/textures/character/combat-pants/`
- Preview: `public/assets/models/character/previews/combat-pants.png`

## Geometry and attachment

21 cubes, 252 triangles, 3 materials.

Follows: `hips`, `leg_upper_right`, `leg_upper_left`, `leg_lower_right`, `leg_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `olive`         | 32×32  |
| `olive_dark`    | 32×32  |
| `camo_woodland` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 1. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/combat-pants-male.png` and
`combat-pants-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
