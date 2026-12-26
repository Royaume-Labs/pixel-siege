# Kingdom town dressing plan

Status: in the game. The models are packed by
`tools/environment/import-kingdom-decor.ts` into `public/assets/models/kingdom-decor/`
(sources stay with the owner); placements are in `world/royaume/dressing.ts`.

## Why the town looks empty

- At eye level there is little: street clutter (corpses, bones, blood) is flat.
- House fronts repeat and nothing sticks out into the street.
- The courtyards inside the blocks (about 27 x 27 m) are empty.
- Large quarters hold few things for their size.
- Detail thins out away from the centre.

## Content by quarter

| Quarter                      | Filling                                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| Central streets              | lanterns, shop signs, boarded openings, balconies, awnings, clothes lines, benches, carts, stacks, rubble |
| Courtyards                   | 5 or 6 templates: well, vegetable patch, workshop, hen house, woodpile, abandoned camp                    |
| Lion square                  | fountain, king statues, planters, proclamation board, last-stand barricades                               |
| Royal market                 | fruit, fish, cloth and butcher stalls, broken stalls, merchant wagons, tavern tables                      |
| Cathedral                    | varied tombs, mausoleums, angels, fences, dead trees, candle shrines, fallen bell                         |
| Military zone and extraction | tents, field beds, razor wire, floodlights, generators, radio, fuel drums, wrecked jeep, checkpoint       |
| Factory                      | warehouses, crane, pipes, boilers, coal, pallets, containers                                              |
| Station                      | platform canopies, clock, abandoned luggage, standing wagons (scenery)                                    |
| Castle                       | weapon racks, catapult, ballista, carriage, knight statues, siege ladders                                 |
| Between quarters             | one landmark per sector: ruined tower, belfry, mill, barracks                                             |

No system of the legacy game comes back.

## Frame budget

Computed from the plan (75° field of view, frustum culled, shadow passes
excluded). Not a measure on a GPU.

| View          | Draw calls | Of which trees | Triangles |
| ------------- | ---------- | -------------- | --------- |
| Lion square   | ~2100      | ~1450          | 1.2 M     |
| Market        | ~2000      | ~1400          | 1.1 M     |
| Military zone | ~1800      | ~1350          | 1.9 M     |

1. Lighten first, with no visual change: group trees and boxes. Below 800 calls.
2. Merge props per sector with one shared texture atlas.
3. Draw distance: small 80 m, medium 150 m, large 420 m.
4. Ceiling once filled: 1200 calls, 2 M visible triangles, 60 fps or more.

## Models

Blockbench `.bbmodel`, 18 units per metre, ground at Y = 0, glTF export.

| Size           | Cubes | Texture |
| -------------- | ----- | ------- |
| Small (< 1 m)  | 40    | 128     |
| Medium (1-3 m) | 120   | 256     |
| Large (3-8 m)  | 350   | 256     |
| Landmark       | 1500  | 512     |

Delivered in 7 batches: street kit, courtyards and square, market, military,
cathedral, factory and station, castle.

## Placement rules

- Streets keep a 4 m lane and no closed pocket, so enemies do not get stuck.
- Small props are walked through; medium and large ones block.
- Fixed placement, the same for every player.
