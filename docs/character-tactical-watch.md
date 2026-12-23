# Tactical watch — `tactical-watch`

Slot: arms (catalogue section 6).

- Source: `public/assets/models/character/sources/tactical-watch.bbmodel`
- Export: `public/assets/models/character/tactical-watch.glb`
- Textures: `public/assets/textures/character/tactical-watch/`
- Preview: `public/assets/models/character/previews/tactical-watch.png`

## Geometry and attachment

7 cubes, 84 triangles, 4 materials.

Follows: `hand_left`.

## Materials

| Material   | Bitmap |
| ---------- | ------ |
| `rubber`   | 32×32  |
| `gunmetal` | 32×32  |
| `glass`    | 8×8    |
| `polymer`  | 32×32  |

## Compatibility

Rules and method: `docs/character-equipment-compatibility.md` (rest pose).

Neighbours required by the catalogue: 10. All clear.

Cannot be worn with: nothing outside its own slot.

## Bodies

Registered in `character-equipment.js`; has its own female fit in `models/character/female/`. Worn previews:
`public/assets/models/character/previews/worn/tactical-watch-male.png` and
`tactical-watch-female.png`.

## Open items

- In-game FPS and TPS verification of this item, and motion checks.
- Built in Blockbench through the local bridge, driven by a script.
