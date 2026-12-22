# Tactical helmet with rails — `tactical-helmet`

Source: `public/assets/models/character/sources/tactical-helmet.bbmodel`
Export: `public/assets/models/character/tactical-helmet.glb`
Textures: `public/assets/textures/character/tactical-helmet/`
Preview: `public/assets/models/character/previews/tactical-helmet.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 3 (Helmets and head
accessories), second entry. Slot: `head`, mount: `attach_head` at
`(0, 1.760, 0)`, the head bone origin shared by the balaclava, the face mask,
the night vision goggles, the gas mask and the military helmet.

## Geometry

- 98 cubes built in one group `attach_head` (origin `0, 1.76, 0`), exported
  as 1176 triangles in 6 primitives (one per material).
- World bounds `[-0.129, 1.490, -0.154]` to `[0.129, 1.838, 0.150]` (m): a
  high-cut ballistic shell with two side accessory rails, a rear retention
  dial, a front shroud and a chinstrap harness. The face opening stays free
  between the front rim (`y = 1.740`) and the chin strap (`y = 1.490`). The
  shell sits on the `character-base` head envelope (`head_skull` top
  `y = 1.780`) with the crown cap 58 mm above it.
- Shell (`shell_olive`, 53 cubes): stacked rows `r0` to `r7` plus
  `shell_crown_cap`. `r0` (y 1.628–1.668) is the rear lower edge
  (`shell_r0_back`, x ±0.098, z 0.112–0.126) with its two back corners; `r1`
  (y 1.668–1.702) closes the rear (`x ±0.100`, z 0.114–0.128) and its back
  corners; `r2` (y 1.702–1.726) adds the side strips (`x ±0.107` to `±0.121`)
  and the four corners, the brow stays open; `r3` (y 1.726–1.740) repeats that
  footprint slightly tightened (`x ±0.120` sides, front corners at
  z −0.128); `r4` (y 1.740–1.772) is the widest belt, `x ±0.123`, with its
  front panel `shell_r4_front` (z −0.141 to −0.127); `r5` (y 1.772–1.798)
  narrows to `x ±0.114` with a front panel at z −0.140; `r6` (y 1.798–1.815)
  to `x ±0.096`; `r7` (y 1.815–1.829) to `x ±0.074`; `shell_crown_cap`
  (x ±0.048, y 1.829–1.838, z −0.072 to 0.058) caps the dome.
- Accessory rails (`rail_polymer` + `metal_steel`): `rail_body_left/right`
  (x ±0.109 to ±0.123, y 1.700–1.722, z −0.098 to 0.092) run along the
  temples, closed by four polymer end caps `rail_cap_front_left/right` and
  `rail_cap_rear_left/right` (y 1.700–1.724) and by four polymer bungee hooks
  `bungee_hook_front_left/right` and `bungee_hook_rear_left/right`
  (x ±0.123 to ±0.129, y 1.704–1.722, z −0.114 to −0.104 and 0.102 to 0.112).
  Each rail carries three steel accessory slots (`rail_slot_front_*`,
  `rail_slot_middle_*`, `rail_slot_rear_*`, x ±0.123 to ±0.126,
  y 1.706–1.718, z −0.072 to −0.052, −0.022 to −0.002 and 0.028 to 0.048) and
  two steel mounting screws (`rail_screw_front_*` at z −0.088 to −0.080,
  `rail_screw_rear_*` at z 0.082 to 0.090).
- Front shroud (`rail_polymer` + `metal_steel`): `shroud_base` (x ±0.026,
  y 1.734–1.774, z −0.150 to −0.141) and `shroud_upper` (x ±0.024,
  y 1.774–1.792, z −0.149 to −0.140) carry the steel `shroud_slot`
  (x ±0.011, y 1.748–1.772, z −0.154 to −0.150, the dovetail slot), the
  `shroud_bolt_left/right` (y 1.758–1.766) and the `shroud_cap`
  (y 1.778–1.786).
- Rear retention dial (`rail_polymer` + `metal_steel`): `dial_mount`
  (x ±0.036, y 1.630–1.668, z 0.126–0.134), `dial_body` (x ±0.024,
  y 1.638–1.664, z 0.134–0.146) and the steel `dial_grip` (x ±0.012,
  y 1.646–1.656, z 0.146–0.150), the round adjustment knob at the back of
  the shell.
- Hook-and-loop panels (`velcro_loop`, 3 cubes): `velcro_side_left/right`
  (x ±0.123 to ±0.126, y 1.744–1.770, z −0.070 to 0.030) above the rails and
  `velcro_back` (x ±0.040, y 1.778–1.794, z 0.126–0.129) for patches or the
  goggle strap.
- Chinstrap harness (`strap_webbing` with `rail_polymer` buckles and steel
  tongues): `cheek_strap_left/right` (x ±0.107 to ±0.115, y 1.532–1.696,
  z −0.062 to −0.046) run down the cheeks to the `buckle_left/right`
  (x ±0.106 to ±0.118, y 1.600–1.628, z −0.071 to −0.040) with their steel
  `buckle_tongue_left/right` (y 1.606–1.622, z −0.074 to −0.071);
  `jaw_strap_bend_left/right` (y 1.512–1.532, z −0.100 to −0.046) turn the
  strap under the jaw to the `jaw_strap_left/right` (x ±0.040 to ±0.115,
  y 1.490–1.512, z −0.126 to −0.100) that meet on the `chin_cup` (x ±0.040,
  y 1.490–1.512, z −0.130 to −0.100); `nape_strap` (x ±0.056,
  y 1.607–1.628, z 0.116–0.128) closes the harness at the back under the
  retention dial.
- Liner (`liner_foam`, 2 cubes): `chin_cup` under the jaw and `nape_pad`
  (x ±0.036, y 1.607–1.626, z 0.128–0.136) against the nape.

## Textures and UVs

| Material / texture | Bitmap              | Size  | Use                                                                                    |
| ------------------ | ------------------- | ----- | -------------------------------------------------------------------------------------- |
| `shell_olive`      | `shell-olive.png`   | 32×32 | ballistic shell rows and crown cap                                                     |
| `rail_polymer`     | `rail-polymer.png`  | 32×32 | accessory rail bodies, end caps, bungee hooks, shroud plates, buckles, retention dial  |
| `metal_steel`      | `metal-steel.png`   | 32×32 | rail accessory slots and screws, shroud slot, bolts and cap, buckle tongues, dial grip |
| `velcro_loop`      | `velcro-loop.png`   | 32×32 | side hook-and-loop panels and rear panel                                               |
| `strap_webbing`    | `strap-webbing.png` | 32×32 | cheek, jaw and nape straps                                                             |
| `liner_foam`       | `liner-foam.png`    | 32×32 | chin cup and nape pad                                                                  |

- `shell-olive.png` (olive sergé, base `#454e30`), `rail-polymer.png`
  (charcoal nylon, base `#2d3033`) and `velcro-loop.png` (khaki loop,
  base `#656047`) are new 32×32 pixel-art bitmaps. `metal-steel.png`,
  `strap-webbing.png` and `liner-foam.png` are copies, unchanged, of the
  bitmaps already used by the helmets and the head gear
  (`military-helmet/`, `tactical-headset/`, `tactical-goggles/strap-fabric.png`).
