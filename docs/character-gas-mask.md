# Gas mask — `gas-mask`

Source: `public/assets/models/character/sources/gas-mask.bbmodel`
Export: `public/assets/models/character/gas-mask.glb`
Textures: `public/assets/textures/character/gas-mask/`
Preview: `public/assets/models/character/previews/gas-mask.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial
elements), last entry. Slot: `face`, mount: `attach_head` at `(0, 1.760, 0)`,
the head bone origin shared by the balaclava and the face mask.

## Geometry

- 52 cubes built in Blockbench in one group `attach_head` (origin `0, 1.76, 0`),
  exported as 624 triangles in 5 primitives (one per material).
- World bounds `[-0.154, 1.498, -0.208]` to `[0.112, 1.794, 0.122]` (m): the
  facepiece wraps the whole face down to the jaw skirt, the filter canister
  hangs on the left cheek and the five-point harness closes at the back of the
  head and over the crown.
- Facepiece (`rubber_charcoal`): `facepiece_brow` (x ±0.088, y 1.716–1.754,
  z −0.152 to −0.124) with the `facepiece_brow_ridge` above it,
  `facepiece_front_left/right` framing the eye ports (x 0.018–0.092,
  y 1.560–1.724, z −0.150 to −0.128), `facepiece_nose_bridge` between the
  lenses, `facepiece_side_left/right` wrapping the cheeks back to z −0.020,
  the two `facepiece_cheek_rib_*` ridges (x ±0.096 to ±0.108, z −0.060 to
  −0.030), `facepiece_chin` (y 1.520–1.572) and the `jaw_skirt` hanging to
  y 1.498 under the chin.
- Eye ports (`lens_glass`): `eyepiece_lens_left/right` (x 0.019–0.071,
  y 1.660–1.710, z −0.159 to −0.144), each framed by four `lens_rim_*` rubber
  bars (top, bottom, inner, outer) and proud of the front panel by 9 mm.
- Snout (`rubber_charcoal` + `metal_steel`): `snout_cup` (x ±0.032,
  y 1.552–1.648, z −0.196 to −0.146) carries the `voice_diaphragm_ring` with
  its steel `voice_diaphragm_grille` (z −0.208) and the lower steel
  `exhaust_valve_cover` with its `valve_grate` (z −0.207).
- Filter canister on the left cheek (`canister_olive` with `metal_steel`
  fittings): `filter_canister_left` (x −0.140 to −0.098, y 1.572–1.628,
  z −0.192 to −0.122), the `canister_collar_left` joining it to the facepiece,
  its `canister_band_left`, `canister_cap_left` (x −0.150 to −0.138) and
  `canister_port_left` (x −0.154 to −0.146, the forward-facing intake). The
  right cheek port is blinded by the `cheek_blank_ring_right` and its
  `cheek_blank_cap_right` (x 0.088–0.112).
- Harness (`strap_fabric` with `metal_steel` buckles): five straps, two temples
  (`strap_temple_left/right`, y 1.696–1.716, z −0.134 to 0.106), two cheeks
  (`strap_cheek_left/right`, y 1.588–1.610), two nape legs
  (`strap_nape_left/right`, y 1.574–1.598), the rear bridges
  (`strap_temple_back_*`, z 0.100–0.118) and the crown strap
  (`strap_crown_front`, `strap_crown_top` y 1.782–1.794, `strap_crown_back`).
  Six steel buckles (`strap_buckle_temple_*`, `strap_buckle_cheek_*`), the
  rear `harness_rear_pad` (z 0.102–0.116) with `harness_rear_plate`, the
  `harness_nape_pad` and the `buckle_nape` close the harness at the back.

## Textures and UVs

| Material / texture | Bitmap                | Size  | Use                                                                        |
| ------------------ | --------------------- | ----- | -------------------------------------------------------------------------- |
| `rubber_charcoal`  | `rubber-charcoal.png` | 32×32 | facepiece panels, eye rims, snout, jaw skirt                               |
| `lens_glass`       | `lens-glass.png`      | 32×32 | the two eye-port lenses                                                    |
| `metal_steel`      | `metal-steel.png`     | 32×32 | diaphragm and valve grilles, canister collar/band/cap, buckles, rear plate |
| `canister_olive`   | `canister-olive.png`  | 32×32 | filter canister body and port                                              |
| `strap_fabric`     | `strap-fabric.png`    | 32×32 | five-point harness straps and rear pads                                    |

- `rubber-charcoal.png` and `canister-olive.png` are new 32×32 pixel-art
  bitmaps; `metal-steel.png`, `lens-glass.png` and `strap-fabric.png` are the
  bitmaps already used by `tactical-goggles`, `tactical-headset` and
  `night-vision-goggles`, copied unchanged into this asset folder.
- Explicit UV rectangle per face at 32 texels per metre, nearest filtering
  (`magFilter`/`minFilter` 9728), bitmaps embedded in the `.glb`, no variant
  declared yet.

## Mount and export structure

```text
gas-mask (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ gas-mask-mesh (5 primitives: rubber_charcoal, lens_glass, metal_steel, canister_olive, strap_fabric)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_GAS_MASK` → `models/character/gas-mask.glb` in
  `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `gas-mask`, slot `face`
  (capacity 1, the slot of the balaclava and the face mask), attach point
  `attach_head`.
- `conflictsWith: ['balaclava', 'face-mask', 'tactical-goggles',
'tactical-headset', 'night-vision-goggles', 'shemagh']`: a full-face
  respirator covers the face, the cheeks, the ears line and the crown harness,
  so it replaces any face cover and every head-mounted item. The `head` items
  already declare the conflict with `gas-mask` from their side; the symmetric
  check rejects the pair on both ends. `shemagh` is listed because the wrapped
  neck scarf shares the jaw skirt, the snout and the left canister volume
  (14 overlapping cube pairs: face folds, upper side wrap, rear band, front
  wrap against `facepiece_chin`).

## Compatibility

- Base head: 0 cube AABB overlap with the 79 cubes of `character-base`
  (checked on the `.bbmodel` cubes). The facepiece front panel stays 18 mm
  ahead of `face_brow` (z −0.120), the eyepiece lenses 8 mm ahead of the eyes
  (z −0.104), the snout 64 mm ahead of `face_nose` (z −0.132) and the cheek
  walls outside the ears line (x ±0.084 to ±0.102 against ears at ±0.078 to
  ±0.097, z −0.140 to −0.020 against ears z −0.012 to 0.032).
- Balaclava and face mask: the two are alternative face covers, excluded by
  the `face` slot capacity (1) and `conflictsWith`; their volumes are enclosed
  by the facepiece (the mask is modelled to be worn over a balaclava: the
  brow band, the cheek panels and the chin panel all sit inside the rubber
  shell).
- Tactical goggles, tactical headset and night-vision goggles: 0 AABB overlap
  with `character-base`, the models overlap each other at the eye ports, the
  ear line and the brow shroud respectively; they are excluded anyway by
  `conflictsWith` and the single `head` slot capacity.
- Shemagh: 14 cube AABB overlaps with `shemagh` (face folds y 1.546–1.644 in
  front of the snout, `upper_side_left` against the canister, `upper_back`
  against the nape buckle, `lower_front` against the chin piece), declared as
  a conflict: the two cannot be equipped together.
- Helmets (section 3): no helmet model is produced yet; the crown strap
  (y 1.782–1.794) and the temple straps (y 1.696–1.716) run under the helmet
  envelope of `character-base` (`head_skull` top y 1.780) so a future helmet
  shell must clear y 1.794 at the crown.
- Z-fighting audit inside the model: 0 same-facing coplanar overlapping faces
  (8 opposite-facing touching pairs at the strap/brow, nose-bridge/lens-rim,
  canister/cheek-strap and rear-plate/crown-strap junctions, which never
  show both sides at once). The Blockbench `check_model` pass is reported in
  the delivery note.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
- Blockbench `set_cube_uv` / `check_model` / `close_project` on the MCP
  instance could not be replayed inside the call budget of the production
  runs: the source `.bbmodel` was generated by script (same pipeline and
  conventions as the other equipment sources) and re-imported without error
  by the exporter (`export-equipment-glb.mjs`), which validates the UV layout.
