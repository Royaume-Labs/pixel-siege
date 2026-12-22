# Ballistic vest — `ballistic-vest`

Slot: vest and protections (catalogue section 5).

- Source: `public/assets/models/character/sources/ballistic-vest.bbmodel`
- Export: `public/assets/models/character/ballistic-vest.glb`
- Textures: `public/assets/textures/character/ballistic-vest/`
- Preview: `public/assets/models/character/previews/ballistic-vest.png`

## Geometry and attachment

19 cubes, 228 triangles, 4 materials.

Follows: `chest`, `spine`.

## Materials

| Material       | Bitmap |
| -------------- | ------ |
| `canvas_olive` | 32×32  |
| `plate`        | 32×32  |
| `web_dark`     | 32×32  |
| `polymer`      | 32×32  |

## Compatibility

Axis-aligned cube overlap audit (more than 1.5 mm on all three axes) against every
equipment source. It is a static test in the rest pose.

Neighbours required by the catalogue: 6. Overlapping: `t-shirt`, `combat-shirt`, `field-jacket`, `tactical-jacket`, `hoodie`, `thermal-sweater`. The compatibility item stays unticked for these.

All overlapping assets: `armband`, `baby-bonnet-propeller`, `back-plate`, `balaclava`, `binoculars`, `cargo-pants`, `chest-rig`, `combat-pants`, `combat-shirt`, `combat-shorts`, `custom-logo-patch`, `dog-tags`, `elbow-pads`, `field-jacket`, `folding-shovel`, `forearm-guards`, `gas-mask`, `groin-protector`, `hoodie`, `hydration-pack`, `military-helmet`, `name-tape`, `neck-gaiter`, `neck-protector`, `plate-carrier`, `radio-unit`, `rain-poncho`, `rank-chevron`, `reflective-band`, `shemagh`, `t-shirt`, `tactical-helmet`, `tactical-jacket`, `thermal-sweater`, `tourniquet-pouch`.

## Open items

- Slot registration in `src/` and in-game FPS/TPS verification: out of scope for
  asset production, no equipment runtime exists yet.
- Built in Blockbench through the local bridge, driven by a script.
