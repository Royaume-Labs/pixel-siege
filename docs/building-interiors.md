# Building interiors

Every building the player can walk into has a hand-written scene: which
environment models stand in it, and where. Nothing is drawn at random, so a
building looks the same in every run.

## Where it lives

- `src/game/world/scenario/interiors/`: one plan per building, grouped in
  `homes.ts`, `shops.ts`, `civic.ts` and `works.ts`. `plan.ts` holds the types
  and the helpers.
- `furnishBuilding()` (`scenario/buildings.ts`) turns a plan into colliders and
  into the list of models stored in the structure metadata
  (`metadata.furnishings`), which the server sends with the map.
- `planModels()` (`render/environment-models.ts`) draws that list at the size
  each model was made.

## Writing a plan

Positions are in metres: `u` along the front from the left corner, `v` from the
front to the back. `room(u0, u1, v0, v1)` puts a piece against one of its walls
(`back`, `front`, `left`, `right`), facing into the room; `at()` puts it
anywhere. A piece with `y` hangs above the floor and does not block.

To add an enterable building, add its plan under its building id: it becomes
enterable. `buildings.test.ts` refuses a plan where a piece stands in a wall, a
doorway, the ceiling or another piece, or where a room or a chest cannot be
reached on foot.

Rooms of tall buildings get a ceiling at 3.8 m, or just above their tallest
piece. A ruined building keeps what stood on its floor.

## Previews

Seen from above the front door, walls cut at 1.3 m.

![Homes, hotel and cafe](interior-previews/homes.jpg)
![Public services, station, restaurant and bar](interior-previews/public.jpg)
![Shops, sheds and garage](interior-previews/work.jpg)
