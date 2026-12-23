# Combat boots — `combat-boots`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/combat-boots.bbmodel`
- Export: `public/assets/models/character/combat-boots.glb`
- Textures: `public/assets/textures/character/combat-boots/`
- Preview: `public/assets/models/character/previews/combat-boots.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `leather_tan`   | 32×32  |
| `rubber`        | 32×32  |
| `cord_dark`     | 32×32  |
| `leather_brown` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/combat-boots-male.png` and
`combat-boots-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
