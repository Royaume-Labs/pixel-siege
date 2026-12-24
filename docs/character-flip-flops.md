# Flip-flops — `flip-flops`

Slot: feet (catalogue section 12).

- Source: `public/assets/models/character/sources/flip-flops.bbmodel`
- Export: `public/assets/models/character/flip-flops.glb`
- Textures: `public/assets/textures/character/flip-flops/`
- Preview: `public/assets/models/character/previews/flip-flops.png`

## Geometry and attachment

14 cubes, 168 triangles, 2 materials.

Follows: `foot_right`, `foot_left`, `toe_right`, `toe_left`.

Replaces the base `character-base-feet` region: the future runtime should hide it.

## Materials

| Material | Bitmap |
| -------- | ------ |
| `red`    | 32×32  |
| `navy`   | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/flip-flops-male.png` and
`flip-flops-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
