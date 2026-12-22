# Character base — `character-base`

Source: `public/assets/models/character/sources/character-base.bbmodel`
Export: `public/assets/models/character/character-base.glb`
Textures: `public/assets/textures/character/character-base/`

| Step                                  | Tool                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------- |
| Body, bitmaps and clips to `.bbmodel` | `tools/character/build-character-base.mjs <source.bbmodel> <textures-dir>` |
| Clip library / pose solver            | `tools/character/character-clips.mjs`, `tools/character/pose-solver.mjs`   |
| `.bbmodel` to `.glb`                  | `tools/character/export-character-glb.mjs <source.bbmodel> <output.glb>`   |

The builder needs Blockbench open with its local MCP bridge and no project loaded. It replaces the
cubes, the bitmaps and the clips of the library, and refuses to save if the rig or any clip comes
back different from Blockbench. A cube or a clip edited by hand in Blockbench is overwritten by the
next build unless the change is made in the scripts.

## Geometry

- 268 cubes, 78 bones, 2 836 triangles, 9 primitives (at most two materials per region).
- Height 1.78 m, body shape and proportions of the previous version kept (about 7.8 heads tall).
- Head: brow, eye sockets, eyelids, two-tone eyes, nose with bridge and nostrils, lips, cheekbones,
  jaw, chin, ears, short hair with a fade, stubble.
- Base outfit, meant to look finished without any equipment: combat shirt with collar, zip and
  elbow pads, belt, trousers with folds and knee panels, laced boots. Bare hands, separate fingers.
- Regions and bones: see `docs/character-rig.md`.

## Textures and UVs

| Material      | Bitmap  | Texels per metre |
| ------------- | ------- | ---------------- |
| `outfit`      | 256×256 | 80               |
| `skin`        | 128×128 | 128              |
| `hair`        | 64×64   | 128              |
| `boots`       | 64×64   | 96               |
| `rubber_sole` | 32×32   | 64               |

- Exception to the 32×32 rule of `docs/character-production-rules.md`: a readable face needs more
  texels, and the regions are limited to two materials. Each material therefore has one bitmap in
  which every visible face owns its UV island, with its shading painted in.
- Left and right share their islands, so an asymmetric detail (scar, badge) needs its own cube.
- Faces buried inside another cube have no texture and are not exported.
- Textures are embedded in the `.glb`, NEAREST filtering, clamp wrapping.

## Z-fighting audit

The builder lists coplanar overlapping faces that are visible and must report none (`coplanar: []`).
Blockbench `check_model` works with a 0.05 unit tolerance, too coarse for a model in metres: its
coplanar, hidden-cube and side-name findings are not reliable here.

## Body variants

The game will let the player choose between a male and a female body, and other characters later.

| Variant | Model                       | Status                           |
| ------- | --------------------------- | -------------------------------- |
| male    | `character-base.glb`        | delivered, the current character |
| female  | `character-base-female.glb` | for later, not modelled          |

What is ready: a body is one description function passed to `buildCharacterBase()`, separate from
the rig, the materials and the clips. What every variant must keep so that weapons, equipment and
animations work unchanged:

- the 78 bones, their hierarchy and pivots (`rigVersion` 1) and the 1.78 m height;
- the six region meshes, named `character-base-<region>`;
- the clip names and the clips themselves, shared by all bodies.

To do for the female body: a distinct style of its own, not the male body with longer hair: face,
hair, shoulder, waist and hip shapes, and the cut of the base outfit. Check the fit of vests, belts
and headgear on it.

In game, `game.startRun({ body })` takes `male` (default) or `female`, ids of
`src/game/data/character-bodies.js`. The body only changes the appearance. Until the female model
exists, `female` shows the current one. To plug it in: add its asset id and path in
`src/game/render/asset-registry.js` and point `CHARACTER_BODY_MODELS.female` to it. The menu that
offers the choice and the saved choice are still to be written with the menu screen.
