# Helmet cover — `helmet-cover`

Slot: head (catalogue section 3).

- Source: `public/assets/models/character/sources/helmet-cover.bbmodel`
- Export: `public/assets/models/character/helmet-cover.glb`
- Textures: `public/assets/textures/character/helmet-cover/`
- Preview: `public/assets/models/character/previews/helmet-cover.png`

## Geometry and attachment

57 cubes, 684 triangles, 2 materials.

Follows: `attach_head`.

## Materials

| Material        | Bitmap |
| --------------- | ------ |
| `camo_woodland` | 32×32  |
| `web_olive`     | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 2. All clear.

Cannot be worn with: `baby-bonnet-propeller`, `bandana`, `beanie`, `beret`, `field-hat`, `gas-mask`, `military-cap`, `night-vision-goggles`, `tactical-goggles`, `tactical-headset`, `traffic-cone-hat`, `ushanka`.

## Bodies

Registered in `character-equipment.ts`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/helmet-cover-male.png` and
`helmet-cover-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