- Explicit UV rectangle per face at 32 texels per metre, nearest filtering
  (`magFilter`/`minFilter` 9728), clamp-to-edge wrapping, bitmaps embedded in
  the `.glb`, no variant declared yet.

## Mount and export structure

```text
tactical-helmet (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ tactical-helmet-mesh (6 primitives: shell_olive, rail_polymer, metal_steel, velcro_loop, strap_webbing, liner_foam)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_TACTICAL_HELMET` → `models/character/tactical-helmet.glb`
  in `src/game/render/asset-registry.js`.
- Preview rendered from the exported `.glb` with
  `node tools/character/render-character-previews.mjs tactical-helmet`
  (256×256 transparent PNG).

## Slot system registration

- `src/game/data/character-equipment.js`: entry `tactical-helmet`, slot `head`
  (capacity 1, the slot of the goggles, the headset, the night vision goggles
  and the military helmet), attach point `attach_head`.
- `conflictsWith: ['military-helmet', 'tactical-goggles', 'tactical-headset',
'night-vision-goggles', 'gas-mask']`: the high-cut shell and its rails
  occupy the whole crown and the ears line, the chinstrap harness runs along
  the cheeks and under the jaw with the retention dial at the nape, and the
  front shroud takes the brow mount, so the helmet cannot share the head with
  the other head gear nor the face with the gas mask. `military-helmet`
  overlaps `tactical-helmet` on 125 cube pairs (two alternative ballistic
  shells) and is declared here; the symmetric check rejects the pair from
  either side.
- Compatible, and tested as such: `balaclava` and `face-mask` (the fabric
  covers stay inside the open face bay, 0 cube AABB overlap) and `shemagh`
  (neck slot, 0 cube AABB overlap with the jaw strap and chin cup).

## Compatibility

- Base head: 0 cube AABB overlap with the 79 cubes of `character-base`
  (checked on the `.bbmodel` cubes). The brow opening stays free above
  `shell_r4_front` (z −0.141, 26 mm ahead of `face_brow` at z −0.120), the
  brim row `r0` starts at `y = 1.628`, and the chin cup (y 1.490–1.512) sits
  18 mm below the bottom of `jaw` (y 1.530).
- Balaclava, face mask: 0 cube AABB overlap with each model; they are worn
  under the helmet and stay visible in the face opening.
- Shemagh: 0 cube AABB overlap; the neck wrap closes below the shell edge and
  the jaw strap.
- Military helmet: 125 cube AABB overlaps (both shell rows cover the same
  crown, both chin cups take the jaw, both front shrouds the brow), declared
  as a conflict.
- Tactical goggles: 32 cube AABB overlaps (the goggle strap crosses the rear
  `shell_r1_back`/`shell_r2_back` rows and corners, the temple straps the
  `cheek_strap_*`), declared as a conflict; the goggle strap is meant to run
  over the shell on the `velcro_side_*`/`velcro_back` panels, but the goggles
  model is fitted to the bare head.
- Tactical headset: 14 cube AABB overlaps (the ear cushions cross
  `shell_r2_side_*`, the headband shoulders `shell_r5_side_*`), declared as a
  conflict.
- Night vision goggles: 17 cube AABB overlaps, the NVG `shroud_plate` and
  `shroud_pad` overlap the helmet `shroud_base`/`shroud_upper` and fit the
  same dovetail area, declared as a conflict; the single `head` slot capacity
  also excludes the pair.
- Gas mask: 26 cube AABB overlaps (facepiece brow against the shell front, the
  temple straps and the rear harness against `shell_r1_back`), declared as a
  conflict.
- Z-fighting audit inside the model: 0 same-facing coplanar overlapping faces.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
- The source `.bbmodel` (98 cubes, 6 materials, explicit UV rectangles) was
  generated without a Blockbench MCP session (instances shared with the
  parallel run); the exporter (`export-equipment-glb.mjs`) re-imports the
  source and validates the UV layout, and the assets test suite checks the
  export structure.
