# Beanie — `beanie`

Source: `public/assets/models/character/sources/beanie.bbmodel`
Export: `public/assets/models/character/beanie.glb`
Textures: `public/assets/textures/character/beanie/`
Preview: `public/assets/models/character/previews/beanie.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 3 (Helmets and head
accessories), fourth entry. Slot: `head`, mount: `attach_head` at
`(0, 1.760, 0)`, the head bone origin shared by the balaclava, the face mask,
the tactical goggles, the headset, the night vision goggles, the gas mask and
the head covers already delivered.

## Geometry

- 24 cubes built in one group `attach_head` (origin `0, 1.76, 0`), exported
  as 288 triangles in 3 primitives (one per material).
- World bounds `[-0.110, 1.696, -0.142]` to `[0.110, 1.834, 0.118]` (m): a
  knitted watch cap with a turned-up ribbed cuff, a three-row domed crown that
  slouches slightly to the rear, a stepped top knot and a woven label sewn on
  the cuff front. The cuff sits on the bare head at `y = 1.696`, 4 mm above
  the top of the ears (`ear_left`/`ear_right` top `y = 1.692`), and its front
  face passes 4 mm ahead of the brow (`face_brow` at `z = -0.120`).
- Folded cuff (`cuff_rib`, 8 cubes): the ribbed band `cuff_back` (x ±0.106,
  y 1.696–1.740, z 0.102–0.114), `cuff_front` (x ±0.106, z -0.136 to -0.124)
  and the side strips `cuff_left/right` (x ±0.092 to ±0.106, z -0.124 to
  0.102) carry the turned-up edge `lip_back` (x ±0.110, y 1.740–1.756,
  z 0.098–0.118), `lip_front` (z -0.141 to -0.121) and `lip_left/right`
  (x ±0.088 to ±0.110, z -0.121 to 0.098). The lip overhangs the band by 4 mm
  on every side so the fold reads at gameplay distance.
- Knit crown (`knit_olive`, 15 cubes): three rings stacked over the lip plus
  the slouched top. `crown_r0_*` (y 1.756–1.780): outer half width 0.104,
  inner 0.090, `crown_r0_back` z 0.100–0.112, `crown_r0_front` z -0.132 to
  -0.118. `crown_r1_*` (y 1.780–1.798): outer 0.096, inner 0.083, back
  z 0.089–0.102, front z -0.124 to -0.111. `crown_r2_*` (y 1.798–1.812):
  outer 0.084, inner 0.071, back z 0.077–0.090, front z -0.112 to -0.099.
  The top is the deck `crown_deck` (x ±0.074, y 1.812–1.820, z -0.094 to
  0.086), the plateau `crown_raise` (x ±0.050, y 1.820–1.826, z -0.068 to
  0.064) and the centre knot `crown_knot` (x ±0.014, y 1.826–1.834, z -0.006
  to 0.018). The deck starts 40 mm above the `character-base` skull top
  (`head_skull` top `y = 1.780`) and the top leans 46 mm to the back.
- Woven label (`label_tan`, 1 cube): `cuff_label` (x -0.070 to -0.032,
  y 1.708–1.730, z -0.142 to -0.136) is sewn on the left of the cuff front,
  protruding 6 mm over the cuff face (`z = -0.136`).

## Textures and UVs

| Material / texture | Bitmap           | Size  | Use                                     |
| ------------------ | ---------------- | ----- | --------------------------------------- |
| `cuff_rib`         | `cuff-rib.png`   | 32×32 | folded cuff band and its turned-up lip  |
| `knit_olive`       | `knit-olive.png` | 32×32 | crown rings, deck, plateau and top knot |
| `label_tan`        | `label-tan.png`  | 32×32 | woven label sewn on the cuff front      |

- Three new 32×32 pixel-art bitmaps: `cuff-rib.png` (olive ribbed knit, base
  `#383e28`, 1-texel ribs, horizontal fold every 8 texels), `knit-olive.png`
  (olive wool knit, base `#505838`, 2-texel wales with a stitch every 3
  texels) and `label-tan.png` (khaki woven cloth, base `#a69468`, dark border
  frame and dark glyph rows).
