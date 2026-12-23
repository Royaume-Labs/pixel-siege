# Hydration pack — `hydration-pack`

Slot: back (catalogue section 13).

- Source: `public/assets/models/character/sources/hydration-pack.bbmodel`
- Export: `public/assets/models/character/hydration-pack.glb`
- Textures: `public/assets/textures/character/hydration-pack/`
- Preview: `public/assets/models/character/previews/hydration-pack.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `chest`.

Child nodes: `mount_bedroll`, `mount_shovel`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `nylon_coyote` | 32×32  |
| `web_coyote`   | 32×32  |
| `rubber`       | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 9. All clear.

Cannot be worn with: `back-plate`.

## Bodies

Registered in `character-equipment.js`; fits the female body with the shared model. Worn previews:
`public/assets/models/character/previews/worn/hydration-pack-male.png` and
`hydration-pack-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
