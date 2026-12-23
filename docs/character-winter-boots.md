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

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 4. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/winter-boots-male.png` and
`winter-boots-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
