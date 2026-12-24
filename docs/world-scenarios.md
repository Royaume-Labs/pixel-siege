# Scenario worlds

The game generates its maps with `ScenarioGenerator`
(`src/game/world/scenario/`). This is a deliberate, owner-requested departure
from the legacy `genWorld`: worlds differ in kind, not only in layout, and some
buildings can be entered. The legacy `WorldGenerator` and its parity tests stay
in place as the reference of the migration.

## Pipeline

A seed picks, each from its own `SeededRandom` stream derived with `hashSeed`:

1. a theme (the legacy `seed % 5`);
2. a scenario (abandoned hospital, freight yard, military outpost, lost village,
   market district) with a landmark, a building pool and a prop pool;
3. a road network on a 448 x 448 grid of 8 m cells (a 3584 m playable map):
   a main road, avenues, and the street grid of every town;
4. the blocks of the towns, lined with buildings (see Towns);
5. which enterable buildings are open and which are boarded up;
6. 8 m of relief above a 6 m datum, flattened under roads and lots;
7. props and street lamps.

`World.layout` exposes the scenario, terrain, road pieces and doorways;
`World.chestSpots` holds the loot spots inside open buildings. The collision
query of the world carries bodies on the relief, so movement systems need no
terrain knowledge.

## Towns

`town.ts` builds streets first, then fills them. Streets cut a town into blocks
of 64 m by 40 m. Each block is lined on its four sides with buildings that touch
or leave a 3 m alley, with a pavement, street lamps, benches, bins and parked
cars along it, and trees and clutter in the yard behind. Some blocks are parks
or car parks. Towns are flat, at the height of the rail line.

One large town stands in the middle of the map and a smaller one around each of
the 24 districts (6 x 4, scenarios dealt from a shuffled deck), each with the
landmark of its scenario. Size, spacing and architecture follow the biome: a
dense city with towers and shops downtown, a port on the coast, small hamlets on
an island, in the forest or in the snow. Outside the towns, noise decides forest
or meadow.

Past the playable square, 256 m of scenery (mountains, or sea) are drawn and
cannot be reached: 4096 m are rendered in all.

At this size the world buckets its static colliders in 16 m cells for circle and
ray queries, and the view splits terrain and boxes into 128 m chunks, of which only those within 700 m of the camera are drawn (450 m for models,
120 m for furniture and street clutter).

## Seed, kinds of world and damage

A seed is `WORLD-DETAIL`. The first word decides the kind of world (city,
forest, plain, snow, desert, beach or desert island), the relief, the roads, the districts'
places and the rail line. The second decides the buildings, which doors are
open, the props and the damage: each building is intact, burnt or ruined. A
seed without a dash uses the same word for both. The development page draws a
random seed when the URL has none and shows it on screen.

A force dome over a square with rounded corners closes the map. On a beach or
an island the ground drops under the sea; roads and the line stay on causeways.

## Models

The view dresses the map with the environment catalogue
(`src/game/render/environment-models.ts`): trees, rocks, wrecks, barrels, crates,
containers, street lights, closed buildings, and the furniture of open ones.
Colliders stay the generator's boxes and no random number is drawn; the variant
comes from the structure id. Only the models a map uses are loaded, and a box
stands in until then. Walls of enterable buildings, ruined buildings, pavements, the rail
line and the train are still boxes.

## Surfaces, sky and weather

Ground, roads, boxes and water use the texture catalogue, projected from world
position (`src/game/render/surfaces.ts`). Time of day (a day lasts ten
minutes), weather (changes every 90 s), wind and temperature are a pure function
of seed, biome and run time (`src/game/world/environment/atmosphere.ts`), drawn
by `src/game/render/sky-view.ts`. Neither changes gameplay. For testing:
`?hour=22&weather=storm`. The sun casts shadows around the player, the eight
nearest street lamps light up at night, and holding the fire button flashes a
light (until the weapon system drives it).

## Rail line

One straight east-west line at a constant height, on a row drawn from the seed,
with a terminus station at each end: a platform 1 m above the track with walk-up
stairs, an open station building behind it and a dirt path to the nearest road.
Roads keep off the line and cross it, straight, on six columns.

## Train

A locomotive and two wagons shuttle between the stations (10 s at each stop,
12 m/s at most). The position is a pure function of the run time. Wagons are
hollow, with a door on the platform side that only opens at a stop and a crate
to hide behind. `TrainSystem` moves the car colliders and carries whoever is
inside or on the roof. Trains deal no damage.

