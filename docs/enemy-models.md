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

In game, `render/enemy-view.ts` loads the model of each monster and plays its
clips (`death` included). A box stands in until the model is there.

## Entrances

`data/spawn-styles.ts` says how each monster arrives (out of the ground, a
portal, a silk thread, a bolt of lightning for the mega bosses…) and for how
long, during which it neither moves nor, until the very end, can be hit.
`render/enemy-view.ts` moves the body, `render/spawn-effects.ts` draws the
scenery around it.

Film every entrance (needs ffmpeg):

```sh
node tools/enemies/record-spawns.ts monster-spawns.mp4
```

## Mega bosses (issue #207)

Dedicated models, outside the 100 monsters of #175. One every ten waves. They
have an extra `summon` clip; the aura and life phases are done in code.

Each boss also has a `<slug>-spawn` model: the small copies it calls during the
fight, about 30% of its height, with the clips `idle`, `move`, `attack`, `hit`
and `death`.

```sh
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

## Wounds

Kinds listed in `DISMEMBERABLE_KINDS` (`src/game/data/wounds.ts`) can be taken apart; for now only the shambler. Hitscan shots are multiplied by body zone (head x3, torso x1, arms x0.6, legs x0.75). `entities/enemy/wounds.ts` records what is lost, `render/dismember.ts` cuts the voxel model at run time: one bone per quad is all it needs, no extra model. A killing head shot leaves the body running for a moment; without legs the monster crawls, slower and lower.

Not covered yet: melee and explosions, bosses, animals and machines, and the setting that turns blood off.

`node tools/enemies/record-gore.ts [output.mp4]` films the demonstration.
