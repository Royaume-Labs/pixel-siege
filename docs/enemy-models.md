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

## Mega bosses (issue #207)

Dedicated models, outside the 100 monsters of #175. One every ten waves. They
have an extra `summon` clip; the aura and life phases are done in code.

They are voxel models (vertex colours, no texture, one bone per voxel, 20k to 56k
triangles), and generated from Python instead of Blockbench, so they have no
`.bbmodel` source:

```sh
pip install -r tools/enemies/requirements.txt
python3 -I tools/enemies/bosses.py [slug...]
```

| Wave | Slug              | Height / radius (m) |
| ---- | ----------------- | ------------------- |
| 10   | `gravedigger`     | 3.4 / 1.0           |
| 20   | `voltaic-butcher` | 3.6 / 1.1           |
| 30   | `brood-mother`    | 3.2 / 1.3           |
| 40   | `storm-colossus`  | 4.2 / 1.4           |
| 50   | `plague-doctor`   | 3.6 / 0.9           |
| 60   | `iron-warden`     | 3.8 / 1.2           |
| 70   | `ash-queen`       | 3.7 / 1.0           |
| 80   | `frost-titan`     | 4.4 / 1.5           |
| 90   | `sky-reaper`      | 3.0 / 1.2 (flying)  |
| 100  | `void-overlord`   | 4.8 / 1.5           |
