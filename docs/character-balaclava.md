# Balaclava — `balaclava`

Source: `public/assets/models/character/sources/balaclava.bbmodel`
Export: `public/assets/models/character/balaclava.glb`
Textures: `public/assets/textures/character/balaclava/`
Preview: `public/assets/models/character/previews/balaclava.png`
Exporter: `tools/character/export-equipment-glb.mjs <source.bbmodel> <output.glb>`

Catalogue entry: `docs/character-catalogue.md` section 2 (Head and facial elements), first entry.
Slot: `face` (`src/game/data/character-slots.js`), mount: `attach_head` at `(0, 1.76, 0)`.

## Geometry

- 19 cubes built in Blockbench, one group `attach_head` (origin `0, 1.760, 0` in
  character space), exported as 228 triangles / 456 vertices in two primitives
  (one per material).
- World bounds: `[-0.118, 1.462, -0.146]` → `[0.118, 1.798, 0.110]` (m), i.e.
  local bounds about the mount: x ±0.118, y −0.298 → +0.038, z −0.146 → +0.110.
- Panels: `crown`, `back_panel`, `side_panel_right/left`, `cheek_panel_right/left`,
  `brow_band`, `eye_frame_right/left`, `nose_cover`, `chin_panel`, `neck_skirt`,
  `collar`, `hem_trim`, `seam_ridge`, `eye_slit_rim`, `chin_seam`,
  `nape_panel_right/left`.
- Coverage: the base head is fully covered except the eye opening
  (x ±0.056, y 1.664–1.692) and the face opening handled by the eye frame; the
  neck skirt drops to y 1.487 and the hem trim to y 1.462 over the collar.
- Shape pass (22/12/2026): nape panels added and cheek / eye / nose / chin / neck
  panels adjusted so the head stays covered behind and beside the jaw without
  intersecting the neck or the shoulders.

## Textures and UVs

| Material / texture | Bitmap             | Size  |
| ------------------ | ------------------ | ----- |
| `fabric_black`     | `fabric-black.png` | 32×32 |
| `fabric_rib`       | `fabric-rib.png`   | 32×32 |

- Every cube face has a material and an explicit UV rectangle at about 32
  texels per metre (256 UV units per metre on the 256×256 UV space).
- Textures are embedded in the `.glb`, sampled with NEAREST filtering and
  clamp-to-edge wrapping (`magFilter`/`minFilter` 9728, `wrapS`/`wrapT` 33071).
- `fabric_black` is the knit body, `fabric_rib` the ribbed trim on the hem,
  seam ridge, eye rim and chin seam.
- No texture variant is declared yet; a variant would add a
  `fabric-black-<variant>.png` / `fabric-rib-<variant>.png` pair and a
  `variants` entry on the equipment definition, without touching the model.

## Mount and export structure

```text
balaclava (root, extras.attachPoint = attach_head)
└─ attach_head (translation 0, 1.76, 0, extras.attachPoint = attach_head)
   └─ balaclava-mesh (2 primitives: fabric_black, fabric_rib)
```

- `asset.extras.rigVersion` and `scenes[0].extras.rigVersion` are `1`, matching
  `CHARACTER_RIG_VERSION` and the `attach_head` bone of `character-base.glb`.
- Attaching the root (or the `attach_head` node) to the `attach_head` bone of an
  instantiated `CharacterRig` lands the balaclava at its modelled place.
- Asset id `CHARACTER_BALACLAVA` → `models/character/balaclava.glb` in
  `src/game/render/asset-registry.js`.

## Slot system registration

- `src/game/data/character-equipment.js`: entry `balaclava`, slot `face`,
  attach point `attach_head`, materials `fabric_black` / `fabric_rib`, no
  conflicts yet.
- `src/game/data/character-slots.js`: slot `face` (capacity 1) accepts mounts
  `attach_head` and `attach_head_face`.
- Validated loadout: `{ face: 'balaclava' }` (and coexists with a future `head`
  slot helmet). Tested in `character-slots.test.js`, `character-equipment.test.js`
  and `character-equipment-assets.test.js` (glb structure, base mount, rig
  version, textures, source and preview).

## Compatibility and z-fighting

- Base head: covers the head, jaw and neck; the eye slit lets the `eye_dark`
  material show through, so the base face stays hidden without hiding the
  `character-base-head` region mesh.
- Helmets (section 3): the crown tops out at y 1.798, 38 mm above the mount;
  helmets are modelled over `attach_head` above that envelope.
- Goggles (section 2): the eye frame front sits at z −0.126 → −0.082 and the
  nose cover at z −0.146, leaving the eye opening clear for goggles mounted on
  `attach_head_face`. The future `tactical-goggles` entry will not conflict with
  `balaclava`.
- Full-face respirators: `gas-mask` will declare a conflict with `balaclava`,
  `tactical-goggles` and `face-mask`, since it replaces them.
- Z-fighting audit: 0 same-normal coplanar face overlaps after the shape pass
  (checked on the `.bbmodel` cube faces); `check_model` reports no coplanar
  overlap.
- FPS view: the balaclava belongs to the head region, which `PlayerCharacterView`
  hides in first person; it uses the same `attach_head` mount, so it follows the
  head in TPS and during the prone/roll poses.

## Open items

- In-game FPS and TPS verification is still open: the repository has no
  equipment runtime that mounts equipment models on a `CharacterRig` yet, so the
  catalogue item "Registered in the slot system, FPS and TPS tested in game"
  stays unticked until that runtime and a browser check exist.