- Explicit UV rectangle per face at 32 texels per metre, nearest filtering
  (`magFilter`/`minFilter` 9728), clamp-to-edge wrapping, bitmaps embedded in
  the `.glb`, no variant declared yet.

## Mount and export structure

```text
beanie (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ beanie-mesh (3 primitives: cuff_rib, knit_olive, label_tan)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_BEANIE` → `models/character/beanie.glb` in
  `src/game/render/asset-registry.js`.
- Preview rendered from the exported `.glb` with
  `node tools/character/render-character-previews.mjs beanie`
  (256×256 transparent PNG).

## Slot system registration

- `src/game/data/character-equipment.js`: entry `beanie`, slot `head`
  (capacity 1, the slot of the caps, the helmets, the goggles, the headset and
  the night vision goggles), attach point `attach_head`, materials listed in
  the `.glb` primitive order.
- `conflictsWith: ['balaclava', 'military-cap', 'military-helmet',
'tactical-helmet', 'tactical-goggles', 'tactical-headset',
'night-vision-goggles', 'gas-mask']`: the ribbed cuff, the fold lip and the
  crown rows take the whole skull, the brow line and the nape, so the beanie
  cannot share the `head` slot with any other head gear, and its fitted band
  does not pass over the balaclava crown. The symmetric check rejects the pair
  from either side.
- Compatible, and tested as such: `face-mask` and `shemagh` (0 cube AABB
  overlap each).

## Compatibility

- Base head: 0 cube AABB overlap with the 79 cubes of `character-base`
  (checked on the `.bbmodel` cubes). The cuff clears the skull by 12 mm on the
  sides (`|x| >= 0.092`), 4 mm at the back (`z >= 0.102`) and 4 mm in front of
  the brow (`face_brow` at `z = -0.120`), its lower edge (`y = 1.696`) passes
  above the ears (`y <= 1.692`), the first crown ring clears the rear of the
  skull (`z >= 0.100`) and the deck clears the skull top (`y = 1.780`) by
  40 mm.
- Face mask, shemagh: 0 cube AABB overlap; the face mask stays under the cuff
  and the shemagh closes below the cuff edge.
- Balaclava: 24 cube AABB overlaps (the balaclava crown reaches `y = 1.792`,
  its eye frames `x ±0.096` and its eye slit rim `z = -0.137`, all inside the
  fitted cuff and crown volume), declared as a conflict: the beanie is knitted
  for the bare head and is not sized to pass over a cloth cover.
- Military cap: 49 cube AABB overlaps (two head covers on the same crown and
  brow), declared as a conflict.
- Military helmet: 94 cube AABB overlaps (same), declared as a conflict.
- Tactical helmet: 70 cube AABB overlaps (same), declared as a conflict.
- Tactical goggles: 5 cube AABB overlaps (the goggle strap crosses the rear
  cuff and lip corners), declared as a conflict.
- Tactical headset: 7 cube AABB overlaps (the headband shoulders cross the
  crown rows and the deck), declared as a conflict.
- Night vision goggles: 4 cube AABB overlaps (the NVG shroud plate and its
  pad cross the cuff lip and the first crown front row), declared as a
  conflict.
- Gas mask: 33 cube AABB overlaps (the gas mask temple and crown harness
  straps cross the cuff and the crown rows), declared as a conflict.
- Z-fighting audit inside the model: 0 same-facing coplanar overlapping faces,
  0 cube AABB overlap between the 24 cubes of the model.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
- Production note: the model, source `.bbmodel`, textures and `.glb` export
  were produced by script with the repository exporters this run (the
  Blockbench MCP server was not reachable from the run toolset), so the
  Blockbench editing session and its `check_model` heuristic were not run on
  this asset; the geometry audits (self overlap, coplanar faces, clearance to
  the base head and the other equipment) pass.