A wagon model needs a floor 1 m above the rail, a door at least 1.25 m wide as
a separate node and 2.4 m of headroom.

## Tunnels

West of the level crossings, about one seed in two digs a lake: the line dips
5 m into it (about 20 %) inside a glass tube, under the water surface. East of
them the line runs level through a covered gallery with earth heaped over it and
lamps inside. The ground datum keeps the lake bed above height zero, so the
movement code is unchanged. There is no swimming and no underwater fog.

## Approaches considered

| Topic     | Chosen                               | Rejected                                                                       |
| --------- | ------------------------------------ | ------------------------------------------------------------------------------ |
| Roads     | Grid network, piece shape from links | Hand-made districts (little variety); free curves (catalogue tiles do not fit) |
| Relief    | Heightfield flattened under roads    | Flat playable ground (lifeless)                                                |
| Legacy    | New generator beside the old one     | Replacing it (loses the parity reference)                                      |
| Interiors | Hollow shell filled by data per seed | `04-interiors` rooms (none produced); baked interiors (no variety)             |

## Buildings

`catalog.ts` gives every building its real size in metres. `interior: null`
marks a decorative building: one solid box. An enterable building is open or
boarded up per seed. Open ones get walls, a roof, a doorway of 1.4 x 2.4 m,
partitions, furniture and loot spots. Only the ground floor is playable.

Closed buildings are drawn with a catalogue model. Open ones are textured boxes
with window panes, furnished from the catalogue: home, ward, depot or shop plan.

## What an enterable model must provide

1. A hollow shell: walls in the `walls` group, floor in a `floor` group.
2. A ground door at least 1.25 m wide and 2.25 m high. The player is 0.8 m
   wide: some current house doors (0.62 m and 0.76 m clear) are too narrow.
3. Every door leaf as its own GLB node `door_<name>`, pivot on the hinge.
4. Steps and floor height in increments of 0.25 m at most.
5. No furniture, loot or anchors: those are game data.

Decorative models only need to be at real scale.

## Not done yet

- Road tiles and models for the walls of open buildings.
- Upper floors and stairs.
- Enemy waypoints through doors (`World.layout.doors` provides the points; no
  enemy system exists yet).
- World saves for scenario worlds.
- Horizontal movement input on `main` (delivered by the player systems task).

## Sites

Towns leave some blocks to sites (`sites.ts`, data in `data/sites.ts`): at most
24 per map and half of the free blocks, so each seed shows a different hand.

- **Crime scene** (none, one or two per map): police tape, one of three staged
  scenes (a body, a shoot-out, the forensic team) and patrol vehicles. Category
  37 appears nowhere else.
- **Police patrol**: one to three vehicles at the kerb of every police station,
  light bars flashing.
- **Themed compounds** (hospital, garage, school, farmyard, airport, nightclub
  and so on): room shells the player walks into, furnished along their walls
  with what belongs there, then a yard: buildings along the back and sides,
  vehicles parked by the street, other things grouped by kind. Some are limited
  to the biomes where they make sense.

`model-bounds.json` (`node tools/environment/build-model-bounds.ts`, rerun
when models change) holds the size, collision boxes and light bar of every
model. A site loads its models only when the viewer is within 180 m.

Never placed on their own: modular architecture, interior wall, corridor and
door pieces, road, ground and bridge pieces. Long or awkward pieces (ships, race
track, bowling lane) have sites that lay them in rows. Every other model turns
up across seeds, which `sites.test.ts` checks over the catalogue; one map only
ever shows a small part of it. The playable map is a fixed square of 3584 m: no
chunk streaming, no infinite terrain.

## Missile launcher

Every map gets one launcher on the nearest free square around the spawn
(`layout.launcher`), flattened like a building lot. Its coordinates show under
the minimap. `F` next to it asks for target coordinates; `MissileSystem` flies
the missile and damages actors and scenery (`data/missile.ts` holds the tuning).

## Liquids, fire, fog and weather

`data/materials.ts` gives each of them a stable id, its textures and its states. The sea and the lakes use the flowing water state. Rain, snow and dust draw a `light` or `heavy` level for each weather slot, and a storm has its own (`WEATHER_LEVELS`).

## Liquids, fire and fog

`data/volumes.ts` is the catalogue of the volumes placed in a world: puddles that rain fills and a dry sky empties, lava vents that flow then cool (desert and island), fires lit by blasts that spread downwind and burn out (they die fast in rain or snow), and banks of fog that ride the wind. They stand around the viewer, on open ground only, and follow the seed. They are visual: nothing there hurts or blocks.
