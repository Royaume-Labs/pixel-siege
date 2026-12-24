# Enemy models

Production tracker: issue #175. Files live in `public/assets/models/enemies/`:
`<slug>.glb` and `previews/<slug>.png` (rendered from the export).

The models are voxel meshes (vertex colours, no texture, no normals so they are
flat shaded, one bone per voxel), generated from Python:

```sh
pip install -r tools/enemies/requirements.txt
python3 -I tools/enemies/monsters.py [slug...]
```

- Scale 1 unit = 1 m, origin at the feet, the model faces -Z.
- Clips: `idle`, `move`, `attack`, `hit`, `death`, `special`.
- The spitter's `attack` is its acid throw.

Preview command:

```sh
node tools/weapons/render-weapon-preview.ts <slug> --upright \
  --glb public/assets/models/enemies/<slug>.glb \
  --out public/assets/models/enemies/previews/<slug>.png
```

The game does not load these models yet; enemies are still drawn as boxes.
