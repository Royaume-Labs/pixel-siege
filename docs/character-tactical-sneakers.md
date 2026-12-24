# Tactical sneakers — `tactical-sneakers`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/tactical-sneakers.bbmodel`
- Export: `public/assets/models/character/tactical-sneakers.glb`
- Textures: `public/assets/textures/character/tactical-sneakers/`
- Preview: `public/assets/models/character/previews/tactical-sneakers.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `rubber_tan`   | 32×32  |
| `cord_dark`    | 32×32  |
| `leather_dark` | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/tactical-sneakers-male.png` and
`tactical-sneakers-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
