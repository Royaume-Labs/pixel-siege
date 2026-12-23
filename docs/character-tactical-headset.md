# Tactical headset — `tactical-headset`

Source: `public/assets/models/character/sources/tactical-headset.bbmodel`
Export: `public/assets/models/character/tactical-headset.glb`
Textures: `public/assets/textures/character/tactical-headset/`
Preview: `public/assets/models/character/previews/tactical-headset.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial
elements), fourth entry. Slot: `head`, mount: `attach_head_ears` at
`(0, 1.665, 0)`.

## Geometry

- 42 cubes built in Blockbench in one group `attach_head_ears` (origin
  `0, 1.665, 0`), exported as 504 triangles in four primitives (one per
  material).
- World bounds `[-0.162, 1.570, -0.172]` to `[0.162, 1.816, 0.086]` (m):
  local bounds around the mount x ±0.162, y −0.095 to +0.151, z −0.172 to
  +0.086.
- Ear cups: 4 cushions per side (`ear_cushion_top/bottom/front/back_left/right`,
  x ±0.107–0.128) clipped to the ear line, wrapped by `ear_cup_shell_*`,
  `ear_cup_rim_*`, `ear_cup_cap_*`, with `ear_cup_vent_*` grilles and
  `ear_cup_bolt_*` on the outer shell (x ±0.128–0.152).
- Controls (right cup): `volume_wheel` (x 0.152–0.160, y 1.622–1.642,
  z 0.030–0.050) and the `status_led` (x 0.152–0.154, y 1.694–1.702,
  z −0.014 to −0.002).
- Headband (`polymer_dark`): `band_arm_*`, `band_shoulder_*`, `band_curve_*`,
  `band_top_*` and `band_top_center` arc over the crown at y 1.800–1.816,
  2 mm above the balaclava seam; `cup_yoke_*`, `band_slider_*` and
  `band_rivet_*` in `metal_steel` link the cups to the slider arms, with two
  `band_pad_*` foam pads under the top of the band.
- Microphone boom (left side, `metal_steel`): `mic_pivot` at the left cup
  (x −0.148 to −0.130, y 1.608–1.630, z −0.080 to −0.058), then `boom_1`,
  `boom_2`, `boom_3` stepping down and forward to z −0.150, ending in the
  `mic_windscreen` foam ball at x −0.094 to −0.064, y 1.570–1.596,
  z −0.172 to −0.142, in front of the mouth and ahead of the face mask.

## Textures and UVs

| Material / texture | Bitmap               | Size  | Use                                             |
| ------------------ | -------------------- | ----- | ----------------------------------------------- |
| `cushion_fabric`   | `cushion-fabric.png` | 32×32 | ear cushions, band pads and windscreen foam     |
| `polymer_dark`     | `polymer-dark.png`   | 32×32 | ear cup shells, rims, caps and headband         |
| `metal_steel`      | `metal-steel.png`    | 32×32 | grilles, bolts, yokes, sliders, mic boom, wheel |
| `led_green`        | `led-green.png`      | 32×32 | status LED on the right cup (mapped full)       |

- Explicit UV rectangle per face at about 32 texels per metre (LED mapped over
  the whole 32×32 bitmap); nearest filtering and clamp-to-edge wrapping,
  bitmaps embedded in the `.glb`.
- Variants: none declared yet (texture swaps on the same model).

## Mount and export structure

```text
tactical-headset (root, extras.attachPoint = attach_head_ears)
└─ attach_head_ears (translation 0, 1.665, 0, extras.attachPoint = attach_head_ears)
   └─ tactical-headset-mesh (4 primitives: cushion_fabric, polymer_dark, metal_steel, led_green)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_TACTICAL_HEADSET` → `models/character/tactical-headset.glb`
  in `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `tactical-headset`, slot `head`
  (capacity 1), attach point `attach_head_ears`.
- It sits in `head`, so it coexists with the `face` slot (`balaclava`,
  `face-mask`): `{ face: 'balaclava', head: 'tactical-headset' }` validates.
- `conflictsWith: ['tactical-goggles', 'gas-mask']`: the goggles occupy the
  same `head` slot and their strap crosses the ear cushions, and the
  full-face respirator of section 2 replaces the head gear
  (`docs/character-catalogue.md`).

## Compatibility

- Base head: clears the skull, face and ear boxes; cushions sit at x ±0.107
  against the ears at ±0.097, and the boom stays in front of the face
  (z ≤ −0.116 below y 1.630).
- Balaclava: the band runs at y 1.800–1.816 above the balaclava crown seam,
  the cups clear the side panels (x 0.106), and the boom ends at z −0.142,
  ahead of the balaclava face panel.
- Face mask: 2 mm clearance in front of `mask_body` (boom and windscreen stay
  at z ≤ −0.142).
- Tactical goggles: 6 declared AABB overlaps between the ear cushions
  (`ear_cushion_top_left/right`, `ear_cushion_back_left/right`) and the goggle
  strap (`strap_temple_*`, `strap_corner_*`), handled by the `conflictsWith`
  entry and the capacity 1 of the `head` slot.
- Helmets (section 3): the band tops out at y 1.816 over `attach_head_ears`,
  below the helmet shell envelope; the boom is the only forward part.
- Z-fighting audit: 0 AABB overlap against `character-base`, `balaclava` and
  `face-mask`; `check_model` reports no coplanar overlap, only the
  `side_name_on_centred_part` false positives already seen on the other
  equipment models.

## Open items

- In-game FPS and TPS verification: same blocker as `balaclava`,
  `face-mask` and `tactical-goggles`, no equipment runtime mounts models on a
  `CharacterRig` yet, so the catalogue item "Registered in the slot system,
  FPS and TPS tested in game" stays unticked.
