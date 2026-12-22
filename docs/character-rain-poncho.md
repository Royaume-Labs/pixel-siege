# Rain poncho — `rain-poncho`

Slot: torso (catalogue section 4).

- Source: `public/assets/models/character/sources/rain-poncho.bbmodel`
- Export: `public/assets/models/character/rain-poncho.glb`
- Textures: `public/assets/textures/character/rain-poncho/`
- Preview: `public/assets/models/character/previews/rain-poncho.png`

## Geometry and attachment

18 cubes, 216 triangles, 4 materials.

Follows: `chest`, `spine`, `hips`.

## Materials

| Material      | Bitmap |
| ------------- | ------ |
| `nylon_olive` | 32×32  |
| `nylon_dark`  | 32×32  |
| `brass`       | 32×32  |
| `cord_dark`   | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 4. Overlapping: `assault-backpack`, `hydration-pack`, `radio-backpack`, `patrol-pack`. The compatibility item stays unticked for these.

All overlapping assets: `assault-backpack`, `back-plate`, `balaclava`, `ballistic-vest`, `bedroll`, `binoculars`, `canteen`, `carabiners`, `chest-rig`, `combat-shirt`, `custom-logo-patch`, `decorative-grenade`, `dog-tags`, `dump-pouch`, `field-jacket`, `folding-shovel`, `gas-mask`, `groin-protector`, `hoodie`, `hydration-pack`, `magazine-pouches`, `military-helmet`, `name-tape`, `neck-gaiter`, `neck-protector`, `patrol-pack`, `plate-carrier`, `radio-backpack`, `rank-chevron`, `shemagh`, `shoulder-pads`, `t-shirt`, `tactical-belt`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`, `tourniquet-pouch`, `unit-patch`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
