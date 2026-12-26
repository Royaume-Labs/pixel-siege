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
