# Enemy models

Production tracker: issue #175. Files live in `public/assets/models/enemies/`:
`<slug>.glb`, `sources/<slug>.bbmodel` (Blockbench source) and
`previews/<slug>.png` (rendered from the export).

- Scale 1 unit = 1 m, origin at the feet, the model faces -Z.
- Clips: `idle`, `move`, `attack`, `hit`, `death`, plus `special` when the
  monster has a distinct special action.
- The spitter's `attack` is its acid throw.

Preview command:

```sh
node tools/weapons/render-weapon-preview.ts <slug> --upright \
  --glb public/assets/models/enemies/<slug>.glb \
  --out public/assets/models/enemies/previews/<slug>.png
```

The game does not load these models yet; enemies are still drawn as boxes.
