# Military helmet — `military-helmet`

Source: `public/assets/models/character/sources/military-helmet.bbmodel`
Export: `public/assets/models/character/military-helmet.glb`
Textures: `public/assets/textures/character/military-helmet/`
Preview: `public/assets/models/character/previews/military-helmet.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 3 (Helmets and head
accessories), first entry. Slot: `head`, mount: `attach_head` at
`(0, 1.760, 0)`, the head bone origin shared by the balaclava, the face mask
and the gas mask.

## Geometry

- 92 cubes built in Blockbench in one group `attach_head` (origin `0, 1.76, 0`),
  exported as 1104 triangles in 6 primitives (one per material).
- World bounds `[-0.128, 1.490, -0.154]` to `[0.128, 1.838, 0.152]` (m): a
  ballistic shell made of eight stacked rows covering the crown, the back of
  the skull and the temples down to `y = 1.612`, with the face opening left
  free between the front rim (`y = 1.734`) and the chin strap (`y = 1.490`).
  The shell sits on the `character-base` head envelope (`head_skull` top
  `y = 1.780`) with the crown cap 58 mm above it.
- Shell (`shell_olive`, 49 cubes): rows `b0` to `b7` plus `crown_cap`.
  `shell_b0_back` (x ±0.102, y 1.612–1.664, z 0.115–0.129) is the rear lower
  edge below the occipital; `b1` (y 1.664–1.700) closes the rear and its two
  corners; `b2` (y 1.700–1.726) adds the four corners; `b3` (y 1.726–1.734)
  adds the side strips (x ±0.111 to ±0.125) and the corners but no front
  panel, the brow opening stays open; `b4` (y 1.734–1.772) is the widest shell
  belt, x ±0.123, with its front panel `shell_b4_front` (z −0.141 to −0.127);
  `b5` (y 1.772–1.798) narrows to x ±0.114; `b6` (y 1.798–1.815) to x ±0.096;
  `b7` (y 1.815–1.829) to x ±0.074; `crown_cap` (x ±0.048, y 1.829–1.838,
  z −0.072 to 0.058) caps the dome.
- Edge band and trim (`band_olive`, 17 cubes): `rim_back` (z 0.129–0.133,
  y 1.612–1.626), `rim_side_left/right` (y 1.724–1.740), `rim_front_left/right`
  (y 1.734–1.748, z −0.145 to −0.141, leaving a 60 mm bay in the middle of the
  brow for the accessory shroud), the `band_front_left/right`
  (y 1.752–1.770, z −0.144 to −0.141), `band_back` (z 0.127–0.130),
  `band_side_left/right` (x ±0.123 to ±0.126) and the four
  `band_corner_*` pieces. Two goggle strap panels `velcro_panel_left/right`
  (x ±0.123 to ±0.125, y 1.742–1.752, z −0.058 to 0.022), the rear
  `goggle_retainer` (x ±0.04, y 1.775–1.790, z 0.126–0.131) and the polymer
  `goggle_retainer_tab` (z 0.131–0.136) hold the goggle strap when it is not
  worn over the eyes.
- Front accessory shroud (`polymer_dark` + `metal_steel`): the polymer
  `shroud_plate_lower` (x ±0.026, y 1.740–1.772, z −0.151 to −0.141) and
  `shroud_plate_upper` (y 1.772–1.790) carry the steel `shroud_slot`
  (x ±0.012, y 1.752–1.778, z −0.154 to −0.151, the dovetail slot), the
  `shroud_bolt_left/right` (y 1.762–1.770) and the `shroud_cap` (y 1.780–1.788).
- Chinstrap harness (`strap_webbing` with `polymer_dark` buckles and steel
  hardware): four strap keepers `loop_front_left/right` and
  `loop_back_left/right` (y 1.754–1.768) anchor the webbing to the edge band;
  `cheek_strap_left/right` (x ±0.107 to ±0.115, y 1.512–1.730, z −0.062 to
  −0.046) run down the cheeks; `jaw_strap_left/right` (y 1.490–1.512,
  z −0.126 to −0.100) meet under the jaw on the `chin_cup` (x ±0.04,
  y 1.490–1.512) and on the `buckle_left/right` (x ±0.106 to ±0.117,
  y 1.598–1.628, z −0.070 to −0.038) with their steel
  `buckle_tongue_left/right`; the `nape_strap` (x ±0.066, y 1.607–1.642,
  z 0.130–0.138) closes the harness at the back on the `nape_adjuster`
  (x ±0.016, y 1.612–1.638), between the two steel `nape_loop_left/right`.
- Liner (`liner_foam`, 3 cubes): `chin_cup` under the jaw, `nape_pad`
  (x ±0.040, y 1.610–1.630, z 0.138–0.146) and `nape_pad_roll` (z 0.137–0.149)
  against the nape.

## Textures and UVs

| Material / texture | Bitmap              | Size  | Use                                                                  |
| ------------------ | ------------------- | ----- | -------------------------------------------------------------------- |
| `shell_olive`      | `shell-olive.png`   | 32×32 | ballistic shell rows, corners, sides and crown cap                   |
| `band_olive`       | `band-olive.png`    | 32×32 | edge band, rims, corners, goggle strap panels and goggle retainer    |
| `strap_webbing`    | `strap-webbing.png` | 32×32 | chinstrap harness, cheek and jaw straps, nape strap, strap keepers   |
| `polymer_dark`     | `polymer-dark.png`  | 32×32 | accessory shroud plates, buckles, nape adjuster, goggle retainer tab |
| `metal_steel`      | `metal-steel.png`   | 32×32 | shroud slot, bolts and cap, buckle tongues, nape loops               |
| `liner_foam`       | `liner-foam.png`    | 32×32 | chin cup and nape pads                                               |

- `shell-olive.png`, `band-olive.png` and `liner-foam.png` are new 32×32
  pixel-art bitmaps; `metal-steel.png` and `polymer-dark.png` are the bitmaps
  already used by `tactical-headset` and `night-vision-goggles`, and
  `strap-webbing.png` is the `strap-fabric.png` bitmap already used by
  `tactical-goggles` and `gas-mask`, copied unchanged into this asset folder.
- Explicit UV rectangle per face at 32 texels per metre, nearest filtering
  (`magFilter`/`minFilter` 9728), bitmaps embedded in the `.glb`, no variant
  declared yet.

## Mount and export structure

```text
military-helmet (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ military-helmet-mesh (6 primitives: shell_olive, band_olive, strap_webbing, polymer_dark, metal_steel, liner_foam)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_MILITARY_HELMET` → `models/character/military-helmet.glb`
  in `src/game/render/asset-registry.js`.
- Preview rendered from the exported `.glb` with
  `node tools/character/render-character-previews.mjs military-helmet`
  (256×256 transparent PNG).

## Slot system registration

- `src/game/data/character-equipment.js`: entry `military-helmet`, slot `head`
  (capacity 1, the slot of the goggles, the headset and the night vision
  goggles), attach point `attach_head`.
- `conflictsWith: ['tactical-goggles', 'tactical-headset',
'night-vision-goggles', 'gas-mask']`: the ballistic shell covers the ears line
  and the whole crown, the chinstrap harness runs along the cheeks and under
  the jaw, and the front shroud occupies the brow mount, so the helmet cannot
  share the head with the goggles, the headset or the night vision unit, nor
  the face with the gas mask whose brow band, crown strap and jaw skirt sit
  inside the shell. The `head` items already declare the conflict with
  `gas-mask` from their side; the symmetric check rejects the pair on both
  ends.
- Compatible, and tested as such: `balaclava` and `face-mask` (the fabric
  covers stay inside the open face bay, 0 cube AABB overlap) and `shemagh`
  (neck slot, 0 cube AABB overlap with the jaw strap and chin cup).

## Compatibility

- Base head: 0 cube AABB overlap with the 79 cubes of `character-base`
  (checked on the `.bbmodel` cubes). The brow opening stays free between
  `rim_front_left/right` (z −0.145, 25 mm ahead of `face_brow` at z −0.120)
  and the `band_front_left/right`; the shell rows clear the ears line at
  x ±0.111 to ±0.125, and the chin cup (y 1.490–1.512) sits 18 mm below the bottom of `jaw`
  (y 1.530).
- Balaclava, face mask: 0 cube AABB overlap with each model; they are worn
  under the helmet and stay visible in the face opening.
- Shemagh: 0 cube AABB overlap; the neck wrap closes below the shell edge and
  the jaw strap.
- Tactical goggles: 16 cube AABB overlaps (the goggle strap crosses the rear
  `shell_b1_back`/`shell_b2_back` rows and the corners, and the temple straps
  cross `shell_b2_corner_front_*` and the `cheek_strap_*`), declared as a
  conflict; the goggle strap is meant to run over the shell using the
  `velcro_panel_left/right` and the `goggle_retainer`, but the goggles model
  is fitted to the bare head.
- Tactical headset: 8 cube AABB overlaps (the headband crosses
  `shell_b5_side_*`/`shell_b6_side_*`, the ear cushions and booms cross the
  `cheek_strap_*` and the `buckle_*`), declared as a conflict.
- Night vision goggles: 20 cube AABB overlaps, the NVG `shroud_plate` overlaps
  the helmet `shroud_plate_lower`/`shroud_plate_upper` and fits the same
  dovetail area, declared as a conflict; the single `head` slot capacity also
  excludes the pair.
- Gas mask: 33 cube AABB overlaps (facepiece brow and brow ridge against the
  shell front, the edge band and the shroud, crown strap against `shell_b4_back`
  and `shell_b5_back`, cheek straps against the facepiece ribs, jaw straps
  against the jaw skirt, chin cup against the jaw skirt), declared as a
  conflict.
- Z-fighting audit inside the model: 0 same-facing coplanar overlapping faces.
  62 opposite-facing touching pairs at the stacked shell row junctions and at
  the band/rim and strap keeper junctions, which never show both sides at once.
  The Blockbench `check_model` pass is reported in the delivery note.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
- The source `.bbmodel` was authored in Blockbench through the MCP session of
  the 06:30 production run (92 cubes, 6 materials, explicit UV rectangles).
  The completion run had no Blockbench MCP session attached, so
  `set_cube_uv` / `check_model` / `close_project` were not replayed; the
  exporter (`export-equipment-glb.mjs`) re-imports the source and validates
  the UV layout, and the assets test suite checks the export structure.
