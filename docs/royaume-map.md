# Operation Royaume map

The town is the owner's map: 17,304 placements of 353 models on a 1.5 km
square.

## Import

```sh
node tools/environment/import-kingdom-map.ts <map folder> <decor folder>
```

The sources stay with the owner. The tool writes:

- `public/assets/models/kingdom-town/`: atlas, gzipped geometry and index
- `src/game/data/kingdom-map.ts`: model bounds, placements, roads and zones

## In the game

- `world/royaume/plan.ts` reads the placements; `colliders.ts` turns their
  footprints into boxes.
- `world/royaume/dressing.ts` adds decor along the house fronts, over the streets
  and in the empty quarters, where the camps, groves and yards of
  `set-pieces.ts` stand on worn or grown ground. The importer repaints the textures in the pixel
  style of the soldier.
- `world/royaume/ground.ts` gives the relief: the castle hill, its ramp and the
  steps of the throne.
- `render/kingdom-town-view.ts` draws one batched mesh per atlas page. Houses
  past 180 m (70 m in back yards) are bare shapes; the whole town shows from
  the air.

## Chests

The seven chests are the owner's models, one for each kind of place.

```sh
node tools/loot/import-chests.ts <chests folder>
```

The delivery holds a folder per chest, named in French as the owner does:
`<name>.bbmodel` and its `.png`, the sources, and the `<name>.gltf` Blockbench
made of them. Nothing French enters the repository: `CHESTS`, in the tool, is
the table of these names to the ones of the game. The tool keeps the sources
in `art/loot/chests/chest-<style>/` (the model and its texture renamed inside
the source too), the two previews of the set beside them as `preview.png` and
`preview-open.png`, and writes:

- `public/assets/models/loot/chest-<style>.glb`: the cubes of a node merged
  into one mesh, the texture embedded, the nodes renamed, and the clips the
  game plays: `opening` (the `open` of the export), `open` (the pose it ends
  on, held, for a chest first seen open) and `idle` when the export has one;
- `src/game/data/chest-models.json`: what each chest measures, which rests it
  on the ground.

An export without a `lid` node, without the clip that turns it, or with a
name still in French, is refused.

| Style    | Quarter (as the minimap names it) | Holds                                             |
| -------- | --------------------------------- | ------------------------------------------------- |
| ordinary | the town, the mills               | a weapon, ammunition, care, a shield              |
| military | Zone militaire A-3                | ammunition, care, a shield: never a weapon        |
| supply   | Gare Royale, Base d'extraction    | ammunition, care, a shield, max health: no weapon |
| kingdom  | Place du Lion, Marché royal       | a weapon, ammunition, care, points                |
| noble    | Cathédrale                        | points, a weapon, a shield, max health            |
| royal    | Château royal, Arène des tournois | points, a weapon, a shield                        |
| zombie   | Cimetière, Usine des Forges       | a weapon of a lesser rarity, ammunition, points   |

`world/royaume/chests.ts` names the chest of each quarter, by the name the
minimap shows it under (the French the game keeps for its players), and
`data/loot.ts` what it holds and the quality of its weapon. `render/loot-view.ts`
rests a chest on the lowest ground under the corners of its footprint
(`world/loot-ground.ts`), its pivot `base` above it: on a slope it stands
straight, never buried. It is never culled. The screenshots of each chest are
in `docs/chests/`.
