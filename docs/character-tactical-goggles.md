# Tactical goggles — `tactical-goggles`

Source: `public/assets/models/character/sources/tactical-goggles.bbmodel`
Export: `public/assets/models/character/tactical-goggles.glb`
Textures: `public/assets/textures/character/tactical-goggles/`
Preview: `public/assets/models/character/previews/tactical-goggles.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial
elements), third entry. Slot: `head`, mount: `attach_head_ears` at
`(0, 1.665, 0)`.

## Geometry

- 29 cubes built in Blockbench in one group `attach_head_ears` (origin
  `0, 1.665, 0`), exported as 348 triangles in three primitives (one per
  material).
- World bounds `[-0.128, 1.650, -0.176]` to `[0.128, 1.724, 0.132]` (m):
  local bounds around the mount x ±0.128, y −0.015 to +0.067, z −0.176 to
  +0.132.
- Frame (`frame_polymer`): `goggle_body_top`, `goggle_body_bridge`,
  `bottom_lip_left/right`, `outer_rim_left/right`, `nose_notch_left/right`,
  `brow_guard_left/right`, `brow_guard_center`, `top_vent_left/right`,
  `vent_slot_left/right`, `frame_pivot_left/right`, `side_hinge_left/right`,
  `strap_buckle_left/right`.
- Lens (`lens_glass`): two panes `lens_left` / `lens_right` (x ±0.032–0.082,
  y 1.664–1.700, z −0.160 to −0.152) framing the central bridge with a nose
  notch cut into the bottom rim.
- Strap (`strap_fabric`): `strap_temple_left/right`, `strap_corner_left/right`,
  `strap_back` and the rear `strap_adjuster` wrap around the skull.
- Sits in front of the eye line (eyes at y 1.672–1.688, z −0.104): the front
  assembly stays at z ≤ −0.140, the strap temples run at x ±0.108–0.120 and
  the rear band at z 0.112–0.132, so it clears the base head and the balaclava.

## Textures and UVs

| Material / texture | Bitmap              | Size  | Use                                     |
| ------------------ | ------------------- | ----- | --------------------------------------- |
| `frame_polymer`    | `frame-polymer.png` | 32×32 | olive polymer frame, hinges and buckles |
| `lens_glass`       | `lens-glass.png`    | 32×32 | tinted panoramic glass lens             |
| `strap_fabric`     | `strap-fabric.png`  | 32×32 | woven elastic strap and foam pads       |

- Explicit UV rectangle per face at about 32 texels per metre; nearest
  filtering and clamp-to-edge wrapping, bitmaps embedded in the `.glb`.
- Variants: none declared yet (texture swaps on the same model).

## Mount and export structure

```text
tactical-goggles (root, extras.attachPoint = attach_head_ears)
└─ attach_head_ears (translation 0, 1.665, 0, extras.attachPoint = attach_head_ears)
   └─ tactical-goggles-mesh (3 primitives: frame_polymer, lens_glass, strap_fabric)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_TACTICAL_GOGGLES` → `models/character/tactical-goggles.glb`
  in `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `tactical-goggles`, slot `head`
  (capacity 1), attach point `attach_head_ears`.
- It sits in `head`, so it coexists with the `face` slot (`balaclava`,
  `face-mask`): `{ face: 'balaclava', head: 'tactical-goggles' }` validates.
- `conflictsWith: ['gas-mask']`: the full-face respirator of section 2 replaces
  both goggles and face mask (`docs/character-catalogue.md`).

## Compatibility

- Base head: clears `head_skull`, `face_brow`, `eye_left/right` and
  `ear_left/right` (strap outside the ears at x ±0.108, frame back at z −0.144).
- Balaclava: frame and lenses end at z −0.144, in front of the balaclava brow
  band (−0.134), eye slit rim (−0.137) and nose cover (−0.146); the temples and
  rear strap run outside the balaclava side panels (x 0.106) and back panel
  (z 0.108).
- Face mask: the mask tops out at y 1.664 (z −0.150 at the nose bridge); the
  goggles bottom lips start at y 1.650 but stay in front at z ≤ −0.148.
- Helmets (section 3): the frame sits at eye level (y 1.650–1.724), below the
  helmet shell envelope over `attach_head`; the strap leaves the ears clear.
- Z-fighting audit against the base head and the face slot items: 0 same-normal
  coplanar overlaps; `check_model` reports no coplanar overlap, no floating or
  hidden cube.

## Open items

- In-game FPS and TPS verification: same blocker as `balaclava` and
  `face-mask`, no equipment runtime mounts models on a `CharacterRig` yet, so
  the catalogue item "Registered in the slot system, FPS and TPS tested in
  game" stays unticked.
