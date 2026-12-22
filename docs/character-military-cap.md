# Military cap — `military-cap`

Source: `public/assets/models/character/sources/military-cap.bbmodel`
Export: `public/assets/models/character/military-cap.glb`
Textures: `public/assets/textures/character/military-cap/`
Preview: `public/assets/models/character/previews/military-cap.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 3 (Helmets and head
accessories), third entry. Slot: `head`, mount: `attach_head` at
`(0, 1.760, 0)`, the head bone origin shared by the balaclava, the face mask,
the night vision goggles, the gas mask, the military helmet and the tactical
helmet.

## Geometry

- 33 cubes built in one group `attach_head` (origin `0, 1.76, 0`), exported
  as 396 triangles in 6 primitives (one per material).
- World bounds `[-0.128, 1.688, -0.214]` to `[0.128, 1.816, 0.136]` (m): a
  peaked fabric field cap with a fitted headband, a flared flat crown with a
  cloth-covered button, a leather-look peak and a chin strap above it. The
  band rests on the bare head at `y = 1.696`, 4 mm above the top of the ears
  (`ear_left`/`ear_right` top `y = 1.692`), and the front panel sits 2 mm
  ahead of the brow (`face_brow` at `z = -0.120`).
- Crown (`cap_olive`, 15 cubes): three flared rows over the band plus their
  top. `crown_r0_back` (x ±0.112, y 1.752–1.766, z 0.112–0.124),
  `crown_r0_front` (z -0.142 to -0.130) and the side strips
  `crown_r0_left/right` (x ±0.100 to ±0.112); `crown_r1_*`
  (x ±0.108 to ±0.120, y 1.766–1.780, back z 0.118–0.132, front z -0.150 to
  -0.138); `crown_r2_*` (x ±0.112 to ±0.124, y 1.780–1.790, back z 0.122–0.136,
  front z -0.154 to -0.142); the flat deck `crown_deck` (x ±0.124,
  y 1.790–1.798, z -0.154 to 0.136), the raised plateau `crown_raise`
  (x ±0.100, y 1.798–1.804, z -0.130 to 0.112) and the centre seam
  `crown_ridge` (x ±0.009, y 1.804–1.808). The deck starts 10 mm above the
  `character-base` skull top (`head_skull` top `y = 1.780`).
- Headband (`band_olive` + `metal_steel`): `band_back` (x ±0.100,
  y 1.696–1.752, z 0.102–0.116), `band_front` (z -0.134 to -0.122) and the
  side strips `band_left/right` (x ±0.088 to ±0.100). A cloth-covered
  `crown_button` (x ±0.013, y 1.808–1.816, z -0.024 to 0.002) caps the seam,
  and the rear `rear_tab` (x ±0.034, y 1.716–1.744, z 0.116–0.121) carries
  the steel `rear_buckle` (x ±0.015, z 0.121–0.125).
- Peak (`visor_dark`, 3 cubes): stepped slabs projecting from the band front
  face (`z = -0.134`): `visor_root` (x ±0.094, y 1.696–1.712, z -0.164 to
  -0.134), `visor_mid` (x ±0.078, y 1.692–1.706, z -0.190 to -0.164) and
  `visor_tip` (x ±0.056, y 1.688–1.700, z -0.214 to -0.190), each 16 mm lower
  than the one above it.
- Chin strap and hardware (`strap_webbing`, `metal_steel`, `badge_brass`):
  `visor_strap` (x ±0.072, y 1.716–1.730, z -0.142 to -0.134) runs across the
  peak above the brow line, held by the steel
  `visor_strap_button_left/right` (x ±0.072 to ±0.086, y 1.714–1.732,
  z -0.144 to -0.134). Four steel eyelets pierce the crown sides on
  `crown_r2_*`: `vent_left_front`/`vent_right_front` (z -0.064 to -0.048) and
  `vent_left_rear`/`vent_right_rear` (z 0.030–0.046), x ±0.124 to ±0.128,
  y 1.781–1.789. The brass `front_badge` (x ±0.017, y 1.732–1.750,
  z -0.137 to -0.134) is pinned on the headband front, 2 mm above the strap.

## Textures and UVs

| Material / texture | Bitmap              | Size  | Use                                          |
| ------------------ | ------------------- | ----- | -------------------------------------------- |
| `cap_olive`        | `cap-olive.png`     | 32×32 | crown rows, deck, plateau and centre seam    |
| `band_olive`       | `band-olive.png`    | 32×32 | headband panels, cloth button and rear tab   |
| `visor_dark`       | `visor-dark.png`    | 32×32 | peak root, mid and tip                       |
| `strap_webbing`    | `strap-webbing.png` | 32×32 | chin strap across the peak                   |
| `metal_steel`      | `metal-steel.png`   | 32×32 | strap buttons, crown eyelets and rear buckle |
| `badge_brass`      | `badge-brass.png`   | 32×32 | brass badge on the headband front            |

- `cap-olive.png` (olive twill weave, base `#4f5738`), `visor-dark.png`
  (waxed dark leather, base `#2b2d27`) and `badge-brass.png` (engraved brass,
  base `#a8863c`) are new 32×32 pixel-art bitmaps. `band-olive.png`,
  `strap-webbing.png` and `metal-steel.png` are copies, unchanged, of the
  bitmaps already used by `military-helmet/`.
