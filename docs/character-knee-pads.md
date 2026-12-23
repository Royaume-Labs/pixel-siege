# Knee pads — `knee-pads`

Slot: knees and legs (catalogue section 11).

- Source: `public/assets/models/character/sources/knee-pads.bbmodel`
- Export: `public/assets/models/character/knee-pads.glb`
- Textures: `public/assets/textures/character/knee-pads/`
- Preview: `public/assets/models/character/previews/knee-pads.png`

## Geometry and attachment

22 cubes, 264 triangles, 3 materials.

Follows: `leg_lower_right`, `leg_lower_left`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `nylon_dark`    | 32×32  |
| `polymer_olive` | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 3. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/knee-pads-male.png` and
`knee-pads-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
