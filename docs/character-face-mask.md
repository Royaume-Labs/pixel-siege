# Tactical face mask — `face-mask`

Source: `public/assets/models/character/sources/face-mask.bbmodel`
Export: `public/assets/models/character/face-mask.glb`
Textures: `public/assets/textures/character/face-mask/`
Preview: `public/assets/models/character/previews/face-mask.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial
elements), second entry. Slot: `face`, mount: `attach_head` at `(0, 1.76, 0)`.

## Geometry

- 19 cubes built in Blockbench in one group `attach_head` (origin
  `0, 1.760, 0`), exported as 228 triangles in three primitives (one per
  material).
- World bounds `[-0.098, 1.522, -0.164]` to `[0.098, 1.664, 0.112]` (m):
  local bounds around the mount x ±0.098, y −0.238 to −0.096, z −0.164 to
  +0.112.
- Panels: `mask_body`, `nose_bridge`, `nose_wing_left/right`,
  `cheek_panel_left/right`, `chin_panel`, `jaw_wrap_left/right`,
  `strap_left/right`, `strap_back`, `strap_buckle_left/right`,
  `mesh_vent`, `valve_body`, `valve_cap`, `vent_left/right`.
- Covers the lower face from the nose bridge (y 1.664, below the eye line) to
  the chin (y 1.522) and wraps the jaw back to the seat of the ears, leaving
  the eyes, brow and the back of the skull clear.

## Textures and UVs

| Material / texture | Bitmap             | Size  | Use                         |
| ------------------ | ------------------ | ----- | --------------------------- |
| `fabric_olive`     | `fabric-olive.png` | 32×32 | woven body and straps       |
| `polymer_dark`     | `polymer-dark.png` | 32×32 | valve, vents, strap buckles |
| `mesh_dark`        | `mesh-dark.png`    | 32×32 | breathable mouth vent       |

- Explicit UV rectangle per face at about 32 texels per metre; nearest
  filtering and clamp-to-edge wrapping, bitmaps embedded in the `.glb`.
- Variants: none declared yet (texture swaps on the same model).

## Mount and export structure

```text
face-mask (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ face-mask-mesh (3 primitives: fabric_olive, polymer_dark, mesh_dark)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`.
- Asset id `CHARACTER_FACE_MASK` → `models/character/face-mask.glb` in
  `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `face-mask`, slot `face`
  (capacity 1), attach point `attach_head`.
- The `face` slot already holds `balaclava`; its capacity of one item makes the
  two mutually exclusive (a mask replaces the lower-face cloth), while the mask
  coexists with anything in `head`, including `tactical-goggles`.

## Compatibility

- Base head: covers `jaw`, `face_nose` and the mouth area; the eye line
  (y 1.672–1.688) stays visible.
- Goggles (`tactical-goggles`): goggles start at y 1.648 outside the nose and
  at y 1.666 over the nose, the mask tops out at y 1.664 — no overlap.
- Helmets (section 3): the mask tops out at y 1.664, far below any helmet
  envelope over `attach_head`.
- Z-fighting audit against the base head: 0 same-normal coplanar overlaps;
  `check_model` reports no coplanar overlap.

## Open items

- In-game FPS and TPS verification: same blocker as `balaclava`, no equipment
  runtime mounts models on a `CharacterRig` yet, so the catalogue item
  "Registered in the slot system, FPS and TPS tested in game" stays unticked.