- Explicit UV rectangle per face at 32 texels per metre, nearest filtering
  (`magFilter`/`minFilter` 9728), clamp-to-edge wrapping, bitmaps embedded in
  the `.glb`, no variant declared yet.

## Mount and export structure

```text
military-cap (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ military-cap-mesh (6 primitives: cap_olive, band_olive, visor_dark, strap_webbing, metal_steel, badge_brass)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_MILITARY_CAP` → `models/character/military-cap.glb`
  in `src/game/render/asset-registry.js`.
- Preview rendered from the exported `.glb` with
  `node tools/character/render-character-previews.mjs military-cap`
  (256×256 transparent PNG).

## Slot system registration

- `src/game/data/character-equipment.js`: entry `military-cap`, slot `head`
  (capacity 1, the slot of the helmets, the goggles, the headset and the
  night vision goggles), attach point `attach_head`.
- `conflictsWith: ['balaclava', 'military-helmet', 'tactical-helmet',
'tactical-goggles', 'tactical-headset', 'night-vision-goggles', 'gas-mask']`:
  the fitted band, the flared crown and the peak take the whole skull and the
  brow line, so the cap cannot share the `head` slot with any other head gear.
  The crown also crosses the gas mask harness and the balaclava wrap, see
  below. The symmetric check rejects the pair from either side.
- Compatible, and tested as such: `face-mask` and `shemagh` (0 cube AABB
  overlap each).

## Compatibility

- Base head: 0 cube AABB overlap with the 79 cubes of `character-base`
  (checked on the `.bbmodel` cubes). The band clears the skull by 8 mm on the
  sides (`|x| >= 0.088`), 4 mm at the back (`z >= 0.102`) and 2 mm in front of
  the brow (`face_brow` at `z = -0.120`), its lower edge (`y = 1.696`) passes
  above the ears (`y <= 1.692`), and the crown deck (`y = 1.790`) clears the
  skull top (`y = 1.780`).
- Face mask, shemagh: 0 cube AABB overlap; the face mask stays under the peak
  and the shemagh closes below the band.
- Balaclava: 16 cube AABB overlaps (the balaclava crown wrap reaches
  `y = 1.792`, its eye frames `x ±0.096` and its eye slit rim `z = -0.137`,
  all inside the fitted band volume), declared as a conflict: the cap is
  fitted to the bare head and is not cut to pass over a cloth cover.
- Gas mask: 57 cube AABB overlaps (the gas mask crown and temple straps cross
  the band and the crown rows, the facepiece brow reaches the crown front
  rows), declared as a conflict.
- Military helmet: 97 cube AABB overlaps (two head covers on the same crown
  and brow), declared as a conflict.
- Tactical helmet: 78 cube AABB overlaps (same), declared as a conflict.
- Tactical goggles: 15 cube AABB overlaps (the goggle strap crosses the rear
  band, the goggle body and its rims sit under the peak), declared as a
  conflict.
- Tactical headset: 21 cube AABB overlaps (the headband shoulders and pad
  cross the crown rows and the deck), declared as a conflict.
- Night vision goggles: 19 cube AABB overlaps (the NVG shroud plate and its
  dovetail rails cross the crown front rows), declared as a conflict.
- Z-fighting audit inside the model: 0 same-facing coplanar overlapping faces,
  0 cube AABB overlap between the 33 cubes of the model.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
- Blockbench `check_model` reported 3 stacked tier contacts
  (`crown_deck`/`crown_raise`/`crown_ridge`, touching planes with opposite
  normals, no z-fighting) and its naming heuristic flagged centred panels that
  carry a `left`/`right` label or an `r0`–`r2` row token; the geometry itself
  audits clean (0 self overlap, 0 same-facing coplanar face).
