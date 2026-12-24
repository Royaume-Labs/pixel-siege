# Decorative grenade — `decorative-grenade`

Slot: belt and accessories (catalogue section 8).

- Source: `public/assets/models/character/sources/decorative-grenade.bbmodel`
- Export: `public/assets/models/character/decorative-grenade.glb`
- Textures: `public/assets/textures/character/decorative-grenade/`
- Preview: `public/assets/models/character/previews/decorative-grenade.png`

## Geometry and attachment

7 cubes, 84 triangles, 4 materials.

Follows: `hips`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `polymer_olive` | 32×32  |
| `gunmetal`      | 32×32  |
| `brass`         | 32×32  |
| `web_dark`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: `carabiners`.

## Bodies

Registered in `character-equipment.ts`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/decorative-grenade-male.png` and
`decorative-grenade-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
