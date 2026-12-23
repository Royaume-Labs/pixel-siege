# Neck gaiter — `neck-gaiter`

Slot: head / face / neck (catalogue section 2).

- Source: `public/assets/models/character/sources/neck-gaiter.bbmodel`
- Export: `public/assets/models/character/neck-gaiter.glb`
- Textures: `public/assets/textures/character/neck-gaiter/`
- Preview: `public/assets/models/character/previews/neck-gaiter.png`

## Geometry and attachment

38 cubes, 456 triangles, 5 materials.

Follows: `attach_neck`.

Child nodes: `gaiter_upper`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `fleece_olive`  | 32×32  |
| `fleece_crease` | 32×32  |
| `rib_olive`     | 32×32  |
| `cord_dark`     | 32×32  |
| `polymer_dark`  | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 8. All clear.

Cannot be worn with: `baby-bonnet-propeller`, `balaclava`, `face-mask`, `gas-mask`.

## Clips

`gaiter_pull_down`.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/neck-gaiter-male.png` and
`neck-gaiter-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
