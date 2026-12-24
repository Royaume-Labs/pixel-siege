# Radio backpack — `radio-backpack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/radio-backpack.bbmodel`
- Export: `public/assets/models/character/radio-backpack.glb`
- Textures: `public/assets/textures/character/radio-backpack/`
- Preview: `public/assets/models/character/previews/radio-backpack.png`

## Geometry and attachment

26 cubes, 312 triangles, 5 materials.

Follows: `chest`.

Child nodes: `mount_bedroll`, `mount_shovel`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `gunmetal`      | 32×32  |
| `rubber`        | 32×32  |
| `web_dark`      | 32×32  |
| `glass`         | 8×8    |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: `back-plate`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/radio-backpack-male.png` and
`radio-backpack-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
