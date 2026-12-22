# Night vision goggles — `night-vision-goggles`

Source: `public/assets/models/character/sources/night-vision-goggles.bbmodel`
Export: `public/assets/models/character/night-vision-goggles.glb`
Textures: `public/assets/textures/character/night-vision-goggles/`
Preview: `public/assets/models/character/previews/night-vision-goggles.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial
elements), seventh entry. Slot: `head`, mount: `attach_head` at `(0, 1.760, 0)`,
the brow of the head bone, where a helmet shroud clamps.

## Geometry

- 40 cubes built in Blockbench in one group `attach_head` (origin `0, 1.76, 0`),
  exported as 480 triangles in 4 primitives (one per material).
- World bounds `[-0.080, 1.696, -0.277]` to `[0.080, 1.792, -0.125]` (m): the
  shroud sits on the brow, the binocular unit hangs in front of the eyes.
- Helmet shroud (fixed on the brow, `polymer_dark`): `shroud_plate`
  (x ±0.030, y 1.740–1.792, z −0.150 to −0.126) with a `rubber_black` back pad
  (`shroud_pad`), two `dovetail_rail_left/right` lips (z −0.158), four
  `shroud_bolt_*` screws and a `mount_lever` on the right side.
- Flip-up hinge (`metal_steel`): `hinge_body` (x ±0.024, y 1.734–1.768,
  z −0.176 to −0.156), `hinge_knuckle_left/right` pivot caps and `hinge_latch`.
- Flip arm (`metal_steel`): `arm_left`/`arm_right` (x ±0.010 to ±0.026,
  y 1.716–1.750, z −0.204 to −0.170) and `arm_bridge` link the hinge to the
  housing.
- Housing (`polymer_dark`): `housing_body` (x ±0.024, y 1.696–1.752,
  z −0.240 to −0.196), `housing_top`, `switch_knob` with its `knob_grip`,
  `battery_cap` + `battery_terminal` on the top rear and the `ir_emitter` with
  its `nvg_glass` `ir_window` between the two tubes.
- Two identical tubes, 42 mm wide: `tube_*_body` (x 0.022–0.068,
  y 1.700–1.746, z −0.262 to −0.206), `tube_*_ring` collar, the
  `objective_barrel_*` rubber collar (x 0.024–0.072, z −0.274 to −0.258) with
  its `objective_lens_*` green glass plate 3 mm proud (z −0.277), a
  `focus_knob_*` steel knob on the outer side, the `eyepiece_collar_*`, the
  `eyecup_*` rubber cup (z −0.196 to −0.180) and its `eyepiece_lens_*`.

## Textures and UVs

| Material / texture | Bitmap             | Size  | Use                                               |
| ------------------ | ------------------ | ----- | ------------------------------------------------- |
| `polymer_dark`     | `polymer-dark.png` | 32×32 | shroud plate, rails, housing, tube bodies, caps   |
| `metal_steel`      | `metal-steel.png`  | 32×32 | hinge, arm, bolts, focus knobs, IR emitter        |
| `nvg_glass`        | `nvg-glass.png`    | 32×32 | objective, eyepiece and IR glass (phosphor green) |
| `rubber_black`     | `rubber-black.png` | 32×32 | objective barrels, eyecups, shroud back pad       |

- `polymer-dark.png` and `metal-steel.png` are the bitmaps already used by
  `tactical-headset` (same material family, copied into this asset folder);
  `nvg-glass.png` and `rubber-black.png` are new 32×32 pixel-art bitmaps.
- Explicit UV rectangle per face at 32 texels per metre; the two objective
  lenses map the whole 32×32 phosphor gradient (like the headset status LED).
  Nearest filtering, bitmaps embedded in the `.glb`, no variant declared yet.

## Mount and export structure

```text
night-vision-goggles (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ night-vision-goggles-mesh (4 primitives: polymer_dark, rubber_black, metal_steel, nvg_glass)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_NIGHT_VISION_GOGGLES` → `models/character/night-vision-goggles.glb`
  in `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `night-vision-goggles`, slot `head`
  (capacity 1), attach point `attach_head`.
- `conflictsWith: ['tactical-goggles', 'tactical-headset', 'gas-mask']`: the
  goggles and the headset share the single `head` slot and both occupy the brow
  and ear line under the shroud; the full-face respirator replaces the head
  gear (`docs/character-catalogue.md`).
- Coexists with the `face` slot (`balaclava`, `face-mask`) and the `neck` slot
  (`shemagh`): `{ face: 'balaclava', head: 'night-vision-goggles', neck: 'shemagh' }`
  validates.

## Compatibility

- Base head: 0 AABB overlap with `character-base`; the shroud plate stays
  18 mm ahead of `face_brow`, the arm 44 mm ahead of `face_nose`, the eyecups
  sit at z −0.180 to −0.196, 56 mm in front of the eyes.
- Balaclava and face mask: 0 AABB overlap; the shroud pad stops 1 mm ahead of
  the balaclava crown front face (z −0.124) and the eyecups stay forward of the
  brow band (z −0.134).
- Tactical goggles and tactical headset: 0 AABB overlap with the produced
  models; they are excluded anyway by the `head` slot capacity and the
  `conflictsWith` list.
- Shemagh: 0 AABB overlap, the unit hangs 52 mm above the shemagh folds.
- Helmets (section 3): no helmet model is produced yet; the shroud is modelled
  at the standard brow shroud position (y 1.740–1.792, z −0.150 to −0.126),
  proud of the balaclava crown, so a future helmet shell needs its own front
  shroud cut-out there.
- Flip-up position: rotating the unit about the hinge pin (y 1.752, z −0.170)
  up to 90° (stowed vertical, y 1.752–1.859, z −0.226 to −0.142) puts no corner
  into the base head, the balaclava, the face mask, the goggles, the headset,
  the shemagh or the helmet envelope; beyond 90° the arm root sweeps into the
  hinge block, so 90° is the stowed limit of this blocky hinge.
- Z-fighting audit inside the model: 0 coplanar overlapping faces; the
  Blockbench `check_model` run is reported in the delivery note.

## Open items

- In-game FPS and TPS verification: same blocker as the other equipment
  assets, no equipment runtime mounts models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked.
