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

The player chooses between a male and a female body.

| Variant | Model                       | Described in                               |
| ------- | --------------------------- | ------------------------------------------ |
| male    | `character-base.glb`        | `tools/character/build-character-base.mjs` |
| female  | `character-base-female.glb` | `tools/character/female-body.mjs`          |

Every variant keeps what weapons, equipment and animations rely on:

- the 78 bones, their hierarchy and pivots (`rigVersion` 1) and the 1.78 m height;
- the six region meshes, named `character-base-<region>`;
- the clip names and poses. Each model stores its own copy, with the ground height fitted to
  its volumes.

The female body has its own head (hair tied in a low bun), neck and torso (FR 100E bust, narrow
waist, wider hips, rounded seat), rolled sleeves, and slimmer arms, hands and boots. Vests, belts
and headgear have not been checked on it: its chest and hips are larger than the male ones and its
bun sits where the back of a helmet ends.

Build it with a copy of the male source, which carries the rig and the hand-made clips:

```sh
node tools/character/build-character-base.mjs \
  public/assets/models/character/sources/character-base-female.bbmodel \
  public/assets/textures/character/character-base-female female
```

In game, `game.startRun({ body, hairDye })` takes `male` (default) or `female`, ids of
`src/game/data/character-bodies.js`. Both only change the appearance. The menu that offers the
choice and the saved choice are still to be written with the menu screen.

## Hair dyes

`src/game/data/hair-dyes.js` lists the dyes: brown (default, embedded in the models), black, blond,
red, grey, white and green. The builder paints one `hair-<dye>.png` per dye and per
body, changing only the hair ramp: eyes and clipped scalp keep their colours, eyebrows follow the
dye. At run start the character view swaps that bitmap on its own copy of the `hair` material.
Adding a dye means adding its entry and rebuilding both bodies.
