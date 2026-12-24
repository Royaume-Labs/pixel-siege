# Environmental 3D model catalogue — Pixel Siege environment library

> **Active tracking list.** This file is the canonical checklist of every
> environmental 3D model to produce, driven by the production rules in
> [`environment-production-rules.md`](environment-production-rules.md).
> Produce the models one at a time, in category order, and tick an entry only
> once its exported model, editable Blockbench source and preview exist at the
> listed paths and have been verified. The GitHub tracking issue (#111) is
> generated from this catalogue and from the files in
> `public/assets/models/environment/` by `npm run environment:issue`; do not
> edit the issue by hand.

- Art direction: Pixelated Military Realism
- Scope: environmental 3D assets only — no weapons, no character models
- Export format: GLB (`.glb`), source format: Blockbench (`.bbmodel`)
- Preview format: PNG, 256×256 px
- Entries: 2887 environmental models in 36 categories
- Target directory: `public/assets/models/environment/` (see
  `docs/asset-pipeline.md`)
- File naming:
  `public/assets/models/environment/<category>/<asset-slug>.glb`, English
  kebab-case and ASCII
- Production tool: Blockbench through its MCP server, one model at a time

Statuses: `[ ]` to do · `[x]` done and verified. Variants listed separately are
distinct models. Produce them one by one, in category order.

Every entry ends with a short use case describing what the model is for and
where it is used in game: `- [ ] Name — \`path\` — short use case`. The sync
script (`npm run environment:issue`) refuses to run when one is missing, and
the tracking issue shows it next to the preview, the name and the status. The
issue also carries a task list with one checkbox per subcategory (ticked once
every entry of the subcategory is done), which feeds the GitHub task counter;
a checkbox per entry no longer fits the GitHub issue body cap.

## Progress

| Category                                        | Done | Total | Progress |
| ----------------------------------------------- | ---- | ----- | -------- |
| 01. MODULAR ARCHITECTURE                        | 66   | 66    | 100.0%   |
| 02. BUILDINGS — RESIDENTIAL & CIVIC             | 51   | 51    | 100.0%   |
| 03. BUILDINGS — INDUSTRIAL & MILITARY           | 51   | 51    | 100.0%   |
| 04. INTERIORS                                   | 92   | 92    | 100.0%   |
| 05. VEGETATION — TREES & SHRUBS                 | 41   | 41    | 100.0%   |
| 06. VEGETATION — GROUND COVER & PLANTS          | 35   | 35    | 100.0%   |
| 07. ROCKS & TERRAIN FEATURES                    | 39   | 39    | 100.0%   |
| 08. ANIMALS & BIRDS                             | 43   | 43    | 100.0%   |
| 09. VEHICLES — MILITARY                         | 28   | 28    | 100.0%   |
| 10. VEHICLES — CIVILIAN                         | 154  | 154   | 100.0%   |
| 11. INFRASTRUCTURE                              | 154  | 154   | 100.0%   |
| 12. STREET FURNITURE & SIGNAGE                  | 97   | 97    | 100.0%   |
| 13. FURNITURE                                   | 211  | 211   | 100.0%   |
| 14. INDUSTRIAL EQUIPMENT                        | 135  | 135   | 100.0%   |
| 15. MILITARY PROPS                              | 126  | 126   | 100.0%   |
| 16. DESTRUCTION & DEBRIS                        | 40   | 40    | 100.0%   |
| 17. ENVIRONMENT PROPS & CLUTTER                 | 39   | 39    | 100.0%   |
| 18. WATER & COASTAL OBJECTS                     | 25   | 25    | 100.0%   |
| 21. MILITARY BASE & COMPOUND                    | 84   | 84    | 100.0%   |
| 22. PHARMACEUTICAL & LABORATORY                 | 82   | 82    | 100.0%   |
| 23. HOSPITAL & MEDICAL                          | 81   | 81    | 100.0%   |
| 24. AUTOMOTIVE GARAGE & SERVICE                 | 84   | 84    | 100.0%   |
| 25. RETAIL & COMMERCIAL                         | 105  | 105   | 100.0%   |
| 26. RESTAURANT, HOTEL & ENTERTAINMENT           | 123  | 123   | 100.0%   |
| 27. EDUCATION, CIVIC & RELIGIOUS                | 109  | 109   | 100.0%   |
| 28. TRANSPORT HUBS (AIRPORT, PORT, RAIL, METRO) | 127  | 127   | 100.0%   |
| 29. CONSTRUCTION SITE                           | 56   | 56    | 100.0%   |
| 30. FARM & AGRICULTURE                          | 82   | 82    | 100.0%   |
| 31. PARKS, PLAYGROUNDS & SPORTS                 | 110  | 110   | 100.0%   |
| 32. ENERGY, UTILITIES & TELECOM                 | 87   | 87    | 100.0%   |
| 33. UNDERGROUND, SEWERS & CAVES                 | 57   | 57    | 100.0%   |
| 34. URBAN LIFE & GTA-STYLE LOCATIONS            | 112  | 112   | 100.0%   |
| 35. INDUSTRIAL & MILITARY EXTRAS (BUILDINGS)    | 92   | 92    | 100.0%   |
| 36. VEHICLE WRECKS & ABANDONED ZONES            | 37   | 37    | 100.0%   |
| 37. CRIME SCENES & FORENSICS                    | 26   | 26    | 100.0%   |
| 38. NIGHTLIFE & STRIP CLUBS                     | 16   | 16    | 100.0%   |

## Production notes

- Catalogue and tracking infrastructure prepared on
  `agent/feat/environment-production`. No model produced yet: the directory
  architecture, production rules and sync script are in place, and every
  checklist entry below is waiting for its Blockbench production session.

## 01. MODULAR ARCHITECTURE

### Foundations and floors

- [x] Concrete foundation block — `01-modular-architecture/concrete-foundation-block.glb` — Base block for modular building foundations
- [x] Concrete foundation corner — `01-modular-architecture/concrete-foundation-corner.glb` — Corner block closing modular foundations
- [x] Brick foundation block — `01-modular-architecture/brick-foundation-block.glb` — Brick plinth block under residential kits
- [x] Floor slab tile — `01-modular-architecture/floor-slab-tile.glb` — Standard 4x4 m modular interior floor tile
- [x] Floor slab with opening — `01-modular-architecture/floor-slab-with-opening.glb` — Modular floor tile with a stairwell opening
- [x] Concrete floor slab — `01-modular-architecture/concrete-floor-slab.glb` — Thick floor tile for industrial and bunker kits
- [x] Wooden floor panel — `01-modular-architecture/wooden-floor-panel.glb` — Timber floor panel for houses and cabins
- [x] Metal grating floor tile — `01-modular-architecture/metal-grating-floor-tile.glb` — Floor tile for catwalks and industrial walkways
- [x] Floor step block — `01-modular-architecture/floor-step-block.glb` — Raised platform block joining floor heights
- [x] Floor ramp module — `01-modular-architecture/floor-ramp-module.glb` — Ground ramp tile bridging two floor levels

### Walls and openings

- [x] Concrete wall segment — `01-modular-architecture/concrete-wall-segment.glb` — Plain concrete wall segment for modular buildings
- [x] Brick wall segment — `01-modular-architecture/brick-wall-segment.glb` — Plain brick wall segment for houses and walls
- [x] Plaster wall segment — `01-modular-architecture/plaster-wall-segment.glb` — Painted plaster wall segment for urban buildings
- [x] Wooden wall segment — `01-modular-architecture/wooden-wall-segment.glb` — Timber plank wall segment for cabins and sheds
- [x] Corrugated metal wall segment — `01-modular-architecture/corrugated-metal-wall-segment.glb` — Sheet-metal wall segment for sheds and warehouses
- [x] Stone block wall segment — `01-modular-architecture/stone-block-wall-segment.glb` — Heavy stone wall segment for forts and old buildings
- [x] Half-timbered wall segment — `01-modular-architecture/half-timbered-wall-segment.glb` — Decorative timber-framed wall for old towns
- [x] Reinforced bunker wall segment — `01-modular-architecture/reinforced-bunker-wall-segment.glb` — Thick concrete wall segment for bunker kits
- [x] Concrete wall with window — `01-modular-architecture/concrete-wall-with-window.glb` — Concrete wall segment with a window opening
- [x] Brick wall with window — `01-modular-architecture/brick-wall-with-window.glb` — Brick wall segment with a window opening
- [x] Concrete wall with doorway — `01-modular-architecture/concrete-wall-with-doorway.glb` — Concrete wall segment with a door opening
- [x] Brick wall with doorway — `01-modular-architecture/brick-wall-with-doorway.glb` — Brick wall segment with a door opening
- [x] Concrete wall with garage opening — `01-modular-architecture/concrete-wall-with-garage-opening.glb` — Wall segment with a wide vehicle opening
- [x] Wall corner segment — `01-modular-architecture/wall-corner-segment.glb` — 90-degree corner joining two wall segments
- [x] Wall T-junction segment — `01-modular-architecture/wall-t-junction-segment.glb` — Three-way junction piece joining wall segments
- [x] Low concrete wall segment — `01-modular-architecture/low-concrete-wall-segment.glb` — Waist-high wall for courtyards and rooftop edges
- [x] Interior partition wall segment — `01-modular-architecture/interior-partition-wall-segment.glb` — Thin partition wall for interior layouts
- [x] Interior partition with doorway — `01-modular-architecture/interior-partition-with-doorway.glb` — Partition wall segment with an interior door opening
- [x] Damaged concrete wall segment — `01-modular-architecture/damaged-concrete-wall-segment.glb` — Cracked wall segment for aged and battle-worn kits
- [x] Concrete support column — `01-modular-architecture/concrete-support-column.glb` — Load-bearing concrete column for modular building frames
- [x] Blast wall segment — `01-modular-architecture/blast-wall-segment.glb` — Reinforced protective wall segment for checkpoints

### Roofs and ceilings

- [x] Flat concrete roof tile — `01-modular-architecture/flat-concrete-roof-tile.glb` — Flat roof slab tile for modular buildings
- [x] Roof parapet segment — `01-modular-architecture/roof-parapet-segment.glb` — Rooftop edge parapet piece
- [x] Pitched roof section — `01-modular-architecture/pitched-roof-section.glb` — Mid-slope roof tile for house kits
- [x] Pitched roof ridge piece — `01-modular-architecture/pitched-roof-ridge-piece.glb` — Ridge cap joining two roof slopes
- [x] Pitched roof eave piece — `01-modular-architecture/pitched-roof-eave-piece.glb` — Lower roof edge piece with gutter line
- [x] Pitched roof gable end — `01-modular-architecture/pitched-roof-gable-end.glb` — Triangular gable wall closing a roof end
- [x] Corrugated roof panel — `01-modular-architecture/corrugated-roof-panel.glb` — Corrugated metal sheet roof tile
- [x] Industrial sawtooth roof — `01-modular-architecture/industrial-sawtooth-roof.glb` — Sawtooth factory roof segment
- [x] Skylight roof panel — `01-modular-architecture/skylight-roof-panel.glb` — Roof panel with a glazed skylight
- [x] Roof access hatch — `01-modular-architecture/roof-access-hatch.glb` — Hatch giving access to flat rooftops
- [x] Suspended ceiling tile — `01-modular-architecture/suspended-ceiling-tile.glb` — Dropped interior ceiling tile
- [x] Exposed ceiling beam — `01-modular-architecture/exposed-ceiling-beam.glb` — Structural ceiling beam segment
- [x] Wooden roof truss — `01-modular-architecture/wooden-roof-truss.glb` — Timber truss for pitched roof kits
- [x] Dormer window — `01-modular-architecture/dormer-window.glb` — Projecting roof dormer for pitched-roof houses

### Stairs and vertical circulation

- [x] Straight concrete staircase — `01-modular-architecture/straight-concrete-staircase.glb` — Modular straight stair between floor levels
- [x] Straight wooden staircase — `01-modular-architecture/straight-wooden-staircase.glb` — Timber stair segment for residential kits
- [x] Metal staircase — `01-modular-architecture/metal-staircase.glb` — Industrial metal stair segment
- [x] Spiral staircase — `01-modular-architecture/spiral-staircase.glb` — Compact spiral stair for corners and towers
- [x] Stair landing — `01-modular-architecture/stair-landing.glb` — Landing platform joining stair flights
- [x] Guardrail module — `01-modular-architecture/guardrail-module.glb` — Metal guardrail for landings and mezzanines
- [x] Handrail module — `01-modular-architecture/handrail-module.glb` — Wall-mounted handrail for stairways
- [x] Fixed ladder module — `01-modular-architecture/fixed-ladder-module.glb` — Fixed metal ladder for roof and catwalk access
- [x] Catwalk segment — `01-modular-architecture/catwalk-segment.glb` — Elevated metal walkway segment
- [x] External fire escape — `01-modular-architecture/external-fire-escape.glb` — Metal emergency stair and landing fixed to a building facade

### Doors and windows

- [x] Door frame module — `01-modular-architecture/door-frame-module.glb` — Freestanding door frame module
- [x] Interior door leaf — `01-modular-architecture/interior-door-leaf.glb` — Standard interior door panel
- [x] Exterior wooden door — `01-modular-architecture/exterior-wooden-door.glb` — Reinforced exterior timber door
- [x] Metal door — `01-modular-architecture/metal-door.glb` — Industrial steel door panel
- [x] Double door module — `01-modular-architecture/double-door-module.glb` — Paired door leaves for wide openings
- [x] Window frame module — `01-modular-architecture/window-frame-module.glb` — Standalone window frame module
- [x] Sash window — `01-modular-architecture/sash-window.glb` — Glazed sash window with frame
- [x] Window shutter module — `01-modular-architecture/window-shutter-module.glb` — Exterior wooden window shutters
- [x] Steel roller shutter — `01-modular-architecture/steel-roller-shutter.glb` — Shopfront and garage roller shutter
- [x] Balcony module — `01-modular-architecture/balcony-module.glb` — Small projecting balcony with railing
- [x] Awning module — `01-modular-architecture/awning-module.glb` — Fabric awning over doors and shop windows

## 02. BUILDINGS — RESIDENTIAL & CIVIC

### Residential

- [x] Single-storey house — `02-buildings-residential-civic/single-storey-house.glb` — Small suburban one-floor family house
- [x] Two-storey house — `02-buildings-residential-civic/two-storey-house.glb` — Classic two-floor town house
- [x] Terraced townhouse — `02-buildings-residential-civic/terraced-townhouse.glb` — Row house module for dense streets
- [x] Detached cottage — `02-buildings-residential-civic/detached-cottage.glb` — Small rural cottage with pitched roof
- [x] Country farmhouse — `02-buildings-residential-civic/country-farmhouse.glb` — Farmhouse with attached outbuilding footprint
- [x] Semi-detached house — `02-buildings-residential-civic/semi-detached-house.glb` — Pair of mirrored suburban homes
- [x] Low-rise apartment block — `02-buildings-residential-civic/low-rise-apartment-block.glb` — Three to four floor urban apartment building
- [x] High-rise apartment tower — `02-buildings-residential-civic/high-rise-apartment-tower.glb` — Tall apartment block with balconies
- [x] Holiday cabin — `02-buildings-residential-civic/holiday-cabin.glb` — Small wooden cabin for forest and lake maps
- [x] Garden shed — `02-buildings-residential-civic/garden-shed.glb` — Small timber shed for yards and allotments
- [x] Wooden barn — `02-buildings-residential-civic/wooden-barn.glb` — Large timber barn for farms and fields
- [x] Detached garage — `02-buildings-residential-civic/detached-garage.glb` — Single-car garage for residential lots
- [x] Carport — `02-buildings-residential-civic/carport.glb` — Open-sided shelter for a parked vehicle
- [x] Greenhouse — `02-buildings-residential-civic/greenhouse.glb` — Glass greenhouse for gardens and farms
- [x] Static caravan — `02-buildings-residential-civic/static-caravan.glb` — Trailer home for campsites and trailer parks
- [x] Windmill — `02-buildings-residential-civic/windmill.glb` — Traditional rural windmill landmark
- [x] Water mill — `02-buildings-residential-civic/water-mill.glb` — Riverside mill building with wheel
- [x] Lighthouse — `02-buildings-residential-civic/lighthouse.glb` — Coastal lighthouse landmark
- [x] Ranger hut — `02-buildings-residential-civic/ranger-hut.glb` — Small forest station for park and woodland maps
- [x] Hunting lodge — `02-buildings-residential-civic/hunting-lodge.glb` — Remote timber lodge for forest maps

### Civic and commercial

- [x] Corner shop — `02-buildings-residential-civic/corner-shop.glb` — Small street-corner grocery store
- [x] Supermarket — `02-buildings-residential-civic/supermarket.glb` — Single-storey grocery store with large frontage
- [x] Bakery — `02-buildings-residential-civic/bakery.glb` — Small shopfront bakery for town streets
- [x] Cafe building — `02-buildings-residential-civic/cafe-building.glb` — Small street cafe with terrace frontage
- [x] Restaurant building — `02-buildings-residential-civic/restaurant-building.glb` — Medium restaurant with large windows
- [x] Bar building — `02-buildings-residential-civic/bar-building.glb` — Street bar with dark frontage
- [x] Hotel building — `02-buildings-residential-civic/hotel-building.glb` — Multi-storey hotel for urban maps
- [x] Office building — `02-buildings-residential-civic/office-building.glb` — Mid-rise office block with glazed front
- [x] Office tower — `02-buildings-residential-civic/office-tower.glb` — High-rise office tower for city skylines
- [x] Bank building — `02-buildings-residential-civic/bank-building.glb` — Institutional bank building with columned front
- [x] School building — `02-buildings-residential-civic/school-building.glb` — Two-storey school with yard entrance
- [x] Hospital building — `02-buildings-residential-civic/hospital-building.glb` — Multi-storey hospital block with emergency entrance
- [x] Clinic — `02-buildings-residential-civic/clinic.glb` — Small neighbourhood medical clinic
- [x] Church — `02-buildings-residential-civic/church.glb` — Stone church with bell tower
- [x] Chapel — `02-buildings-residential-civic/chapel.glb` — Small roadside chapel
- [x] Town hall — `02-buildings-residential-civic/town-hall.glb` — Civic town hall with clock tower
- [x] Police station — `02-buildings-residential-civic/police-station.glb` — Local police station building
- [x] Fire station — `02-buildings-residential-civic/fire-station.glb` — Fire station with engine bay doors
- [x] Library — `02-buildings-residential-civic/library.glb` — Public library building for town centres
- [x] Post office — `02-buildings-residential-civic/post-office.glb` — Small postal office with service windows
- [x] Cinema — `02-buildings-residential-civic/cinema.glb` — Cinema building with marquee front
- [x] Museum — `02-buildings-residential-civic/museum.glb` — Neoclassical museum building for plazas
- [x] Service station — `02-buildings-residential-civic/service-station.glb` — Roadside fuel station with canopy
- [x] Car wash — `02-buildings-residential-civic/car-wash.glb` — Drive-through car wash building
- [x] Repair garage — `02-buildings-residential-civic/repair-garage.glb` — Small vehicle repair garage with two bays
- [x] Bus depot — `02-buildings-residential-civic/bus-depot.glb` — Bus parking and maintenance depot
- [x] Ferry terminal — `02-buildings-residential-civic/ferry-terminal.glb` — Small passenger ferry terminal building
- [x] Border post — `02-buildings-residential-civic/border-post.glb` — Roadside border control building
- [x] Train station building — `02-buildings-residential-civic/train-station-building.glb` — Small town railway station with platform canopy
- [x] Market stall — `02-buildings-residential-civic/market-stall.glb` — Covered market stall with pitched canvas roof
- [x] Public toilet block — `02-buildings-residential-civic/public-toilet-block.glb` — Small public toilet block for parks and town squares

## 03. BUILDINGS — INDUSTRIAL & MILITARY

### Industrial

- [x] Factory hall — `03-buildings-industrial-military/factory-hall.glb` — Large production hall with sawtooth roof
- [x] Assembly hall — `03-buildings-industrial-military/assembly-hall.glb` — Wide assembly building with crane bays
- [x] Warehouse building — `03-buildings-industrial-military/warehouse-building.glb` — Storage warehouse with loading bays
- [x] Logistics depot — `03-buildings-industrial-military/logistics-depot.glb` — Distribution depot with truck court
- [x] Aircraft hangar — `03-buildings-industrial-military/aircraft-hangar.glb` — Large hangar for aircraft and cargo
- [x] Vehicle hangar — `03-buildings-industrial-military/vehicle-hangar.glb` — Covered bay for military vehicles
- [x] Workshop building — `03-buildings-industrial-military/workshop-building.glb` — General repair workshop building
- [x] Machine shop — `03-buildings-industrial-military/machine-shop.glb` — Small machining workshop building
- [x] Boiler house — `03-buildings-industrial-military/boiler-house.glb` — Standalone boiler building with chimney
- [x] Power substation building — `03-buildings-industrial-military/power-substation-building.glb` — Walled electrical substation enclosure
- [x] Power plant hall — `03-buildings-industrial-military/power-plant-hall.glb` — Turbine hall for a power station
- [x] Cooling tower — `03-buildings-industrial-military/cooling-tower.glb` — Concrete cooling tower for power plants
- [x] Refinery processing unit — `03-buildings-industrial-military/refinery-processing-unit.glb` — Distillation unit with pipework and stacks
- [x] Chemical storage building — `03-buildings-industrial-military/chemical-storage-building.glb` — Hazmat storage building with vents
- [x] Grain silo — `03-buildings-industrial-military/grain-silo.glb` — Tall cylindrical grain silo
- [x] Concrete silo cluster — `03-buildings-industrial-military/concrete-silo-cluster.glb` — Grouped concrete storage silos
- [x] Fuel storage tank — `03-buildings-industrial-military/fuel-storage-tank.glb` — Large cylindrical fuel storage tank
- [x] Sawmill — `03-buildings-industrial-military/sawmill.glb` — Open-sided timber sawmill building
- [x] Quarry crusher house — `03-buildings-industrial-military/quarry-crusher-house.glb` — Crusher and conveyor house for quarries
- [x] Mine headframe — `03-buildings-industrial-military/mine-headframe.glb` — Steel mine shaft headframe
- [x] Mine entrance portal — `03-buildings-industrial-military/mine-entrance-portal.glb` — Timber-framed mine tunnel entrance
- [x] Freight terminal shed — `03-buildings-industrial-military/freight-terminal-shed.glb` — Railway freight shed with platforms
- [x] Railway engine shed — `03-buildings-industrial-military/railway-engine-shed.glb` — Roundhouse-style locomotive shed
- [x] Loading dock canopy — `03-buildings-industrial-military/loading-dock-canopy.glb` — Covered loading dock for warehouses
- [x] Container office — `03-buildings-industrial-military/container-office.glb` — Converted shipping container site office
- [x] Factory chimney — `03-buildings-industrial-military/factory-chimney.glb` — Tall brick industrial chimney
- [x] Gas holder — `03-buildings-industrial-military/gas-holder.glb` — Cylindrical gas storage holder frame
- [x] Water tower — `03-buildings-industrial-military/water-tower.glb` — Elevated steel water tower
- [x] Port warehouse — `03-buildings-industrial-military/port-warehouse.glb` — Dockside warehouse with crane apron
- [x] Airport control tower — `03-buildings-industrial-military/airport-control-tower.glb` — Civilian airfield control tower
- [x] Wind turbine — `03-buildings-industrial-military/wind-turbine.glb` — Tall three-blade wind turbine for open farmland
- [x] Solar panel array — `03-buildings-industrial-military/solar-panel-array.glb` — Ground-mounted solar panel farm strip

### Military

- [x] Barracks building — `03-buildings-industrial-military/barracks-building.glb` — Squared military barracks with dormitory windows
- [x] Officers' quarters — `03-buildings-industrial-military/officers-quarters.glb` — Smaller military housing building
- [x] Prefab barracks — `03-buildings-industrial-military/prefab-barracks.glb` — Prefabricated field barracks hut
- [x] Concrete command bunker — `03-buildings-industrial-military/concrete-command-bunker.glb` — Reinforced underground command bunker
- [x] Bunker entrance — `03-buildings-industrial-military/bunker-entrance.glb` — Armoured entrance block with blast door
- [x] Pillbox — `03-buildings-industrial-military/pillbox.glb` — Small concrete defensive pillbox
- [x] Observation watchtower — `03-buildings-industrial-military/observation-watchtower.glb` — Tall wooden or metal guard tower
- [x] Guardhouse — `03-buildings-industrial-military/guardhouse.glb` — Small gatehouse for base entrances
- [x] Checkpoint gatehouse — `03-buildings-industrial-military/checkpoint-gatehouse.glb` — Checkpoint booth with barrier and windows
- [x] Armory building — `03-buildings-industrial-military/armory-building.glb` — Reinforced building storing small arms
- [x] Munitions depot — `03-buildings-industrial-military/munitions-depot.glb` — Hardened ammunition storage depot
- [x] Motor pool garage — `03-buildings-industrial-military/motor-pool-garage.glb` — Garage shed for military vehicles
- [x] Military hospital — `03-buildings-industrial-military/military-hospital.glb` — Field hospital building with marked roof
- [x] Radar station — `03-buildings-industrial-military/radar-station.glb` — Radar station building with rotating antenna
- [x] Military fuel depot — `03-buildings-industrial-military/military-fuel-depot.glb` — Protected fuel storage and pump station
- [x] Field command post — `03-buildings-industrial-military/field-command-post.glb` — Camouflaged command post structure
- [x] Airfield hangar — `03-buildings-industrial-military/airfield-hangar.glb` — Military airfield hangar with blast doors
- [x] Airfield tower — `03-buildings-industrial-military/airfield-tower.glb` — Military air traffic control tower
- [x] Helipad — `03-buildings-industrial-military/helipad.glb` — Military base helipad with marked landing circle

## 04. INTERIORS

### Room shells

- [x] Living room shell — `04-interiors/living-room-shell.glb` — Living room module ready for furniture dressing
- [x] Kitchen shell — `04-interiors/kitchen-shell.glb` — Kitchen room module with counter footprint
- [x] Bedroom shell — `04-interiors/bedroom-shell.glb` — Standard bedroom room module
- [x] Bathroom shell — `04-interiors/bathroom-shell.glb` — Small tiled bathroom room module
- [x] Office room shell — `04-interiors/office-room-shell.glb` — Single office room module
- [x] Meeting room shell — `04-interiors/meeting-room-shell.glb` — Conference room module
- [x] Classroom shell — `04-interiors/classroom-shell.glb` — School classroom module
- [x] Hospital room shell — `04-interiors/hospital-room-shell.glb` — Patient room module
- [x] Laboratory shell — `04-interiors/laboratory-shell.glb` — Laboratory room module with worktop footprint
- [x] Storage room shell — `04-interiors/storage-room-shell.glb` — Small storage room module
- [x] Basement shell — `04-interiors/basement-shell.glb` — Concrete basement room module
- [x] Attic shell — `04-interiors/attic-shell.glb` — Sloped-roof attic room module
- [x] Bunker room shell — `04-interiors/bunker-room-shell.glb` — Reinforced interior bunker room module
- [x] Server room shell — `04-interiors/server-room-shell.glb` — Raised-floor server room module
- [x] Security room shell — `04-interiors/security-room-shell.glb` — Guard and monitoring room module
- [x] Holding cell shell — `04-interiors/holding-cell-shell.glb` — Small barred cell room module
- [x] Shop interior shell — `04-interiors/shop-interior-shell.glb` — Retail shop room module with shelving layout
- [x] Cafe interior shell — `04-interiors/cafe-interior-shell.glb` — Cafe dining room module
- [x] Warehouse interior bay — `04-interiors/warehouse-interior-bay.glb` — Open industrial hall interior bay
- [x] Hangar interior bay — `04-interiors/hangar-interior-bay.glb` — Wide aircraft hangar interior bay
- [x] Restaurant kitchen shell — `04-interiors/restaurant-kitchen-shell.glb` — Professional kitchen room module with extraction hood footprint
- [x] Locker room shell — `04-interiors/locker-room-shell.glb` — Changing room module with bench and locker footprint

### Corridors and circulation

- [x] Corridor segment — `04-interiors/corridor-segment.glb` — Straight interior corridor module
- [x] Corridor corner — `04-interiors/corridor-corner.glb` — L-shaped corridor junction module
- [x] Corridor T-junction — `04-interiors/corridor-t-junction.glb` — T-shaped corridor junction module
- [x] Stairwell module — `04-interiors/stairwell-module.glb` — Enclosed stairwell interior module
- [x] Elevator shaft module — `04-interiors/elevator-shaft-module.glb` — Interior elevator shaft module
- [x] Elevator cabin — `04-interiors/elevator-cabin.glb` — Elevator car interior fixture
- [x] Exterior stairwell — `04-interiors/exterior-stairwell.glb` — Enclosed emergency stairwell structure

### Interior architecture pieces

- [x] Interior wall panel — `04-interiors/interior-wall-panel.glb` — Decorative interior wall panel segment
- [x] Glass partition — `04-interiors/glass-partition.glb` — Framed glass partition for offices
- [x] Sliding glass door — `04-interiors/sliding-glass-door.glb` — Automatic sliding interior glass door
- [x] Revolving door — `04-interiors/revolving-door.glb` — Revolving entrance door module
- [x] Floor drain — `04-interiors/floor-drain.glb` — Metal floor drain fixture
- [x] Wall vent grille — `04-interiors/wall-vent-grille.glb` — Ventilation grille wall fixture
- [x] Exposed ductwork segment — `04-interiors/exposed-ductwork-segment.glb` — Ceiling ventilation duct segment
- [x] Ceiling fan — `04-interiors/ceiling-fan.glb` — Hanging industrial ceiling fan
- [x] Recessed ceiling light — `04-interiors/recessed-ceiling-light.glb` — Flush ceiling light fixture
- [x] Wall sconce — `04-interiors/wall-sconce.glb` — Wall-mounted interior light fixture
- [x] Skirting board segment — `04-interiors/skirting-board-segment.glb` — Wall base trim segment
- [x] Interior door with frame — `04-interiors/interior-door-with-frame.glb` — Door leaf prefitted with frame
- [x] Fire door — `04-interiors/fire-door.glb` — Heavy fire-rated interior door

### Room shells (extension)

- [x] Hallway shell — `04-interiors/hallway-shell.glb` — Entry corridor of a home
- [x] Garage interior shell — `04-interiors/garage-interior-shell.glb` — Home garage room
- [x] Utility room shell — `04-interiors/utility-room-shell.glb` — Boiler and laundry room
- [x] Pantry shell — `04-interiors/pantry-shell.glb` — Small food storage room
- [x] Nursery shell — `04-interiors/nursery-shell.glb` — Baby room
- [x] Home office shell — `04-interiors/home-office-shell.glb` — Study room
- [x] Dining room shell — `04-interiors/dining-room-shell.glb` — Separate dining room
- [x] Open-plan loft shell — `04-interiors/open-plan-loft-shell.glb` — Large open apartment room
- [x] Studio apartment shell — `04-interiors/studio-apartment-shell.glb` — Single-room flat
- [x] Penthouse suite shell — `04-interiors/penthouse-suite-shell.glb` — Luxury top-floor flat
- [x] Reception hall shell — `04-interiors/reception-hall-shell.glb` — Office or hotel lobby
- [x] Open-plan office shell — `04-interiors/open-plan-office-shell.glb` — Cubicle-based work floor
- [x] Break room shell — `04-interiors/break-room-shell.glb` — Staff kitchenette and tables
- [x] Restroom shell — `04-interiors/restroom-shell.glb` — Public bathroom room
- [x] Janitor closet shell — `04-interiors/janitor-closet-shell.glb` — Cleaning supplies room
- [x] Archive room shell — `04-interiors/archive-room-shell.glb` — Rows of shelving
- [x] Boardroom shell — `04-interiors/boardroom-shell.glb` — Executive meeting room
- [x] Interrogation room shell — `04-interiors/interrogation-room-shell.glb` — Bare room for police
- [x] Evidence room shell — `04-interiors/evidence-room-shell.glb` — Cage shelving storage
- [x] Briefing room shell — `04-interiors/briefing-room-shell.glb` — Military or police briefing hall
- [x] Operating theatre shell — `04-interiors/operating-theatre-shell.glb` — Surgical room
- [x] Pharmacy back room shell — `04-interiors/pharmacy-back-room-shell.glb` — Stock and dispensing room
- [x] Cold room shell — `04-interiors/cold-room-shell.glb` — Refrigerated storage room
- [x] Panic room shell — `04-interiors/panic-room-shell.glb` — Reinforced hidden room
- [x] Vault room shell — `04-interiors/vault-room-shell.glb` — Bank vault interior
- [x] Workshop interior shell — `04-interiors/workshop-interior-shell.glb` — Mechanics' workshop room
- [x] Cellar shell — `04-interiors/cellar-shell.glb` — Wine cellar room
- [x] Sauna shell — `04-interiors/sauna-shell.glb` — Wooden sauna room
- [x] Elevator lobby shell — `04-interiors/elevator-lobby-shell.glb` — Landing in front of lifts
- [x] Parking garage level shell — `04-interiors/parking-garage-level-shell.glb` — Underground car park level
- [x] Attic bedroom shell — `04-interiors/attic-bedroom-shell.glb` — Slanted-ceiling room
- [x] Staircase hall shell — `04-interiors/staircase-hall-shell.glb` — Large staircase entry hall

### Corridors and circulation (extension)

- [x] Basement corridor segment — `04-interiors/basement-corridor-segment.glb` — Pipes and bare concrete corridor
- [x] Emergency exit corridor segment — `04-interiors/emergency-exit-corridor-segment.glb` — Lit exit route
- [x] Service corridor segment — `04-interiors/service-corridor-segment.glb` — Narrow back-of-house corridor

### Interior architecture pieces (extension)

- [x] Ceiling tile — `04-interiors/ceiling-tile.glb` — Suspended acoustic tile
- [x] Ceiling tile with vent — `04-interiors/ceiling-tile-with-vent.glb` — Suspended tile with air vent
- [x] Raised floor panel — `04-interiors/raised-floor-panel.glb` — Data room floor tile
- [x] Baseboard heating strip — `04-interiors/baseboard-heating-strip.glb` — Low wall heater
- [x] Window frame interior — `04-interiors/window-frame-interior.glb` — Indoor window sill and frame

### Doors and openings (extension)

- [x] Door frame with transom — `04-interiors/door-frame-with-transom.glb` — Upper glass door frame
- [x] Double door — `04-interiors/double-door.glb` — Pair of swing doors
- [x] Swing saloon door — `04-interiors/swing-saloon-door.glb` — Bar-style half doors
- [x] Roller shutter door — `04-interiors/roller-shutter-door.glb` — Rolling steel garage door
- [x] Security shutter — `04-interiors/security-shutter.glb` — Shop shutter
- [x] Vault door — `04-interiors/vault-door.glb` — Heavy circular or square vault door
- [x] Cell door — `04-interiors/cell-door.glb` — Steel door with hatch
- [x] Blast door — `04-interiors/blast-door.glb` — Heavy sealed bunker door
- [x] Pocket door — `04-interiors/pocket-door.glb` — Sliding door into wall
- [x] Dutch door — `04-interiors/dutch-door.glb` — Split horizontal door

## 05. VEGETATION — TREES & SHRUBS

### Temperate trees

- [x] Oak tree — `05-vegetation-trees/oak-tree.glb` — Medium broadleaf oak for woodlands and parks
- [x] Large oak tree — `05-vegetation-trees/large-oak-tree.glb` — Large landmark oak for map focal points
- [x] Birch tree — `05-vegetation-trees/birch-tree.glb` — Slender white-bark birch for mixed forests
- [x] Maple tree — `05-vegetation-trees/maple-tree.glb` — Broad maple with autumn-ready crown
- [x] Beech tree — `05-vegetation-trees/beech-tree.glb` — Dense-crowned beech for temperate forests
- [x] Poplar tree — `05-vegetation-trees/poplar-tree.glb` — Tall narrow poplar for roadsides
- [x] Rowan tree — `05-vegetation-trees/rowan-tree.glb` — Small mountain rowan with berry clusters
- [x] Willow tree — `05-vegetation-trees/willow-tree.glb` — Drooping willow beside rivers and ponds
- [x] Apple tree — `05-vegetation-trees/apple-tree.glb` — Small orchard apple tree
- [x] Young tree sapling — `05-vegetation-trees/young-tree-sapling.glb` — Young sapling for regrowth and parks
- [x] Cherry tree — `05-vegetation-trees/cherry-tree.glb` — Flowering cherry blossom tree for parks and gardens

### Conifer trees

- [x] Pine tree — `05-vegetation-trees/pine-tree.glb` — Tall pine for forests and hills
- [x] Tall pine — `05-vegetation-trees/tall-pine.glb` — Very tall pine silhouette for skyline layers
- [x] Spruce tree — `05-vegetation-trees/spruce-tree.glb` — Dense conical spruce for cold maps
- [x] Fir tree — `05-vegetation-trees/fir-tree.glb` — Layered fir for mountain forests
- [x] Larch tree — `05-vegetation-trees/larch-tree.glb` — Light-needle larch for alpine woods
- [x] Conifer sapling — `05-vegetation-trees/conifer-sapling.glb` — Young conifer for forest floors
- [x] Cypress tree — `05-vegetation-trees/cypress-tree.glb` — Tall narrow cypress for Mediterranean and cemetery maps

### Tropical and arid trees

- [x] Palm tree — `05-vegetation-trees/palm-tree.glb` — Tall coconut palm for coasts and tropical maps
- [x] Date palm — `05-vegetation-trees/date-palm.glb` — Shorter date palm for desert oases
- [x] Acacia tree — `05-vegetation-trees/acacia-tree.glb` — Flat-topped acacia for savanna and desert
- [x] Baobab tree — `05-vegetation-trees/baobab-tree.glb` — Massive baobab trunk for arid maps
- [x] Mangrove tree — `05-vegetation-trees/mangrove-tree.glb` — Stilt-rooted mangrove for swamps and coasts
- [x] Olive tree — `05-vegetation-trees/olive-tree.glb` — Gnarled olive tree for Mediterranean maps
- [x] Eucalyptus tree — `05-vegetation-trees/eucalyptus-tree.glb` — Tall pale-bark eucalyptus for dry and arid maps

### Dead and damaged trees

- [x] Dead tree — `05-vegetation-trees/dead-tree.glb` — Bare dead tree for blighted and winter maps
- [x] Burnt tree — `05-vegetation-trees/burnt-tree.glb` — Charred tree trunk for fire-damaged zones
- [x] Broken tree — `05-vegetation-trees/broken-tree.glb` — Split tree with hanging limb for storm damage
- [x] Fallen tree trunk — `05-vegetation-trees/fallen-tree-trunk.glb` — Fallen trunk blocking paths and providing cover
- [x] Tree stump — `05-vegetation-trees/tree-stump.glb` — Cut tree stump for clearings and logging sites
- [x] Hollow stump — `05-vegetation-trees/hollow-stump.glb` — Hollow mossy stump for forest detail

### Shrubs

- [x] Leafy bush — `05-vegetation-trees/leafy-bush.glb` — Rounded green bush for parks and gardens
- [x] Dense bush — `05-vegetation-trees/dense-bush.glb` — Thick undergrowth bush for cover
- [x] Dry bush — `05-vegetation-trees/dry-bush.glb` — Parched bush for arid and savanna maps
- [x] Berry bush — `05-vegetation-trees/berry-bush.glb` — Small berry bush for forest margins
- [x] Flowering bush — `05-vegetation-trees/flowering-bush.glb` — Flowering ornamental bush for towns
- [x] Bramble patch — `05-vegetation-trees/bramble-patch.glb` — Thorny bramble clump for rough ground
- [x] Hedge segment — `05-vegetation-trees/hedge-segment.glb` — Straight garden hedge segment
- [x] Hedge corner — `05-vegetation-trees/hedge-corner.glb` — Corner garden hedge piece
- [x] Hedge end — `05-vegetation-trees/hedge-end.glb` — Rounded hedge end piece
- [x] Overgrown shrub — `05-vegetation-trees/overgrown-shrub.glb` — Wild overgrown shrub for abandoned areas

## 06. VEGETATION — GROUND COVER & PLANTS

### Grasses and flowers

- [x] Grass clump — `06-vegetation-ground-cover/grass-clump.glb` — Small grass tuft for natural ground detail
- [x] Tall grass clump — `06-vegetation-ground-cover/tall-grass-clump.glb` — Tall grass clump for fields and concealment
- [x] Dry grass clump — `06-vegetation-ground-cover/dry-grass-clump.glb` — Dry grass tuft for arid ground
- [x] Wildflower patch — `06-vegetation-ground-cover/wildflower-patch.glb` — Mixed wildflower patch for meadows
- [x] Daisy cluster — `06-vegetation-ground-cover/daisy-cluster.glb` — Small daisy cluster for lawns
- [x] Poppy cluster — `06-vegetation-ground-cover/poppy-cluster.glb` — Red poppy cluster for fields and memorials
- [x] Sunflower patch — `06-vegetation-ground-cover/sunflower-patch.glb` — Sunflower patch for farm edges
- [x] Thistle patch — `06-vegetation-ground-cover/thistle-patch.glb` — Prickly thistle patch for rough wasteland ground
- [x] Lavender patch — `06-vegetation-ground-cover/lavender-patch.glb` — Purple lavender clump for garden beds

### Ferns, moss and aquatic plants

- [x] Fern — `06-vegetation-ground-cover/fern.glb` — Single woodland fern
- [x] Fern cluster — `06-vegetation-ground-cover/fern-cluster.glb` — Dense fern cluster for shaded forest floors
- [x] Reed clump — `06-vegetation-ground-cover/reed-clump.glb` — Reed clump for pond and river edges
- [x] Cattail clump — `06-vegetation-ground-cover/cattail-clump.glb` — Cattail clump for marsh edges
- [x] Moss patch — `06-vegetation-ground-cover/moss-patch.glb` — Ground moss patch for damp forest floors
- [x] Moss clump — `06-vegetation-ground-cover/moss-clump.glb` — Raised moss clump for rocks and logs
- [x] Lichen patch — `06-vegetation-ground-cover/lichen-patch.glb` — Lichen patch for old rocks and walls
- [x] Ivy patch — `06-vegetation-ground-cover/ivy-patch.glb` — Ground ivy patch spreading over walls
- [x] Climbing ivy — `06-vegetation-ground-cover/climbing-ivy.glb` — Climbing ivy covering wall sections
- [x] Hanging vines — `06-vegetation-ground-cover/hanging-vines.glb` — Hanging vines for trees and overpasses
- [x] Lily pads — `06-vegetation-ground-cover/lily-pads.glb` — Floating lily pads for ponds
- [x] Seaweed cluster — `06-vegetation-ground-cover/seaweed-cluster.glb` — Seaweed cluster for shallow water and shores
- [x] Kelp cluster — `06-vegetation-ground-cover/kelp-cluster.glb` — Tall kelp cluster for deeper water

### Mushrooms and desert plants

- [x] Mushroom cluster — `06-vegetation-ground-cover/mushroom-cluster.glb` — Small forest mushroom cluster
- [x] Toadstool cluster — `06-vegetation-ground-cover/toadstool-cluster.glb` — Red toadstool cluster for shaded woods
- [x] Small cactus — `06-vegetation-ground-cover/small-cactus.glb` — Small round cactus for desert floors
- [x] Barrel cactus — `06-vegetation-ground-cover/barrel-cactus.glb` — Barrel cactus for arid maps
- [x] Prickly pear — `06-vegetation-ground-cover/prickly-pear.glb` — Prickly pear cactus clump
- [x] Desert shrub — `06-vegetation-ground-cover/desert-shrub.glb` — Sparse desert shrub for dry maps
- [x] Bamboo clump — `06-vegetation-ground-cover/bamboo-clump.glb` — Bamboo clump for tropical groves

### Farm crops and hay

- [x] Wheat crop patch — `06-vegetation-ground-cover/wheat-crop-patch.glb` — Wheat crop patch for farm fields
- [x] Corn stalk cluster — `06-vegetation-ground-cover/corn-stalk-cluster.glb` — Corn stalk cluster for farm plots
- [x] Pumpkin patch — `06-vegetation-ground-cover/pumpkin-patch.glb` — Pumpkin patch for farm and autumn maps
- [x] Hay bale — `06-vegetation-ground-cover/hay-bale.glb` — Round hay bale for fields and farms
- [x] Straw pile — `06-vegetation-ground-cover/straw-pile.glb` — Loose straw pile for barns and farms
- [x] Vegetable garden bed — `06-vegetation-ground-cover/vegetable-garden-bed.glb` — Timber-framed vegetable plot for cottage gardens

## 07. ROCKS & TERRAIN FEATURES

### Boulders and rock clusters

- [x] Large boulder — `07-rocks-terrain/large-boulder.glb` — Landmark boulder for cover and blocking
- [x] Medium boulder — `07-rocks-terrain/medium-boulder.glb` — Common boulder for scattered cover
- [x] Small boulder — `07-rocks-terrain/small-boulder.glb` — Small boulder for ground clutter
- [x] Rock cluster — `07-rocks-terrain/rock-cluster.glb` — Grouped rocks for slope detail
- [x] Rock spire — `07-rocks-terrain/rock-spire.glb` — Tall rock spire for dramatic terrain
- [x] Flat rock slab — `07-rocks-terrain/flat-rock-slab.glb` — Flat slab for paths and low cover
- [x] Cracked rock — `07-rocks-terrain/cracked-rock.glb` — Fractured rock with visible cracks
- [x] Mossy boulder — `07-rocks-terrain/mossy-boulder.glb` — Boulder covered in moss for damp forests
- [x] Snow-capped rock — `07-rocks-terrain/snow-capped-rock.glb` — Rock topped with snow for winter maps
- [x] Pebble scatter — `07-rocks-terrain/pebble-scatter.glb` — Scattered pebble patch for ground detail
- [x] Stepping stones — `07-rocks-terrain/stepping-stones.glb` — Row of flat stones for shallow water crossings

### Cliffs and mountain shapes

- [x] Cliff face segment — `07-rocks-terrain/cliff-face-segment.glb` — Modular vertical cliff face segment
- [x] Cliff corner — `07-rocks-terrain/cliff-corner.glb` — Corner piece joining cliff faces
- [x] Cliff overhang — `07-rocks-terrain/cliff-overhang.glb` — Overhanging cliff piece for ledges
- [x] Cliff arch — `07-rocks-terrain/cliff-arch.glb` — Natural rock arch landmark
- [x] Mountain peak — `07-rocks-terrain/mountain-peak.glb` — Rocky peak block for distant terrain
- [x] Rock ledge — `07-rocks-terrain/rock-ledge.glb` — Narrow ledge piece for climbing routes
- [x] Scree slope — `07-rocks-terrain/scree-slope.glb` — Loose stone slope piece for mountain bases
- [x] Quarry stone block — `07-rocks-terrain/quarry-stone-block.glb` — Cut stone block for quarries and ruins
- [x] Cave entrance — `07-rocks-terrain/cave-entrance.glb` — Rock opening leading into a cave
- [x] Stalagmite — `07-rocks-terrain/stalagmite.glb` — Cave floor rock spike
- [x] Stalactite — `07-rocks-terrain/stalactite.glb` — Cave ceiling hanging spike
- [x] Canyon wall segment — `07-rocks-terrain/canyon-wall-segment.glb` — Stratified red-rock canyon wall module
- [x] Sandstone mesa — `07-rocks-terrain/sandstone-mesa.glb` — Flat-topped sandstone mesa landmark for desert maps

### Volcanic, snow and ice shapes

- [x] Volcanic rock — `07-rocks-terrain/volcanic-rock.glb` — Dark volcanic rock for lava zones
- [x] Lava rock pillar — `07-rocks-terrain/lava-rock-pillar.glb` — Basalt pillar for volcanic terrain
- [x] Ice block — `07-rocks-terrain/ice-block.glb` — Solid ice block for frozen rivers
- [x] Ice floe — `07-rocks-terrain/ice-floe.glb` — Floating ice floe for cold water
- [x] Iceberg — `07-rocks-terrain/iceberg.glb` — Large iceberg for arctic waters
- [x] Icicle cluster — `07-rocks-terrain/icicle-cluster.glb` — Hanging icicles for cliffs and eaves
- [x] Snow drift — `07-rocks-terrain/snow-drift.glb` — Wind-blown snow mound

### Sand, soil and craters

- [x] Sand dune — `07-rocks-terrain/sand-dune.glb` — Dune mound for desert terrain
- [x] Dirt mound — `07-rocks-terrain/dirt-mound.glb` — Excavated dirt pile
- [x] Mud mound — `07-rocks-terrain/mud-mound.glb` — Wet mud heap for trenches
- [x] Crater small — `07-rocks-terrain/crater-small.glb` — Small impact crater for terrain scars
- [x] Crater large — `07-rocks-terrain/crater-large.glb` — Large shell crater for battlefields
- [x] Sinkhole — `07-rocks-terrain/sinkhole.glb` — Collapsed ground opening
- [x] Exposed tree roots — `07-rocks-terrain/exposed-tree-roots.glb` — Root tangle at a tree base
- [x] Root arch — `07-rocks-terrain/root-arch.glb` — Arching root bridge over paths

## 08. ANIMALS & BIRDS

### Birds

- [x] Pigeon — `08-animals-birds/pigeon.glb` — Common town pigeon
- [x] Crow — `08-animals-birds/crow.glb` — Black crow for fields and ruins
- [x] Seagull — `08-animals-birds/seagull.glb` — Coastal seagull
- [x] Sparrow — `08-animals-birds/sparrow.glb` — Small yard sparrow
- [x] Hawk — `08-animals-birds/hawk.glb` — Perched hawk for open country
- [x] Eagle — `08-animals-birds/eagle.glb` — Large soaring eagle for mountains
- [x] Vulture — `08-animals-birds/vulture.glb` — Scavenger vulture for arid maps
- [x] Owl — `08-animals-birds/owl.glb` — Perched owl for night and forest sets
- [x] Chicken — `08-animals-birds/chicken.glb` — Farm chicken for rural maps
- [x] Rooster — `08-animals-birds/rooster.glb` — Farm rooster
- [x] Duck — `08-animals-birds/duck.glb` — Farm pond duck
- [x] Goose — `08-animals-birds/goose.glb` — Farmyard goose

### Farm animals

- [x] Cow — `08-animals-birds/cow.glb` — Dairy cow for pasture scenes
- [x] Sheep — `08-animals-birds/sheep.glb` — Grazing sheep for fields
- [x] Goat — `08-animals-birds/goat.glb` — Mountain goat for rural terrain
- [x] Pig — `08-animals-birds/pig.glb` — Farm pig for enclosures
- [x] Horse — `08-animals-birds/horse.glb` — Working horse for farms and patrols
- [x] Donkey — `08-animals-birds/donkey.glb` — Working donkey for rural maps

### Wild mammals

- [x] Dog — `08-animals-birds/dog.glb` — Guard dog for yards and stations
- [x] Cat — `08-animals-birds/cat.glb` — Stray cat for urban props
- [x] Deer — `08-animals-birds/deer.glb` — Woodland deer
- [x] Stag — `08-animals-birds/stag.glb` — Antlered stag for forest landmarks
- [x] Rabbit — `08-animals-birds/rabbit.glb` — Small woodland rabbit
- [x] Squirrel — `08-animals-birds/squirrel.glb` — Tree squirrel for parks
- [x] Rat — `08-animals-birds/rat.glb` — Scavenging rat for alleys and sewers
- [x] Fox — `08-animals-birds/fox.glb` — Red fox for rural fringes
- [x] Wolf — `08-animals-birds/wolf.glb` — Wolf for wilderness areas
- [x] Wild boar — `08-animals-birds/wild-boar.glb` — Wild boar for forest undergrowth
- [x] Bear — `08-animals-birds/bear.glb` — Large bear for remote wilderness
- [x] Raccoon — `08-animals-birds/raccoon.glb` — Raccoon for urban waste areas
- [x] Moose — `08-animals-birds/moose.glb` — Large antlered moose for northern woodland maps
- [x] Camel — `08-animals-birds/camel.glb` — Desert camel for arid maps and oases
- [x] Crocodile — `08-animals-birds/crocodile.glb` — Crocodile lounging on riverbanks and swamps

### Small creatures

- [x] Frog — `08-animals-birds/frog.glb` — Pond frog for wetlands
- [x] Toad — `08-animals-birds/toad.glb` — Ground toad for damp woods
- [x] Snake — `08-animals-birds/snake.glb` — Coiled snake for dry terrain
- [x] Lizard — `08-animals-birds/lizard.glb` — Small rock lizard
- [x] Turtle — `08-animals-birds/turtle.glb` — Pond turtle
- [x] Fish — `08-animals-birds/fish.glb` — Simple fish for water bodies
- [x] Crab — `08-animals-birds/crab.glb` — Shore crab for beaches
- [x] Butterfly — `08-animals-birds/butterfly.glb` — Ambient butterfly for flower patches

### Fossil skeletons

- [x] Dinosaur fossil skeleton — `08-animals-birds/dinosaur-fossil-skeleton.glb` — Colossal fossilised theropod skeleton landmark on a museum mount
- [x] Scattered fossil bones — `08-animals-birds/scattered-fossil-bones.glb` — Rare weathered fossil bones half-buried in the ground as a natural discovery

## 09. VEHICLES — MILITARY

### Armoured vehicles

- [x] Main battle tank — `09-vehicles-military/main-battle-tank.glb` — Heavy tracked tank prop for battlefields
- [x] Light tank — `09-vehicles-military/light-tank.glb` — Light tracked tank prop
- [x] Armoured personnel carrier — `09-vehicles-military/armoured-personnel-carrier.glb` — Wheeled or tracked troop carrier
- [x] Infantry fighting vehicle — `09-vehicles-military/infantry-fighting-vehicle.glb` — Compact tracked fighting vehicle hull
- [x] Armoured reconnaissance car — `09-vehicles-military/armoured-reconnaissance-car.glb` — Light wheeled scout car
- [x] Mine-resistant vehicle — `09-vehicles-military/mine-resistant-vehicle.glb` — Heavy wheeled MRAP hull
- [x] Armoured recovery vehicle — `09-vehicles-military/armoured-recovery-vehicle.glb` — Tracked recovery and tow vehicle

### Utility and transport

- [x] Military jeep — `09-vehicles-military/military-jeep.glb` — Light military utility jeep
- [x] Military cargo truck — `09-vehicles-military/military-cargo-truck.glb` — Covered cargo truck for convoys
- [x] Military tanker truck — `09-vehicles-military/military-tanker-truck.glb` — Fuel tanker truck for bases
- [x] Military ambulance — `09-vehicles-military/military-ambulance.glb` — Field ambulance van
- [x] Troop carrier truck — `09-vehicles-military/troop-carrier-truck.glb` — Open-bed truck for troop transport
- [x] Command vehicle — `09-vehicles-military/command-vehicle.glb` — Van converted into a command post
- [x] Radio vehicle — `09-vehicles-military/radio-vehicle.glb` — Truck fitted with a radio antenna array
- [x] Mobile workshop truck — `09-vehicles-military/mobile-workshop-truck.glb` — Repair truck with tool body
- [x] Field kitchen trailer — `09-vehicles-military/field-kitchen-trailer.glb` — Trailer-mounted field kitchen
- [x] Fuel trailer — `09-vehicles-military/fuel-trailer.glb` — Small fuel bowser trailer
- [x] Cargo trailer — `09-vehicles-military/cargo-trailer.glb` — General-purpose military cargo trailer
- [x] Military motorcycle — `09-vehicles-military/military-motorcycle.glb` — Military dispatch motorcycle for patrols and convoys
- [x] Armoured bulldozer — `09-vehicles-military/armoured-bulldozer.glb` — Armoured combat engineering bulldozer

### Aircraft

- [x] Transport helicopter — `09-vehicles-military/transport-helicopter.glb` — Utility transport helicopter prop
- [x] Light utility helicopter — `09-vehicles-military/light-utility-helicopter.glb` — Small observation helicopter
- [x] Military cargo plane — `09-vehicles-military/military-cargo-plane.glb` — Four-engine transport plane prop
- [x] Military light aircraft — `09-vehicles-military/military-light-aircraft.glb` — Small liaison aircraft

### Watercraft

- [x] Patrol boat — `09-vehicles-military/patrol-boat.glb` — Light military patrol boat
- [x] Landing craft — `09-vehicles-military/landing-craft.glb` — Beach landing craft for shore maps
- [x] Combat inflatable boat — `09-vehicles-military/combat-inflatable-boat.glb` — Rigid inflatable boat for rivers
- [x] Military tugboat — `09-vehicles-military/military-tugboat.glb` — Small harbour tugboat

## 10. VEHICLES — CIVILIAN

### Cars

- [x] Sedan — `10-vehicles-civilian/sedan.glb` — Standard four-door family car
- [x] Hatchback — `10-vehicles-civilian/hatchback.glb` — Compact city hatchback
- [x] Compact car — `10-vehicles-civilian/compact-car.glb` — Small urban compact car
- [x] SUV — `10-vehicles-civilian/suv.glb` — Large sport utility car
- [x] Station wagon — `10-vehicles-civilian/station-wagon.glb` — Long estate car
- [x] Pickup truck — `10-vehicles-civilian/pickup-truck.glb` — Open-bed civilian pickup
- [x] Sports car — `10-vehicles-civilian/sports-car.glb` — Low sports car for urban scenes
- [x] Taxi — `10-vehicles-civilian/taxi.glb` — City taxi with roof sign
- [x] Police car — `10-vehicles-civilian/police-car.glb` — Marked police patrol car
- [x] Rusted car — `10-vehicles-civilian/rusted-car.glb` — Neglected rusted car prop

### Commercial transport

- [x] Delivery van — `10-vehicles-civilian/delivery-van.glb` — Panel delivery van
- [x] Cargo van — `10-vehicles-civilian/cargo-van.glb` — Windowless cargo van
- [x] Box truck — `10-vehicles-civilian/box-truck.glb` — Medium box-body delivery truck
- [x] Semi-truck — `10-vehicles-civilian/semi-truck.glb` — Tractor unit for container haulage
- [x] Semi-trailer — `10-vehicles-civilian/semi-trailer.glb` — Detachable freight trailer
- [x] Tanker truck — `10-vehicles-civilian/tanker-truck.glb` — Civilian liquid tanker truck
- [x] Dump truck — `10-vehicles-civilian/dump-truck.glb` — Construction dump truck
- [x] Garbage truck — `10-vehicles-civilian/garbage-truck.glb` — Municipal refuse truck
- [x] Flatbed truck — `10-vehicles-civilian/flatbed-truck.glb` — Open flatbed utility truck
- [x] City bus — `10-vehicles-civilian/city-bus.glb` — Single-deck transit bus
- [x] School bus — `10-vehicles-civilian/school-bus.glb` — Yellow school bus
- [x] Coach bus — `10-vehicles-civilian/coach-bus.glb` — Long-distance coach
- [x] Tram — `10-vehicles-civilian/tram.glb` — Street tram car
- [x] Locomotive — `10-vehicles-civilian/locomotive.glb` — Diesel locomotive
- [x] Train wagon — `10-vehicles-civilian/train-wagon.glb` — Freight train wagon
- [x] Subway car — `10-vehicles-civilian/subway-car.glb` — Underground metro carriage
- [x] Ambulance — `10-vehicles-civilian/ambulance.glb` — Civilian emergency ambulance van
- [x] Fire truck — `10-vehicles-civilian/fire-truck.glb` — Civilian fire engine with ladder and hose bays

### Construction and agricultural

- [x] Tractor — `10-vehicles-civilian/tractor.glb` — Farm tractor
- [x] Combine harvester — `10-vehicles-civilian/combine-harvester.glb` — Grain combine harvester
- [x] Farm trailer — `10-vehicles-civilian/farm-trailer.glb` — Small farm cargo trailer
- [x] Excavator — `10-vehicles-civilian/excavator.glb` — Tracked construction excavator
- [x] Bulldozer — `10-vehicles-civilian/bulldozer.glb` — Tracked earthmoving bulldozer
- [x] Road roller — `10-vehicles-civilian/road-roller.glb` — Heavy road roller
- [x] Concrete mixer truck — `10-vehicles-civilian/concrete-mixer-truck.glb` — Concrete mixer truck
- [x] Mobile crane truck — `10-vehicles-civilian/mobile-crane-truck.glb` — Wheeled mobile crane
- [x] Backhoe loader — `10-vehicles-civilian/backhoe-loader.glb` — Backhoe loader for roadworks
- [x] Forklift truck — `10-vehicles-civilian/forklift-truck.glb` — Warehouse forklift truck

### Two-wheelers

- [x] Motorcycle — `10-vehicles-civilian/motorcycle.glb` — Civilian road motorcycle
- [x] Bicycle — `10-vehicles-civilian/bicycle.glb` — Street bicycle
- [x] Scooter — `10-vehicles-civilian/scooter.glb` — Small urban scooter

### Watercraft

- [x] Rowboat — `10-vehicles-civilian/rowboat.glb` — Small wooden rowing boat
- [x] Motorboat — `10-vehicles-civilian/motorboat.glb` — Small civilian motorboat
- [x] Fishing boat — `10-vehicles-civilian/fishing-boat.glb` — Small coastal fishing boat
- [x] Sailboat — `10-vehicles-civilian/sailboat.glb` — Small sailing boat
- [x] Tugboat — `10-vehicles-civilian/tugboat.glb` — Civilian harbour tugboat
- [x] Ferry — `10-vehicles-civilian/ferry.glb` — Small passenger ferry

### Civilian vehicles (extension)

- [x] Convertible car — `10-vehicles-civilian/convertible-car.glb` — open-top civilian car
- [x] Minivan — `10-vehicles-civilian/minivan.glb` — family people carrier
- [x] Camper van — `10-vehicles-civilian/camper-van.glb` — van converted for camping
- [x] Motorhome — `10-vehicles-civilian/motorhome.glb` — large recreational vehicle
- [x] Hot dog truck — `10-vehicles-civilian/hot-dog-truck.glb` — street food van
- [x] Ice cream truck — `10-vehicles-civilian/ice-cream-truck.glb` — ice cream van
- [x] Food truck — `10-vehicles-civilian/food-truck.glb` — mobile kitchen truck
- [x] Tow truck — `10-vehicles-civilian/tow-truck.glb` — recovery truck with flatbed or hook
- [x] Garbage collection compactor — `10-vehicles-civilian/garbage-collection-compactor.glb` — rear-loading refuse truck
- [x] Street sweeper — `10-vehicles-civilian/street-sweeper.glb` — cleaning vehicle
- [x] Snowplow truck — `10-vehicles-civilian/snowplow-truck.glb` — truck with plow blade
- [x] Salt spreader truck — `10-vehicles-civilian/salt-spreader-truck.glb` — winter road gritter
- [x] Cement truck chassis — `10-vehicles-civilian/cement-truck-chassis.glb` — heavy construction truck
- [x] Crane truck — `10-vehicles-civilian/crane-truck.glb` — truck with folding boom
- [x] Fuel delivery truck — `10-vehicles-civilian/fuel-delivery-truck.glb` — civilian fuel tanker
- [x] Armoured cash truck — `10-vehicles-civilian/armoured-cash-truck.glb` — security transport van
- [x] Prison transport bus — `10-vehicles-civilian/prison-transport-bus.glb` — barred transport bus
- [x] Police van — `10-vehicles-civilian/police-van.glb` — riot and transport van
- [x] Police motorcycle — `10-vehicles-civilian/police-motorcycle.glb` — patrol bike
- [x] Unmarked police car — `10-vehicles-civilian/unmarked-police-car.glb` — plain-clothes sedan
- [x] SWAT truck — `10-vehicles-civilian/swat-truck.glb` — tactical armoured truck (no weapons)
- [x] Sheriff SUV — `10-vehicles-civilian/sheriff-suv.glb` — rural patrol vehicle
- [x] Ambulance van — `10-vehicles-civilian/ambulance-van.glb` — small medical transport
- [x] Paramedic bike — `10-vehicles-civilian/paramedic-bike.glb` — fast response bicycle
- [x] Fire engine ladder truck — `10-vehicles-civilian/fire-engine-ladder-truck.glb` — aerial ladder fire truck
- [x] Fire rescue van — `10-vehicles-civilian/fire-rescue-van.glb` — small rescue vehicle
- [x] Airport fire truck — `10-vehicles-civilian/airport-fire-truck.glb` — large crash tender
- [x] Courier van — `10-vehicles-civilian/courier-van.glb` — parcel delivery van
- [x] Mail truck — `10-vehicles-civilian/mail-truck.glb` — postal delivery van
- [x] Limousine — `10-vehicles-civilian/limousine.glb` — stretch limousine
- [x] Hearse — `10-vehicles-civilian/hearse.glb` — funeral vehicle
- [x] Taxi minivan — `10-vehicles-civilian/taxi-minivan.glb` — large taxi
- [x] Pedicab — `10-vehicles-civilian/pedicab.glb` — cycle rickshaw
- [x] Golf cart — `10-vehicles-civilian/golf-cart.glb` — small electric cart
- [x] Mobility scooter — `10-vehicles-civilian/mobility-scooter.glb` — electric disability scooter
- [x] Quad bike — `10-vehicles-civilian/quad-bike.glb` — four-wheel ATV
- [x] Dirt bike — `10-vehicles-civilian/dirt-bike.glb` — off-road motorcycle
- [x] Chopper motorcycle — `10-vehicles-civilian/chopper-motorcycle.glb` — cruiser-style bike
- [x] Moped — `10-vehicles-civilian/moped.glb` — small scooter
- [x] Cargo bike — `10-vehicles-civilian/cargo-bike.glb` — bicycle with front cargo box
- [x] Trailer for car — `10-vehicles-civilian/trailer-for-car.glb` — small utility trailer
- [x] Boat trailer — `10-vehicles-civilian/boat-trailer.glb` — road trailer with boat cradle
- [x] Caravan trailer — `10-vehicles-civilian/caravan-trailer.glb` — towed caravan
- [x] Horse trailer — `10-vehicles-civilian/horse-trailer.glb` — towed livestock trailer
- [x] Car transporter — `10-vehicles-civilian/car-transporter.glb` — multi-car carrier truck
- [x] Lowboy trailer — `10-vehicles-civilian/lowboy-trailer.glb` — flatbed for heavy machines
- [x] Logging truck — `10-vehicles-civilian/logging-truck.glb` — truck with log trailer
- [x] Dumper truck articulated — `10-vehicles-civilian/dumper-truck-articulated.glb` — quarry hauler
- [x] Mining haul truck — `10-vehicles-civilian/mining-haul-truck.glb` — giant mine truck
- [x] Wheel loader — `10-vehicles-civilian/wheel-loader.glb` — front loader
- [x] Skid steer loader — `10-vehicles-civilian/skid-steer-loader.glb` — compact loader
- [x] Telehandler — `10-vehicles-civilian/telehandler.glb` — telescopic handler
- [x] Boom lift — `10-vehicles-civilian/boom-lift.glb` — mobile elevated platform
- [x] Scissor lift — `10-vehicles-civilian/scissor-lift.glb` — mobile work platform
- [x] Asphalt paver — `10-vehicles-civilian/asphalt-paver.glb` — road surfacing machine
- [x] Grader — `10-vehicles-civilian/grader.glb` — road grader
- [x] Trencher — `10-vehicles-civilian/trencher.glb` — trench-digging machine
- [x] Crawler crane — `10-vehicles-civilian/crawler-crane.glb` — tracked crane
- [x] Mini excavator — `10-vehicles-civilian/mini-excavator.glb` — compact digger
- [x] Airport baggage tractor — `10-vehicles-civilian/airport-baggage-tractor.glb` — luggage tug
- [x] Airport baggage cart — `10-vehicles-civilian/airport-baggage-cart.glb` — trolley for luggage
- [x] Airport pushback tug — `10-vehicles-civilian/airport-pushback-tug.glb` — aircraft tow tractor
- [x] Airport stair truck — `10-vehicles-civilian/airport-stair-truck.glb` — mobile boarding stairs
- [x] Airport catering truck — `10-vehicles-civilian/airport-catering-truck.glb` — lifting catering truck
- [x] Airport fuel truck — `10-vehicles-civilian/airport-fuel-truck.glb` — aircraft refuelling truck
- [x] Passenger airliner — `10-vehicles-civilian/passenger-airliner.glb` — commercial jet
- [x] Regional turboprop — `10-vehicles-civilian/regional-turboprop.glb` — small passenger plane
- [x] Private jet — `10-vehicles-civilian/private-jet.glb` — business jet
- [x] Light aircraft Cessna-style — `10-vehicles-civilian/light-aircraft-cessna-style.glb` — single-engine plane
- [x] Crop duster — `10-vehicles-civilian/crop-duster.glb` — agricultural plane
- [x] Civilian helicopter — `10-vehicles-civilian/civilian-helicopter.glb` — private helicopter
- [x] News helicopter — `10-vehicles-civilian/news-helicopter.glb` — media helicopter
- [x] Rescue helicopter — `10-vehicles-civilian/rescue-helicopter.glb` — medical helicopter
- [x] Hot air balloon — `10-vehicles-civilian/hot-air-balloon.glb` — passenger balloon
- [x] Blimp — `10-vehicles-civilian/blimp.glb` — advertising airship
- [x] Hovercraft — `10-vehicles-civilian/hovercraft.glb` — amphibious passenger craft
- [x] Jet ski — `10-vehicles-civilian/jet-ski.glb` — personal watercraft
- [x] Speedboat — `10-vehicles-civilian/speedboat.glb` — fast leisure boat
- [x] Yacht — `10-vehicles-civilian/yacht.glb` — large luxury yacht
- [x] Cargo ship — `10-vehicles-civilian/cargo-ship.glb` — container ship
- [x] Bulk carrier — `10-vehicles-civilian/bulk-carrier.glb` — ship for loose cargo
- [x] Oil tanker ship — `10-vehicles-civilian/oil-tanker-ship.glb` — crude carrier
- [x] Cruise ship — `10-vehicles-civilian/cruise-ship.glb` — passenger liner
- [x] Pilot boat — `10-vehicles-civilian/pilot-boat.glb` — small harbour boat
- [x] Lifeboat — `10-vehicles-civilian/lifeboat.glb` — rescue boat
- [x] Canoe — `10-vehicles-civilian/canoe.glb` — paddle canoe
- [x] Kayak — `10-vehicles-civilian/kayak.glb` — paddle kayak
- [x] Paddle boat — `10-vehicles-civilian/paddle-boat.glb` — pedal leisure boat
- [x] Barge — `10-vehicles-civilian/barge.glb` — river cargo barge
- [x] Dredger — `10-vehicles-civilian/dredger.glb` — dredging ship
- [x] Submarine — `10-vehicles-civilian/submarine.glb` — military or civilian sub (hull only)
- [x] Cable car cabin — `10-vehicles-civilian/cable-car-cabin.glb` — ski or city gondola
- [x] Funicular car — `10-vehicles-civilian/funicular-car.glb` — hill railway car
- [x] Monorail car — `10-vehicles-civilian/monorail-car.glb` — elevated train car
- [x] Light rail car — `10-vehicles-civilian/light-rail-car.glb` — city light rail
- [x] Freight wagon boxcar — `10-vehicles-civilian/freight-wagon-boxcar.glb` — closed goods wagon
- [x] Freight wagon tank — `10-vehicles-civilian/freight-wagon-tank.glb` — rail tank wagon
- [x] Freight wagon flatbed — `10-vehicles-civilian/freight-wagon-flatbed.glb` — open flat wagon
- [x] Freight wagon hopper — `10-vehicles-civilian/freight-wagon-hopper.glb` — bulk wagon
- [x] Passenger rail coach — `10-vehicles-civilian/passenger-rail-coach.glb` — walkable regional passenger coach with seats
- [x] Caboose — `10-vehicles-civilian/caboose.glb` — rear guard wagon
- [x] Handcar — `10-vehicles-civilian/handcar.glb` — rail trolley
- [x] Steam locomotive — `10-vehicles-civilian/steam-locomotive.glb` — historic steam engine
- [x] Diesel shunter — `10-vehicles-civilian/diesel-shunter.glb` — small yard locomotive
- [x] Maintenance rail vehicle — `10-vehicles-civilian/maintenance-rail-vehicle.glb` — track inspection car
- [x] Horse carriage — `10-vehicles-civilian/horse-carriage.glb` — historic carriage
- [x] Wooden cart — `10-vehicles-civilian/wooden-cart.glb` — hand-pulled cart

## 11. INFRASTRUCTURE

### Roads and pavements

- [x] Road straight tile — `11-infrastructure/road-straight-tile.glb` — Straight two-lane road module
- [x] Road corner tile — `11-infrastructure/road-corner-tile.glb` — 90-degree road bend module
- [x] Road T-junction tile — `11-infrastructure/road-t-junction-tile.glb` — T-junction road module
- [x] Road crossroad tile — `11-infrastructure/road-crossroad-tile.glb` — Four-way road intersection module
- [x] Road end tile — `11-infrastructure/road-end-tile.glb` — Road dead-end module with curb return
- [x] Damaged road tile — `11-infrastructure/damaged-road-tile.glb` — Cracked and patched road module
- [x] Dirt road tile — `11-infrastructure/dirt-road-tile.glb` — Unpaved country road module
- [x] Sidewalk tile — `11-infrastructure/sidewalk-tile.glb` — Straight pavement module
- [x] Sidewalk corner tile — `11-infrastructure/sidewalk-corner-tile.glb` — Corner pavement module
- [x] Crosswalk tile — `11-infrastructure/crosswalk-tile.glb` — Road tile with pedestrian crossing
- [x] Kerb segment — `11-infrastructure/kerb-segment.glb` — Raised pavement kerb segment
- [x] Parking lot tile — `11-infrastructure/parking-lot-tile.glb` — Marked parking bay module
- [x] Road ramp tile — `11-infrastructure/road-ramp-tile.glb` — Sloped road transition module
- [x] Culvert — `11-infrastructure/culvert.glb` — Concrete drainage culvert under a road embankment

### Bridges and overpasses

- [x] Concrete bridge deck — `11-infrastructure/concrete-bridge-deck.glb` — Straight concrete road bridge span
- [x] Concrete bridge pier — `11-infrastructure/concrete-bridge-pier.glb` — Support pier for bridges
- [x] Steel truss bridge segment — `11-infrastructure/steel-truss-bridge-segment.glb` — Steel truss road bridge span
- [x] Wooden bridge segment — `11-infrastructure/wooden-bridge-segment.glb` — Timber road and foot bridge span
- [x] Footbridge — `11-infrastructure/footbridge.glb` — Narrow pedestrian footbridge
- [x] Suspension bridge tower — `11-infrastructure/suspension-bridge-tower.glb` — Tower and cable anchor for suspension bridges
- [x] Suspension bridge deck — `11-infrastructure/suspension-bridge-deck.glb` — Suspended deck segment
- [x] Overpass segment — `11-infrastructure/overpass-segment.glb` — Concrete motorway overpass span
- [x] Railway bridge segment — `11-infrastructure/railway-bridge-segment.glb` — Rail bridge span
- [x] Bridge arch segment — `11-infrastructure/bridge-arch-segment.glb` — Masonry arch bridge span
- [x] Road tunnel segment — `11-infrastructure/road-tunnel-segment.glb` — Modular road tunnel tube segment through a mountain

### Fences and barriers

- [x] Chain-link fence segment — `11-infrastructure/chain-link-fence-segment.glb` — Chain-link fence panel segment
- [x] Chain-link fence corner — `11-infrastructure/chain-link-fence-corner.glb` — Corner post panel for chain-link fences
- [x] Chain-link fence gate — `11-infrastructure/chain-link-fence-gate.glb` — Swing gate panel for chain-link fences
- [x] Wooden fence segment — `11-infrastructure/wooden-fence-segment.glb` — Timber board fence segment
- [x] Wooden fence gate — `11-infrastructure/wooden-fence-gate.glb` — Hinged timber gate segment
- [x] Concrete perimeter wall segment — `11-infrastructure/concrete-perimeter-wall-segment.glb` — Compound perimeter wall segment
- [x] Concrete perimeter wall corner — `11-infrastructure/concrete-perimeter-wall-corner.glb` — Corner block for perimeter walls
- [x] Vertical bar fence segment — `11-infrastructure/vertical-bar-fence-segment.glb` — Metal bar fence and railing segment
- [x] Jersey barrier — `11-infrastructure/jersey-barrier.glb` — Concrete road barrier module
- [x] Guardrail segment — `11-infrastructure/guardrail-segment.glb` — Roadside steel guardrail module
- [x] Bollard — `11-infrastructure/bollard.glb` — Fixed road bollard
- [x] Sliding gate — `11-infrastructure/sliding-gate.glb` — Motorised sliding entrance gate
- [x] Boom barrier — `11-infrastructure/boom-barrier.glb` — Parking or checkpoint boom gate
- [x] Toll booth — `11-infrastructure/toll-booth.glb` — Motorway toll booth island with barrier

### Utilities and rail

- [x] Utility pole — `11-infrastructure/utility-pole.glb` — Wooden electricity pole
- [x] Power pylon — `11-infrastructure/power-pylon.glb` — Steel high-voltage transmission pylon
- [x] Transformer box — `11-infrastructure/transformer-box.glb` — Pole-mounted or pad electrical transformer
- [x] Street cabinet — `11-infrastructure/street-cabinet.glb` — Roadside utility cabinet
- [x] Manhole cover — `11-infrastructure/manhole-cover.glb` — Circular street manhole cover
- [x] Drain grate — `11-infrastructure/drain-grate.glb` — Kerbside storm drain grate
- [x] Antenna tower — `11-infrastructure/antenna-tower.glb` — Lattice radio antenna tower
- [x] Radio mast — `11-infrastructure/radio-mast.glb` — Guyed radio mast with dishes
- [x] Railway track segment — `11-infrastructure/railway-track-segment.glb` — Straight rail track module
- [x] Railway switch — `11-infrastructure/railway-switch.glb` — Rail turnout module
- [x] Buffer stop — `11-infrastructure/buffer-stop.glb` — End-of-track buffer stop
- [x] Level crossing signal — `11-infrastructure/level-crossing-signal.glb` — Railway crossing light and barrier
- [x] Station platform — `11-infrastructure/station-platform.glb` — Raised railway platform segment
- [x] Railway catenary pole — `11-infrastructure/railway-catenary-pole.glb` — Overhead line pole for electrified tracks

### Infrastructure (extension)

- [x] Motorway segment — `11-infrastructure/motorway-segment.glb` — multi-lane highway tile
- [x] Motorway on-ramp — `11-infrastructure/motorway-on-ramp.glb` — highway entry ramp
- [x] Motorway off-ramp — `11-infrastructure/motorway-off-ramp.glb` — highway exit ramp
- [x] Motorway barrier segment — `11-infrastructure/motorway-barrier-segment.glb` — central divider
- [x] Motorway sign gantry — `11-infrastructure/motorway-sign-gantry.glb` — overhead sign bridge
- [x] Roundabout tile — `11-infrastructure/roundabout-tile.glb` — circular junction piece
- [x] Roundabout centre island — `11-infrastructure/roundabout-centre-island.glb` — landscaped middle
- [x] Speed bump — `11-infrastructure/speed-bump.glb` — road hump
- [x] Rumble strip — `11-infrastructure/rumble-strip.glb` — road edge warning grooves
- [x] Road shoulder tile — `11-infrastructure/road-shoulder-tile.glb` — emergency lane
- [x] Cobblestone road tile — `11-infrastructure/cobblestone-road-tile.glb` — old town paving
- [x] Gravel road tile — `11-infrastructure/gravel-road-tile.glb` — unpaved track
- [x] Muddy road tile — `11-infrastructure/muddy-road-tile.glb` — wet dirt track
- [x] Snow-covered road tile — `11-infrastructure/snow-covered-road-tile.glb` — winter road
- [x] Road with potholes tile — `11-infrastructure/road-with-potholes-tile.glb` — damaged asphalt
- [x] Road with cracks tile — `11-infrastructure/road-with-cracks-tile.glb` — aged asphalt
- [x] Tram track road tile — `11-infrastructure/tram-track-road-tile.glb` — road with embedded rails
- [x] Bus lane tile — `11-infrastructure/bus-lane-tile.glb` — painted lane
- [x] Bike lane tile — `11-infrastructure/bike-lane-tile.glb` — cycle path
- [x] Pedestrian zone tile — `11-infrastructure/pedestrian-zone-tile.glb` — paved plaza
- [x] Paved plaza tile — `11-infrastructure/paved-plaza-tile.glb` — public square
- [x] Stairs public outdoor — `11-infrastructure/stairs-public-outdoor.glb` — city steps
- [x] Handrail segment — `11-infrastructure/handrail-segment.glb` — outdoor steel rail
- [x] Wheelchair ramp — `11-infrastructure/wheelchair-ramp.glb` — accessible ramp
- [x] Underpass segment — `11-infrastructure/underpass-segment.glb` — pedestrian tunnel
- [x] Pedestrian bridge covered — `11-infrastructure/pedestrian-bridge-covered.glb` — closed walkway
- [x] Skywalk segment — `11-infrastructure/skywalk-segment.glb` — elevated glass corridor
- [x] Viaduct pier — `11-infrastructure/viaduct-pier.glb` — elevated road column
- [x] Viaduct deck — `11-infrastructure/viaduct-deck.glb` — elevated road segment
- [x] Drawbridge — `11-infrastructure/drawbridge.glb` — lifting bridge
- [x] Swing bridge — `11-infrastructure/swing-bridge.glb` — rotating bridge
- [x] Pontoon bridge — `11-infrastructure/pontoon-bridge.glb` — floating bridge
- [x] Rope bridge — `11-infrastructure/rope-bridge.glb` — hanging rope walkway
- [x] Stone arch bridge — `11-infrastructure/stone-arch-bridge.glb` — historic bridge
- [x] Dam wall segment — `11-infrastructure/dam-wall-segment.glb` — concrete dam
- [x] Spillway — `11-infrastructure/spillway.glb` — dam overflow channel
- [x] Canal lock gate — `11-infrastructure/canal-lock-gate.glb` — waterway lock
- [x] Canal wall segment — `11-infrastructure/canal-wall-segment.glb` — canal stonework
- [x] Aqueduct segment — `11-infrastructure/aqueduct-segment.glb` — elevated water channel
- [x] Levee segment — `11-infrastructure/levee-segment.glb` — flood embankment
- [x] Retaining wall segment — `11-infrastructure/retaining-wall-segment.glb` — hillside wall
- [x] Gabion wall segment — `11-infrastructure/gabion-wall-segment.glb` — stone-filled cage wall
- [x] Noise barrier segment — `11-infrastructure/noise-barrier-segment.glb` — road sound wall
- [x] Tunnel portal — `11-infrastructure/tunnel-portal.glb` — tunnel entrance facade
- [x] Subway entrance — `11-infrastructure/subway-entrance.glb` — underground station stairs
- [x] Subway platform segment — `11-infrastructure/subway-platform-segment.glb` — underground station platform
- [x] Subway track segment — `11-infrastructure/subway-track-segment.glb` — tracks in tunnel
- [x] Subway tunnel segment — `11-infrastructure/subway-tunnel-segment.glb` — metro tunnel tube
- [x] Train station platform canopy — `11-infrastructure/train-station-platform-canopy.glb` — covered platform
- [x] Train station footbridge — `11-infrastructure/train-station-footbridge.glb` — passenger overpass
- [x] Train signal gantry — `11-infrastructure/train-signal-gantry.glb` — overhead signals
- [x] Train signal post — `11-infrastructure/train-signal-post.glb` — lineside signal
- [x] Train turntable — `11-infrastructure/train-turntable.glb` — locomotive turntable
- [x] Rail yard track cluster — `11-infrastructure/rail-yard-track-cluster.glb` — multiple tracks
- [x] Level crossing barrier — `11-infrastructure/level-crossing-barrier.glb` — railway gate
- [x] Tram stop — `11-infrastructure/tram-stop.glb` — street tram platform
- [x] Tram catenary pole — `11-infrastructure/tram-catenary-pole.glb` — tram wire support
- [x] Overhead wire span — `11-infrastructure/overhead-wire-span.glb` — cable between poles
- [x] High-voltage tower — `11-infrastructure/high-voltage-tower.glb` — transmission lattice tower
- [x] Medium-voltage pole — `11-infrastructure/medium-voltage-pole.glb` — distribution pole
- [x] Pole-mounted transformer — `11-infrastructure/pole-mounted-transformer.glb` — transformer on a pole
- [x] Underground cable hatch — `11-infrastructure/underground-cable-hatch.glb` — access cover
- [x] Electric substation fence — `11-infrastructure/electric-substation-fence.glb` — protective fence
- [x] Solar farm panel row — `11-infrastructure/solar-farm-panel-row.glb` — ground solar row
- [x] Wind farm foundation — `11-infrastructure/wind-farm-foundation.glb` — turbine base
- [x] Telephone exchange cabinet — `11-infrastructure/telephone-exchange-cabinet.glb` — telecom street box
- [x] Fibre junction box — `11-infrastructure/fibre-junction-box.glb` — network cabinet
- [x] Cell tower — `11-infrastructure/cell-tower.glb` — mobile network mast
- [x] Satellite dish large — `11-infrastructure/satellite-dish-large.glb` — communication antenna
- [x] Radio telescope — `11-infrastructure/radio-telescope.glb` — large scientific dish
- [x] Water pumping station — `11-infrastructure/water-pumping-station.glb` — small pump house
- [x] Water treatment tank — `11-infrastructure/water-treatment-tank.glb` — circular treatment basin
- [x] Sewage clarifier — `11-infrastructure/sewage-clarifier.glb` — large circular settling tank
- [x] Storm drain outlet — `11-infrastructure/storm-drain-outlet.glb` — concrete outfall
- [x] Sewer manhole shaft — `11-infrastructure/sewer-manhole-shaft.glb` — maintenance shaft
- [x] Sewer tunnel segment — `11-infrastructure/sewer-tunnel-segment.glb` — round brick sewer
- [x] Pipeline segment — `11-infrastructure/pipeline-segment.glb` — overland pipe
- [x] Pipeline support — `11-infrastructure/pipeline-support.glb` — raised pipeline stand
- [x] Pipeline valve station — `11-infrastructure/pipeline-valve-station.glb` — isolation valve compound
- [x] Fuel pump island — `11-infrastructure/fuel-pump-island.glb` — petrol pumps with canopy
- [x] Parking barrier gate — `11-infrastructure/parking-barrier-gate.glb` — car park arm
- [x] Parking ticket machine — `11-infrastructure/parking-ticket-machine.glb` — pay station
- [x] Parking garage ramp — `11-infrastructure/parking-garage-ramp.glb` — multi-level car park ramp
- [x] Parking garage pillar — `11-infrastructure/parking-garage-pillar.glb` — concrete column with number
- [x] Parking space line tile — `11-infrastructure/parking-space-line-tile.glb` — painted bays
- [x] Border fence segment — `11-infrastructure/border-fence-segment.glb` — tall security fence
- [x] Watch road gate — `11-infrastructure/watch-road-gate.glb` — rural gate
- [x] Cattle grid — `11-infrastructure/cattle-grid.glb` — road grate for livestock
- [x] Stone wall segment — `11-infrastructure/stone-wall-segment.glb` — dry-stone field wall
- [x] Hedge wall fence — `11-infrastructure/hedge-wall-fence.glb` — mixed hedge and wire
- [x] Electric fence post — `11-infrastructure/electric-fence-post.glb` — farm fence post
- [x] Airport runway tile — `11-infrastructure/airport-runway-tile.glb` — asphalt strip
- [x] Airport taxiway tile — `11-infrastructure/airport-taxiway-tile.glb` — connecting lane
- [x] Runway edge light — `11-infrastructure/runway-edge-light.glb` — ground light
- [x] Runway threshold marking — `11-infrastructure/runway-threshold-marking.glb` — painted strip
- [x] Airport apron tile — `11-infrastructure/airport-apron-tile.glb` — parking area
- [x] Airport jet bridge — `11-infrastructure/airport-jet-bridge.glb` — passenger boarding bridge
- [x] Windsock — `11-infrastructure/windsock.glb` — wind direction indicator
- [x] Heliport platform — `11-infrastructure/heliport-platform.glb` — rooftop landing pad
- [x] Harbour quay wall — `11-infrastructure/harbour-quay-wall.glb` — port side wall
- [x] Container stack — `11-infrastructure/container-stack.glb` — stacked shipping containers

## 12. STREET FURNITURE & SIGNAGE

### Lighting and signals

- [x] Streetlight — `12-street-furniture-signage/streetlight.glb` — Single-arm street lamp post
- [x] Double streetlight — `12-street-furniture-signage/double-streetlight.glb` — Twin-arm street lamp post
- [x] Decorative lamppost — `12-street-furniture-signage/decorative-lamppost.glb` — Ornate town lamppost
- [x] Traffic light — `12-street-furniture-signage/traffic-light.glb` — Three-aspect traffic signal post
- [x] Town clock — `12-street-furniture-signage/town-clock.glb` — Freestanding street clock

### Signs and advertising

- [x] Road sign post — `12-street-furniture-signage/road-sign-post.glb` — Metal post carrying road signs
- [x] Warning sign — `12-street-furniture-signage/warning-sign.glb` — Triangular warning sign panel
- [x] Street direction sign — `12-street-furniture-signage/street-direction-sign.glb` — Blue direction sign panel on post
- [x] Billboard — `12-street-furniture-signage/billboard.glb` — Large advertising billboard frame and panel
- [x] Poster board — `12-street-furniture-signage/poster-board.glb` — Wall-mounted advertising poster board
- [x] Advertising column — `12-street-furniture-signage/advertising-column.glb` — Rounded advertising column
- [x] Public notice board — `12-street-furniture-signage/public-notice-board.glb` — Glazed notice board on posts
- [x] Street map board — `12-street-furniture-signage/street-map-board.glb` — Illuminated street map board
- [x] Information terminal — `12-street-furniture-signage/information-terminal.glb` — Free-standing public information terminal

### Street furniture

- [x] Bus shelter — `12-street-furniture-signage/bus-shelter.glb` — Glass passenger bus shelter
- [x] Phone booth — `12-street-furniture-signage/phone-booth.glb` — Enclosed public telephone booth
- [x] Mailbox — `12-street-furniture-signage/mailbox.glb` — Public post mailbox
- [x] Fire hydrant — `12-street-furniture-signage/fire-hydrant.glb` — Street fire hydrant
- [x] Litter bin — `12-street-furniture-signage/litter-bin.glb` — Public street litter bin
- [x] Recycling bin — `12-street-furniture-signage/recycling-bin.glb` — Public recycling bin bank
- [x] Parking meter — `12-street-furniture-signage/parking-meter.glb` — Single street parking meter
- [x] Bicycle rack — `12-street-furniture-signage/bicycle-rack.glb` — Public bicycle parking rack
- [x] Newspaper kiosk — `12-street-furniture-signage/newspaper-kiosk.glb` — Small street kiosk for press and snacks
- [x] Public bench — `12-street-furniture-signage/public-bench.glb` — Metal and wood park bench
- [x] Fountain — `12-street-furniture-signage/fountain.glb` — Small stone public fountain
- [x] Statue — `12-street-furniture-signage/statue.glb` — Public monument statue on plinth
- [x] Flagpole — `12-street-furniture-signage/flagpole.glb` — Tall civic flagpole
- [x] Planter box — `12-street-furniture-signage/planter-box.glb` — Concrete street planter box
- [x] Picnic table — `12-street-furniture-signage/picnic-table.glb` — Outdoor wooden picnic table with benches
- [x] Food cart — `12-street-furniture-signage/food-cart.glb` — Street food vendor cart with awning and wheels
- [x] ATM — `12-street-furniture-signage/atm.glb` — Wall-side cash dispenser machine
- [x] EV charging station — `12-street-furniture-signage/ev-charging-station.glb` — Electric vehicle charging post with charging cable

### Signs, lighting and street furniture (extension)

- [x] Stop sign — `12-street-furniture-signage/stop-sign.glb` — octagonal road sign
- [x] Give way sign — `12-street-furniture-signage/give-way-sign.glb` — yield sign
- [x] Speed limit sign — `12-street-furniture-signage/speed-limit-sign.glb` — speed restriction sign
- [x] No parking sign — `12-street-furniture-signage/no-parking-sign.glb` — parking restriction
- [x] One way sign — `12-street-furniture-signage/one-way-sign.glb` — direction restriction
- [x] Pedestrian crossing sign — `12-street-furniture-signage/pedestrian-crossing-sign.glb` — crossing warning
- [x] School zone sign — `12-street-furniture-signage/school-zone-sign.glb` — school area warning
- [x] Road works sign — `12-street-furniture-signage/road-works-sign.glb` — construction warning
- [x] Hospital sign — `12-street-furniture-signage/hospital-sign.glb` — blue hospital direction sign
- [x] Police sign — `12-street-furniture-signage/police-sign.glb` — station direction sign
- [x] Fuel station price board — `12-street-furniture-signage/fuel-station-price-board.glb` — tall price sign
- [x] Shop sign hanging — `12-street-furniture-signage/shop-sign-hanging.glb` — projecting store sign
- [x] Neon sign open — `12-street-furniture-signage/neon-sign-open.glb` — glowing open sign
- [x] Neon sign bar — `12-street-furniture-signage/neon-sign-bar.glb` — bar neon sign
- [x] Pharmacy cross sign — `12-street-furniture-signage/pharmacy-cross-sign.glb` — green cross sign
- [x] Barber pole — `12-street-furniture-signage/barber-pole.glb` — rotating striped pole
- [x] Pawn shop sign — `12-street-furniture-signage/pawn-shop-sign.glb` — three-ball sign
- [x] Motel sign — `12-street-furniture-signage/motel-sign.glb` — tall roadside sign
- [x] Rooftop billboard — `12-street-furniture-signage/rooftop-billboard.glb` — building-mounted advert
- [x] Roadside billboard — `12-street-furniture-signage/roadside-billboard.glb` — highway advertising board
- [x] LED display board — `12-street-furniture-signage/led-display-board.glb` — electronic message board
- [x] Menu board outdoor — `12-street-furniture-signage/menu-board-outdoor.glb` — restaurant board
- [x] A-frame sandwich board — `12-street-furniture-signage/a-frame-sandwich-board.glb` — sidewalk sign
- [x] Street name sign — `12-street-furniture-signage/street-name-sign.glb` — corner sign
- [x] Bus stop pole — `12-street-furniture-signage/bus-stop-pole.glb` — bus stop marker
- [x] Ticket machine street — `12-street-furniture-signage/ticket-machine-street.glb` — transit ticket kiosk
- [x] Public drinking fountain — `12-street-furniture-signage/public-drinking-fountain.glb` — water fountain
- [x] Public toilet kiosk — `12-street-furniture-signage/public-toilet-kiosk.glb` — self-cleaning toilet pod
- [x] Bike share station — `12-street-furniture-signage/bike-share-station.glb` — rental docking station
- [x] Scooter share rack — `12-street-furniture-signage/scooter-share-rack.glb` — rental scooter stand
- [x] Public clock pillar — `12-street-furniture-signage/public-clock-pillar.glb` — clock on a pillar
- [x] Street banner pole — `12-street-furniture-signage/street-banner-pole.glb` — flag banner lamp
- [x] Christmas street lights — `12-street-furniture-signage/christmas-street-lights.glb` — festive overhead lights
- [x] Park bench with backrest — `12-street-furniture-signage/park-bench-with-backrest.glb` — classic park bench
- [x] Concrete bench — `12-street-furniture-signage/concrete-bench.glb` — modern urban bench
- [x] Bench with shelter — `12-street-furniture-signage/bench-with-shelter.glb` — covered bench
- [x] Cigarette bin — `12-street-furniture-signage/cigarette-bin.glb` — public ash bin
- [x] Dog waste station — `12-street-furniture-signage/dog-waste-station.glb` — bag dispenser and bin
- [x] Tree grate — `12-street-furniture-signage/tree-grate.glb` — metal tree surround
- [x] Tree guard — `12-street-furniture-signage/tree-guard.glb` — wooden tree protector
- [x] Bollard light — `12-street-furniture-signage/bollard-light.glb` — low ground lamp
- [x] Wall lamp outdoor — `12-street-furniture-signage/wall-lamp-outdoor.glb` — building-mounted light
- [x] Floodlight pole — `12-street-furniture-signage/floodlight-pole.glb` — sports floodlight
- [x] Security camera pole — `12-street-furniture-signage/security-camera-pole.glb` — CCTV on a pole
- [x] Security camera wall — `12-street-furniture-signage/security-camera-wall.glb` — CCTV on a wall
- [x] Speed camera — `12-street-furniture-signage/speed-camera.glb` — roadside enforcement unit
- [x] Traffic signal pedestrian — `12-street-furniture-signage/traffic-signal-pedestrian.glb` — crossing light
- [x] Traffic light overhead — `12-street-furniture-signage/traffic-light-overhead.glb` — suspended signal
- [x] Emergency call pole — `12-street-furniture-signage/emergency-call-pole.glb` — roadside phone
- [x] Flag set — `12-street-furniture-signage/flag-set.glb` — set of three flagpoles
- [x] War memorial — `12-street-furniture-signage/war-memorial.glb` — monument with plinth
- [x] Obelisk — `12-street-furniture-signage/obelisk.glb` — tall stone monument
- [x] Sundial — `12-street-furniture-signage/sundial.glb` — garden sundial
- [x] Gazebo — `12-street-furniture-signage/gazebo.glb` — open garden pavilion
- [x] Pergola — `12-street-furniture-signage/pergola.glb` — garden shade structure
- [x] Bandstand — `12-street-furniture-signage/bandstand.glb` — park music stage
- [x] Park kiosk — `12-street-furniture-signage/park-kiosk.glb` — small snack stall
- [x] Ice cream cart — `12-street-furniture-signage/ice-cream-cart.glb` — street ice cream cart
- [x] Flower stall — `12-street-furniture-signage/flower-stall.glb` — street florist stall
- [x] Newspaper stand — `12-street-furniture-signage/newspaper-stand.glb` — newspaper rack
- [x] Street vendor umbrella — `12-street-furniture-signage/street-vendor-umbrella.glb` — market umbrella
- [x] Mini street fountain — `12-street-furniture-signage/mini-street-fountain.glb` — small plaza fountain
- [x] Street mural wall — `12-street-furniture-signage/street-mural-wall.glb` — decorated wall
- [x] Graffiti wall panel — `12-street-furniture-signage/graffiti-wall-panel.glb` — painted wall section
- [x] Public art sculpture — `12-street-furniture-signage/public-art-sculpture.glb` — abstract street art

## 13. FURNITURE

### Tables and seating

- [x] Wooden table — `13-furniture/wooden-table.glb` — Simple wooden dining or utility table
- [x] Office desk — `13-furniture/office-desk.glb` — Desk with drawer pedestal
- [x] Metal desk — `13-furniture/metal-desk.glb` — Industrial metal work desk
- [x] Conference table — `13-furniture/conference-table.glb` — Long meeting room table
- [x] Office chair — `13-furniture/office-chair.glb` — Swivel office chair
- [x] Wooden chair — `13-furniture/wooden-chair.glb` — Simple wooden chair
- [x] Plastic chair — `13-furniture/plastic-chair.glb` — Stackable plastic chair
- [x] Metal stool — `13-furniture/metal-stool.glb` — Simple workshop stool
- [x] Bar stool — `13-furniture/bar-stool.glb` — Tall counter stool
- [x] Sofa — `13-furniture/sofa.glb` — Three-seat upholstered sofa
- [x] Armchair — `13-furniture/armchair.glb` — Upholstered armchair

### Beds and storage

- [x] Bunk bed — `13-furniture/bunk-bed.glb` — Two-tier metal bunk bed
- [x] Single bed — `13-furniture/single-bed.glb` — Standard single bed frame
- [x] Medical bed — `13-furniture/medical-bed.glb` — Adjustable hospital bed
- [x] Camp cot — `13-furniture/camp-cot.glb` — Folding canvas camp cot
- [x] Wardrobe — `13-furniture/wardrobe.glb` — Tall wooden wardrobe
- [x] Metal locker — `13-furniture/metal-locker.glb` — Steel locker with vents
- [x] Filing cabinet — `13-furniture/filing-cabinet.glb` — Four-drawer office filing cabinet
- [x] Bookshelf — `13-furniture/bookshelf.glb` — Tall wooden bookshelf
- [x] Shelf unit — `13-furniture/shelf-unit.glb` — Open metal shelf unit
- [x] Display cabinet — `13-furniture/display-cabinet.glb` — Glazed display cabinet
- [x] Sideboard — `13-furniture/sideboard.glb` — Low storage sideboard
- [x] Safe — `13-furniture/safe.glb` — Heavy floor safe

### Kitchen and bathroom

- [x] Kitchen counter — `13-furniture/kitchen-counter.glb` — Counter unit with drawers
- [x] Kitchen sink — `13-furniture/kitchen-sink.glb` — Stainless kitchen sink unit
- [x] Kitchen stove — `13-furniture/kitchen-stove.glb` — Freestanding kitchen stove
- [x] Fridge — `13-furniture/fridge.glb` — Domestic refrigerator
- [x] Freezer — `13-furniture/freezer.glb` — Chest freezer
- [x] Microwave — `13-furniture/microwave.glb` — Counter microwave oven
- [x] Washing machine — `13-furniture/washing-machine.glb` — Front-loading washing machine
- [x] Bathroom sink — `13-furniture/bathroom-sink.glb` — Ceramic bathroom washbasin
- [x] Toilet — `13-furniture/toilet.glb` — Ceramic toilet fixture
- [x] Bathtub — `13-furniture/bathtub.glb` — Standard bathtub
- [x] Shower cabin — `13-furniture/shower-cabin.glb` — Glass shower cabin
- [x] Water heater — `13-furniture/water-heater.glb` — Wall-mounted water heater

### Electronics and lighting

- [x] Television set — `13-furniture/television-set.glb` — Flat-screen television on stand
- [x] Computer monitor — `13-furniture/computer-monitor.glb` — Desktop computer monitor
- [x] Computer tower — `13-furniture/computer-tower.glb` — Desktop computer tower
- [x] Laptop — `13-furniture/laptop.glb` — Open laptop computer
- [x] Desk lamp — `13-furniture/desk-lamp.glb` — Adjustable desk lamp
- [x] Floor lamp — `13-furniture/floor-lamp.glb` — Standing floor lamp
- [x] Ceiling lamp — `13-furniture/ceiling-lamp.glb` — Hanging ceiling lamp
- [x] Fluorescent fixture — `13-furniture/fluorescent-fixture.glb` — Ceiling fluorescent tube fixture
- [x] Wall clock — `13-furniture/wall-clock.glb` — Round wall clock

### Office and decor

- [x] Whiteboard — `13-furniture/whiteboard.glb` — Framed dry-erase whiteboard
- [x] Notice board — `13-furniture/notice-board.glb` — Cork office notice board
- [x] Rug — `13-furniture/rug.glb` — Rectangular floor rug
- [x] Wall mirror — `13-furniture/wall-mirror.glb` — Framed wall mirror
- [x] Coat rack — `13-furniture/coat-rack.glb` — Standing coat rack
- [x] Fire extinguisher — `13-furniture/fire-extinguisher.glb` — Wall or floor fire extinguisher
- [x] Radiator — `13-furniture/radiator.glb` — Cast-iron radiator
- [x] Water dispenser — `13-furniture/water-dispenser.glb` — Bottled water dispenser
- [x] Vending machine — `13-furniture/vending-machine.glb` — Snack and drink vending machine
- [x] Cash register — `13-furniture/cash-register.glb` — Shop cash register counter unit
- [x] Office printer — `13-furniture/office-printer.glb` — Floor office printer
- [x] Piano — `13-furniture/piano.glb` — Upright piano with keyboard and stool

### Bathroom (extension)

- [x] Bathroom vanity unit — `13-furniture/bathroom-vanity-unit.glb` — Sink with cabinet underneath
- [x] Double vanity unit — `13-furniture/double-vanity-unit.glb` — Two-basin vanity for large bathrooms
- [x] Pedestal sink — `13-furniture/pedestal-sink.glb` — Freestanding ceramic basin
- [x] Bidet — `13-furniture/bidet.glb` — Ceramic bidet next to the toilet
- [x] Wall-hung toilet — `13-furniture/wall-hung-toilet.glb` — Suspended toilet with concealed cistern
- [x] Toilet cistern — `13-furniture/toilet-cistern.glb` — High-level water tank
- [x] Toilet paper holder — `13-furniture/toilet-paper-holder.glb` — Wall-mounted roll holder
- [x] Toilet brush stand — `13-furniture/toilet-brush-stand.glb` — Brush and holder beside toilet
- [x] Urinal — `13-furniture/urinal.glb` — Wall urinal for public and office restrooms
- [x] Urinal divider — `13-furniture/urinal-divider.glb` — Privacy screen between urinals
- [x] Toilet stall partition — `13-furniture/toilet-stall-partition.glb` — Cubicle wall for public restrooms
- [x] Handicap grab bar — `13-furniture/handicap-grab-bar.glb` — Steel support rail
- [x] Bathroom mirror cabinet — `13-furniture/bathroom-mirror-cabinet.glb` — Mirror with storage behind
- [x] Medicine cabinet — `13-furniture/medicine-cabinet.glb` — Small wall cabinet for medicines
- [x] Shower tray — `13-furniture/shower-tray.glb` — Low base for walk-in showers
- [x] Walk-in shower enclosure — `13-furniture/walk-in-shower-enclosure.glb` — Glass shower without door frame
- [x] Shower curtain with rod — `13-furniture/shower-curtain-with-rod.glb` — Tub shower curtain
- [x] Shower head and rail — `13-furniture/shower-head-and-rail.glb` — Wall-mounted shower fixture
- [x] Freestanding bathtub — `13-furniture/freestanding-bathtub.glb` — Clawfoot style tub
- [x] Corner bathtub — `13-furniture/corner-bathtub.glb` — Space-saving corner tub
- [x] Towel rail — `13-furniture/towel-rail.glb` — Wall rail for towels
- [x] Heated towel radiator — `13-furniture/heated-towel-radiator.glb` — Ladder-style radiator
- [x] Towel stack shelf — `13-furniture/towel-stack-shelf.glb` — Folded towels on a shelf
- [x] Soap dispenser — `13-furniture/soap-dispenser.glb` — Wall-mounted liquid soap pump
- [x] Paper towel dispenser — `13-furniture/paper-towel-dispenser.glb` — Wall dispenser for restrooms
- [x] Hand dryer — `13-furniture/hand-dryer.glb` — Wall-mounted electric dryer
- [x] Bathroom scale — `13-furniture/bathroom-scale.glb` — Floor scale
- [x] Laundry hamper — `13-furniture/laundry-hamper.glb` — Bathroom clothes basket
- [x] Bath mat — `13-furniture/bath-mat.glb` — Floor mat in front of tub
- [x] Bathroom shelf unit — `13-furniture/bathroom-shelf-unit.glb` — Narrow over-toilet shelf
- [x] Toothbrush cup holder — `13-furniture/toothbrush-cup-holder.glb` — Small counter prop
- [x] Bathroom trash can — `13-furniture/bathroom-trash-can.glb` — Small pedal bin
- [x] Sanitary bin — `13-furniture/sanitary-bin.glb` — Restroom hygiene bin
- [x] Mop bucket with wringer — `13-furniture/mop-bucket-with-wringer.glb` — Janitor cleaning cart item
- [x] Janitor sink — `13-furniture/janitor-sink.glb` — Deep utility sink for cleaners

### Living room (extension)

- [x] Corner sofa — `13-furniture/corner-sofa.glb` — L-shaped sectional sofa
- [x] Loveseat — `13-furniture/loveseat.glb` — Two-seat sofa
- [x] Leather sofa — `13-furniture/leather-sofa.glb` — Worn leather couch
- [x] Recliner armchair — `13-furniture/recliner-armchair.glb` — Reclining lounge chair
- [x] Rocking chair — `13-furniture/rocking-chair.glb` — Wooden rocking chair
- [x] Ottoman — `13-furniture/ottoman.glb` — Footstool and storage pouf
- [x] Bean bag — `13-furniture/bean-bag.glb` — Casual floor seat
- [x] Coffee table — `13-furniture/coffee-table.glb` — Low table in front of sofa
- [x] Side table — `13-furniture/side-table.glb` — Small table beside sofa
- [x] Console table — `13-furniture/console-table.glb` — Narrow hallway or wall table
- [x] TV stand — `13-furniture/tv-stand.glb` — Low unit holding a television
- [x] Entertainment wall unit — `13-furniture/entertainment-wall-unit.glb` — Large shelving unit with TV bay
- [x] Bookcase with glass doors — `13-furniture/bookcase-with-glass-doors.glb` — Lockable display bookcase
- [x] Fireplace — `13-furniture/fireplace.glb` — Brick or stone indoor fireplace
- [x] Fireplace mantel — `13-furniture/fireplace-mantel.glb` — Decorative surround above a fireplace
- [x] Wood stove — `13-furniture/wood-stove.glb` — Cast-iron stove for cabins
- [x] Fire log rack — `13-furniture/fire-log-rack.glb` — Stacked logs beside a hearth
- [x] Floor cushion — `13-furniture/floor-cushion.glb` — Lounge floor seating
- [x] Throw blanket — `13-furniture/throw-blanket.glb` — Blanket draped over a sofa
- [x] Wall picture frame — `13-furniture/wall-picture-frame.glb` — Framed picture for walls
- [x] Wall painting canvas — `13-furniture/wall-painting-canvas.glb` — Large canvas artwork
- [x] Curtains pair — `13-furniture/curtains-pair.glb` — Fabric curtains with rod
- [x] Venetian blinds — `13-furniture/venetian-blinds.glb` — Slatted window blinds
- [x] Roller blind — `13-furniture/roller-blind.glb` — Roll-up window blind
- [x] Table lamp — `13-furniture/table-lamp.glb` — Bedside or side-table lamp
- [x] Chandelier — `13-furniture/chandelier.glb` — Hanging ceiling light with arms
- [x] Vase — `13-furniture/vase.glb` — Ceramic decorative vase
- [x] Houseplant in pot — `13-furniture/houseplant-in-pot.glb` — Indoor plant on stand
- [x] Stereo system — `13-furniture/stereo-system.glb` — Hi-fi speakers and amplifier
- [x] Speaker standing — `13-furniture/speaker-standing.glb` — Floor speaker
- [x] Game console — `13-furniture/game-console.glb` — Console under a TV
- [x] Record player — `13-furniture/record-player.glb` — Turntable on a cabinet
- [x] Grandfather clock — `13-furniture/grandfather-clock.glb` — Tall pendulum clock
- [x] Globe on stand — `13-furniture/globe-on-stand.glb` — Desktop or floor globe
- [x] Magazine rack — `13-furniture/magazine-rack.glb` — Rack with magazines
- [x] Coat and shoe bench — `13-furniture/coat-and-shoe-bench.glb` — Entryway bench with storage
- [x] Shoe rack — `13-furniture/shoe-rack.glb` — Shoe shelf near the door
- [x] Umbrella stand — `13-furniture/umbrella-stand.glb` — Entryway umbrella bin
- [x] Welcome mat — `13-furniture/welcome-mat.glb` — Doormat for entrances
- [x] Room divider screen — `13-furniture/room-divider-screen.glb` — Folding screen

### Kitchen and dining (extension)

- [x] Kitchen island — `13-furniture/kitchen-island.glb` — Central counter with stools
- [x] Upper kitchen cabinet — `13-furniture/upper-kitchen-cabinet.glb` — Wall-mounted cupboard
- [x] Lower kitchen cabinet — `13-furniture/lower-kitchen-cabinet.glb` — Base cupboard unit
- [x] Corner kitchen cabinet — `13-furniture/corner-kitchen-cabinet.glb` — L-shaped corner unit
- [x] Extractor hood — `13-furniture/extractor-hood.glb` — Cooker hood above the stove
- [x] Built-in oven — `13-furniture/built-in-oven.glb` — Wall-mounted oven
- [x] Dishwasher — `13-furniture/dishwasher.glb` — Under-counter dishwasher
- [x] Kettle — `13-furniture/kettle.glb` — Electric kettle on a counter
- [x] Toaster — `13-furniture/toaster.glb` — Countertop toaster
- [x] Coffee machine — `13-furniture/coffee-machine.glb` — Drip coffee maker
- [x] Espresso machine — `13-furniture/espresso-machine.glb` — Professional coffee machine
- [x] Blender — `13-furniture/blender.glb` — Kitchen blender
- [x] Stand mixer — `13-furniture/stand-mixer.glb` — Baking mixer
- [x] Rice cooker — `13-furniture/rice-cooker.glb` — Countertop rice cooker
- [x] Cutting board — `13-furniture/cutting-board.glb` — Wooden board with knife block (no loose blades)
- [x] Knife block — `13-furniture/knife-block.glb` — Kitchen knife holder
- [x] Pots and pans rack — `13-furniture/pots-and-pans-rack.glb` — Hanging cookware rail
- [x] Cooking pot — `13-furniture/cooking-pot.glb` — Large steel stock pot
- [x] Frying pan — `13-furniture/frying-pan.glb` — Cast-iron skillet
- [x] Dish rack — `13-furniture/dish-rack.glb` — Sink-side drying rack
- [x] Dish set stack — `13-furniture/dish-set-stack.glb` — Plates and bowls stacked
- [x] Cutlery tray — `13-furniture/cutlery-tray.glb` — Drawer or counter cutlery holder
- [x] Spice rack — `13-furniture/spice-rack.glb` — Wall rack with jars
- [x] Bread bin — `13-furniture/bread-bin.glb` — Kitchen bread box
- [x] Fruit bowl — `13-furniture/fruit-bowl.glb` — Table centrepiece
- [x] Pantry shelf unit — `13-furniture/pantry-shelf-unit.glb` — Shelving filled with food jars
- [x] Canned food shelf — `13-furniture/canned-food-shelf.glb` — Shelf with tins
- [x] Wine rack — `13-furniture/wine-rack.glb` — Bottle storage rack
- [x] Wine barrel table — `13-furniture/wine-barrel-table.glb` — Rustic table from a barrel
- [x] Dining table — `13-furniture/dining-table.glb` — Six-seat family table
- [x] Round dining table — `13-furniture/round-dining-table.glb` — Round kitchen table
- [x] Dining chair — `13-furniture/dining-chair.glb` — Upholstered or wooden dining chair
- [x] High chair — `13-furniture/high-chair.glb` — Baby feeding chair
- [x] Breakfast bar — `13-furniture/breakfast-bar.glb` — Raised counter with stools
- [x] Buffet cabinet — `13-furniture/buffet-cabinet.glb` — Dining room storage buffet
- [x] Cake stand — `13-furniture/cake-stand.glb` — Display stand for a cake
- [x] Trash drawer unit — `13-furniture/trash-drawer-unit.glb` — Pull-out kitchen bin
- [x] Kitchen trolley — `13-furniture/kitchen-trolley.glb` — Mobile serving cart
- [x] Water filter jug — `13-furniture/water-filter-jug.glb` — Table water pitcher
- [x] Wall-mounted paper roll — `13-furniture/wall-mounted-paper-roll.glb` — Kitchen towel holder

### Bedroom, laundry, children and office (extension)

- [x] Double bed — `13-furniture/double-bed.glb` — Standard double bed with headboard
- [x] Queen bed — `13-furniture/queen-bed.glb` — Large bed with frame
- [x] Four-poster bed — `13-furniture/four-poster-bed.glb` — Canopy bed
- [x] Bunk bed with ladder — `13-furniture/bunk-bed-with-ladder.glb` — Children or barracks bunk
- [x] Crib — `13-furniture/crib.glb` — Baby cot
- [x] Child bed — `13-furniture/child-bed.glb` — Small bed with rails
- [x] Nightstand — `13-furniture/nightstand.glb` — Bedside cabinet
- [x] Dresser — `13-furniture/dresser.glb` — Chest of drawers
- [x] Dresser with mirror — `13-furniture/dresser-with-mirror.glb` — Vanity dresser
- [x] Vanity table — `13-furniture/vanity-table.glb` — Makeup table and stool
- [x] Chest at foot of bed — `13-furniture/chest-at-foot-of-bed.glb` — Storage trunk
- [x] Mattress — `13-furniture/mattress.glb` — Bare mattress on floor
- [x] Pillow and blanket set — `13-furniture/pillow-and-blanket-set.glb` — Made bed accessories
- [x] Closet door pair — `13-furniture/closet-door-pair.glb` — Sliding wardrobe doors
- [x] Walk-in closet rack — `13-furniture/walk-in-closet-rack.glb` — Hanging clothes rail
- [x] Clothes hanger rail — `13-furniture/clothes-hanger-rail.glb` — Mobile clothing rack
- [x] Ironing board — `13-furniture/ironing-board.glb` — Folding ironing board
- [x] Iron — `13-furniture/iron.glb` — Household clothes iron
- [x] Tumble dryer — `13-furniture/tumble-dryer.glb` — Laundry dryer
- [x] Laundry basket — `13-furniture/laundry-basket.glb` — Wicker laundry basket
- [x] Laundry sink — `13-furniture/laundry-sink.glb` — Utility room sink
- [x] Drying rack — `13-furniture/drying-rack.glb` — Folding clothes rack
- [x] Vacuum cleaner — `13-furniture/vacuum-cleaner.glb` — Upright household vacuum
- [x] Broom and dustpan — `13-furniture/broom-and-dustpan.glb` — Cleaning set
- [x] Cleaning supplies shelf — `13-furniture/cleaning-supplies-shelf.glb` — Bottles and sprays shelf
- [x] Toy box — `13-furniture/toy-box.glb` — Children storage chest
- [x] Toy shelf — `13-furniture/toy-shelf.glb` — Low shelf with toys
- [x] Teddy bear — `13-furniture/teddy-bear.glb` — Plush toy prop
- [x] Play mat — `13-furniture/play-mat.glb` — Foam floor tiles
- [x] Children desk — `13-furniture/children-desk.glb` — Small study desk
- [x] Student desk — `13-furniture/student-desk.glb` — School-style desk with chair
- [x] Gaming desk — `13-furniture/gaming-desk.glb` — Desk with multiple monitors
- [x] Standing desk — `13-furniture/standing-desk.glb` — Height-adjustable desk
- [x] Corner desk — `13-furniture/corner-desk.glb` — L-shaped office desk
- [x] Ergonomic chair — `13-furniture/ergonomic-chair.glb` — Mesh office chair
- [x] Drafting table — `13-furniture/drafting-table.glb` — Architect's tilted desk
- [x] Desk organizer — `13-furniture/desk-organizer.glb` — Pens and paper tray
- [x] Paper stack — `13-furniture/paper-stack.glb` — Stacked sheets and folders
- [x] Book stack — `13-furniture/book-stack.glb` — Pile of books
- [x] Desk phone — `13-furniture/desk-phone.glb` — Landline office phone

## 14. INDUSTRIAL EQUIPMENT

### Storage and tanks

- [x] Vertical storage tank — `14-industrial-equipment/vertical-storage-tank.glb` — Upright cylindrical storage tank
- [x] Horizontal fuel tank — `14-industrial-equipment/horizontal-fuel-tank.glb` — Horizontal fuel storage tank
- [x] Chemical tank — `14-industrial-equipment/chemical-tank.glb` — Corrosion-resistant chemical tank
- [x] Pressure vessel — `14-industrial-equipment/pressure-vessel.glb` — Pressurised industrial vessel
- [x] Gas sphere — `14-industrial-equipment/gas-sphere.glb` — Spherical gas storage tank
- [x] Gas cylinder — `14-industrial-equipment/gas-cylinder.glb` — Compressed gas cylinder
- [x] IBC tote — `14-industrial-equipment/ibc-tote.glb` — Caged liquid transport tank
- [x] Chemical drum — `14-industrial-equipment/chemical-drum.glb` — Steel chemical drum

### Pipes and flow

- [x] Pipe straight segment — `14-industrial-equipment/pipe-straight-segment.glb` — Modular straight industrial pipe segment
- [x] Pipe elbow — `14-industrial-equipment/pipe-elbow.glb` — 90-degree pipe elbow joint
- [x] Pipe tee junction — `14-industrial-equipment/pipe-tee-junction.glb` — Three-way pipe junction
- [x] Pipe valve — `14-industrial-equipment/pipe-valve.glb` — Handwheel pipe valve
- [x] Pipe support rack — `14-industrial-equipment/pipe-support-rack.glb` — Steel rack carrying parallel pipes
- [x] Pump unit — `14-industrial-equipment/pump-unit.glb` — Industrial centrifugal pump unit
- [x] Heat exchanger — `14-industrial-equipment/heat-exchanger.glb` — Plate heat exchanger unit
- [x] Exhaust fan — `14-industrial-equipment/exhaust-fan.glb` — Wall-mounted exhaust fan
- [x] Ventilation fan — `14-industrial-equipment/ventilation-fan.glb` — Large industrial ventilation fan

### Power and heat

- [x] Diesel generator — `14-industrial-equipment/diesel-generator.glb` — Skid-mounted diesel generator set
- [x] Air compressor — `14-industrial-equipment/air-compressor.glb` — Industrial air compressor unit
- [x] Boiler — `14-industrial-equipment/boiler.glb` — Industrial boiler unit
- [x] Furnace — `14-industrial-equipment/furnace.glb` — Industrial furnace unit
- [x] Power transformer — `14-industrial-equipment/power-transformer.glb` — Large oil-filled power transformer
- [x] Electrical cabinet — `14-industrial-equipment/electrical-cabinet.glb` — Floor electrical distribution cabinet
- [x] Switchgear box — `14-industrial-equipment/switchgear-box.glb` — Industrial switchgear unit
- [x] Control panel — `14-industrial-equipment/control-panel.glb` — Machine control panel console
- [x] Cable reel — `14-industrial-equipment/cable-reel.glb` — Large wooden cable reel
- [x] Cable tray segment — `14-industrial-equipment/cable-tray-segment.glb` — Overhead cable tray segment

### Production and handling

- [x] Tower crane — `14-industrial-equipment/tower-crane.glb` — Tall construction tower crane
- [x] Gantry crane — `14-industrial-equipment/gantry-crane.glb` — Rail-mounted gantry crane
- [x] Overhead crane — `14-industrial-equipment/overhead-crane.glb` — Bridge crane with hoist
- [x] Conveyor belt segment — `14-industrial-equipment/conveyor-belt-segment.glb` — Straight conveyor belt segment
- [x] Conveyor hopper — `14-industrial-equipment/conveyor-hopper.glb` — Feed hopper for conveyors
- [x] Industrial rack — `14-industrial-equipment/industrial-rack.glb` — Pallet racking bay
- [x] Pallet — `14-industrial-equipment/pallet.glb` — Standard wooden pallet
- [x] Pallet jack — `14-industrial-equipment/pallet-jack.glb` — Manual pallet jack
- [x] Industrial workbench — `14-industrial-equipment/industrial-workbench.glb` — Heavy workshop workbench
- [x] Welding station — `14-industrial-equipment/welding-station.glb` — Welding screen and bench station
- [x] Lathe machine — `14-industrial-equipment/lathe-machine.glb` — Metalworking lathe
- [x] Milling machine — `14-industrial-equipment/milling-machine.glb` — Vertical milling machine
- [x] Press machine — `14-industrial-equipment/press-machine.glb` — Industrial hydraulic press
- [x] Industrial ladder — `14-industrial-equipment/industrial-ladder.glb` — Rolling industrial step ladder
- [x] Scaffolding segment — `14-industrial-equipment/scaffolding-segment.glb` — Steel scaffolding frame segment
- [x] Shipping container — `14-industrial-equipment/shipping-container.glb` — Closed standard shipping container
- [x] Open shipping container — `14-industrial-equipment/open-shipping-container.glb` — Shipping container with open doors
- [x] Bulk bag — `14-industrial-equipment/bulk-bag.glb` — Large woven bulk material bag
- [x] Oil pumpjack — `14-industrial-equipment/oil-pumpjack.glb` — Nodding-donkey oil well pumpjack

### Industrial machinery and plant (extension)

- [x] Hydraulic press large — `14-industrial-equipment/hydraulic-press-large.glb` — factory press
- [x] CNC machine — `14-industrial-equipment/cnc-machine.glb` — computer-controlled mill
- [x] Industrial robot arm — `14-industrial-equipment/industrial-robot-arm.glb` — assembly arm
- [x] Drill press — `14-industrial-equipment/drill-press.glb` — floor drill
- [x] Band saw — `14-industrial-equipment/band-saw.glb` — workshop saw
- [x] Table saw — `14-industrial-equipment/table-saw.glb` — woodworking saw
- [x] Grinder bench — `14-industrial-equipment/grinder-bench.glb` — bench grinder
- [x] Industrial sewing machine — `14-industrial-equipment/industrial-sewing-machine.glb` — textile machine
- [x] Forging hammer — `14-industrial-equipment/forging-hammer.glb` — heavy forging machine
- [x] Anvil — `14-industrial-equipment/anvil.glb` — blacksmith anvil
- [x] Forge hearth — `14-industrial-equipment/forge-hearth.glb` — blacksmith fire
- [x] Blast furnace — `14-industrial-equipment/blast-furnace.glb` — steel production furnace
- [x] Smelter ladle — `14-industrial-equipment/smelter-ladle.glb` — molten metal ladle
- [x] Rolling mill — `14-industrial-equipment/rolling-mill.glb` — steel mill rollers
- [x] Steel coil — `14-industrial-equipment/steel-coil.glb` — rolled steel coil
- [x] Steel beam stack — `14-industrial-equipment/steel-beam-stack.glb` — stacked I-beams
- [x] Rebar bundle — `14-industrial-equipment/rebar-bundle.glb` — bundled reinforcing bars
- [x] Lumber stack — `14-industrial-equipment/lumber-stack.glb` — sawn timber stack
- [x] Log pile — `14-industrial-equipment/log-pile.glb` — cut tree trunks
- [x] Sawdust pile — `14-industrial-equipment/sawdust-pile.glb` — mill waste pile
- [x] Pallet stack — `14-industrial-equipment/pallet-stack.glb` — stacked pallets
- [x] Pallet with boxes — `14-industrial-equipment/pallet-with-boxes.glb` — wrapped boxes on a pallet
- [x] Stretch-wrapped pallet — `14-industrial-equipment/stretch-wrapped-pallet.glb` — shrink-wrapped goods
- [x] Warehouse shelf unit — `14-industrial-equipment/warehouse-shelf-unit.glb` — heavy-duty rack
- [x] Warehouse aisle rack — `14-industrial-equipment/warehouse-aisle-rack.glb` — tall racking
- [x] Order picker lift — `14-industrial-equipment/order-picker-lift.glb` — warehouse lift truck
- [x] Barcode scanner station — `14-industrial-equipment/barcode-scanner-station.glb` — logistics station
- [x] Conveyor roller segment — `14-industrial-equipment/conveyor-roller-segment.glb` — roller track
- [x] Conveyor curve — `14-industrial-equipment/conveyor-curve.glb` — curved conveyor
- [x] Sorting machine — `14-industrial-equipment/sorting-machine.glb` — parcel sorter
- [x] Packing table — `14-industrial-equipment/packing-table.glb` — workstation for packing
- [x] Weighing scale platform — `14-industrial-equipment/weighing-scale-platform.glb` — industrial scale
- [x] Truck scale — `14-industrial-equipment/truck-scale.glb` — weigh bridge
- [x] Loading ramp — `14-industrial-equipment/loading-ramp.glb` — dock leveller
- [x] Hydraulic lift table — `14-industrial-equipment/hydraulic-lift-table.glb` — scissor lift table
- [x] Hoist — `14-industrial-equipment/hoist.glb` — overhead chain hoist
- [x] Jib crane — `14-industrial-equipment/jib-crane.glb` — wall or pillar crane
- [x] Mobile crane small — `14-industrial-equipment/mobile-crane-small.glb` — shop crane
- [x] Engine hoist — `14-industrial-equipment/engine-hoist.glb` — garage engine crane
- [x] Vacuum tank — `14-industrial-equipment/vacuum-tank.glb` — industrial vacuum vessel
- [x] Silo auger — `14-industrial-equipment/silo-auger.glb` — screw conveyor
- [x] Grain bucket elevator — `14-industrial-equipment/grain-bucket-elevator.glb` — tall grain lift
- [x] Cyclone dust collector — `14-industrial-equipment/cyclone-dust-collector.glb` — industrial air filter
- [x] Dust extractor — `14-industrial-equipment/dust-extractor.glb` — workshop dust unit
- [x] Spray booth — `14-industrial-equipment/spray-booth.glb` — paint booth
- [x] Paint mixing station — `14-industrial-equipment/paint-mixing-station.glb` — paint shop bench
- [x] Chemical mixing tank — `14-industrial-equipment/chemical-mixing-tank.glb` — agitator vessel
- [x] Distillation column — `14-industrial-equipment/distillation-column.glb` — refinery column
- [x] Flare stack — `14-industrial-equipment/flare-stack.glb` — gas flare tower
- [x] Cooling fan unit — `14-industrial-equipment/cooling-fan-unit.glb` — industrial cooler
- [x] Chiller unit — `14-industrial-equipment/chiller-unit.glb` — rooftop chiller
- [x] HVAC rooftop unit — `14-industrial-equipment/hvac-rooftop-unit.glb` — air conditioning unit
- [x] Air duct large — `14-industrial-equipment/air-duct-large.glb` — ventilation duct
- [x] Water pipe manifold — `14-industrial-equipment/water-pipe-manifold.glb` — valve manifold
- [x] Steam pipe insulated — `14-industrial-equipment/steam-pipe-insulated.glb` — lagged pipe
- [x] Fire sprinkler pipe — `14-industrial-equipment/fire-sprinkler-pipe.glb` — overhead pipe
- [x] Fire hose cabinet — `14-industrial-equipment/fire-hose-cabinet.glb` — wall hose reel
- [x] Fire alarm panel — `14-industrial-equipment/fire-alarm-panel.glb` — control panel
- [x] Emergency shower — `14-industrial-equipment/emergency-shower.glb` — safety shower and eyewash
- [x] Safety cabinet — `14-industrial-equipment/safety-cabinet.glb` — flammable storage cabinet
- [x] Chemical spill kit — `14-industrial-equipment/chemical-spill-kit.glb` — spill containment kit
- [x] Hazard sign set — `14-industrial-equipment/hazard-sign-set.glb` — industrial warning signs
- [x] Lockout box — `14-industrial-equipment/lockout-box.glb` — lock-out tag-out station
- [x] Tool wall — `14-industrial-equipment/tool-wall.glb` — peg board of tools
- [x] Tool chest — `14-industrial-equipment/tool-chest.glb` — rolling tool box
- [x] Parts bin rack — `14-industrial-equipment/parts-bin-rack.glb` — small parts shelving
- [x] Welding bench — `14-industrial-equipment/welding-bench.glb` — steel welding table
- [x] Welding gas cart — `14-industrial-equipment/welding-gas-cart.glb` — gas cylinder trolley
- [x] Air hose reel — `14-industrial-equipment/air-hose-reel.glb` — wall hose reel
- [x] Oil drum rack — `14-industrial-equipment/oil-drum-rack.glb` — drum storage rack
- [x] Fluid transfer pump — `14-industrial-equipment/fluid-transfer-pump.glb` — drum pump
- [x] Generator large — `14-industrial-equipment/generator-large.glb` — containerised power unit
- [x] Battery bank — `14-industrial-equipment/battery-bank.glb` — industrial batteries
- [x] Transformer large — `14-industrial-equipment/transformer-large.glb` — substation transformer
- [x] Circuit breaker cabinet — `14-industrial-equipment/circuit-breaker-cabinet.glb` — high-voltage cabinet
- [x] Cable duct — `14-industrial-equipment/cable-duct.glb` — concrete cable channel
- [x] Control room console — `14-industrial-equipment/control-room-console.glb` — operator desk
- [x] Mimic panel wall — `14-industrial-equipment/mimic-panel-wall.glb` — plant overview board
- [x] Industrial server cabinet — `14-industrial-equipment/industrial-server-cabinet.glb` — plant computer rack
- [x] Time clock — `14-industrial-equipment/time-clock.glb` — workers' punch clock
- [x] Break area vending — `14-industrial-equipment/break-area-vending.glb` — factory vending corner
- [x] Industrial locker bench — `14-industrial-equipment/industrial-locker-bench.glb` — changing room unit
- [x] Hard hat rack — `14-industrial-equipment/hard-hat-rack.glb` — helmet hook board
- [x] Steel stairs industrial — `14-industrial-equipment/steel-stairs-industrial.glb` — plant stairs
- [x] Safety railing — `14-industrial-equipment/safety-railing.glb` — industrial guardrail
- [x] Mezzanine platform — `14-industrial-equipment/mezzanine-platform.glb` — raised work floor
- [x] Pipe bridge — `14-industrial-equipment/pipe-bridge.glb` — overhead pipe rack
- [x] Ladder cage — `14-industrial-equipment/ladder-cage.glb` — caged vertical ladder
- [x] Tank ladder — `14-industrial-equipment/tank-ladder.glb` — spiral tank ladder

## 15. MILITARY PROPS

### Fortifications

- [x] Sandbag wall segment — `15-military-props/sandbag-wall-segment.glb` — Straight stacked sandbag wall segment
- [x] Sandbag corner — `15-military-props/sandbag-corner.glb` — Corner segment for sandbag walls
- [x] Sandbag emplacement — `15-military-props/sandbag-emplacement.glb` — Curved sandbag firing emplacement
- [x] Sandbag stack — `15-military-props/sandbag-stack.glb` — Small stacked sandbag block
- [x] HESCO bastion — `15-military-props/hesco-bastion.glb` — Wire-mesh and fabric defensive bastion
- [x] Dragon's teeth — `15-military-props/dragons-teeth.glb` — Row of concrete anti-tank blocks
- [x] Czech hedgehog — `15-military-props/czech-hedgehog.glb` — Steel anti-tank hedgehog obstacle
- [x] Concrete road block — `15-military-props/concrete-road-block.glb` — Heavy concrete roadblock module
- [x] Barbed wire segment — `15-military-props/barbed-wire-segment.glb` — Wooden post barbed wire segment
- [x] Razor wire coil — `15-military-props/razor-wire-coil.glb` — Coiled razor wire obstacle
- [x] Concertina wire roll — `15-military-props/concertina-wire-roll.glb` — Extended concertina wire roll
- [x] Trench segment — `15-military-props/trench-segment.glb` — Modular earth trench wall and floor segment
- [x] Trench corner — `15-military-props/trench-corner.glb` — Corner module for earth trenches
- [x] Trench duckboard — `15-military-props/trench-duckboard.glb` — Wooden trench floor walkway
- [x] Foxhole cover — `15-military-props/foxhole-cover.glb` — Low covered foxhole position
- [x] Firing pit — `15-military-props/firing-pit.glb` — Circular sandbag firing position
- [x] Observation post — `15-military-props/observation-post.glb` — Small camouflaged observation post

### Tents and shelter

- [x] Small field tent — `15-military-props/small-field-tent.glb` — Two-person canvas field tent
- [x] Large field tent — `15-military-props/large-field-tent.glb` — Large canvas barracks tent
- [x] Command tent — `15-military-props/command-tent.glb` — Extended command and briefing tent
- [x] Camo net — `15-military-props/camo-net.glb` — Draped camouflage netting
- [x] Camo net stand — `15-military-props/camo-net-stand.glb` — Pole support and stakes for camo netting
- [x] Field stretcher — `15-military-props/field-stretcher.glb` — Folding field stretcher
- [x] Field latrine — `15-military-props/field-latrine.glb` — Wooden and canvas field latrine screen for camps

### Supplies and signals

- [x] Ammo crate — `15-military-props/ammo-crate.glb` — Wooden ammunition crate
- [x] Small arms box — `15-military-props/small-arms-box.glb` — Metal small arms storage box
- [x] Supply crate — `15-military-props/supply-crate.glb` — Stackable military supply crate
- [x] Medical chest — `15-military-props/medical-chest.glb` — Marked medical supply chest
- [x] Military fuel drum — `15-military-props/military-fuel-drum.glb` — Marked military fuel drum
- [x] Jerry can — `15-military-props/jerry-can.glb` — Steel fuel jerry can
- [x] Field radio — `15-military-props/field-radio.glb` — Portable field radio set with handset
- [x] Antenna mast — `15-military-props/antenna-mast.glb` — Telescopic field antenna mast
- [x] Searchlight — `15-military-props/searchlight.glb` — Tripod-mounted searchlight
- [x] Field map table — `15-military-props/field-map-table.glb` — Folding planning table with map
- [x] Footlocker — `15-military-props/footlocker.glb` — Soldier's wooden footlocker
- [x] Flare box — `15-military-props/flare-box.glb` — Pyrotechnic signal flare storage box
- [x] Gun rack (wall, empty) — `15-military-props/gun-rack-wall.glb` — empty rifle rack of an armoury or a police station

### Fortifications, shelters and supplies (extension)

- [x] Watchtower small — `15-military-props/watchtower-small.glb` — wooden or steel tower
- [x] Bunker door frame — `15-military-props/bunker-door-frame.glb` — reinforced entrance
- [x] Anti-tank ditch segment — `15-military-props/anti-tank-ditch-segment.glb` — tank trap trench
- [x] Tank trap block — `15-military-props/tank-trap-block.glb` — concrete tetrahedron
- [x] Tank barrier I-beam — `15-military-props/tank-barrier-i-beam.glb` — steel obstacle
- [x] Bollard barrier heavy — `15-military-props/bollard-barrier-heavy.glb` — vehicle stopping post
- [x] Wire fence military — `15-military-props/wire-fence-military.glb` — high security fence
- [x] Gate checkpoint barrier — `15-military-props/gate-checkpoint-barrier.glb` — spiked chicane
- [x] Checkpoint booth — `15-military-props/checkpoint-booth.glb` — vehicle control cabin
- [x] Checkpoint lane divider — `15-military-props/checkpoint-lane-divider.glb` — chicane block
- [x] Guard booth — `15-military-props/guard-booth.glb` — small sentry box
- [x] Sentry post sandbag — `15-military-props/sentry-post-sandbag.glb` — guard emplacement
- [x] Mortar pit — `15-military-props/mortar-pit.glb` — shallow pit (no weapon)
- [x] Gun emplacement base — `15-military-props/gun-emplacement-base.glb` — empty fighting position
- [x] Bunker ventilation stack — `15-military-props/bunker-ventilation-stack.glb` — air pipe
- [x] Bunker generator room set — `15-military-props/bunker-generator-room-set.glb` — bunker power equipment
- [x] Bunker bed — `15-military-props/bunker-bed.glb` — folding bed
- [x] Bunker bunk set — `15-military-props/bunker-bunk-set.glb` — triple bunk
- [x] Bunker table — `15-military-props/bunker-table.glb` — metal table with maps
- [x] Bunker locker — `15-military-props/bunker-locker.glb` — military locker
- [x] Bunker shelf — `15-military-props/bunker-shelf.glb` — supply shelf
- [x] Radio rack — `15-military-props/radio-rack.glb` — communications rack
- [x] Radio operator desk — `15-military-props/radio-operator-desk.glb` — radio table
- [x] Situation map table — `15-military-props/situation-map-table.glb` — map with markers
- [x] Command console — `15-military-props/command-console.glb` — command post desk
- [x] Briefing podium — `15-military-props/briefing-podium.glb` — lectern and screen
- [x] Projector screen — `15-military-props/projector-screen.glb` — roll-down screen
- [x] Whiteboard map — `15-military-props/whiteboard-map.glb` — map board
- [x] Training dummy target — `15-military-props/training-dummy-target.glb` — stationary practice target
- [x] Obstacle course wall — `15-military-props/obstacle-course-wall.glb` — climbing wall
- [x] Obstacle net — `15-military-props/obstacle-net.glb` — cargo climbing net
- [x] Obstacle log — `15-military-props/obstacle-log.glb` — balance log
- [x] Rope climb frame — `15-military-props/rope-climb-frame.glb` — training frame
- [x] Tire run lane — `15-military-props/tire-run-lane.glb` — tires in rows
- [x] Low crawl frame — `15-military-props/low-crawl-frame.glb` — barbed crawl obstacle
- [x] Parade ground flagpole — `15-military-props/parade-ground-flagpole.glb` — base flagpole
- [x] Parade podium — `15-military-props/parade-podium.glb` — reviewing stand
- [x] Mess hall table — `15-military-props/mess-hall-table.glb` — long canteen table
- [x] Mess hall bench — `15-military-props/mess-hall-bench.glb` — canteen bench
- [x] Serving line counter — `15-military-props/serving-line-counter.glb` — food line
- [x] Field shower — `15-military-props/field-shower.glb` — outdoor shower tent
- [x] Water bladder — `15-military-props/water-bladder.glb` — field water tank
- [x] Water trailer — `15-military-props/water-trailer.glb` — towed water tank
- [x] Field generator — `15-military-props/field-generator.glb` — portable generator
- [x] Field fuel bladder — `15-military-props/field-fuel-bladder.glb` — flexible fuel tank
- [x] Ammo bunker shelf — `15-military-props/ammo-bunker-shelf.glb` — empty storage racks
- [x] Pallet of ammo boxes — `15-military-props/pallet-of-ammo-boxes.glb` — stacked boxes (sealed)
- [x] Fuel drum stack — `15-military-props/fuel-drum-stack.glb` — stacked drums
- [x] Cargo net bundle — `15-military-props/cargo-net-bundle.glb` — net on pallet
- [x] Parachute crate — `15-military-props/parachute-crate.glb` — airdrop pallet
- [x] Container command — `15-military-props/container-command.glb` — military container office
- [x] Container barracks — `15-military-props/container-barracks.glb` — modular living container
- [x] Container bunk module — `15-military-props/container-bunk-module.glb` — sleeping container
- [x] Container armoury — `15-military-props/container-armoury.glb` — weapon-free storage container
- [x] Chain link kennel — `15-military-props/chain-link-kennel.glb` — guard dog enclosure
- [x] Helicopter landing marker — `15-military-props/helicopter-landing-marker.glb` — H pad marker
- [x] Windsock military — `15-military-props/windsock-military.glb` — airfield wind sock
- [x] Flag half-mast — `15-military-props/flag-half-mast.glb` — ceremonial flag
- [x] Radar dish small — `15-military-props/radar-dish-small.glb` — field radar
- [x] Radar dish large — `15-military-props/radar-dish-large.glb` — base radar
- [x] Satellite uplink dish — `15-military-props/satellite-uplink-dish.glb` — field uplink
- [x] Antenna array — `15-military-props/antenna-array.glb` — HF antenna
- [x] Camouflage tent large — `15-military-props/camouflage-tent-large.glb` — netted tent
- [x] Observation bunker slit — `15-military-props/observation-bunker-slit.glb` — bunker with slit
- [x] Machine-gun nest base — `15-military-props/machine-gun-nest-base.glb` — empty sandbag nest
- [x] Foxhole with sandbags — `15-military-props/foxhole-with-sandbags.glb` — fighting position
- [x] Command trench bunker — `15-military-props/command-trench-bunker.glb` — covered trench
- [x] Underground bunker hatch — `15-military-props/underground-bunker-hatch.glb` — round hatch
- [x] Missile silo door — `15-military-props/missile-silo-door.glb` — large silo lid (empty)
- [x] Blast wall corner — `15-military-props/blast-wall-corner.glb` — corner blast wall
- [x] HESCO corner — `15-military-props/hesco-corner.glb` — corner barrier
- [x] Razor wire gate — `15-military-props/razor-wire-gate.glb` — gated wire
- [x] Prisoner holding cage — `15-military-props/prisoner-holding-cage.glb` — field cage
- [x] Military signpost — `15-military-props/military-signpost.glb` — base signpost
- [x] Unit insignia board — `15-military-props/unit-insignia-board.glb` — base entrance board
- [x] Military ID gate scanner — `15-military-props/military-id-gate-scanner.glb` — access terminal
- [x] Weapon-free armory cage — `15-military-props/weapon-free-armory-cage.glb` — empty cage unit
- [x] Gun-free cleaning bench — `15-military-props/gun-free-cleaning-bench.glb` — maintenance bench
- [x] Boot rack — `15-military-props/boot-rack.glb` — drying rack for boots
- [x] Gear locker bench — `15-military-props/gear-locker-bench.glb` — kit storage
- [x] Army cot stack — `15-military-props/army-cot-stack.glb` — folded cots
- [x] Military tent floor — `15-military-props/military-tent-floor.glb` — plywood platform
- [x] Pontoon bridge segment — `15-military-props/pontoon-bridge-segment.glb` — military bridging module
- [x] Mine field marker — `15-military-props/mine-field-marker.glb` — warning post and tape
- [x] Mine warning sign — `15-military-props/mine-warning-sign.glb` — red triangle sign
- [x] Evac stretcher stand — `15-military-props/evac-stretcher-stand.glb` — medical stretcher rack
- [x] Field hospital bed — `15-military-props/field-hospital-bed.glb` — cot with IV stand
- [x] Surgical field table — `15-military-props/surgical-field-table.glb` — folding surgery table
- [x] Medical crate — `15-military-props/medical-crate.glb` — stacked boxes

## 16. DESTRUCTION & DEBRIS

### Structural damage

- [x] Rubble pile — `16-destruction-debris/rubble-pile.glb` — Mixed concrete and brick rubble heap
- [x] Concrete rubble chunk — `16-destruction-debris/concrete-rubble-chunk.glb` — Broken concrete chunk for rubble fields
- [x] Brick rubble pile — `16-destruction-debris/brick-rubble-pile.glb` — Heap of broken bricks and mortar
- [x] Collapsed wall segment — `16-destruction-debris/collapsed-wall-segment.glb` — Partially collapsed wall with exposed bricks
- [x] Ruined house shell — `16-destruction-debris/ruined-house-shell.glb` — Burned-out residential house shell
- [x] Ruined apartment shell — `16-destruction-debris/ruined-apartment-shell.glb` — Partially collapsed apartment block section
- [x] Ruined factory shell — `16-destruction-debris/ruined-factory-shell.glb` — Destroyed factory hall skeleton
- [x] Ruined bunker shell — `16-destruction-debris/ruined-bunker-shell.glb` — Breached concrete bunker ruin
- [x] Bombed building corner — `16-destruction-debris/bombed-building-corner.glb` — Blown building corner piece
- [x] Damaged roof section — `16-destruction-debris/damaged-roof-section.glb` — Roof section with missing panels
- [x] Collapsed roof — `16-destruction-debris/collapsed-roof.glb` — Fallen roof structure with beams
- [x] Collapsed bridge span — `16-destruction-debris/collapsed-bridge-span.glb` — Broken bridge deck segment in water
- [x] Broken wall with rebar — `16-destruction-debris/broken-wall-with-rebar.glb` — Broken concrete wall showing rebar
- [x] Twisted steel beam — `16-destruction-debris/twisted-steel-beam.glb` — Bent girders for wrecked structures
- [x] Ruined stairway — `16-destruction-debris/ruined-stairway.glb` — Broken staircase fragment
- [x] Collapsed tunnel entrance — `16-destruction-debris/collapsed-tunnel-entrance.glb` — Caved-in tunnel portal blocked with rubble

### Vehicle and aircraft wrecks

- [x] Car wreck — `16-destruction-debris/car-wreck.glb` — Damaged abandoned car shell
- [x] Burnt car wreck — `16-destruction-debris/burnt-car-wreck.glb` — Fire-destroyed car hulk
- [x] Truck wreck — `16-destruction-debris/truck-wreck.glb` — Overturned freight truck wreck
- [x] Bus wreck — `16-destruction-debris/bus-wreck.glb` — Damaged abandoned bus shell
- [x] Tank wreck — `16-destruction-debris/tank-wreck.glb` — Destroyed burned-out tank hull
- [x] Helicopter wreck — `16-destruction-debris/helicopter-wreck.glb` — Crashed helicopter wreckage
- [x] Plane wreck — `16-destruction-debris/plane-wreck.glb` — Crashed aircraft fuselage section
- [x] Train wreck — `16-destruction-debris/train-wreck.glb` — Derailed train wagon wreck

### Small debris

- [x] Broken chair — `16-destruction-debris/broken-chair.glb` — Overturned broken chair
- [x] Broken table — `16-destruction-debris/broken-table.glb` — Shattered table with loose legs
- [x] Broken cabinet — `16-destruction-debris/broken-cabinet.glb` — Splintered cabinet door and frame
- [x] Shattered crate — `16-destruction-debris/shattered-crate.glb` — Exploded wooden crate debris
- [x] Broken barrel — `16-destruction-debris/broken-barrel.glb` — Dented and split metal barrel
- [x] Broken door — `16-destruction-debris/broken-door.glb` — Loose door hanging from hinges
- [x] Broken window frame — `16-destruction-debris/broken-window-frame.glb` — Window frame with shattered glass
- [x] Broken fence segment — `16-destruction-debris/broken-fence-segment.glb` — Leaning damaged fence panel
- [x] Broken streetlight — `16-destruction-debris/broken-streetlight.glb` — Bent street lamp with broken head
- [x] Bent road sign — `16-destruction-debris/bent-road-sign.glb` — Wrecked and twisted road sign
- [x] Shattered glass pile — `16-destruction-debris/shattered-glass-pile.glb` — Heap of broken window glass
- [x] Collapsed pipe segment — `16-destruction-debris/collapsed-pipe-segment.glb` — Bent broken industrial pipe
- [x] Plank debris pile — `16-destruction-debris/plank-debris-pile.glb` — Scattered broken planks
- [x] Scrap metal pile — `16-destruction-debris/scrap-metal-pile.glb` — Heap of twisted scrap metal
- [x] Concrete slab debris — `16-destruction-debris/concrete-slab-debris.glb` — Broken floor slab pieces
- [x] Wire coil debris — `16-destruction-debris/wire-coil-debris.glb` — Tangled fallen utility wire coil

## 17. ENVIRONMENT PROPS & CLUTTER

### Containers and storage

- [x] Wooden crate — `17-environment-props/wooden-crate.glb` — Standard wooden cargo crate
- [x] Reinforced crate — `17-environment-props/reinforced-crate.glb` — Metal-banded heavy crate
- [x] Plastic storage box — `17-environment-props/plastic-storage-box.glb` — Stackable plastic storage box
- [x] Cardboard box — `17-environment-props/cardboard-box.glb` — Single cardboard box
- [x] Cardboard box stack — `17-environment-props/cardboard-box-stack.glb` — Pile of cardboard boxes
- [x] Wooden barrel — `17-environment-props/wooden-barrel.glb` — Traditional wooden storage barrel
- [x] Metal barrel — `17-environment-props/metal-barrel.glb` — Generic steel barrel
- [x] Rusted barrel — `17-environment-props/rusted-barrel.glb` — Corroded discarded steel barrel
- [x] Bottle crate — `17-environment-props/bottle-crate.glb` — Plastic bottle crate
- [x] Toolbox — `17-environment-props/toolbox.glb` — Portable tool box
- [x] Gas can — `17-environment-props/gas-can.glb` — Plastic fuel can
- [x] Propane tank — `17-environment-props/propane-tank.glb` — Small propane gas tank
- [x] Oil can — `17-environment-props/oil-can.glb` — Hand oil can
- [x] Burning barrel — `17-environment-props/burning-barrel.glb` — Campfire barrel with glowing embers for camp scenes

### Waste and recycling

- [x] Garbage bag — `17-environment-props/garbage-bag.glb` — Tied black refuse bag
- [x] Garbage bag pile — `17-environment-props/garbage-bag-pile.glb` — Pile of refuse bags
- [x] Dumpster — `17-environment-props/dumpster.glb` — Large wheeled skip dumpster
- [x] Wheelie bin — `17-environment-props/wheelie-bin.glb` — Household wheeled bin
- [x] Skip container — `17-environment-props/skip-container.glb` — Metal builders' skip container
- [x] Tire — `17-environment-props/tire.glb` — Loose vehicle tire
- [x] Tire stack — `17-environment-props/tire-stack.glb` — Stack of vehicle tires
- [x] Newspaper stack — `17-environment-props/newspaper-stack.glb` — Stack of bundled newspapers

### Roadside and garden clutter

- [x] Traffic cone — `17-environment-props/traffic-cone.glb` — Plastic traffic cone
- [x] Road barrel — `17-environment-props/road-barrel.glb` — Striped plastic road barrel
- [x] Wheelbarrow — `17-environment-props/wheelbarrow.glb` — Construction wheelbarrow
- [x] Bucket — `17-environment-props/bucket.glb` — Galvanised metal bucket
- [x] Ceramic pot — `17-environment-props/ceramic-pot.glb` — Empty ceramic plant pot
- [x] Flower pot — `17-environment-props/flower-pot.glb` — Potted flowering plant
- [x] Watering can — `17-environment-props/watering-can.glb` — Garden watering can
- [x] Doghouse — `17-environment-props/doghouse.glb` — Small wooden doghouse
- [x] Birdhouse — `17-environment-props/birdhouse.glb` — Garden birdhouse on post
- [x] Sand pile — `17-environment-props/sand-pile.glb` — Pile of building sand
- [x] Gravel pile — `17-environment-props/gravel-pile.glb` — Pile of loose gravel
- [x] Folding ladder — `17-environment-props/folding-ladder.glb` — Folded step ladder leaning for utility clutter

### Personal and misc items

- [x] Shopping cart — `17-environment-props/shopping-cart.glb` — Abandoned shopping cart
- [x] Suitcase — `17-environment-props/suitcase.glb` — Discarded travel suitcase
- [x] Backpack — `17-environment-props/backpack.glb` — Dropped field backpack
- [x] Rope coil — `17-environment-props/rope-coil.glb` — Coiled utility rope
- [x] Tarp bundle — `17-environment-props/tarp-bundle.glb` — Folded tarp bundle

## 18. WATER & COASTAL OBJECTS

### Docks and piers

- [x] Wooden dock segment — `18-water-coastal/wooden-dock-segment.glb` — Straight timber pier deck segment
- [x] Wooden dock corner — `18-water-coastal/wooden-dock-corner.glb` — Corner module for timber docks
- [x] Concrete pier segment — `18-water-coastal/concrete-pier-segment.glb` — Concrete quay deck segment
- [x] Concrete pier corner — `18-water-coastal/concrete-pier-corner.glb` — Corner module for concrete piers
- [x] Jetty segment — `18-water-coastal/jetty-segment.glb` — Narrow jetty walkway segment
- [x] Boat ramp — `18-water-coastal/boat-ramp.glb` — Sloped concrete boat launch
- [x] Wooden pontoon — `18-water-coastal/wooden-pontoon.glb` — Floating timber pontoon section
- [x] Floating platform — `18-water-coastal/floating-platform.glb` — Floating work platform with railing
- [x] Harbour crane — `18-water-coastal/harbour-crane.glb` — Dockside harbour crane for quays and ports

### Waterfront fittings

- [x] Mooring post — `18-water-coastal/mooring-post.glb` — Wooden mooring bollard post
- [x] Dockside bollard — `18-water-coastal/dockside-bollard.glb` — Heavy iron quay bollard
- [x] Mooring buoy — `18-water-coastal/mooring-buoy.glb` — Floating small mooring buoy
- [x] Navigation buoy — `18-water-coastal/navigation-buoy.glb` — Marked channel navigation buoy
- [x] Anchor — `18-water-coastal/anchor.glb` — Large discarded ship anchor
- [x] Breakwater rock — `18-water-coastal/breakwater-rock.glb` — Interlocking concrete breakwater block
- [x] Sea wall segment — `18-water-coastal/sea-wall-segment.glb` — Concrete coastal defence wall segment
- [x] Lifebuoy — `18-water-coastal/lifebuoy.glb` — Hanging rescue ring buoy
- [x] Lifebuoy stand — `18-water-coastal/lifebuoy-stand.glb` — Post-mounted rescue ring station

### Beach and fishing props

- [x] Lifeguard tower — `18-water-coastal/lifeguard-tower.glb` — Raised wooden lifeguard watchtower
- [x] Beach umbrella — `18-water-coastal/beach-umbrella.glb` — Parasol for beach clutter
- [x] Sun lounger — `18-water-coastal/sun-lounger.glb` — Reclining wooden beach lounger
- [x] Beach towel — `18-water-coastal/beach-towel.glb` — Spread beach towel
- [x] Fishing net rack — `18-water-coastal/fishing-net-rack.glb` — Drying rack with hanging fishing nets
- [x] Fish drying rack — `18-water-coastal/fish-drying-rack.glb` — Coastal fish drying frame
- [x] Crab trap — `18-water-coastal/crab-trap.glb` — Wooden or wire crab trap

## 21. MILITARY BASE & COMPOUND

### Base buildings and grounds

- [x] Base main gate — `21-military-base-compound/base-main-gate.glb` — entry gate
- [x] Base guard shack — `21-military-base-compound/base-guard-shack.glb` — gate booth
- [x] Base perimeter fence — `21-military-base-compound/base-perimeter-fence.glb` — long fence
- [x] Base perimeter tower — `21-military-base-compound/base-perimeter-tower.glb` — perimeter tower
- [x] Base flag square — `21-military-base-compound/base-flag-square.glb` — flag and plinth
- [x] Base headquarters building — `21-military-base-compound/base-headquarters-building.glb` — command HQ
- [x] Base briefing building — `21-military-base-compound/base-briefing-building.glb` — training HQ
- [x] Base barracks long — `21-military-base-compound/base-barracks-long.glb` — long dormitory
- [x] Base barracks double — `21-military-base-compound/base-barracks-double.glb` — two-storey dorm
- [x] Base mess hall — `21-military-base-compound/base-mess-hall.glb` — canteen building
- [x] Base kitchen building — `21-military-base-compound/base-kitchen-building.glb` — field kitchen
- [x] Base laundry building — `21-military-base-compound/base-laundry-building.glb` — laundry
- [x] Base showers building — `21-military-base-compound/base-showers-building.glb` — shower block
- [x] Base latrine building — `21-military-base-compound/base-latrine-building.glb` — toilet block
- [x] Base chapel — `21-military-base-compound/base-chapel.glb` — small base chapel
- [x] Base clinic — `21-military-base-compound/base-clinic.glb` — medical building
- [x] Base gym — `21-military-base-compound/base-gym.glb` — sports building
- [x] Base library — `21-military-base-compound/base-library.glb` — small library
- [x] Base PX store — `21-military-base-compound/base-px-store.glb` — base shop
- [x] Base post office — `21-military-base-compound/base-post-office.glb` — mail room
- [x] Base garage — `21-military-base-compound/base-garage.glb` — maintenance garage
- [x] Base motor pool shed — `21-military-base-compound/base-motor-pool-shed.glb` — open vehicle shed
- [x] Base fuel station — `21-military-base-compound/base-fuel-station.glb` — base pump
- [x] Base ammunition bunker — `21-military-base-compound/base-ammunition-bunker.glb` — earth-covered depot (sealed)
- [x] Base ammo storage igloo — `21-military-base-compound/base-ammo-storage-igloo.glb` — concrete igloo (sealed)
- [x] Base armory vault — `21-military-base-compound/base-armory-vault.glb` — reinforced building (no weapons)
- [x] Base water tower — `21-military-base-compound/base-water-tower.glb` — elevated tank
- [x] Base power house — `21-military-base-compound/base-power-house.glb` — generator building
- [x] Base comms centre — `21-military-base-compound/base-comms-centre.glb` — radio centre
- [x] Base operations centre — `21-military-base-compound/base-operations-centre.glb` — ops room
- [x] Base intel office — `21-military-base-compound/base-intel-office.glb` — secure office
- [x] Base training hall — `21-military-base-compound/base-training-hall.glb` — indoor hall
- [x] Base obstacle course — `21-military-base-compound/base-obstacle-course.glb` — course tile
- [x] Base firing berm — `21-military-base-compound/base-firing-berm.glb` — safety berm
- [x] Base shooting range tower — `21-military-base-compound/base-shooting-range-tower.glb` — range control tower
- [x] Base parade ground tile — `21-military-base-compound/base-parade-ground-tile.glb` — drill floor
- [x] Base helipad large — `21-military-base-compound/base-helipad-large.glb` — base helipad
- [x] Base airstrip tile — `21-military-base-compound/base-airstrip-tile.glb` — gravel runway
- [x] Base hangar small — `21-military-base-compound/base-hangar-small.glb` — single hangar
- [x] Base radar dome — `21-military-base-compound/base-radar-dome.glb` — radar sphere
- [x] Base antenna farm — `21-military-base-compound/base-antenna-farm.glb` — cluster of masts
- [x] Base missile defence launcher bay — `21-military-base-compound/base-missile-defence-launcher-bay.glb` — empty launch rail
- [x] Base anti-air emplacement base — `21-military-base-compound/base-anti-air-emplacement-base.glb` — empty sandbag ring

### Underground bunkers and tunnels

- [x] Underground command bunker shell — `21-military-base-compound/underground-command-bunker-shell.glb` — deep bunker room
- [x] Underground bunker corridor — `21-military-base-compound/underground-bunker-corridor.glb` — long bunker passage
- [x] Underground bunker junction — `21-military-base-compound/underground-bunker-junction.glb` — corridor crossing
- [x] Underground bunker stair — `21-military-base-compound/underground-bunker-stair.glb` — spiral stair
- [x] Underground bunker elevator — `21-military-base-compound/underground-bunker-elevator.glb` — freight lift
- [x] Underground bunker airlock — `21-military-base-compound/underground-bunker-airlock.glb` — sealed door chamber
- [x] Underground bunker decon shower — `21-military-base-compound/underground-bunker-decon-shower.glb` — decontamination room
- [x] Underground bunker armoury cage — `21-military-base-compound/underground-bunker-armoury-cage.glb` — empty storage cage
- [x] Underground bunker control room — `21-military-base-compound/underground-bunker-control-room.glb` — monitor wall
- [x] Underground bunker command table — `21-military-base-compound/underground-bunker-command-table.glb` — table with plan
- [x] Underground bunker mess — `21-military-base-compound/underground-bunker-mess.glb` — tables and hot plates
- [x] Underground bunker bunk room — `21-military-base-compound/underground-bunker-bunk-room.glb` — dorm
- [x] Underground bunker generator room — `21-military-base-compound/underground-bunker-generator-room.glb` — engine room
- [x] Underground bunker ventilation room — `21-military-base-compound/underground-bunker-ventilation-room.glb` — air scrubbers
- [x] Underground bunker water tank — `21-military-base-compound/underground-bunker-water-tank.glb` — bunker tank
- [x] Underground bunker storage hall — `21-military-base-compound/underground-bunker-storage-hall.glb` — pallets and crates
- [x] Underground bunker map room — `21-military-base-compound/underground-bunker-map-room.glb` — walls of maps
- [x] Underground silo shaft — `21-military-base-compound/underground-silo-shaft.glb` — vertical silo shell
- [x] Underground tunnel segment military — `21-military-base-compound/underground-tunnel-segment-military.glb` — rock tunnel

### Hardened shelters, naval facilities and training areas

- [x] Nuclear bunker door — `21-military-base-compound/nuclear-bunker-door.glb` — massive bunker hatch
- [x] Reinforced bunker entrance tower — `21-military-base-compound/reinforced-bunker-entrance-tower.glb` — ventilated entrance
- [x] Hardened aircraft shelter — `21-military-base-compound/hardened-aircraft-shelter.glb` — arched concrete shelter
- [x] Hardened aircraft shelter door — `21-military-base-compound/hardened-aircraft-shelter-door.glb` — sliding door
- [x] Naval dock gate — `21-military-base-compound/naval-dock-gate.glb` — base dock gate
- [x] Naval pier segment — `21-military-base-compound/naval-pier-segment.glb` — military pier
- [x] Naval crane — `21-military-base-compound/naval-crane.glb` — dock crane
- [x] Naval mooring bollard — `21-military-base-compound/naval-mooring-bollard.glb` — heavy bollard
- [x] Naval depot warehouse — `21-military-base-compound/naval-depot-warehouse.glb` — base storage
- [x] Naval watchtower — `21-military-base-compound/naval-watchtower.glb` — dock tower
- [x] Naval fuel pier — `21-military-base-compound/naval-fuel-pier.glb` — fuel dock
- [x] Submarine pen — `21-military-base-compound/submarine-pen.glb` — sub shelter
- [x] Training camp tent row — `21-military-base-compound/training-camp-tent-row.glb` — tents in rows
- [x] Training camp wall — `21-military-base-compound/training-camp-wall.glb` — practice wall
- [x] Training camp tower — `21-military-base-compound/training-camp-tower.glb` — training tower
- [x] Training camp rope tower — `21-military-base-compound/training-camp-rope-tower.glb` — rope frame
- [x] Training camp rifle range hut — `21-military-base-compound/training-camp-rifle-range-hut.glb` — small range hut
- [x] Quarantine tent — `21-military-base-compound/quarantine-tent.glb` — isolation tent
- [x] Disinfection arch — `21-military-base-compound/disinfection-arch.glb` — decon arch
- [x] Biohazard container — `21-military-base-compound/biohazard-container.glb` — sealed bin
- [x] Radiation warning sign — `21-military-base-compound/radiation-warning-sign.glb` — nuclear sign
- [x] Chemical shelter — `21-military-base-compound/chemical-shelter.glb` — sealed building

## 22. PHARMACEUTICAL & LABORATORY

### Pharmacy

- [x] Pharmacy building — `22-pharmaceutical-laboratory/pharmacy-building.glb` — town pharmacy
- [x] Pharmacy counter — `22-pharmaceutical-laboratory/pharmacy-counter.glb` — dispensing counter
- [x] Pharmacy shelf — `22-pharmaceutical-laboratory/pharmacy-shelf.glb` — medicine shelves
- [x] Pharmacy back storage shelf — `22-pharmaceutical-laboratory/pharmacy-back-storage-shelf.glb` — pharmacist stockroom
- [x] Pharmacy drawer unit — `22-pharmaceutical-laboratory/pharmacy-drawer-unit.glb` — pill drawer cabinet
- [x] Pharmacy fridge — `22-pharmaceutical-laboratory/pharmacy-fridge.glb` — medicine fridge
- [x] Pharmacy cash desk — `22-pharmaceutical-laboratory/pharmacy-cash-desk.glb` — tills area
- [x] Pharmacy sign green cross — `22-pharmaceutical-laboratory/pharmacy-sign-green-cross.glb` — cross light sign

### Pharmaceutical production

- [x] Pharmaceutical factory — `22-pharmaceutical-laboratory/pharmaceutical-factory.glb` — production plant
- [x] Pharma cleanroom shell — `22-pharmaceutical-laboratory/pharma-cleanroom-shell.glb` — sterile room
- [x] Pharma cleanroom airlock — `22-pharmaceutical-laboratory/pharma-cleanroom-airlock.glb` — gowning airlock
- [x] Pharma gowning bench — `22-pharmaceutical-laboratory/pharma-gowning-bench.glb` — bench and lockers
- [x] Pharma mixing tank — `22-pharmaceutical-laboratory/pharma-mixing-tank.glb` — stainless tank
- [x] Pharma reactor vessel — `22-pharmaceutical-laboratory/pharma-reactor-vessel.glb` — jacketed reactor
- [x] Pharma filling line — `22-pharmaceutical-laboratory/pharma-filling-line.glb` — bottle filling conveyor
- [x] Pharma capsule machine — `22-pharmaceutical-laboratory/pharma-capsule-machine.glb` — capsule maker
- [x] Pharma tablet press — `22-pharmaceutical-laboratory/pharma-tablet-press.glb` — tablet machine
- [x] Pharma blister packer — `22-pharmaceutical-laboratory/pharma-blister-packer.glb` — packaging machine
- [x] Pharma labeling machine — `22-pharmaceutical-laboratory/pharma-labeling-machine.glb` — labeler
- [x] Pharma carton line — `22-pharmaceutical-laboratory/pharma-carton-line.glb` — boxing machine
- [x] Pharma conveyor belt — `22-pharmaceutical-laboratory/pharma-conveyor-belt.glb` — cleanroom belt
- [x] Pharma lyophilizer — `22-pharmaceutical-laboratory/pharma-lyophilizer.glb` — freeze dryer
- [x] Pharma autoclave — `22-pharmaceutical-laboratory/pharma-autoclave.glb` — large steam sterilizer
- [x] Pharma washer — `22-pharmaceutical-laboratory/pharma-washer.glb` — glassware washer
- [x] Pharma fume hood — `22-pharmaceutical-laboratory/pharma-fume-hood.glb` — ventilated cabinet
- [x] Pharma laminar flow hood — `22-pharmaceutical-laboratory/pharma-laminar-flow-hood.glb` — clean bench
- [x] Pharma stainless table — `22-pharmaceutical-laboratory/pharma-stainless-table.glb` — steel prep table
- [x] Pharma storage drum — `22-pharmaceutical-laboratory/pharma-storage-drum.glb` — labeled drum
- [x] Pharma pallet — `22-pharmaceutical-laboratory/pharma-pallet.glb` — medicine pallet
- [x] Pharma cold storage unit — `22-pharmaceutical-laboratory/pharma-cold-storage-unit.glb` — walk-in freezer
- [x] Pharma cold chain box — `22-pharmaceutical-laboratory/pharma-cold-chain-box.glb` — insulated shipping box
- [x] Pharma warehouse rack — `22-pharmaceutical-laboratory/pharma-warehouse-rack.glb` — drug warehouse
- [x] Pharma QC lab bench — `22-pharmaceutical-laboratory/pharma-qc-lab-bench.glb` — quality control bench
- [x] Pharma analysis instrument — `22-pharmaceutical-laboratory/pharma-analysis-instrument.glb` — HPLC-style machine
- [x] Pharma balance — `22-pharmaceutical-laboratory/pharma-balance.glb` — precision scale
- [x] Pharma centrifuge — `22-pharmaceutical-laboratory/pharma-centrifuge.glb` — lab centrifuge
- [x] Pharma incubator — `22-pharmaceutical-laboratory/pharma-incubator.glb` — culture oven
- [x] Pharma microscope — `22-pharmaceutical-laboratory/pharma-microscope.glb` — lab microscope
- [x] Pharma pipette stand — `22-pharmaceutical-laboratory/pharma-pipette-stand.glb` — rack of pipettes
- [x] Pharma test tube rack — `22-pharmaceutical-laboratory/pharma-test-tube-rack.glb` — tube rack
- [x] Pharma flask set — `22-pharmaceutical-laboratory/pharma-flask-set.glb` — glassware group
- [x] Pharma beaker set — `22-pharmaceutical-laboratory/pharma-beaker-set.glb` — glassware group
- [x] Pharma glovebox — `22-pharmaceutical-laboratory/pharma-glovebox.glb` — sealed isolator
- [x] Pharma biosafety cabinet — `22-pharmaceutical-laboratory/pharma-biosafety-cabinet.glb` — class II cabinet
- [x] Pharma chemical fridge — `22-pharmaceutical-laboratory/pharma-chemical-fridge.glb` — lab fridge
- [x] Pharma gas bottle rack — `22-pharmaceutical-laboratory/pharma-gas-bottle-rack.glb` — lab cylinders
- [x] Pharma waste bin biohazard — `22-pharmaceutical-laboratory/pharma-waste-bin-biohazard.glb` — red waste bin
- [x] Pharma sharps container — `22-pharmaceutical-laboratory/pharma-sharps-container.glb` — needle bin
- [x] Pharma eye wash station — `22-pharmaceutical-laboratory/pharma-eye-wash-station.glb` — emergency eye wash
- [x] Pharma safety shower — `22-pharmaceutical-laboratory/pharma-safety-shower.glb` — emergency shower
- [x] Pharma lab coat hook — `22-pharmaceutical-laboratory/pharma-lab-coat-hook.glb` — coat rack
- [x] Pharma lab sink — `22-pharmaceutical-laboratory/pharma-lab-sink.glb` — deep sink with gooseneck
- [x] Pharma lab stool — `22-pharmaceutical-laboratory/pharma-lab-stool.glb` — height stool
- [x] Pharma lab shell — `22-pharmaceutical-laboratory/pharma-lab-shell.glb` — laboratory room
- [x] Pharma research office — `22-pharmaceutical-laboratory/pharma-research-office.glb` — lab-adjacent office
- [x] Pharma animal lab cage rack — `22-pharmaceutical-laboratory/pharma-animal-lab-cage-rack.glb` — cage rack (no animals)
- [x] Pharma sterile packaging station — `22-pharmaceutical-laboratory/pharma-sterile-packaging-station.glb` — pack bench
- [x] Pharma delivery dock — `22-pharmaceutical-laboratory/pharma-delivery-dock.glb` — drug loading dock

### Hospital pharmacy and dispensing

- [x] Hospital pharmacy room — `22-pharmaceutical-laboratory/hospital-pharmacy-room.glb` — dispensing room
- [x] Compounding station — `22-pharmaceutical-laboratory/compounding-station.glb` — pharmacy mixing bench
- [x] Pill sorting machine — `22-pharmaceutical-laboratory/pill-sorting-machine.glb` — blister dispenser
- [x] Prescription window — `22-pharmaceutical-laboratory/prescription-window.glb` — hatch window
- [x] Drug vending kiosk — `22-pharmaceutical-laboratory/drug-vending-kiosk.glb` — automatic dispenser

### Biosafety, quarantine and hazmat

- [x] Biosafety lab shell — `22-pharmaceutical-laboratory/biosafety-lab-shell.glb` — BSL room
- [x] Quarantine airlock — `22-pharmaceutical-laboratory/quarantine-airlock.glb` — sealed entry
- [x] Quarantine corridor — `22-pharmaceutical-laboratory/quarantine-corridor.glb` — decontamination hall
- [x] Hazmat suit rack — `22-pharmaceutical-laboratory/hazmat-suit-rack.glb` — rack of suits
- [x] Hazmat shower — `22-pharmaceutical-laboratory/hazmat-shower.glb` — decon shower
- [x] Hazmat tent — `22-pharmaceutical-laboratory/hazmat-tent.glb` — temporary lab

### Research and laboratories

- [x] Research lab building — `22-pharmaceutical-laboratory/research-lab-building.glb` — biology lab building
- [x] Chemical lab shell — `22-pharmaceutical-laboratory/chemical-lab-shell.glb` — wet lab
- [x] Physics lab shell — `22-pharmaceutical-laboratory/physics-lab-shell.glb` — workshop lab
- [x] Particle accelerator ring segment — `22-pharmaceutical-laboratory/particle-accelerator-ring-segment.glb` — large ring
- [x] Electron microscope — `22-pharmaceutical-laboratory/electron-microscope.glb` — tall instrument
- [x] Telescope observatory dome — `22-pharmaceutical-laboratory/telescope-observatory-dome.glb` — observatory
- [x] Observatory telescope — `22-pharmaceutical-laboratory/observatory-telescope.glb` — large telescope
- [x] Weather station — `22-pharmaceutical-laboratory/weather-station.glb` — small meteorological station
- [x] Weather balloon launcher — `22-pharmaceutical-laboratory/weather-balloon-launcher.glb` — launch pad
- [x] Seed vault entrance — `22-pharmaceutical-laboratory/seed-vault-entrance.glb` — concrete portal
- [x] Research greenhouse — `22-pharmaceutical-laboratory/research-greenhouse.glb` — research glasshouse
- [x] Hydroponic rack — `22-pharmaceutical-laboratory/hydroponic-rack.glb` — indoor farming rack
- [x] Grow lamp — `22-pharmaceutical-laboratory/grow-lamp.glb` — plant light

## 23. HOSPITAL & MEDICAL

### Hospital entrance and admission

- [x] Hospital main entrance — `23-hospital-medical/hospital-main-entrance.glb` — emergency and main doors
- [x] Hospital reception desk — `23-hospital-medical/hospital-reception-desk.glb` — admissions
- [x] Hospital waiting chair row — `23-hospital-medical/hospital-waiting-chair-row.glb` — fixed chairs
- [x] Hospital triage room shell — `23-hospital-medical/hospital-triage-room-shell.glb` — triage area
- [x] Clinic reception desk — `23-hospital-medical/clinic-reception-desk.glb` — small desk of a clinic waiting room

### Wards and patient rooms

- [x] Hospital ward shell — `23-hospital-medical/hospital-ward-shell.glb` — multi-bed ward
- [x] Hospital private room shell — `23-hospital-medical/hospital-private-room-shell.glb` — single room
- [x] Hospital ICU room shell — `23-hospital-medical/hospital-icu-room-shell.glb` — intensive care
- [x] Hospital ICU bed — `23-hospital-medical/hospital-icu-bed.glb` — intensive care bed
- [x] Hospital IV pole — `23-hospital-medical/hospital-iv-pole.glb` — drip stand
- [x] Hospital vital monitor — `23-hospital-medical/hospital-vital-monitor.glb` — bedside monitor
- [x] Hospital ventilator — `23-hospital-medical/hospital-ventilator.glb` — breathing machine

### Emergency and patient support

- [x] Hospital crash cart — `23-hospital-medical/hospital-crash-cart.glb` — resuscitation cart
- [x] Hospital defibrillator wall — `23-hospital-medical/hospital-defibrillator-wall.glb` — AED cabinet
- [x] Hospital wheelchair — `23-hospital-medical/hospital-wheelchair.glb` — folding chair
- [x] Hospital gurney — `23-hospital-medical/hospital-gurney.glb` — transport trolley
- [x] Hospital stretcher — `23-hospital-medical/hospital-stretcher.glb` — plain stretcher
- [x] Hospital bedside table — `23-hospital-medical/hospital-bedside-table.glb` — tray table
- [x] Hospital privacy curtain — `23-hospital-medical/hospital-privacy-curtain.glb` — rail curtain

### Nurse station and supplies

- [x] Hospital nurse station — `23-hospital-medical/hospital-nurse-station.glb` — ward desk
- [x] Hospital medication cart — `23-hospital-medical/hospital-medication-cart.glb` — medicine trolley
- [x] Hospital supply cart — `23-hospital-medical/hospital-supply-cart.glb` — linen trolley
- [x] Hospital linen shelf — `23-hospital-medical/hospital-linen-shelf.glb` — stacked linen
- [x] Hospital waste cart — `23-hospital-medical/hospital-waste-cart.glb` — bin cart

### Operating theatre

- [x] Hospital operating table — `23-hospital-medical/hospital-operating-table.glb` — surgery table
- [x] Hospital surgical lamp — `23-hospital-medical/hospital-surgical-lamp.glb` — ceiling lamp
- [x] Hospital anesthesia machine — `23-hospital-medical/hospital-anesthesia-machine.glb` — gas machine
- [x] Hospital instrument tray — `23-hospital-medical/hospital-instrument-tray.glb` — sealed tray
- [x] Hospital scrub sink — `23-hospital-medical/hospital-scrub-sink.glb` — surgical wash
- [x] Hospital sterilizer — `23-hospital-medical/hospital-sterilizer.glb` — autoclave

### Diagnostic imaging

- [x] Hospital X-ray room shell — `23-hospital-medical/hospital-x-ray-room-shell.glb` — radiography
- [x] Hospital X-ray machine — `23-hospital-medical/hospital-x-ray-machine.glb` — overhead X-ray
- [x] Hospital MRI scanner — `23-hospital-medical/hospital-mri-scanner.glb` — tunnel scanner
- [x] Hospital CT scanner — `23-hospital-medical/hospital-ct-scanner.glb` — ring scanner
- [x] Hospital ultrasound cart — `23-hospital-medical/hospital-ultrasound-cart.glb` — sonography

### Dental and examination rooms

- [x] Hospital dental chair — `23-hospital-medical/hospital-dental-chair.glb` — dentist chair
- [x] Hospital dental cabinet — `23-hospital-medical/hospital-dental-cabinet.glb` — treatment cabinet
- [x] Hospital exam table — `23-hospital-medical/hospital-exam-table.glb` — check-up couch
- [x] Hospital exam light — `23-hospital-medical/hospital-exam-light.glb` — examination light
- [x] Hospital stool — `23-hospital-medical/hospital-stool.glb` — doctor stool
- [x] Hospital eye chart — `23-hospital-medical/hospital-eye-chart.glb` — wall chart
- [x] Hospital weight scale — `23-hospital-medical/hospital-weight-scale.glb` — clinic scale

### Maternity and nursery

- [x] Hospital incubator — `23-hospital-medical/hospital-incubator.glb` — neonatal incubator
- [x] Hospital baby cot — `23-hospital-medical/hospital-baby-cot.glb` — nursery crib
- [x] Hospital delivery room shell — `23-hospital-medical/hospital-delivery-room-shell.glb` — maternity

### Morgue

- [x] Hospital morgue shell — `23-hospital-medical/hospital-morgue-shell.glb` — cold room
- [x] Hospital morgue drawer wall — `23-hospital-medical/hospital-morgue-drawer-wall.glb` — cold drawers
- [x] Hospital morgue table — `23-hospital-medical/hospital-morgue-table.glb` — steel table
- [x] Hospital autopsy table — `23-hospital-medical/hospital-autopsy-table.glb` — drained table

### Hospital grounds and support areas

- [x] Hospital helipad — `23-hospital-medical/hospital-helipad.glb` — roof pad
- [x] Hospital ambulance bay — `23-hospital-medical/hospital-ambulance-bay.glb` — covered bay
- [x] Hospital oxygen tank rack — `23-hospital-medical/hospital-oxygen-tank-rack.glb` — gas cylinder rack
- [x] Hospital isolation tent — `23-hospital-medical/hospital-isolation-tent.glb` — isolation ward
- [x] Hospital disinfection station — `23-hospital-medical/hospital-disinfection-station.glb` — wall gel station
- [x] Hospital elevator large — `23-hospital-medical/hospital-elevator-large.glb` — bed lift
- [x] Hospital corridor handrail — `23-hospital-medical/hospital-corridor-handrail.glb` — wall rail
- [x] Hospital signboard — `23-hospital-medical/hospital-signboard.glb` — wayfinding sign
- [x] Hospital waiting room shell — `23-hospital-medical/hospital-waiting-room-shell.glb` — patient lounge
- [x] Hospital cafeteria shell — `23-hospital-medical/hospital-cafeteria-shell.glb` — canteen
- [x] Hospital chapel shell — `23-hospital-medical/hospital-chapel-shell.glb` — small chapel

### Pharmacy and laboratory

- [x] Hospital pharmacy window — `23-hospital-medical/hospital-pharmacy-window.glb` — hatch
- [x] Hospital lab shell — `23-hospital-medical/hospital-lab-shell.glb` — blood lab

### Blood bank

- [x] Blood bank fridge — `23-hospital-medical/blood-bank-fridge.glb` — blood storage
- [x] Blood donation chair — `23-hospital-medical/blood-donation-chair.glb` — donor chair
- [x] Blood donation bed — `23-hospital-medical/blood-donation-bed.glb` — donation bed

### Specialist clinics and therapy

- [x] Dentist office shell — `23-hospital-medical/dentist-office-shell.glb` — dental clinic room
- [x] Veterinary clinic shell — `23-hospital-medical/veterinary-clinic-shell.glb` — animal clinic
- [x] Veterinary exam table — `23-hospital-medical/veterinary-exam-table.glb` — steel animal table
- [x] Veterinary cage rack — `23-hospital-medical/veterinary-cage-rack.glb` — pet cages (empty)
- [x] Optician shop shell — `23-hospital-medical/optician-shop-shell.glb` — eyewear shop
- [x] Physio gym equipment set — `23-hospital-medical/physio-gym-equipment-set.glb` — rehab bars
- [x] Parallel bars — `23-hospital-medical/parallel-bars.glb` — walking rehab
- [x] Treadmill clinic — `23-hospital-medical/treadmill-clinic.glb` — rehab treadmill

### Long-term care and accessibility

- [x] Nursing home room shell — `23-hospital-medical/nursing-home-room-shell.glb` — care room
- [x] Nursing home lounge shell — `23-hospital-medical/nursing-home-lounge-shell.glb` — common room
- [x] Wheelchair ramp indoor — `23-hospital-medical/wheelchair-ramp-indoor.glb` — accessibility ramp

### Funeral services

- [x] Funeral home building — `23-hospital-medical/funeral-home-building.glb` — funeral home
- [x] Funeral chapel shell — `23-hospital-medical/funeral-chapel-shell.glb` — ceremony room
- [x] Casket — `23-hospital-medical/casket.glb` — coffin on stand
- [x] Urn display — `23-hospital-medical/urn-display.glb` — ash urn shelf
- [x] Crematorium building — `23-hospital-medical/crematorium-building.glb` — crematorium

## 24. AUTOMOTIVE GARAGE & SERVICE

### Garage bays and lifts

- [x] Garage bay shell — `24-automotive-garage-service/garage-bay-shell.glb` — repair bay
- [x] Garage two-post lift — `24-automotive-garage-service/garage-two-post-lift.glb` — vehicle lift
- [x] Garage four-post lift — `24-automotive-garage-service/garage-four-post-lift.glb` — drive-on lift
- [x] Garage scissor lift — `24-automotive-garage-service/garage-scissor-lift.glb` — low-profile lift
- [x] Garage pit — `24-automotive-garage-service/garage-pit.glb` — inspection pit

### Engine and drivetrain

- [x] Garage engine stand — `24-automotive-garage-service/garage-engine-stand.glb` — engine bracket
- [x] Garage engine block — `24-automotive-garage-service/garage-engine-block.glb` — dismantled engine
- [x] Garage transmission jack — `24-automotive-garage-service/garage-transmission-jack.glb` — low jack
- [x] Garage floor jack — `24-automotive-garage-service/garage-floor-jack.glb` — trolley jack

### Workshop tools

- [x] Garage tool cart — `24-automotive-garage-service/garage-tool-cart.glb` — mechanic cart
- [x] Garage tool chest large — `24-automotive-garage-service/garage-tool-chest-large.glb` — steel chest
- [x] Garage workbench — `24-automotive-garage-service/garage-workbench.glb` — heavy bench
- [x] Garage vise — `24-automotive-garage-service/garage-vise.glb` — bench vise
- [x] Garage air compressor — `24-automotive-garage-service/garage-air-compressor.glb` — tank compressor

### Parts and wheel service

- [x] Garage parts shelf — `24-automotive-garage-service/garage-parts-shelf.glb` — spare parts rack
- [x] Garage tire rack — `24-automotive-garage-service/garage-tire-rack.glb` — stacked tires on rack
- [x] Garage tire changer — `24-automotive-garage-service/garage-tire-changer.glb` — tyre machine
- [x] Garage wheel balancer — `24-automotive-garage-service/garage-wheel-balancer.glb` — balancing machine
- [x] Garage alignment rack — `24-automotive-garage-service/garage-alignment-rack.glb` — four-wheel alignment

### Workshop equipment and body shop

- [x] Garage oil drain pan — `24-automotive-garage-service/garage-oil-drain-pan.glb` — oil pan
- [x] Garage oil drum rack — `24-automotive-garage-service/garage-oil-drum-rack.glb` — bulk oil
- [x] Garage battery charger — `24-automotive-garage-service/garage-battery-charger.glb` — cart charger
- [x] Garage diagnostic stand — `24-automotive-garage-service/garage-diagnostic-stand.glb` — computer stand
- [x] Garage paint booth — `24-automotive-garage-service/garage-paint-booth.glb` — body shop booth
- [x] Garage frame puller — `24-automotive-garage-service/garage-frame-puller.glb` — collision frame machine
- [x] Garage spray gun rack — `24-automotive-garage-service/garage-spray-gun-rack.glb` — wall rack
- [x] Garage creeper — `24-automotive-garage-service/garage-creeper.glb` — mechanic's creeper
- [x] Garage wall clock sign — `24-automotive-garage-service/garage-wall-clock-sign.glb` — garage sign

### Customer reception

- [x] Garage waiting room shell — `24-automotive-garage-service/garage-waiting-room-shell.glb` — customer lounge
- [x] Garage reception desk — `24-automotive-garage-service/garage-reception-desk.glb` — service desk

### Car wash

- [x] Car wash tunnel — `24-automotive-garage-service/car-wash-tunnel.glb` — automated wash
- [x] Car wash brush — `24-automotive-garage-service/car-wash-brush.glb` — rotating brush
- [x] Car wash bay — `24-automotive-garage-service/car-wash-bay.glb` — self-service bay
- [x] Car wash dryer — `24-automotive-garage-service/car-wash-dryer.glb` — blower
- [x] Car vacuum station — `24-automotive-garage-service/car-vacuum-station.glb` — vacuum pole

### Fuel station

- [x] Fuel station building — `24-automotive-garage-service/fuel-station-building.glb` — petrol station shop
- [x] Fuel station canopy — `24-automotive-garage-service/fuel-station-canopy.glb` — pump canopy
- [x] Fuel pump — `24-automotive-garage-service/fuel-pump.glb` — single pump
- [x] Fuel pump double — `24-automotive-garage-service/fuel-pump-double.glb` — double-sided pump
- [x] Diesel pump large — `24-automotive-garage-service/diesel-pump-large.glb` — truck diesel pump
- [x] Fuel station shop shelf — `24-automotive-garage-service/fuel-station-shop-shelf.glb` — store shelf
- [x] Fuel station coffee machine — `24-automotive-garage-service/fuel-station-coffee-machine.glb` — self-serve
- [x] Fuel station air pump — `24-automotive-garage-service/fuel-station-air-pump.glb` — tyre air station
- [x] Fuel station car wash — `24-automotive-garage-service/fuel-station-car-wash.glb` — automatic wash
- [x] Underground fuel tank cap — `24-automotive-garage-service/underground-fuel-tank-cap.glb` — fill point

### Truck stop

- [x] Truck stop building — `24-automotive-garage-service/truck-stop-building.glb` — roadside diner
- [x] Truck stop shower — `24-automotive-garage-service/truck-stop-shower.glb` — trucker facilities
- [x] Truck weigh station — `24-automotive-garage-service/truck-weigh-station.glb` — road scale

### Car sales and showroom

- [x] Used car lot flags — `24-automotive-garage-service/used-car-lot-flags.glb` — bunting string
- [x] Used car lot office — `24-automotive-garage-service/used-car-lot-office.glb` — sales cabin
- [x] Used car lot sign — `24-automotive-garage-service/used-car-lot-sign.glb` — sale signboard
- [x] Car dealership showroom — `24-automotive-garage-service/car-dealership-showroom.glb` — glass showroom
- [x] Showroom turntable — `24-automotive-garage-service/showroom-turntable.glb` — rotating display
- [x] Showroom car stand — `24-automotive-garage-service/showroom-car-stand.glb` — display plinth

### Two-wheelers and tires

- [x] Motorcycle shop — `24-automotive-garage-service/motorcycle-shop.glb` — bike dealership
- [x] Bicycle shop — `24-automotive-garage-service/bicycle-shop.glb` — bike store
- [x] Bicycle repair stand — `24-automotive-garage-service/bicycle-repair-stand.glb` — workshop stand
- [x] Tire shop — `24-automotive-garage-service/tire-shop.glb` — tyre dealership

### Scrapyard

- [x] Scrapyard gate — `24-automotive-garage-service/scrapyard-gate.glb` — scrapyard entrance
- [x] Scrapyard crane — `24-automotive-garage-service/scrapyard-crane.glb` — magnet crane
- [x] Scrapyard car crusher — `24-automotive-garage-service/scrapyard-car-crusher.glb` — crushing machine
- [x] Scrapyard car stack — `24-automotive-garage-service/scrapyard-car-stack.glb` — stacked wrecks
- [x] Scrapyard fence — `24-automotive-garage-service/scrapyard-fence.glb` — corrugated fence
- [x] Scrapyard shack — `24-automotive-garage-service/scrapyard-shack.glb` — office shed
- [x] Scrapyard scale — `24-automotive-garage-service/scrapyard-scale.glb` — weigh station
- [x] Junk pile — `24-automotive-garage-service/junk-pile.glb` — mixed scrap pile
- [x] Rusty engine — `24-automotive-garage-service/rusty-engine.glb` — discarded engine
- [x] Rusty bicycle — `24-automotive-garage-service/rusty-bicycle.glb` — abandoned bike
- [x] Abandoned tire pile — `24-automotive-garage-service/abandoned-tire-pile.glb` — tyre heap

### Motorsport and leisure

- [x] Drive-in cinema screen — `24-automotive-garage-service/drive-in-cinema-screen.glb` — drive-in screen
- [x] Drive-in cinema booth — `24-automotive-garage-service/drive-in-cinema-booth.glb` — ticket booth
- [x] Drive-in speaker post — `24-automotive-garage-service/drive-in-speaker-post.glb` — car speaker
- [x] Racing track curb — `24-automotive-garage-service/racing-track-curb.glb` — circuit kerb
- [x] Racing starting grid — `24-automotive-garage-service/racing-starting-grid.glb` — painted grid
- [x] Racing pit lane — `24-automotive-garage-service/racing-pit-lane.glb` — pit row
- [x] Racing pit garage — `24-automotive-garage-service/racing-pit-garage.glb` — pit bay
- [x] Race tyre wall — `24-automotive-garage-service/race-tyre-wall.glb` — safety tyres
- [x] Race grandstand — `24-automotive-garage-service/race-grandstand.glb` — stadium seating
- [x] Race flag marshals post — `24-automotive-garage-service/race-flag-marshals-post.glb` — marshal tower
- [x] Race tower — `24-automotive-garage-service/race-tower.glb` — timing tower
- [x] Drag strip lights — `24-automotive-garage-service/drag-strip-lights.glb` — Christmas tree lights
- [x] Karting track tile — `24-automotive-garage-service/karting-track-tile.glb` — kart track
- [x] Go-kart — `24-automotive-garage-service/go-kart.glb` — small kart
- [x] Bumper car — `24-automotive-garage-service/bumper-car.glb` — fairground car

## 25. RETAIL & COMMERCIAL

### Supermarket

- [x] Supermarket shelf aisle — `25-retail-commercial/supermarket-shelf-aisle.glb` — grocery shelf
- [x] Supermarket end cap — `25-retail-commercial/supermarket-end-cap.glb` — end display
- [x] Supermarket checkout counter — `25-retail-commercial/supermarket-checkout-counter.glb` — till lane
- [x] Supermarket self checkout — `25-retail-commercial/supermarket-self-checkout.glb` — kiosk
- [x] Supermarket shopping basket — `25-retail-commercial/supermarket-shopping-basket.glb` — hand basket
- [x] Supermarket cart return — `25-retail-commercial/supermarket-cart-return.glb` — cart bay
- [x] Supermarket fridge wall — `25-retail-commercial/supermarket-fridge-wall.glb` — dairy wall
- [x] Supermarket freezer chest — `25-retail-commercial/supermarket-freezer-chest.glb` — open freezer
- [x] Supermarket produce stand — `25-retail-commercial/supermarket-produce-stand.glb` — fruit display
- [x] Supermarket bakery counter — `25-retail-commercial/supermarket-bakery-counter.glb` — bread display
- [x] Supermarket deli counter — `25-retail-commercial/supermarket-deli-counter.glb` — cold meat counter
- [x] Supermarket butcher counter — `25-retail-commercial/supermarket-butcher-counter.glb` — meat counter
- [x] Supermarket fish counter — `25-retail-commercial/supermarket-fish-counter.glb` — fish counter
- [x] Supermarket promo stand — `25-retail-commercial/supermarket-promo-stand.glb` — cardboard display
- [x] Supermarket sign hanging — `25-retail-commercial/supermarket-sign-hanging.glb` — aisle sign
- [x] Supermarket entrance doors — `25-retail-commercial/supermarket-entrance-doors.glb` — automatic doors
- [x] Supermarket delivery dock — `25-retail-commercial/supermarket-delivery-dock.glb` — rear dock

### Shopping mall

- [x] Mall entrance atrium — `25-retail-commercial/mall-entrance-atrium.glb` — indoor mall hall
- [x] Mall escalator pair — `25-retail-commercial/mall-escalator-pair.glb` — up and down
- [x] Mall directory — `25-retail-commercial/mall-directory.glb` — mall map
- [x] Mall kiosk — `25-retail-commercial/mall-kiosk.glb` — small booth
- [x] Mall fountain — `25-retail-commercial/mall-fountain.glb` — indoor fountain
- [x] Mall bench — `25-retail-commercial/mall-bench.glb` — seating
- [x] Mall food court table — `25-retail-commercial/mall-food-court-table.glb` — table set
- [x] Mall store front — `25-retail-commercial/mall-store-front.glb` — shop front

### Clothing and footwear

- [x] Clothing store rack — `25-retail-commercial/clothing-store-rack.glb` — hanging rack
- [x] Clothing store table — `25-retail-commercial/clothing-store-table.glb` — folded display
- [x] Mannequin — `25-retail-commercial/mannequin.glb` — shop mannequin (non-character display)
- [x] Fitting room — `25-retail-commercial/fitting-room.glb` — changing booth
- [x] Shoe store shelf — `25-retail-commercial/shoe-store-shelf.glb` — wall shelf
- [x] Shoe store bench — `25-retail-commercial/shoe-store-bench.glb` — fitting bench

### Electronics, books and toys

- [x] Electronics store wall — `25-retail-commercial/electronics-store-wall.glb` — TV wall
- [x] Electronics store counter — `25-retail-commercial/electronics-store-counter.glb` — service counter
- [x] Bookstore shelf — `25-retail-commercial/bookstore-shelf.glb` — book display
- [x] Bookstore reading corner — `25-retail-commercial/bookstore-reading-corner.glb` — sofa and table
- [x] Toy store shelf — `25-retail-commercial/toy-store-shelf.glb` — toy display

### Market and fresh produce

- [x] Grocery crate stack — `25-retail-commercial/grocery-crate-stack.glb` — fruit crates
- [x] Market stall canvas — `25-retail-commercial/market-stall-canvas.glb` — open stall
- [x] Market stall wooden — `25-retail-commercial/market-stall-wooden.glb` — wooden stand
- [x] Market scale — `25-retail-commercial/market-scale.glb` — hanging scale
- [x] Fruit crate — `25-retail-commercial/fruit-crate.glb` — fruit box
- [x] Vegetable crate — `25-retail-commercial/vegetable-crate.glb` — vegetable box
- [x] Fish crate — `25-retail-commercial/fish-crate.glb` — ice box

### Flower shop

- [x] Flower shop buckets — `25-retail-commercial/flower-shop-buckets.glb` — flower display
- [x] Flower shop counter — `25-retail-commercial/flower-shop-counter.glb` — florist table

### Butcher and bakery

- [x] Butcher shop hanging rail — `25-retail-commercial/butcher-shop-hanging-rail.glb` — rail with hooks
- [x] Butcher block — `25-retail-commercial/butcher-block.glb` — chopping block
- [x] Bakery oven — `25-retail-commercial/bakery-oven.glb` — baker's oven
- [x] Bakery display case — `25-retail-commercial/bakery-display-case.glb` — glass cabinet
- [x] Bakery rack — `25-retail-commercial/bakery-rack.glb` — cooling rack
- [x] Bakery proofing cabinet — `25-retail-commercial/bakery-proofing-cabinet.glb` — tall cabinet
- [x] Bakery bread shelf — `25-retail-commercial/bakery-bread-shelf.glb` — loaves and baguettes behind the bakery counter

### Cafe

- [x] Cafe counter — `25-retail-commercial/cafe-counter.glb` — coffee bar
- [x] Cafe table round — `25-retail-commercial/cafe-table-round.glb` — small round table
- [x] Cafe chair bistro — `25-retail-commercial/cafe-chair-bistro.glb` — wicker chair
- [x] Cafe umbrella — `25-retail-commercial/cafe-umbrella.glb` — sidewalk umbrella
- [x] Cafe menu board — `25-retail-commercial/cafe-menu-board.glb` — chalkboard
- [x] Cafe display fridge — `25-retail-commercial/cafe-display-fridge.glb` — cake case

### Hardware, garden and pets

- [x] Hardware store shelf — `25-retail-commercial/hardware-store-shelf.glb` — tools shelf
- [x] Hardware store paint wall — `25-retail-commercial/hardware-store-paint-wall.glb` — paint mixing station
- [x] Garden centre rack — `25-retail-commercial/garden-centre-rack.glb` — plant shelves
- [x] Garden centre trolley — `25-retail-commercial/garden-centre-trolley.glb` — plant cart
- [x] Pet store cage wall — `25-retail-commercial/pet-store-cage-wall.glb` — empty cages
- [x] Pet store aquarium — `25-retail-commercial/pet-store-aquarium.glb` — fish tank
- [x] Pet store shelf — `25-retail-commercial/pet-store-shelf.glb` — pet food rack

### Jewellery and second-hand goods

- [x] Jewellery counter — `25-retail-commercial/jewellery-counter.glb` — glass counter
- [x] Jewellery display — `25-retail-commercial/jewellery-display.glb` — display bust
- [x] Pawn shop counter — `25-retail-commercial/pawn-shop-counter.glb` — barred counter
- [x] Pawn shop shelf — `25-retail-commercial/pawn-shop-shelf.glb` — mixed goods
- [x] Antique shop shelf — `25-retail-commercial/antique-shop-shelf.glb` — old goods
- [x] Antique shop table — `25-retail-commercial/antique-shop-table.glb` — furniture display

### Thrift store

- [x] Thrift store rack — `25-retail-commercial/thrift-store-rack.glb` — clothes rack

### Convenience store and kiosks

- [x] Convenience store counter — `25-retail-commercial/convenience-store-counter.glb` — corner shop till
- [x] Convenience store fridge — `25-retail-commercial/convenience-store-fridge.glb` — drinks fridge
- [x] Convenience store rack — `25-retail-commercial/convenience-store-rack.glb` — snack rack
- [x] Convenience store hot dog roller — `25-retail-commercial/convenience-store-hot-dog-roller.glb` — heater
- [x] Convenience store magazine rack — `25-retail-commercial/convenience-store-magazine-rack.glb` — press rack
- [x] Lottery stand — `25-retail-commercial/lottery-stand.glb` — ticket kiosk
- [x] Phone store counter — `25-retail-commercial/phone-store-counter.glb` — gadget shop

### Laundry and dry cleaning

- [x] Laundromat washer row — `25-retail-commercial/laundromat-washer-row.glb` — coin machines
- [x] Laundromat dryer row — `25-retail-commercial/laundromat-dryer-row.glb` — coin dryers
- [x] Laundromat folding table — `25-retail-commercial/laundromat-folding-table.glb` — folding bench
- [x] Dry cleaner counter — `25-retail-commercial/dry-cleaner-counter.glb` — cleaner counter
- [x] Dry cleaner conveyor — `25-retail-commercial/dry-cleaner-conveyor.glb` — garment rail

### Personal care and spa

- [x] Barber chair — `25-retail-commercial/barber-chair.glb` — salon chair
- [x] Barber station — `25-retail-commercial/barber-station.glb` — mirror and shelf
- [x] Hair salon dryer — `25-retail-commercial/hair-salon-dryer.glb` — dryer hood
- [x] Hair salon wash basin — `25-retail-commercial/hair-salon-wash-basin.glb` — salon sink
- [x] Nail salon desk — `25-retail-commercial/nail-salon-desk.glb` — manicure desk
- [x] Tattoo parlour chair — `25-retail-commercial/tattoo-parlour-chair.glb` — studio chair
- [x] Tattoo parlour wall — `25-retail-commercial/tattoo-parlour-wall.glb` — flash art wall
- [x] Spa massage table — `25-retail-commercial/spa-massage-table.glb` — treatment table
- [x] Spa tub — `25-retail-commercial/spa-tub.glb` — hot tub

### Gym and fitness

- [x] Gym equipment treadmill — `25-retail-commercial/gym-equipment-treadmill.glb` — cardio machine
- [x] Gym bench press — `25-retail-commercial/gym-bench-press.glb` — weight bench
- [x] Gym squat rack — `25-retail-commercial/gym-squat-rack.glb` — power rack
- [x] Gym dumbbell rack — `25-retail-commercial/gym-dumbbell-rack.glb` — weights rack
- [x] Gym mirror wall — `25-retail-commercial/gym-mirror-wall.glb` — mirrors
- [x] Gym locker row — `25-retail-commercial/gym-locker-row.glb` — locker bank
- [x] Gym mat — `25-retail-commercial/gym-mat.glb` — floor mat
- [x] Gym exercise bike — `25-retail-commercial/gym-exercise-bike.glb` — stationary bike
- [x] Gym cable machine — `25-retail-commercial/gym-cable-machine.glb` — machine stack
- [x] Gym punching bag — `25-retail-commercial/gym-punching-bag.glb` — hanging bag
- [x] Boxing ring — `25-retail-commercial/boxing-ring.glb` — corner ring
- [x] Yoga mat — `25-retail-commercial/yoga-mat.glb` — floor mat

## 26. RESTAURANT, HOTEL & ENTERTAINMENT

### Restaurant

- [x] Restaurant booth — `26-restaurant-hotel-entertainment/restaurant-booth.glb` — corner seating
- [x] Restaurant table square — `26-restaurant-hotel-entertainment/restaurant-table-square.glb` — four-seat table
- [x] Restaurant bar counter — `26-restaurant-hotel-entertainment/restaurant-bar-counter.glb` — long bar
- [x] Restaurant kitchen island — `26-restaurant-hotel-entertainment/restaurant-kitchen-island.glb` — cook line
- [x] Restaurant stove line — `26-restaurant-hotel-entertainment/restaurant-stove-line.glb` — large range
- [x] Restaurant fryer — `26-restaurant-hotel-entertainment/restaurant-fryer.glb` — deep fat fryer
- [x] Restaurant grill — `26-restaurant-hotel-entertainment/restaurant-grill.glb` — flat top grill
- [x] Restaurant walk-in fridge — `26-restaurant-hotel-entertainment/restaurant-walk-in-fridge.glb` — cold room
- [x] Restaurant prep table — `26-restaurant-hotel-entertainment/restaurant-prep-table.glb` — steel prep table
- [x] Restaurant dish station — `26-restaurant-hotel-entertainment/restaurant-dish-station.glb` — dishwash area
- [x] Restaurant dish washer — `26-restaurant-hotel-entertainment/restaurant-dish-washer.glb` — commercial washer
- [x] Restaurant hanging pots — `26-restaurant-hotel-entertainment/restaurant-hanging-pots.glb` — pot rack
- [x] Restaurant extractor hood large — `26-restaurant-hotel-entertainment/restaurant-extractor-hood-large.glb` — long hood
- [x] Restaurant host stand — `26-restaurant-hotel-entertainment/restaurant-host-stand.glb` — front podium
- [x] Restaurant menu stand — `26-restaurant-hotel-entertainment/restaurant-menu-stand.glb` — menu lectern
- [x] Restaurant coat check — `26-restaurant-hotel-entertainment/restaurant-coat-check.glb` — cloakroom
- [x] Restaurant wine cooler — `26-restaurant-hotel-entertainment/restaurant-wine-cooler.glb` — wine fridge

### Fast food

- [x] Pizza oven — `26-restaurant-hotel-entertainment/pizza-oven.glb` — wood-fired oven
- [x] Burger counter — `26-restaurant-hotel-entertainment/burger-counter.glb` — fast food counter
- [x] Fast food menu board — `26-restaurant-hotel-entertainment/fast-food-menu-board.glb` — lit menu
- [x] Fast food drive-through window — `26-restaurant-hotel-entertainment/fast-food-drive-through-window.glb` — service window
- [x] Fast food drive-through lane tile — `26-restaurant-hotel-entertainment/fast-food-drive-through-lane-tile.glb` — lane marking
- [x] Fast food tray rack — `26-restaurant-hotel-entertainment/fast-food-tray-rack.glb` — tray stack
- [x] Fast food table fixed — `26-restaurant-hotel-entertainment/fast-food-table-fixed.glb` — bolted table
- [x] Fast food soda machine — `26-restaurant-hotel-entertainment/fast-food-soda-machine.glb` — drinks dispenser
- [x] Fast food ice machine — `26-restaurant-hotel-entertainment/fast-food-ice-machine.glb` — ice dispenser

### Street food and mobile catering

- [x] Noodle bar counter — `26-restaurant-hotel-entertainment/noodle-bar-counter.glb` — ramen counter
- [x] Sushi bar belt — `26-restaurant-hotel-entertainment/sushi-bar-belt.glb` — conveyor sushi
- [x] Food stall wok — `26-restaurant-hotel-entertainment/food-stall-wok.glb` — street wok stand
- [x] Kebab grill — `26-restaurant-hotel-entertainment/kebab-grill.glb` — spit grill
- [x] Hot dog cart — `26-restaurant-hotel-entertainment/hot-dog-cart.glb` — street cart
- [x] Pretzel stand — `26-restaurant-hotel-entertainment/pretzel-stand.glb` — street stand
- [x] Coffee cart — `26-restaurant-hotel-entertainment/coffee-cart.glb` — mobile cafe

### Pub

- [x] Pub bar counter — `26-restaurant-hotel-entertainment/pub-bar-counter.glb` — wooden bar
- [x] Pub tap rack — `26-restaurant-hotel-entertainment/pub-tap-rack.glb` — beer taps
- [x] Pub keg — `26-restaurant-hotel-entertainment/pub-keg.glb` — beer barrel
- [x] Pub dartboard — `26-restaurant-hotel-entertainment/pub-dartboard.glb` — wall dartboard
- [x] Pub pool table — `26-restaurant-hotel-entertainment/pub-pool-table.glb` — billiards table
- [x] Pub jukebox — `26-restaurant-hotel-entertainment/pub-jukebox.glb` — music box
- [x] Pub stool row — `26-restaurant-hotel-entertainment/pub-stool-row.glb` — bar stools
- [x] Pub fireplace — `26-restaurant-hotel-entertainment/pub-fireplace.glb` — hearth
- [x] Pub sign hanging — `26-restaurant-hotel-entertainment/pub-sign-hanging.glb` — pub sign

### Nightclub

- [x] Nightclub dance floor — `26-restaurant-hotel-entertainment/nightclub-dance-floor.glb` — lit floor
- [x] Nightclub DJ booth — `26-restaurant-hotel-entertainment/nightclub-dj-booth.glb` — decks and stand
- [x] Nightclub bar — `26-restaurant-hotel-entertainment/nightclub-bar.glb` — back-lit bar
- [x] Nightclub stage — `26-restaurant-hotel-entertainment/nightclub-stage.glb` — small stage
- [x] Nightclub light rig — `26-restaurant-hotel-entertainment/nightclub-light-rig.glb` — disco rig
- [x] Nightclub sofa booth — `26-restaurant-hotel-entertainment/nightclub-sofa-booth.glb` — VIP seating
- [x] Nightclub velvet rope — `26-restaurant-hotel-entertainment/nightclub-velvet-rope.glb` — queue ropes

### Karaoke

- [x] Karaoke screen — `26-restaurant-hotel-entertainment/karaoke-screen.glb` — lyrics monitor
- [x] Karaoke room shell — `26-restaurant-hotel-entertainment/karaoke-room-shell.glb` — private room

### Hotel

- [x] Hotel lobby shell — `26-restaurant-hotel-entertainment/hotel-lobby-shell.glb` — entrance hall
- [x] Hotel front desk — `26-restaurant-hotel-entertainment/hotel-front-desk.glb` — key desk
- [x] Hotel bell cart — `26-restaurant-hotel-entertainment/hotel-bell-cart.glb` — luggage cart
- [x] Hotel luggage stack — `26-restaurant-hotel-entertainment/hotel-luggage-stack.glb` — suitcase pile
- [x] Hotel room shell — `26-restaurant-hotel-entertainment/hotel-room-shell.glb` — double room
- [x] Hotel suite shell — `26-restaurant-hotel-entertainment/hotel-suite-shell.glb` — luxury suite
- [x] Hotel bed — `26-restaurant-hotel-entertainment/hotel-bed.glb` — large bed
- [x] Hotel minibar — `26-restaurant-hotel-entertainment/hotel-minibar.glb` — room fridge
- [x] Hotel safe — `26-restaurant-hotel-entertainment/hotel-safe.glb` — in-room safe
- [x] Hotel desk — `26-restaurant-hotel-entertainment/hotel-desk.glb` — writing desk
- [x] Hotel corridor segment — `26-restaurant-hotel-entertainment/hotel-corridor-segment.glb` — room corridor
- [x] Hotel door — `26-restaurant-hotel-entertainment/hotel-door.glb` — numbered door
- [x] Hotel cleaning cart — `26-restaurant-hotel-entertainment/hotel-cleaning-cart.glb` — housekeeping cart
- [x] Hotel elevator — `26-restaurant-hotel-entertainment/hotel-elevator.glb` — guest lift
- [x] Hotel pool — `26-restaurant-hotel-entertainment/hotel-pool.glb` — indoor pool
- [x] Hotel spa shell — `26-restaurant-hotel-entertainment/hotel-spa-shell.glb` — wellness area
- [x] Hotel breakfast buffet — `26-restaurant-hotel-entertainment/hotel-breakfast-buffet.glb` — self-service table
- [x] Hotel ballroom shell — `26-restaurant-hotel-entertainment/hotel-ballroom-shell.glb` — event hall
- [x] Hotel rooftop bar — `26-restaurant-hotel-entertainment/hotel-rooftop-bar.glb` — open air bar

### Motel

- [x] Motel room shell — `26-restaurant-hotel-entertainment/motel-room-shell.glb` — roadside room
- [x] Motel sign pole — `26-restaurant-hotel-entertainment/motel-sign-pole.glb` — vacancy sign
- [x] Motel door row — `26-restaurant-hotel-entertainment/motel-door-row.glb` — exterior door row
- [x] Motel ice machine — `26-restaurant-hotel-entertainment/motel-ice-machine.glb` — outdoor dispenser
- [x] Motel pool — `26-restaurant-hotel-entertainment/motel-pool.glb` — outdoor pool

### Hostel

- [x] Hostel bunk — `26-restaurant-hotel-entertainment/hostel-bunk.glb` — multi-bed dorm

### Cinema

- [x] Cinema seat row — `26-restaurant-hotel-entertainment/cinema-seat-row.glb` — theatre seating
- [x] Cinema screen — `26-restaurant-hotel-entertainment/cinema-screen.glb` — large screen
- [x] Cinema projector — `26-restaurant-hotel-entertainment/cinema-projector.glb` — booth projector
- [x] Cinema popcorn machine — `26-restaurant-hotel-entertainment/cinema-popcorn-machine.glb` — snack stand
- [x] Cinema ticket booth — `26-restaurant-hotel-entertainment/cinema-ticket-booth.glb` — kiosk
- [x] Cinema poster frame — `26-restaurant-hotel-entertainment/cinema-poster-frame.glb` — lit poster

### Theatre

- [x] Theatre stage — `26-restaurant-hotel-entertainment/theatre-stage.glb` — stage shell
- [x] Theatre curtain — `26-restaurant-hotel-entertainment/theatre-curtain.glb` — heavy stage curtain
- [x] Theatre seat row — `26-restaurant-hotel-entertainment/theatre-seat-row.glb` — stalls seating
- [x] Theatre balcony — `26-restaurant-hotel-entertainment/theatre-balcony.glb` — box seats
- [x] Theatre prop rack — `26-restaurant-hotel-entertainment/theatre-prop-rack.glb` — backstage rack
- [x] Opera house building — `26-restaurant-hotel-entertainment/opera-house-building.glb` — opera facade

### Concert venue

- [x] Concert hall shell — `26-restaurant-hotel-entertainment/concert-hall-shell.glb` — concert room
- [x] Concert stage rig — `26-restaurant-hotel-entertainment/concert-stage-rig.glb` — lighting truss
- [x] Concert speaker stack — `26-restaurant-hotel-entertainment/concert-speaker-stack.glb` — PA speaker

### Casino

- [x] Casino building — `26-restaurant-hotel-entertainment/casino-building.glb` — casino facade
- [x] Casino slot machine — `26-restaurant-hotel-entertainment/casino-slot-machine.glb` — slot unit
- [x] Casino roulette table — `26-restaurant-hotel-entertainment/casino-roulette-table.glb` — roulette
- [x] Casino poker table — `26-restaurant-hotel-entertainment/casino-poker-table.glb` — card table
- [x] Casino blackjack table — `26-restaurant-hotel-entertainment/casino-blackjack-table.glb` — card table
- [x] Casino cashier cage — `26-restaurant-hotel-entertainment/casino-cashier-cage.glb` — chip counter
- [x] Casino chandelier — `26-restaurant-hotel-entertainment/casino-chandelier.glb` — big chandelier
- [x] Casino carpet tile — `26-restaurant-hotel-entertainment/casino-carpet-tile.glb` — patterned floor

### Arcade

- [x] Arcade cabinet — `26-restaurant-hotel-entertainment/arcade-cabinet.glb` — upright arcade
- [x] Arcade claw machine — `26-restaurant-hotel-entertainment/arcade-claw-machine.glb` — prize machine
- [x] Arcade air hockey table — `26-restaurant-hotel-entertainment/arcade-air-hockey-table.glb` — table game
- [x] Arcade pinball machine — `26-restaurant-hotel-entertainment/arcade-pinball-machine.glb` — pinball
- [x] Arcade ticket redemption — `26-restaurant-hotel-entertainment/arcade-ticket-redemption.glb` — ticket counter

### Bowling

- [x] Bowling lane — `26-restaurant-hotel-entertainment/bowling-lane.glb` — single lane
- [x] Bowling pin set — `26-restaurant-hotel-entertainment/bowling-pin-set.glb` — pins
- [x] Bowling ball rack — `26-restaurant-hotel-entertainment/bowling-ball-rack.glb` — ball return
- [x] Bowling shoe shelf — `26-restaurant-hotel-entertainment/bowling-shoe-shelf.glb` — rental shelf

### Table games

- [x] Billiards table — `26-restaurant-hotel-entertainment/billiards-table.glb` — pool table
- [x] Table football — `26-restaurant-hotel-entertainment/table-football.glb` — foosball table
- [x] Table tennis table — `26-restaurant-hotel-entertainment/table-tennis-table.glb` — ping-pong table
- [x] Darts board stand — `26-restaurant-hotel-entertainment/darts-board-stand.glb` — board with stand

### Amusement park and fairground

- [x] Amusement park gate — `26-restaurant-hotel-entertainment/amusement-park-gate.glb` — entrance arch
- [x] Ferris wheel — `26-restaurant-hotel-entertainment/ferris-wheel.glb` — fairground wheel
- [x] Carousel — `26-restaurant-hotel-entertainment/carousel.glb` — merry-go-round
- [x] Roller coaster segment — `26-restaurant-hotel-entertainment/roller-coaster-segment.glb` — track piece
- [x] Roller coaster station — `26-restaurant-hotel-entertainment/roller-coaster-station.glb` — loading station
- [x] Bumper cars arena — `26-restaurant-hotel-entertainment/bumper-cars-arena.glb` — ride arena
- [x] Fairground stall — `26-restaurant-hotel-entertainment/fairground-stall.glb` — game stall
- [x] Fairground booth — `26-restaurant-hotel-entertainment/fairground-booth.glb` — striped booth
- [x] Haunted house facade — `26-restaurant-hotel-entertainment/haunted-house-facade.glb` — fair attraction

### Circus

- [x] Circus tent — `26-restaurant-hotel-entertainment/circus-tent.glb` — big top
- [x] Circus ring — `26-restaurant-hotel-entertainment/circus-ring.glb` — circus arena

## 27. EDUCATION, CIVIC & RELIGIOUS

### School

- [x] School classroom desk — `27-education-civic-religious/school-classroom-desk.glb` — single desk
- [x] School chair — `27-education-civic-religious/school-chair.glb` — student chair
- [x] School blackboard — `27-education-civic-religious/school-blackboard.glb` — chalkboard
- [x] School teacher desk — `27-education-civic-religious/school-teacher-desk.glb` — teacher table
- [x] School locker row — `27-education-civic-religious/school-locker-row.glb` — hallway lockers
- [x] School gym — `27-education-civic-religious/school-gym.glb` — sports hall
- [x] School gym basketball hoop — `27-education-civic-religious/school-gym-basketball-hoop.glb` — indoor hoop
- [x] School gym bleachers — `27-education-civic-religious/school-gym-bleachers.glb` — fold-out seats
- [x] School cafeteria table — `27-education-civic-religious/school-cafeteria-table.glb` — canteen table
- [x] School library shelf — `27-education-civic-religious/school-library-shelf.glb` — book shelf
- [x] School bus stop sign — `27-education-civic-religious/school-bus-stop-sign.glb` — school stop
- [x] School playground — `27-education-civic-religious/school-playground.glb` — yard area
- [x] School flagpole — `27-education-civic-religious/school-flagpole.glb` — yard flagpole
- [x] School bell — `27-education-civic-religious/school-bell.glb` — hand bell
- [x] School lab bench — `27-education-civic-religious/school-lab-bench.glb` — science desk
- [x] School projector cart — `27-education-civic-religious/school-projector-cart.glb` — media cart
- [x] School music room instruments — `27-education-civic-religious/school-music-room-instruments.glb` — piano and stands
- [x] School art table — `27-education-civic-religious/school-art-table.glb` — art room desk
- [x] School computer lab desk — `27-education-civic-religious/school-computer-lab-desk.glb` — computer desk row

### University

- [x] University lecture hall — `27-education-civic-religious/university-lecture-hall.glb` — tiered hall
- [x] University lecture seat — `27-education-civic-religious/university-lecture-seat.glb` — fixed seat
- [x] University podium — `27-education-civic-religious/university-podium.glb` — lectern
- [x] University quad bench — `27-education-civic-religious/university-quad-bench.glb` — campus bench
- [x] University library reading table — `27-education-civic-religious/university-library-reading-table.glb` — study table
- [x] University dorm room shell — `27-education-civic-religious/university-dorm-room-shell.glb` — student room

### Kindergarten

- [x] Kindergarten room shell — `27-education-civic-religious/kindergarten-room-shell.glb` — nursery class
- [x] Kindergarten kids table — `27-education-civic-religious/kindergarten-kids-table.glb` — small table
- [x] Kindergarten mini chair — `27-education-civic-religious/kindergarten-mini-chair.glb` — small chair
- [x] Kindergarten shelf — `27-education-civic-religious/kindergarten-shelf.glb` — low shelf

### Library

- [x] Library shelf tall — `27-education-civic-religious/library-shelf-tall.glb` — big shelf
- [x] Library card catalogue — `27-education-civic-religious/library-card-catalogue.glb` — drawer cabinet
- [x] Library desk — `27-education-civic-religious/library-desk.glb` — help desk
- [x] Library reading chair — `27-education-civic-religious/library-reading-chair.glb` — armchair
- [x] Library ladder — `27-education-civic-religious/library-ladder.glb` — rolling ladder
- [x] Library return bin — `27-education-civic-religious/library-return-bin.glb` — drop box
- [x] Library book trolley — `27-education-civic-religious/library-book-trolley.glb` — cart

### Museum

- [x] Museum glass case — `27-education-civic-religious/museum-glass-case.glb` — display case
- [x] Museum plinth — `27-education-civic-religious/museum-plinth.glb` — statue base
- [x] Museum rope barrier — `27-education-civic-religious/museum-rope-barrier.glb` — stanchion line
- [x] Museum painting frame — `27-education-civic-religious/museum-painting-frame.glb` — gallery frame
- [x] Museum dinosaur skeleton — `27-education-civic-religious/museum-dinosaur-skeleton.glb` — full skeleton
- [x] Museum ticket desk — `27-education-civic-religious/museum-ticket-desk.glb` — entrance desk
- [x] Museum info sign — `27-education-civic-religious/museum-info-sign.glb` — plaque

### Art gallery

- [x] Art gallery wall — `27-education-civic-religious/art-gallery-wall.glb` — blank panel
- [x] Art gallery bench — `27-education-civic-religious/art-gallery-bench.glb` — viewing bench

### Planetarium

- [x] Planetarium dome — `27-education-civic-religious/planetarium-dome.glb` — dome shell

### Aquarium

- [x] Aquarium tank large — `27-education-civic-religious/aquarium-tank-large.glb` — big tank
- [x] Aquarium tunnel — `27-education-civic-religious/aquarium-tunnel.glb` — glass tunnel

### Zoo

- [x] Zoo gate — `27-education-civic-religious/zoo-gate.glb` — entrance gate
- [x] Zoo enclosure fence — `27-education-civic-religious/zoo-enclosure-fence.glb` — animal fence
- [x] Zoo pond — `27-education-civic-religious/zoo-pond.glb` — enclosure pool
- [x] Zoo info sign — `27-education-civic-religious/zoo-info-sign.glb` — animal sign
- [x] Zoo food stand — `27-education-civic-religious/zoo-food-stand.glb` — kiosk
- [x] Zoo cage — `27-education-civic-religious/zoo-cage.glb` — empty cage

### Church

- [x] Church altar — `27-education-civic-religious/church-altar.glb` — main altar
- [x] Church pew — `27-education-civic-religious/church-pew.glb` — bench
- [x] Church pulpit — `27-education-civic-religious/church-pulpit.glb` — lecture stand
- [x] Church organ — `27-education-civic-religious/church-organ.glb` — pipe organ
- [x] Church bell tower — `27-education-civic-religious/church-bell-tower.glb` — tower
- [x] Church bell — `27-education-civic-religious/church-bell.glb` — large bell
- [x] Church stained window — `27-education-civic-religious/church-stained-window.glb` — coloured window
- [x] Church confessional — `27-education-civic-religious/church-confessional.glb` — booth
- [x] Church font — `27-education-civic-religious/church-font.glb` — baptismal basin
- [x] Church candle stand — `27-education-civic-religious/church-candle-stand.glb` — votive rack
- [x] Church cross — `27-education-civic-religious/church-cross.glb` — standing cross

### Mosque

- [x] Mosque dome — `27-education-civic-religious/mosque-dome.glb` — dome piece
- [x] Mosque minaret — `27-education-civic-religious/mosque-minaret.glb` — tall tower
- [x] Mosque prayer rug — `27-education-civic-religious/mosque-prayer-rug.glb` — rug

### Temple

- [x] Temple gate — `27-education-civic-religious/temple-gate.glb` — gateway
- [x] Temple lantern — `27-education-civic-religious/temple-lantern.glb` — hanging lantern
- [x] Temple statue — `27-education-civic-religious/temple-statue.glb` — big statue
- [x] Temple bell — `27-education-civic-religious/temple-bell.glb` — ceremonial bell

### Synagogue

- [x] Synagogue shell — `27-education-civic-religious/synagogue-shell.glb` — prayer hall

### Cathedral

- [x] Cathedral facade — `27-education-civic-religious/cathedral-facade.glb` — large church front

### Cemetery and memorial

- [x] Cemetery gate — `27-education-civic-religious/cemetery-gate.glb` — gate arch
- [x] Cemetery fence — `27-education-civic-religious/cemetery-fence.glb` — iron fence
- [x] Gravestone — `27-education-civic-religious/gravestone.glb` — simple stone
- [x] Cross gravestone — `27-education-civic-religious/cross-gravestone.glb` — cross marker
- [x] Angel statue grave — `27-education-civic-religious/angel-statue-grave.glb` — memorial statue
- [x] Mausoleum — `27-education-civic-religious/mausoleum.glb` — small crypt
- [x] Crypt entrance — `27-education-civic-religious/crypt-entrance.glb` — underground door
- [x] Coffin stand — `27-education-civic-religious/coffin-stand.glb` — funeral stand
- [x] Memorial wall — `27-education-civic-religious/memorial-wall.glb` — names wall
- [x] Memorial bench — `27-education-civic-religious/memorial-bench.glb` — plaque bench

### Civic

- [x] Fountain plaza — `27-education-civic-religious/fountain-plaza.glb` — square fountain
- [x] Town square statue — `27-education-civic-religious/town-square-statue.glb` — monument
- [x] Town hall clock — `27-education-civic-religious/town-hall-clock.glb` — clock tower
- [x] City council chamber shell — `27-education-civic-religious/city-council-chamber-shell.glb` — council room
- [x] Council chamber desk — `27-education-civic-religious/council-chamber-desk.glb` — semi-circle desk
- [x] Voting booth — `27-education-civic-religious/voting-booth.glb` — election booth
- [x] Ballot box — `27-education-civic-religious/ballot-box.glb` — clear box
- [x] Bank teller counter — `27-education-civic-religious/bank-teller-counter.glb` — glazed counter where the bank serves its customers
- [x] Bank safe deposit wall — `27-education-civic-religious/bank-safe-deposit-wall.glb` — wall of deposit boxes in a bank vault

### Diplomatic and border services

- [x] Embassy gate — `27-education-civic-religious/embassy-gate.glb` — diplomatic gate
- [x] Embassy building — `27-education-civic-religious/embassy-building.glb` — embassy
- [x] Consulate sign — `27-education-civic-religious/consulate-sign.glb` — brass plate
- [x] Customs desk — `27-education-civic-religious/customs-desk.glb` — border control
- [x] Passport booth — `27-education-civic-religious/passport-booth.glb` — control booth
- [x] Border barrier arm — `27-education-civic-religious/border-barrier-arm.glb` — arm gate
- [x] Border crossing canopy — `27-education-civic-religious/border-crossing-canopy.glb` — cover
- [x] Immigration queue rope — `27-education-civic-religious/immigration-queue-rope.glb` — line posts

### Public services

- [x] Lost property office — `27-education-civic-religious/lost-property-office.glb` — counter
- [x] Unemployment office — `27-education-civic-religious/unemployment-office.glb` — waiting hall
- [x] Tax office counter — `27-education-civic-religious/tax-office-counter.glb` — service counter
- [x] Post office counter — `27-education-civic-religious/post-office-counter.glb` — window
- [x] Post box — `27-education-civic-religious/post-box.glb` — red mailbox
- [x] Parcel locker wall — `27-education-civic-religious/parcel-locker-wall.glb` — automated lockers
- [x] Police front desk — `27-education-civic-religious/police-front-desk.glb` — public desk of a police station
- [x] Police cell bars wall — `27-education-civic-religious/police-cell-bars-wall.glb` — barred front of a holding cell, open in the middle

## 28. TRANSPORT HUBS (AIRPORT, PORT, RAIL, METRO)

### Airport terminal

- [x] Airport terminal building — `28-transport-hubs/airport-terminal-building.glb` — passenger terminal
- [x] Airport check-in desk — `28-transport-hubs/airport-check-in-desk.glb` — counter
- [x] Airport check-in kiosk — `28-transport-hubs/airport-check-in-kiosk.glb` — self-service
- [x] Airport baggage carousel — `28-transport-hubs/airport-baggage-carousel.glb` — belt
- [x] Airport security lane — `28-transport-hubs/airport-security-lane.glb` — x-ray lane
- [x] Airport body scanner — `28-transport-hubs/airport-body-scanner.glb` — scanner
- [x] Airport gate lounge shell — `28-transport-hubs/airport-gate-lounge-shell.glb` — waiting area
- [x] Airport gate seat row — `28-transport-hubs/airport-gate-seat-row.glb` — bench row
- [x] Airport gate desk — `28-transport-hubs/airport-gate-desk.glb` — boarding desk
- [x] Airport gate door — `28-transport-hubs/airport-gate-door.glb` — jet bridge door
- [x] Airport information board — `28-transport-hubs/airport-information-board.glb` — flight board
- [x] Airport duty free shelf — `28-transport-hubs/airport-duty-free-shelf.glb` — store shelf
- [x] Airport lounge sofa — `28-transport-hubs/airport-lounge-sofa.glb` — lounge seat
- [x] Airport restaurant shell — `28-transport-hubs/airport-restaurant-shell.glb` — terminal eatery

### Airport control and rescue

- [x] Airport control room shell — `28-transport-hubs/airport-control-room-shell.glb` — tower cab
- [x] Airport radar console — `28-transport-hubs/airport-radar-console.glb` — control desk
- [x] Airport tower glass cab — `28-transport-hubs/airport-tower-glass-cab.glb` — cab top
- [x] Airport fire station — `28-transport-hubs/airport-fire-station.glb` — crash station

### Airport aprons and hangars

- [x] Airport hangar large — `28-transport-hubs/airport-hangar-large.glb` — widebody hangar
- [x] Airport hangar door — `28-transport-hubs/airport-hangar-door.glb` — big sliding door
- [x] Airport maintenance platform — `28-transport-hubs/airport-maintenance-platform.glb` — lift stand
- [x] Airport tug — `28-transport-hubs/airport-tug.glb` — aircraft tug
- [x] Airport baggage train — `28-transport-hubs/airport-baggage-train.glb` — cart train
- [x] Airport apron light — `28-transport-hubs/airport-apron-light.glb` — mast light
- [x] Airport fuel depot — `28-transport-hubs/airport-fuel-depot.glb` — tank farm
- [x] Airport ground power unit — `28-transport-hubs/airport-ground-power-unit.glb` — mobile power
- [x] Airport de-icing truck — `28-transport-hubs/airport-de-icing-truck.glb` — spray truck
- [x] Airport windsock — `28-transport-hubs/airport-windsock.glb` — sock
- [x] Airport runway sign — `28-transport-hubs/airport-runway-sign.glb` — yellow sign
- [x] Airport approach lights — `28-transport-hubs/airport-approach-lights.glb` — lighting row

### Airport cargo

- [x] Airport cargo terminal — `28-transport-hubs/airport-cargo-terminal.glb` — freight shed
- [x] Airport cargo pallet — `28-transport-hubs/airport-cargo-pallet.glb` — ULD pallet
- [x] Airport cargo container — `28-transport-hubs/airport-cargo-container.glb` — ULD container

### Airport hotel

- [x] Airport hotel — `28-transport-hubs/airport-hotel.glb` — runway hotel

### Port container terminal

- [x] Port crane gantry — `28-transport-hubs/port-crane-gantry.glb` — container crane
- [x] Port straddle carrier — `28-transport-hubs/port-straddle-carrier.glb` — container mover
- [x] Port reach stacker — `28-transport-hubs/port-reach-stacker.glb` — container lifter
- [x] Port container yard tile — `28-transport-hubs/port-container-yard-tile.glb` — container pad
- [x] Port container stack row — `28-transport-hubs/port-container-stack-row.glb` — stacks
- [x] Port reefer container — `28-transport-hubs/port-reefer-container.glb` — cold container
- [x] Port tank container — `28-transport-hubs/port-tank-container.glb` — liquid container
- [x] Port bulk loader — `28-transport-hubs/port-bulk-loader.glb` — grain loader
- [x] Port conveyor bridge — `28-transport-hubs/port-conveyor-bridge.glb` — raised belt

### Port buildings

- [x] Port warehouse large — `28-transport-hubs/port-warehouse-large.glb` — cargo shed
- [x] Port customs office — `28-transport-hubs/port-customs-office.glb` — harbour office
- [x] Port tug berth — `28-transport-hubs/port-tug-berth.glb` — pier
- [x] Port pilot house — `28-transport-hubs/port-pilot-house.glb` — office tower

### Port berths

- [x] Port fuel bunker barge — `28-transport-hubs/port-fuel-bunker-barge.glb` — bunker barge
- [x] Port tanker berth — `28-transport-hubs/port-tanker-berth.glb` — oil jetty
- [x] Port gantry — `28-transport-hubs/port-gantry.glb` — loading gantry
- [x] Port crane base — `28-transport-hubs/port-crane-base.glb` — rail base
- [x] Port ro-ro ramp — `28-transport-hubs/port-ro-ro-ramp.glb` — car ferry ramp

### Port passenger terminal

- [x] Port passenger terminal — `28-transport-hubs/port-passenger-terminal.glb` — ferry hall
- [x] Port ticket kiosk — `28-transport-hubs/port-ticket-kiosk.glb` — ticket stand

### Port fish market

- [x] Port fish market hall — `28-transport-hubs/port-fish-market-hall.glb` — auction hall
- [x] Port ice plant — `28-transport-hubs/port-ice-plant.glb` — ice building

### Port shipyard

- [x] Port shipyard crane — `28-transport-hubs/port-shipyard-crane.glb` — dockyard crane
- [x] Port dry dock — `28-transport-hubs/port-dry-dock.glb` — dock basin
- [x] Port hull stand — `28-transport-hubs/port-hull-stand.glb` — ship cradle
- [x] Port shipyard slipway — `28-transport-hubs/port-shipyard-slipway.glb` — launching ramp

### Port harbour

- [x] Port lighthouse small — `28-transport-hubs/port-lighthouse-small.glb` — harbour light
- [x] Port signal mast — `28-transport-hubs/port-signal-mast.glb` — ship signal
- [x] Port bollard row — `28-transport-hubs/port-bollard-row.glb` — mooring line
- [x] Port fender tyre — `28-transport-hubs/port-fender-tyre.glb` — rubber fender
- [x] Port lifebuoy rack — `28-transport-hubs/port-lifebuoy-rack.glb` — safety rack
- [x] Port harbour office — `28-transport-hubs/port-harbour-office.glb` — small office

### Train station hall

- [x] Train station hall shell — `28-transport-hubs/train-station-hall-shell.glb` — big hall
- [x] Train station ticket desk — `28-transport-hubs/train-station-ticket-desk.glb` — counter
- [x] Train station ticket machine — `28-transport-hubs/train-station-ticket-machine.glb` — kiosk
- [x] Train station turnstile — `28-transport-hubs/train-station-turnstile.glb` — gate
- [x] Train station departure board — `28-transport-hubs/train-station-departure-board.glb` — schedule board
- [x] Train station clock — `28-transport-hubs/train-station-clock.glb` — hall clock
- [x] Train station bench — `28-transport-hubs/train-station-bench.glb` — waiting bench
- [x] Train station kiosk — `28-transport-hubs/train-station-kiosk.glb` — snack kiosk
- [x] Station departure board (wall) — `28-transport-hubs/station-departure-board-wall.glb` — wall board of a small station hall
- [x] Station hall clock (wall) — `28-transport-hubs/station-hall-clock-wall.glb` — wall clock of a small station hall

### Train station platform

- [x] Train station platform sign — `28-transport-hubs/train-station-platform-sign.glb` — platform number
- [x] Train station underpass — `28-transport-hubs/train-station-underpass.glb` — pedestrian tunnel
- [x] Train station canopy — `28-transport-hubs/train-station-canopy.glb` — roof over platform
- [x] Train station lamp — `28-transport-hubs/train-station-lamp.glb` — platform lamp
- [x] Train station luggage trolley — `28-transport-hubs/train-station-luggage-trolley.glb` — cart
- [x] Train station luggage lockers — `28-transport-hubs/train-station-luggage-lockers.glb` — locker row
- [x] Train station waiting room — `28-transport-hubs/train-station-waiting-room.glb` — hall room

### Train station historic buildings

- [x] Train station signal box — `28-transport-hubs/train-station-signal-box.glb` — control cabin
- [x] Train station water tower — `28-transport-hubs/train-station-water-tower.glb` — steam era tower
- [x] Train station coal bunker — `28-transport-hubs/train-station-coal-bunker.glb` — steam era

### Train depot

- [x] Train depot shed — `28-transport-hubs/train-depot-shed.glb` — maintenance shed
- [x] Train depot pit — `28-transport-hubs/train-depot-pit.glb` — inspection pit
- [x] Train depot crane — `28-transport-hubs/train-depot-crane.glb` — lifting crane
- [x] Train depot wash — `28-transport-hubs/train-depot-wash.glb` — wash plant
- [x] Train depot fuel point — `28-transport-hubs/train-depot-fuel-point.glb` — fuelling stand

### Metro entrance and gates

- [x] Metro entrance glass — `28-transport-hubs/metro-entrance-glass.glb` — modern entrance
- [x] Metro ticket gate — `28-transport-hubs/metro-ticket-gate.glb` — barrier row

### Metro platform

- [x] Metro platform — `28-transport-hubs/metro-platform.glb` — underground platform
- [x] Metro platform edge — `28-transport-hubs/metro-platform-edge.glb` — safety strip
- [x] Metro platform door — `28-transport-hubs/metro-platform-door.glb` — screen door
- [x] Metro platform bench — `28-transport-hubs/metro-platform-bench.glb` — station bench
- [x] Metro map board — `28-transport-hubs/metro-map-board.glb` — route map
- [x] Metro escalator — `28-transport-hubs/metro-escalator.glb` — long escalator

### Metro tunnel

- [x] Metro tunnel mouth — `28-transport-hubs/metro-tunnel-mouth.glb` — rail tunnel opening
- [x] Metro maintenance niche — `28-transport-hubs/metro-maintenance-niche.glb` — side recess
- [x] Metro emergency door — `28-transport-hubs/metro-emergency-door.glb` — side door
- [x] Metro cable tray — `28-transport-hubs/metro-cable-tray.glb` — wall tray
- [x] Metro ventilation shaft — `28-transport-hubs/metro-ventilation-shaft.glb` — air shaft
- [x] Metro train front — `28-transport-hubs/metro-train-front.glb` — cab

### Bus terminal and depot

- [x] Bus terminal shell — `28-transport-hubs/bus-terminal-shell.glb` — bus station
- [x] Bus terminal bay — `28-transport-hubs/bus-terminal-bay.glb` — boarding bay
- [x] Bus terminal sign — `28-transport-hubs/bus-terminal-sign.glb` — route sign
- [x] Bus stop shelter large — `28-transport-hubs/bus-stop-shelter-large.glb` — roof stop
- [x] Bus stop bench — `28-transport-hubs/bus-stop-bench.glb` — small seat
- [x] Bus depot garage — `28-transport-hubs/bus-depot-garage.glb` — bus shed

### Taxi rank and parking

- [x] Taxi rank sign — `28-transport-hubs/taxi-rank-sign.glb` — taxi stand
- [x] Parking lot attendant booth — `28-transport-hubs/parking-lot-attendant-booth.glb` — booth

### Cable car and funicular

- [x] Cable car station — `28-transport-hubs/cable-car-station.glb` — base station
- [x] Cable car pylon — `28-transport-hubs/cable-car-pylon.glb` — support tower
- [x] Cable car cabin small — `28-transport-hubs/cable-car-cabin-small.glb` — gondola
- [x] Funicular station — `28-transport-hubs/funicular-station.glb` — hill station

### Ski resort

- [x] Ski lift chair — `28-transport-hubs/ski-lift-chair.glb` — chairlift seat
- [x] Ski lift pylon — `28-transport-hubs/ski-lift-pylon.glb` — lift tower
- [x] Ski lift base station — `28-transport-hubs/ski-lift-base-station.glb` — loading area
- [x] Ski hut — `28-transport-hubs/ski-hut.glb` — mountain hut
- [x] Ski rental rack — `28-transport-hubs/ski-rental-rack.glb` — ski rack (no weapons)
- [x] Ski slope marker — `28-transport-hubs/ski-slope-marker.glb` — slope pole
- [x] Snow cannon — `28-transport-hubs/snow-cannon.glb` — snow machine

### Ice rink

- [x] Ice rink — `28-transport-hubs/ice-rink.glb` — ice floor
- [x] Hockey goal — `28-transport-hubs/hockey-goal.glb` — ice goal
- [x] Hockey boards — `28-transport-hubs/hockey-boards.glb` — rink wall

## 29. CONSTRUCTION SITE

### Site fencing and hoarding

- [x] Construction fence panel — `29-construction-site/construction-fence-panel.glb` — temporary fence
- [x] Construction fence gate — `29-construction-site/construction-fence-gate.glb` — site gate
- [x] Construction hoarding — `29-construction-site/construction-hoarding.glb` — plywood wall

### Site cabins and storage

- [x] Construction site office cabin — `29-construction-site/construction-site-office-cabin.glb` — site cabin
- [x] Construction site toilet cabin — `29-construction-site/construction-site-toilet-cabin.glb` — portable toilet
- [x] Construction site container — `29-construction-site/construction-site-container.glb` — storage

### Cranes and hoists

- [x] Construction crane tower base — `29-construction-site/construction-crane-tower-base.glb` — base
- [x] Construction crane counterweight — `29-construction-site/construction-crane-counterweight.glb` — ballast
- [x] Construction crane hook — `29-construction-site/construction-crane-hook.glb` — lifting hook
- [x] Construction hoist — `29-construction-site/construction-hoist.glb` — material lift

### Scaffolding

- [x] Construction scaffolding corner — `29-construction-site/construction-scaffolding-corner.glb` — scaffold corner
- [x] Construction scaffolding stair — `29-construction-site/construction-scaffolding-stair.glb` — scaffold stairs
- [x] Construction scaffolding platform — `29-construction-site/construction-scaffolding-platform.glb` — deck
- [x] Construction scaffolding net — `29-construction-site/construction-scaffolding-net.glb` — safety mesh

### Formwork and rebar

- [x] Construction formwork — `29-construction-site/construction-formwork.glb` — wall formwork
- [x] Construction rebar cage — `29-construction-site/construction-rebar-cage.glb` — reinforcement
- [x] Construction column rebar — `29-construction-site/construction-column-rebar.glb` — column cage

### Concrete work

- [x] Construction concrete pump — `29-construction-site/construction-concrete-pump.glb` — pump truck
- [x] Construction concrete mixer small — `29-construction-site/construction-concrete-mixer-small.glb` — drum mixer
- [x] Construction wheelbarrow filled — `29-construction-site/construction-wheelbarrow-filled.glb` — barrow with mix

### Materials and supplies

- [x] Construction sand heap — `29-construction-site/construction-sand-heap.glb` — sand pile
- [x] Construction brick pallet — `29-construction-site/construction-brick-pallet.glb` — stacked bricks
- [x] Construction cement bag stack — `29-construction-site/construction-cement-bag-stack.glb` — bags
- [x] Construction paint cans — `29-construction-site/construction-paint-cans.glb` — paint bucket group

### Access equipment

- [x] Construction ladder long — `29-construction-site/construction-ladder-long.glb` — extension ladder
- [x] Construction trestle — `29-construction-site/construction-trestle.glb` — sawhorse

### Material stacks

- [x] Construction plank stack — `29-construction-site/construction-plank-stack.glb` — boards
- [x] Construction pipe stack — `29-construction-site/construction-pipe-stack.glb` — pipe rack
- [x] Construction insulation roll — `29-construction-site/construction-insulation-roll.glb` — wool rolls
- [x] Construction plasterboard stack — `29-construction-site/construction-plasterboard-stack.glb` — boards
- [x] Construction window crate — `29-construction-site/construction-window-crate.glb` — glass crate
- [x] Construction door stack — `29-construction-site/construction-door-stack.glb` — doors
- [x] Construction tile box stack — `29-construction-site/construction-tile-box-stack.glb` — boxes

### Site circulation and barriers

- [x] Construction temporary stairs — `29-construction-site/construction-temporary-stairs.glb` — site stairs
- [x] Construction barrier red-white — `29-construction-site/construction-barrier-red-white.glb` — road barrier

### Trenching and excavation

- [x] Construction trench plate — `29-construction-site/construction-trench-plate.glb` — steel cover
- [x] Construction trench box — `29-construction-site/construction-trench-box.glb` — trench support
- [x] Construction pit excavation tile — `29-construction-site/construction-pit-excavation-tile.glb` — open pit

### Heavy site machinery

- [x] Construction pile driver — `29-construction-site/construction-pile-driver.glb` — rig
- [x] Construction drilling rig — `29-construction-site/construction-drilling-rig.glb` — rig
- [x] Construction compactor — `29-construction-site/construction-compactor.glb` — plate compactor

### Site tools and utilities

- [x] Construction jackhammer — `29-construction-site/construction-jackhammer.glb` — hand tool (non-weapon)
- [x] Construction light tower — `29-construction-site/construction-light-tower.glb` — mobile lights
- [x] Construction generator — `29-construction-site/construction-generator.glb` — site generator
- [x] Construction water bowser — `29-construction-site/construction-water-bowser.glb` — tank
- [x] Construction first-aid box — `29-construction-site/construction-first-aid-box.glb` — safety box
- [x] Construction hazard sign — `29-construction-site/construction-hazard-sign.glb` — warning sign
- [x] Construction cone line — `29-construction-site/construction-cone-line.glb` — cone row
- [x] Construction tarp roof — `29-construction-site/construction-tarp-roof.glb` — covering

### Unfinished structures

- [x] Construction unfinished house — `29-construction-site/construction-unfinished-house.glb` — frame only
- [x] Construction unfinished tower — `29-construction-site/construction-unfinished-tower.glb` — concrete skeleton
- [x] Construction unfinished road — `29-construction-site/construction-unfinished-road.glb` — gravel base
- [x] Construction unfinished bridge — `29-construction-site/construction-unfinished-bridge.glb` — span in progress

### Pipe laying and waste

- [x] Construction pipe laying trench — `29-construction-site/construction-pipe-laying-trench.glb` — pipe trench
- [x] Construction dumpster — `29-construction-site/construction-dumpster.glb` — waste bin

### Chimney work

- [x] Construction chimney scaffold — `29-construction-site/construction-chimney-scaffold.glb` — tower scaffolding

## 30. FARM & AGRICULTURE

### Farmhouse and barns

- [x] Farmhouse large — `30-farm-agriculture/farmhouse-large.glb` — big farm house
- [x] Farm barn red — `30-farm-agriculture/farm-barn-red.glb` — classic barn
- [x] Farm barn hayloft — `30-farm-agriculture/farm-barn-hayloft.glb` — upper level

### Livestock housing

- [x] Farm stable — `30-farm-agriculture/farm-stable.glb` — horse barn
- [x] Farm stall row — `30-farm-agriculture/farm-stall-row.glb` — animal stalls
- [x] Farm cow shed — `30-farm-agriculture/farm-cow-shed.glb` — milking barn
- [x] Farm pig pen — `30-farm-agriculture/farm-pig-pen.glb` — muddy pen
- [x] Farm sheep pen — `30-farm-agriculture/farm-sheep-pen.glb` — sheep fold
- [x] Farm chicken coop — `30-farm-agriculture/farm-chicken-coop.glb` — hen house
- [x] Farm chicken run — `30-farm-agriculture/farm-chicken-run.glb` — wire run
- [x] Farm duck pond — `30-farm-agriculture/farm-duck-pond.glb` — pond
- [x] Farm goat shed — `30-farm-agriculture/farm-goat-shed.glb` — goat shelter
- [x] Farm rabbit hutch — `30-farm-agriculture/farm-rabbit-hutch.glb` — hutch
- [x] Barn horse box — `30-farm-agriculture/barn-horse-box.glb` — single open box with straw and a trough

### Silos and feed storage

- [x] Farm silo tower — `30-farm-agriculture/farm-silo-tower.glb` — tall silo
- [x] Farm silo bag — `30-farm-agriculture/farm-silo-bag.glb` — silage bag
- [x] Farm silage pit — `30-farm-agriculture/farm-silage-pit.glb` — bunker silo
- [x] Farm hay barn — `30-farm-agriculture/farm-hay-barn.glb` — open barn

### Feeding and water supply

- [x] Farm hay rack — `30-farm-agriculture/farm-hay-rack.glb` — feed rack
- [x] Farm feeding trough — `30-farm-agriculture/farm-feeding-trough.glb` — metal trough
- [x] Farm water trough — `30-farm-agriculture/farm-water-trough.glb` — big trough
- [x] Farm water pump — `30-farm-agriculture/farm-water-pump.glb` — hand pump
- [x] Farm windpump — `30-farm-agriculture/farm-windpump.glb` — water windmill
- [x] Farm well — `30-farm-agriculture/farm-well.glb` — stone well

### Dairy

- [x] Farm milking machine — `30-farm-agriculture/farm-milking-machine.glb` — dairy unit
- [x] Farm milk tank — `30-farm-agriculture/farm-milk-tank.glb` — steel tank
- [x] Farm milk cans — `30-farm-agriculture/farm-milk-cans.glb` — cans

### Farmyard buildings

- [x] Farm tractor shed — `30-farm-agriculture/farm-tractor-shed.glb` — machinery shed
- [x] Farm workshop — `30-farm-agriculture/farm-workshop.glb` — tool barn

### Fuel and grain handling

- [x] Farm fuel tank — `30-farm-agriculture/farm-fuel-tank.glb` — diesel tank
- [x] Farm grain dryer — `30-farm-agriculture/farm-grain-dryer.glb` — drying tower
- [x] Farm grain bin — `30-farm-agriculture/farm-grain-bin.glb` — round bin
- [x] Farm grain auger — `30-farm-agriculture/farm-grain-auger.glb` — screw

### Field machinery

- [x] Farm plow — `30-farm-agriculture/farm-plow.glb` — plow implement
- [x] Farm harrow — `30-farm-agriculture/farm-harrow.glb` — harrow
- [x] Farm seeder — `30-farm-agriculture/farm-seeder.glb` — seed drill
- [x] Farm sprayer — `30-farm-agriculture/farm-sprayer.glb` — crop sprayer
- [x] Farm baler — `30-farm-agriculture/farm-baler.glb` — round baler
- [x] Farm hay trailer — `30-farm-agriculture/farm-hay-trailer.glb` — flat trailer
- [x] Farm manure spreader — `30-farm-agriculture/farm-manure-spreader.glb` — spreader

### Irrigation and field protection

- [x] Farm irrigation pivot — `30-farm-agriculture/farm-irrigation-pivot.glb` — centre pivot
- [x] Farm irrigation pipe — `30-farm-agriculture/farm-irrigation-pipe.glb` — roll pipe
- [x] Farm sprinkler — `30-farm-agriculture/farm-sprinkler.glb` — field sprinkler
- [x] Farm scarecrow — `30-farm-agriculture/farm-scarecrow.glb` — field scarecrow

### Beekeeping

- [x] Farm beehive — `30-farm-agriculture/farm-beehive.glb` — beehive box
- [x] Farm beehive stack — `30-farm-agriculture/farm-beehive-stack.glb` — hive row

### Greenhouses

- [x] Farm greenhouse tunnel — `30-farm-agriculture/farm-greenhouse-tunnel.glb` — polytunnel
- [x] Farm greenhouse large — `30-farm-agriculture/farm-greenhouse-large.glb` — glass house

### Orchard and harvest crates

- [x] Farm vegetable crate stack — `30-farm-agriculture/farm-vegetable-crate-stack.glb` — crates
- [x] Farm apple crate — `30-farm-agriculture/farm-apple-crate.glb` — orchard crate
- [x] Farm orchard ladder — `30-farm-agriculture/farm-orchard-ladder.glb` — fruit ladder

### Vineyard and wine making

- [x] Farm vineyard post — `30-farm-agriculture/farm-vineyard-post.glb` — vine post
- [x] Farm vineyard row — `30-farm-agriculture/farm-vineyard-row.glb` — grape vines
- [x] Farm vineyard press — `30-farm-agriculture/farm-vineyard-press.glb` — wine press
- [x] Farm wine barrel stack — `30-farm-agriculture/farm-wine-barrel-stack.glb` — cellar barrels
- [x] Farm wine cellar shell — `30-farm-agriculture/farm-wine-cellar-shell.glb` — barrel hall

### Olive pressing

- [x] Farm olive press — `30-farm-agriculture/farm-olive-press.glb` — stone press

### Farm direct sales

- [x] Farm stand — `30-farm-agriculture/farm-stand.glb` — roadside stand

### Fencing and gates

- [x] Farm fence post — `30-farm-agriculture/farm-fence-post.glb` — post
- [x] Farm wooden gate — `30-farm-agriculture/farm-wooden-gate.glb` — field gate
- [x] Farm gate latch — `30-farm-agriculture/farm-gate-latch.glb` — gate hardware

### Livestock handling and riding

- [x] Farm cattle crush — `30-farm-agriculture/farm-cattle-crush.glb` — squeeze chute
- [x] Farm cattle ramp — `30-farm-agriculture/farm-cattle-ramp.glb` — loading ramp
- [x] Farm paddock fence — `30-farm-agriculture/farm-paddock-fence.glb` — horse fence
- [x] Farm riding arena — `30-farm-agriculture/farm-riding-arena.glb` — arena
- [x] Farm horse jump — `30-farm-agriculture/farm-horse-jump.glb` — show jump

### Hay maze and autumn display

- [x] Farm hay maze — `30-farm-agriculture/farm-hay-maze.glb` — bale maze
- [x] Farm pumpkin stack — `30-farm-agriculture/farm-pumpkin-stack.glb` — autumn display

### Field crops

- [x] Farm corn field tile — `30-farm-agriculture/farm-corn-field-tile.glb` — maize patch
- [x] Farm wheat field tile — `30-farm-agriculture/farm-wheat-field-tile.glb` — wheat patch
- [x] Farm rice paddy tile — `30-farm-agriculture/farm-rice-paddy-tile.glb` — flooded field
- [x] Farm potato row — `30-farm-agriculture/farm-potato-row.glb` — ridge row
- [x] Farm tomato row — `30-farm-agriculture/farm-tomato-row.glb` — staked plants
- [x] Farm bean row — `30-farm-agriculture/farm-bean-row.glb` — pole beans

### Orchard trees

- [x] Farm orchard tree row — `30-farm-agriculture/farm-orchard-tree-row.glb` — fruit tree line
- [x] Farm orchard tree blossom — `30-farm-agriculture/farm-orchard-tree-blossom.glb` — blossom

### Composting

- [x] Farm compost heap — `30-farm-agriculture/farm-compost-heap.glb` — rot pile

### Farm tools

- [x] Farm tool shed — `30-farm-agriculture/farm-tool-shed.glb` — small shed
- [x] Farm tool rack — `30-farm-agriculture/farm-tool-rack.glb` — wall rack

### Farmyard leisure

- [x] Farm rope swing — `30-farm-agriculture/farm-rope-swing.glb` — tree swing
- [x] Farm tyre swing — `30-farm-agriculture/farm-tyre-swing.glb` — swing
- [x] Farm sled — `30-farm-agriculture/farm-sled.glb` — wooden sled

## 31. PARKS, PLAYGROUNDS & SPORTS

### Playground equipment

- [x] Playground swing set — `31-parks-playgrounds-sports/playground-swing-set.glb` — swings
- [x] Playground slide — `31-parks-playgrounds-sports/playground-slide.glb` — slide
- [x] Playground seesaw — `31-parks-playgrounds-sports/playground-seesaw.glb` — see-saw
- [x] Playground climbing frame — `31-parks-playgrounds-sports/playground-climbing-frame.glb` — frame
- [x] Playground sandbox — `31-parks-playgrounds-sports/playground-sandbox.glb` — sand pit
- [x] Playground spring rider — `31-parks-playgrounds-sports/playground-spring-rider.glb` — spring toy
- [x] Playground merry-go-round — `31-parks-playgrounds-sports/playground-merry-go-round.glb` — spinning disc
- [x] Playground tunnel — `31-parks-playgrounds-sports/playground-tunnel.glb` — tube

### Playground surfaces and fixtures

- [x] Playground hopscotch tile — `31-parks-playgrounds-sports/playground-hopscotch-tile.glb` — painted tile
- [x] Playground fence — `31-parks-playgrounds-sports/playground-fence.glb` — play area fence
- [x] Playground bench — `31-parks-playgrounds-sports/playground-bench.glb` — parent bench
- [x] Playground surface tile — `31-parks-playgrounds-sports/playground-surface-tile.glb` — rubber tile

### Park paths and entrance

- [x] Park path tile — `31-parks-playgrounds-sports/park-path-tile.glb` — walking path
- [x] Park path curve tile — `31-parks-playgrounds-sports/park-path-curve-tile.glb` — curved path
- [x] Park gate — `31-parks-playgrounds-sports/park-gate.glb` — entrance gate

### Park shelters and picnic areas

- [x] Park pavilion — `31-parks-playgrounds-sports/park-pavilion.glb` — roofed shelter
- [x] Park BBQ grill — `31-parks-playgrounds-sports/park-bbq-grill.glb` — fixed grill
- [x] Park picnic bench — `31-parks-playgrounds-sports/park-picnic-bench.glb` — bench set

### Park amenities

- [x] Park trash can — `31-parks-playgrounds-sports/park-trash-can.glb` — bin
- [x] Park drinking fountain — `31-parks-playgrounds-sports/park-drinking-fountain.glb` — water fountain

### Park water features

- [x] Park pond — `31-parks-playgrounds-sports/park-pond.glb` — water feature
- [x] Park duck — `31-parks-playgrounds-sports/park-duck.glb` — waterfowl (non-character)

### Park features

- [x] Park bridge small — `31-parks-playgrounds-sports/park-bridge-small.glb` — garden bridge
- [x] Park lantern — `31-parks-playgrounds-sports/park-lantern.glb` — path lantern
- [x] Park flower bed — `31-parks-playgrounds-sports/park-flower-bed.glb` — planted bed
- [x] Park hedge maze segment — `31-parks-playgrounds-sports/park-hedge-maze-segment.glb` — maze wall
- [x] Park topiary — `31-parks-playgrounds-sports/park-topiary.glb` — shaped bush
- [x] Park statue fountain — `31-parks-playgrounds-sports/park-statue-fountain.glb` — big fountain
- [x] Park pergola vine — `31-parks-playgrounds-sports/park-pergola-vine.glb` — covered walk
- [x] Park band stage — `31-parks-playgrounds-sports/park-band-stage.glb` — stage

### Skate park

- [x] Park skate ramp — `31-parks-playgrounds-sports/park-skate-ramp.glb` — skatepark ramp
- [x] Park skate bowl — `31-parks-playgrounds-sports/park-skate-bowl.glb` — concrete bowl
- [x] Park skate rail — `31-parks-playgrounds-sports/park-skate-rail.glb` — grind rail
- [x] Park skate box — `31-parks-playgrounds-sports/park-skate-box.glb` — box
- [x] Park BMX jump — `31-parks-playgrounds-sports/park-bmx-jump.glb` — dirt jump

### Outdoor gym

- [x] Park workout station — `31-parks-playgrounds-sports/park-workout-station.glb` — outdoor gym
- [x] Park pull-up bar — `31-parks-playgrounds-sports/park-pull-up-bar.glb` — bar
- [x] Park parallel bars — `31-parks-playgrounds-sports/park-parallel-bars.glb` — bars

### Basketball

- [x] Park basketball court tile — `31-parks-playgrounds-sports/park-basketball-court-tile.glb` — court
- [x] Park basketball hoop — `31-parks-playgrounds-sports/park-basketball-hoop.glb` — hoop

### Tennis

- [x] Park tennis court tile — `31-parks-playgrounds-sports/park-tennis-court-tile.glb` — court
- [x] Park tennis net — `31-parks-playgrounds-sports/park-tennis-net.glb` — net
- [x] Park tennis umpire chair — `31-parks-playgrounds-sports/park-tennis-umpire-chair.glb` — high chair

### Football

- [x] Park football pitch tile — `31-parks-playgrounds-sports/park-football-pitch-tile.glb` — pitch
- [x] Park football goal — `31-parks-playgrounds-sports/park-football-goal.glb` — goal posts
- [x] Park football dugout — `31-parks-playgrounds-sports/park-football-dugout.glb` — bench shelter

### Baseball

- [x] Park baseball diamond tile — `31-parks-playgrounds-sports/park-baseball-diamond-tile.glb` — diamond
- [x] Park baseball backstop — `31-parks-playgrounds-sports/park-baseball-backstop.glb` — backstop fence
- [x] Park baseball dugout — `31-parks-playgrounds-sports/park-baseball-dugout.glb` — dugout
- [x] Park baseball bleacher — `31-parks-playgrounds-sports/park-baseball-bleacher.glb` — bleachers
- [x] Park scoreboard — `31-parks-playgrounds-sports/park-scoreboard.glb` — field score

### Athletics

- [x] Park athletics track tile — `31-parks-playgrounds-sports/park-athletics-track-tile.glb` — track
- [x] Park high jump mat — `31-parks-playgrounds-sports/park-high-jump-mat.glb` — mat
- [x] Park long jump pit — `31-parks-playgrounds-sports/park-long-jump-pit.glb` — sand pit

### Golf

- [x] Park golf green — `31-parks-playgrounds-sports/park-golf-green.glb` — green
- [x] Park golf bunker — `31-parks-playgrounds-sports/park-golf-bunker.glb` — sand trap
- [x] Park golf flag — `31-parks-playgrounds-sports/park-golf-flag.glb` — hole flag
- [x] Park golf cart path — `31-parks-playgrounds-sports/park-golf-cart-path.glb` — cart path

### Mini golf

- [x] Park mini golf obstacle — `31-parks-playgrounds-sports/park-mini-golf-obstacle.glb` — obstacle
- [x] Park mini golf windmill — `31-parks-playgrounds-sports/park-mini-golf-windmill.glb` — windmill

### Ice rink and curling

- [x] Park ice rink — `31-parks-playgrounds-sports/park-ice-rink.glb` — open rink
- [x] Park curling lane — `31-parks-playgrounds-sports/park-curling-lane.glb` — lane

### Volleyball

- [x] Park beach volleyball court — `31-parks-playgrounds-sports/park-beach-volleyball-court.glb` — court
- [x] Park volleyball net — `31-parks-playgrounds-sports/park-volleyball-net.glb` — net

### Cricket and rugby

- [x] Park cricket pitch — `31-parks-playgrounds-sports/park-cricket-pitch.glb` — pitch
- [x] Park cricket sight screen — `31-parks-playgrounds-sports/park-cricket-sight-screen.glb` — screen
- [x] Park rugby goal — `31-parks-playgrounds-sports/park-rugby-goal.glb` — posts

### Swimming pool

- [x] Park swimming pool — `31-parks-playgrounds-sports/park-swimming-pool.glb` — outdoor pool
- [x] Park pool ladder — `31-parks-playgrounds-sports/park-pool-ladder.glb` — ladder
- [x] Park pool diving board — `31-parks-playgrounds-sports/park-pool-diving-board.glb` — board
- [x] Park pool lifeguard chair — `31-parks-playgrounds-sports/park-pool-lifeguard-chair.glb` — tall chair
- [x] Park pool slide — `31-parks-playgrounds-sports/park-pool-slide.glb` — water slide
- [x] Park kids pool — `31-parks-playgrounds-sports/park-kids-pool.glb` — splash pool
- [x] Park changing cabin — `31-parks-playgrounds-sports/park-changing-cabin.glb` — cabin
- [x] Park shower pole — `31-parks-playgrounds-sports/park-shower-pole.glb` — outdoor shower

### Stadium

- [x] Stadium stand — `31-parks-playgrounds-sports/stadium-stand.glb` — tier of seats
- [x] Stadium roof — `31-parks-playgrounds-sports/stadium-roof.glb` — canopy
- [x] Stadium floodlight tower — `31-parks-playgrounds-sports/stadium-floodlight-tower.glb` — tall light
- [x] Stadium tunnel — `31-parks-playgrounds-sports/stadium-tunnel.glb` — player tunnel
- [x] Stadium gate — `31-parks-playgrounds-sports/stadium-gate.glb` — turnstile gate
- [x] Stadium scoreboard big — `31-parks-playgrounds-sports/stadium-scoreboard-big.glb` — big screen
- [x] Stadium VIP box — `31-parks-playgrounds-sports/stadium-vip-box.glb` — suite
- [x] Stadium press box — `31-parks-playgrounds-sports/stadium-press-box.glb` — media desk
- [x] Stadium fence — `31-parks-playgrounds-sports/stadium-fence.glb` — pitch barrier

### Campsite

- [x] Camp site tent — `31-parks-playgrounds-sports/camp-site-tent.glb` — small tent
- [x] Camp site fire pit — `31-parks-playgrounds-sports/camp-site-fire-pit.glb` — ring of stones
- [x] Camp site bench log — `31-parks-playgrounds-sports/camp-site-bench-log.glb` — log seat
- [x] Camp site table — `31-parks-playgrounds-sports/camp-site-table.glb` — picnic table
- [x] Camp site tent large — `31-parks-playgrounds-sports/camp-site-tent-large.glb` — family tent
- [x] Camp site caravan spot — `31-parks-playgrounds-sports/camp-site-caravan-spot.glb` — pitch
- [x] Camp site shower block — `31-parks-playgrounds-sports/camp-site-shower-block.glb` — facilities
- [x] Camp site hut — `31-parks-playgrounds-sports/camp-site-hut.glb` — small cabin
- [x] Camp site sign — `31-parks-playgrounds-sports/camp-site-sign.glb` — info board
- [x] Camp site hammock — `31-parks-playgrounds-sports/camp-site-hammock.glb` — hanging bed

### Camp gear

- [x] Camp stove — `31-parks-playgrounds-sports/camp-stove.glb` — small stove
- [x] Camp lantern — `31-parks-playgrounds-sports/camp-lantern.glb` — lamp
- [x] Camp cooler box — `31-parks-playgrounds-sports/camp-cooler-box.glb` — ice box
- [x] Camp backpack pile — `31-parks-playgrounds-sports/camp-backpack-pile.glb` — gear pile
- [x] Camp sleeping bag — `31-parks-playgrounds-sports/camp-sleeping-bag.glb` — bag

### Hiking trails

- [x] Hiking trail marker — `31-parks-playgrounds-sports/hiking-trail-marker.glb` — post
- [x] Hiking trail sign — `31-parks-playgrounds-sports/hiking-trail-sign.glb` — board
- [x] Hiking bridge small — `31-parks-playgrounds-sports/hiking-bridge-small.glb` — plank bridge
- [x] Hiking step stone — `31-parks-playgrounds-sports/hiking-step-stone.glb` — trail step

### Lookout points

- [x] Lookout tower — `31-parks-playgrounds-sports/lookout-tower.glb` — forest tower
- [x] Lookout platform — `31-parks-playgrounds-sports/lookout-platform.glb` — viewing deck

### Forest and mountain posts

- [x] Mountain refuge — `31-parks-playgrounds-sports/mountain-refuge.glb` — alpine hut
- [x] Forest ranger station — `31-parks-playgrounds-sports/forest-ranger-station.glb` — station
- [x] Forest firewatch tower — `31-parks-playgrounds-sports/forest-firewatch-tower.glb` — tower
- [x] Forest fire break — `31-parks-playgrounds-sports/forest-fire-break.glb` — gap

### Signage

- [x] Wooden sign arrow — `31-parks-playgrounds-sports/wooden-sign-arrow.glb` — arrow sign

## 32. ENERGY, UTILITIES & TELECOM

### Power plants

- [x] Coal power plant — `32-energy-utilities-telecom/coal-power-plant.glb` — coal-fired power plant block for energy districts
- [x] Gas power plant — `32-energy-utilities-telecom/gas-power-plant.glb` — gas-fired power plant block for utility districts
- [x] Hydro power plant — `32-energy-utilities-telecom/hydro-power-plant.glb` — hydroelectric powerhouse hall for dam sites
- [x] Nuclear reactor building — `32-energy-utilities-telecom/nuclear-reactor-building.glb` — reactor containment dome for nuclear plants
- [x] Nuclear cooling tower — `32-energy-utilities-telecom/nuclear-cooling-tower.glb` — hyperboloid cooling tower landmark for power plants
- [x] Power plant control room — `32-energy-utilities-telecom/power-plant-control-room.glb` — control console interior for plant operation scenes
- [x] Turbine hall shell — `32-energy-utilities-telecom/turbine-hall-shell.glb` — open turbine hall structure for large industrial roofs
- [x] Steam turbine — `32-energy-utilities-telecom/steam-turbine.glb` — large turbine unit inside a power plant hall
- [x] Power generator — `32-energy-utilities-telecom/power-generator.glb` — plant generator unit for turbine hall interiors
- [x] Coal conveyor — `32-energy-utilities-telecom/coal-conveyor.glb` — inclined belt conveyor feeding the coal plant
- [x] Coal pile — `32-energy-utilities-telecom/coal-pile.glb` — bulk coal stockpile in the plant yard
- [x] Ash silo — `32-energy-utilities-telecom/ash-silo.glb` — ash storage silo beside a coal power plant
- [x] Power plant chimney — `32-energy-utilities-telecom/power-plant-chimney.glb` — tall flue stack landmark for industrial skylines
- [x] Switchyard — `32-energy-utilities-telecom/switchyard.glb` — outdoor switchyard with gantries and breakers
- [x] Power plant fence — `32-energy-utilities-telecom/power-plant-fence.glb` — perimeter fence and gate around a power plant

### Substations

- [x] Large substation transformer — `32-energy-utilities-telecom/large-substation-transformer.glb` — main transformer unit for outdoor substations
- [x] Substation busbar — `32-energy-utilities-telecom/substation-busbar.glb` — busbar gantry for substation electrical layouts
- [x] Insulator stack — `32-energy-utilities-telecom/insulator-stack.glb` — ceramic insulator column for substation equipment
- [x] Substation control building — `32-energy-utilities-telecom/substation-control-building.glb` — small control house inside a substation compound

### Wind power

- [x] Wind turbine tower — `32-energy-utilities-telecom/wind-turbine-tower.glb` — tubular tower section for wind turbine assembly
- [x] Wind turbine nacelle — `32-energy-utilities-telecom/wind-turbine-nacelle.glb` — nacelle housing at the top of a wind turbine
- [x] Wind turbine blade — `32-energy-utilities-telecom/wind-turbine-blade.glb` — single rotor blade for wind turbine models
- [x] Wind turbine base — `32-energy-utilities-telecom/wind-turbine-base.glb` — concrete base pad anchoring a wind turbine

### Solar power

- [x] Solar panel — `32-energy-utilities-telecom/solar-panel.glb` — single photovoltaic panel for roofs and ground arrays
- [x] Roof solar panel — `32-energy-utilities-telecom/roof-solar-panel.glb` — roof-mounted solar module for residential buildings
- [x] Solar ground array — `32-energy-utilities-telecom/solar-ground-array.glb` — ground-mounted solar array row for solar farms
- [x] Solar tracker — `32-energy-utilities-telecom/solar-tracker.glb` — tracked panel on a mast for solar farm rows
- [x] Solar farm inverter — `32-energy-utilities-telecom/solar-farm-inverter.glb` — inverter cabinet beside a solar array
- [x] Solar water heater — `32-energy-utilities-telecom/solar-water-heater.glb` — roof solar water heater with storage tank

### Hydroelectric

- [x] Hydro dam — `32-energy-utilities-telecom/hydro-dam.glb` — concrete dam wall for river and reservoir scenes
- [x] Hydro penstock — `32-energy-utilities-telecom/hydro-penstock.glb` — pressure pipe running down from a dam
- [x] Hydro intake gate — `32-energy-utilities-telecom/hydro-intake-gate.glb` — intake gate structure at the dam reservoir

### Biogas, biomass and geothermal

- [x] Biogas plant dome — `32-energy-utilities-telecom/biogas-plant-dome.glb` — dome digester for biogas plant scenes
- [x] Biomass boiler plant — `32-energy-utilities-telecom/biomass-boiler-plant.glb` — wood-chip boiler plant for rural energy sites
- [x] Geothermal plant — `32-energy-utilities-telecom/geothermal-plant.glb` — steam plant block for geothermal energy fields

### Oil extraction and refining

- [x] Oil well — `32-energy-utilities-telecom/oil-well.glb` — small pump well for oil extraction fields
- [x] Oil derrick — `32-energy-utilities-telecom/oil-derrick.glb` — old wooden derrick for historic oil field scenes
- [x] Oil storage tank farm — `32-energy-utilities-telecom/oil-storage-tank-farm.glb` — row of cylindrical oil tanks inside a bund
- [x] Refinery tower — `32-energy-utilities-telecom/refinery-tower.glb` — cracking tower for oil refinery silhouettes
- [x] Oil pipeline rack — `32-energy-utilities-telecom/oil-pipeline-rack.glb` — pipe rack carrying an above-ground oil pipeline
- [x] Oil export terminal — `32-energy-utilities-telecom/oil-export-terminal.glb` — export pier and loading terminal for tankers

### Gas supply

- [x] Gas wellhead — `32-energy-utilities-telecom/gas-wellhead.glb` — wellhead tree for gas extraction sites
- [x] Gas compressor station — `32-energy-utilities-telecom/gas-compressor-station.glb` — compressor building for gas pipeline networks
- [x] Gas meter box — `32-energy-utilities-telecom/gas-meter-box.glb` — street gas regulator and meter cabinet

### Water supply

- [x] Tall water tower — `32-energy-utilities-telecom/tall-water-tower.glb` — tall elevated water tower landmark for towns
- [x] Small water tower — `32-energy-utilities-telecom/small-water-tower.glb` — compact water tower for rural and industrial sites
- [x] Water reservoir — `32-energy-utilities-telecom/water-reservoir.glb` — covered reservoir tank for water storage yards
- [x] Water pump house — `32-energy-utilities-telecom/water-pump-house.glb` — pump house building beside a water source
- [x] Water filter bed — `32-energy-utilities-telecom/water-filter-bed.glb` — open filter basin for a water treatment plant
- [x] Water treatment plant — `32-energy-utilities-telecom/water-treatment-plant.glb` — main treatment building for a waterworks site

### Sewage treatment

- [x] Sewage plant building — `32-energy-utilities-telecom/sewage-plant-building.glb` — main building for a wastewater treatment plant
- [x] Sewage lagoon — `32-energy-utilities-telecom/sewage-lagoon.glb` — open settling pond for wastewater treatment
- [x] Sewage digester — `32-energy-utilities-telecom/sewage-digester.glb` — egg-shaped digester tank for sludge treatment

### Waste and incineration

- [x] Garbage incinerator — `32-energy-utilities-telecom/garbage-incinerator.glb` — incineration plant block for waste disposal scenes
- [x] Garbage dump pile — `32-energy-utilities-telecom/garbage-dump-pile.glb` — heap of mixed refuse for illegal dump scenes
- [x] Garbage tip bay — `32-energy-utilities-telecom/garbage-tip-bay.glb` — tip bay where refuse trucks unload

### Recycling

- [x] Recycling plant — `32-energy-utilities-telecom/recycling-plant.glb` — sorting hall for recycling facility scenes
- [x] Recycling bin station — `32-energy-utilities-telecom/recycling-bin-station.glb` — row of sorted recycling bins for street corners
- [x] Recycling baler — `32-energy-utilities-telecom/recycling-baler.glb` — baling press for cardboard and plastic bales
- [x] Recycling conveyor — `32-energy-utilities-telecom/recycling-conveyor.glb` — sorting belt conveyor inside a recycling hall

### Landfill

- [x] Landfill excavator — `32-energy-utilities-telecom/landfill-excavator.glb` — heavy compactor and excavator on a landfill cell

### Data centres

- [x] Data centre building — `32-energy-utilities-telecom/data-centre-building.glb` — server hall building for tech campus scenery
- [x] Data centre rack row — `32-energy-utilities-telecom/data-centre-rack-row.glb` — row of server racks forming a cold aisle
- [x] Data centre cooling unit — `32-energy-utilities-telecom/data-centre-cooling-unit.glb` — chiller unit cooling a data centre
- [x] Data centre generator — `32-energy-utilities-telecom/data-centre-generator.glb` — backup generator set for data centre power
- [x] Data centre fuel tank — `32-energy-utilities-telecom/data-centre-fuel-tank.glb` — fuel tank storing diesel for backup generators
- [x] Data centre fence — `32-energy-utilities-telecom/data-centre-fence.glb` — security fence around a data centre compound

### Telecom

- [x] Telecom exchange building — `32-energy-utilities-telecom/telecom-exchange-building.glb` — local telephone exchange for urban blocks
- [x] Telecom cabinet — `32-energy-utilities-telecom/telecom-cabinet.glb` — street telecom cabinet for sidewalk scenes
- [x] Lattice telecom tower — `32-energy-utilities-telecom/lattice-telecom-tower.glb` — lattice transmission tower for regional coverage
- [x] Monopole telecom tower — `32-energy-utilities-telecom/monopole-telecom-tower.glb` — single-pole telecom tower for suburban sites
- [x] Telecom antenna panel — `32-energy-utilities-telecom/telecom-antenna-panel.glb` — sector antenna panel mounted on a telecom mast
- [x] Microwave dish — `32-energy-utilities-telecom/microwave-dish.glb` — microwave relay dish for tower and roof mounts
- [x] Telecom hut — `32-energy-utilities-telecom/telecom-hut.glb` — base equipment hut at the foot of a telecom tower

### Satellite and broadcast

- [x] Satellite ground station dish — `32-energy-utilities-telecom/satellite-ground-station-dish.glb` — large ground station dish for satellite uplinks
- [x] TV broadcast tower — `32-energy-utilities-telecom/tv-broadcast-tower.glb` — tall broadcast tower with antenna array for skylines
- [x] Radio station building — `32-energy-utilities-telecom/radio-station-building.glb` — radio studio building for local station scenes

### Monitoring and research

- [x] Weather radar dome — `32-energy-utilities-telecom/weather-radar-dome.glb` — radome for weather radar and airfield scenes
- [x] Seismic station — `32-energy-utilities-telecom/seismic-station.glb` — small monitoring station for seismic research sites
- [x] Polar research station — `32-energy-utilities-telecom/polar-research-station.glb` — arctic station block for frozen map scenes

### Coastal and offshore energy

- [x] Lighthouse tall — `32-energy-utilities-telecom/lighthouse-tall.glb` — tall lighthouse landmark for coasts and harbours
- [x] Lighthouse keeper house — `32-energy-utilities-telecom/lighthouse-keeper-house.glb` — keeper cottage beside a lighthouse
- [x] Offshore oil platform — `32-energy-utilities-telecom/offshore-oil-platform.glb` — offshore drilling platform for open sea scenes
- [x] Offshore platform helipad — `32-energy-utilities-telecom/offshore-platform-helipad.glb` — helipad deck attached to an offshore platform
- [x] Offshore wind turbine — `32-energy-utilities-telecom/offshore-wind-turbine.glb` — sea turbine for offshore wind farm scenes
- [x] Offshore buoy — `32-energy-utilities-telecom/offshore-buoy.glb` — floating marker buoy near shipping lanes and coasts
- [x] Undersea cable station — `32-energy-utilities-telecom/undersea-cable-station.glb` — landing station where subsea cables reach the shore

## 33. UNDERGROUND, SEWERS & CAVES

### Sewer tunnels

- [x] Round sewer pipe — `33-underground-sewers-caves/round-sewer-pipe.glb` — large round concrete pipe segment for sewer runs
- [x] Oval sewer pipe — `33-underground-sewers-caves/oval-sewer-pipe.glb` — oval sewer tunnel segment for main collectors
- [x] Sewer tunnel junction — `33-underground-sewers-caves/sewer-tunnel-junction.glb` — Y junction between sewer tunnel segments
- [x] Sewer tunnel corner — `33-underground-sewers-caves/sewer-tunnel-corner.glb` — bend piece for turning a sewer tunnel
- [x] Sewer ladder shaft — `33-underground-sewers-caves/sewer-ladder-shaft.glb` — vertical access shaft with ladder for sewers
- [x] Sewer walkway — `33-underground-sewers-caves/sewer-walkway.glb` — raised walkway ledge along a sewer tunnel wall
- [x] Sewer overhead grate — `33-underground-sewers-caves/sewer-overhead-grate.glb` — grate cover over a sewer channel
- [x] Sewer valve — `33-underground-sewers-caves/sewer-valve.glb` — large gate valve in a sewer pipe run
- [x] Sewer pump — `33-underground-sewers-caves/sewer-pump.glb` — pump unit installed in a sewer chamber
- [x] Sewer chamber — `33-underground-sewers-caves/sewer-chamber.glb` — inspection chamber between sewer tunnel segments
- [x] Sewer outlet — `33-underground-sewers-caves/sewer-outlet.glb` — outfall mouth where a sewer pipe discharges
- [x] Sewer overflow — `33-underground-sewers-caves/sewer-overflow.glb` — overflow weir for combined sewer discharge
- [x] Sewer water floor — `33-underground-sewers-caves/sewer-water-floor.glb` — polluted water floor tile for sewer tunnels
- [x] Sewer sludge floor — `33-underground-sewers-caves/sewer-sludge-floor.glb` — sludge floor tile for sewer tunnel bottoms
- [x] Sewer pipe cluster — `33-underground-sewers-caves/sewer-pipe-cluster.glb` — bundle of pipes running along a sewer wall

### Utility tunnels

- [x] Utility tunnel segment — `33-underground-sewers-caves/utility-tunnel-segment.glb` — tunnel segment carrying cables and pipes
- [x] Utility tunnel junction — `33-underground-sewers-caves/utility-tunnel-junction.glb` — crossing junction between utility tunnels
- [x] Utility tunnel door — `33-underground-sewers-caves/utility-tunnel-door.glb` — metal service door inside a utility tunnel
- [x] Tunnel cage lamp — `33-underground-sewers-caves/tunnel-cage-lamp.glb` — caged wall lamp for tunnels and service corridors
- [x] Tunnel signs — `33-underground-sewers-caves/tunnel-signs.glb` — number plates marking tunnel sections

### Mine tunnels and supports

- [x] Mine tunnel segment — `33-underground-sewers-caves/mine-tunnel-segment.glb` — timbered tunnel segment for underground mine levels
- [x] Mine tunnel junction — `33-underground-sewers-caves/mine-tunnel-junction.glb` — crossing between two mine tunnel segments
- [x] Mine tunnel end — `33-underground-sewers-caves/mine-tunnel-end.glb` — dead-end wall closing a mine tunnel
- [x] Mine timber support — `33-underground-sewers-caves/mine-timber-support.glb` — wooden frame support set for mine tunnels

### Mine haulage and ore

- [x] Mine cart — `33-underground-sewers-caves/mine-cart.glb` — ore wagon for mine rail tracks
- [x] Mine cart rail — `33-underground-sewers-caves/mine-cart-rail.glb` — narrow-gauge rail section for mine carts
- [x] Mine ore pile — `33-underground-sewers-caves/mine-ore-pile.glb` — heap of extracted ore inside a mine area
- [x] Mine ore chute — `33-underground-sewers-caves/mine-ore-chute.glb` — chute dropping ore from a higher level
- [x] Mine ore crusher — `33-underground-sewers-caves/mine-ore-crusher.glb` — crusher unit for processing ore underground
- [x] Mine conveyor — `33-underground-sewers-caves/mine-conveyor.glb` — belt conveyor moving ore inside a mine

### Mine shaft and machinery

- [x] Mine shaft cage — `33-underground-sewers-caves/mine-shaft-cage.glb` — lift cage running down a mine shaft
- [x] Mine pump — `33-underground-sewers-caves/mine-pump.glb` — drainage pump removing water from mine levels
- [x] Mine ventilator — `33-underground-sewers-caves/mine-ventilator.glb` — ventilation fan for underground mine air
- [x] Mine lamp rack — `33-underground-sewers-caves/mine-lamp-rack.glb` — rack of lamps for mine staging areas
- [x] Mine drill rig — `33-underground-sewers-caves/mine-drill-rig.glb` — drilling jumbo working a mine face

### Mine surface

- [x] Mine entrance gate — `33-underground-sewers-caves/mine-entrance-gate.glb` — wooden portal gate at a mine entrance
- [x] Mine office — `33-underground-sewers-caves/mine-office.glb` — small site office at a mine entrance

### Caves

- [x] Cave tunnel segment — `33-underground-sewers-caves/cave-tunnel-segment.glb` — natural cave passage tile for cavern maps
- [x] Cave chamber — `33-underground-sewers-caves/cave-chamber.glb` — open cavern room linking cave passages
- [x] Cave pool — `33-underground-sewers-caves/cave-pool.glb` — shallow underground pool on a cave floor
- [x] Cave stalagmite cluster — `33-underground-sewers-caves/cave-stalagmite-cluster.glb` — group of stalagmites rising from a cave floor
- [x] Cave stalactite cluster — `33-underground-sewers-caves/cave-stalactite-cluster.glb` — group of stalactites hanging from a cave ceiling
- [x] Cave crystal cluster — `33-underground-sewers-caves/cave-crystal-cluster.glb` — glowing crystal cluster as a cave point of interest
- [x] Cave bridge — `33-underground-sewers-caves/cave-bridge.glb` — natural rock bridge crossing a cave gap
- [x] Cave bat roost — `33-underground-sewers-caves/cave-bat-roost.glb` — empty ceiling roost for bat encounters
- [x] Cave root hang — `33-underground-sewers-caves/cave-root-hang.glb` — hanging roots dangling from a cave ceiling
- [x] Cave mushroom patch — `33-underground-sewers-caves/cave-mushroom-patch.glb` — patch of glowing mushrooms on a cave floor

### Catacombs

- [x] Catacomb corridor — `33-underground-sewers-caves/catacomb-corridor.glb` — bone-lined corridor for catacomb layouts
- [x] Catacomb niche — `33-underground-sewers-caves/catacomb-niche.glb` — wall shelf niche for burials in catacombs
- [x] Catacomb skull pile — `33-underground-sewers-caves/catacomb-skull-pile.glb` — ossuary pile of skulls and bones

### Crypts

- [x] Crypt tomb — `33-underground-sewers-caves/crypt-tomb.glb` — stone tomb for crypt chambers
- [x] Crypt door — `33-underground-sewers-caves/crypt-door.glb` — heavy stone door for crypt entrances
- [x] Crypt stairs — `33-underground-sewers-caves/crypt-stairs.glb` — stone stairs descending into a crypt

### Dungeons

- [x] Dungeon cell — `33-underground-sewers-caves/dungeon-cell.glb` — old barred prison cell for dungeon levels
- [x] Dungeon door — `33-underground-sewers-caves/dungeon-door.glb` — iron-bound door for dungeon cells
- [x] Dungeon torch — `33-underground-sewers-caves/dungeon-torch.glb` — wall-mounted burning torch for dungeon lighting

### Bunkers

- [x] Cold war bunker hatch — `33-underground-sewers-caves/cold-war-bunker-hatch.glb` — round steel hatch sealing a cold-war bunker entrance

## 34. URBAN LIFE & GTA-STYLE LOCATIONS

### Strip malls and roadside shops

- [x] Strip mall row — `34-urban-life-gta-style-locations/strip-mall-row.glb` — roadside row of adjoining single-storey shops for commercial strips
- [x] Strip mall sign — `34-urban-life-gta-style-locations/strip-mall-sign.glb` — tall shared pylon sign marking a strip mall from the road
- [x] Strip mall parking tile — `34-urban-life-gta-style-locations/strip-mall-parking-tile.glb` — parking lot tile with marked bays in front of a strip mall
- [x] Liquor store — `34-urban-life-gta-style-locations/liquor-store.glb` — corner liquor shop for urban and suburban street corners
- [x] Pawn shop building — `34-urban-life-gta-style-locations/pawn-shop-building.glb` — street-front pawn shop with barred windows for run-down commercial streets
- [x] Check cashing shop — `34-urban-life-gta-style-locations/check-cashing-shop.glb` — small cash advance storefront for commercial strips
- [x] Tattoo shop building — `34-urban-life-gta-style-locations/tattoo-shop-building.glb` — street-level tattoo parlour storefront for town businesses
- [x] Barber shop building — `34-urban-life-gta-style-locations/barber-shop-building.glb` — barber shop front with barber pole for neighbourhood streets
- [x] Nail salon building — `34-urban-life-gta-style-locations/nail-salon-building.glb` — small nail salon storefront for suburban shopping rows
- [x] Laundromat building — `34-urban-life-gta-style-locations/laundromat-building.glb` — laundromat storefront for residential neighbourhood blocks
- [x] Diner building — `34-urban-life-gta-style-locations/diner-building.glb` — classic roadside diner building for highway stops
- [x] Diner counter — `34-urban-life-gta-style-locations/diner-counter.glb` — stool counter interior piece for diner scenes
- [x] Diner booth — `34-urban-life-gta-style-locations/diner-booth.glb` — vinyl booth seating for diner interiors
- [x] Diner jukebox — `34-urban-life-gta-style-locations/diner-jukebox.glb` — classic table jukebox prop for diner interiors
- [x] Diner neon sign — `34-urban-life-gta-style-locations/diner-neon-sign.glb` — large neon diner sign for roadside night scenes
- [x] Pizza shop building — `34-urban-life-gta-style-locations/pizza-shop-building.glb` — neighbourhood pizza place storefront for street blocks
- [x] Burger joint building — `34-urban-life-gta-style-locations/burger-joint-building.glb` — fast-food burger place for commercial strips
- [x] Taco truck — `34-urban-life-gta-style-locations/taco-truck.glb` — food truck serving tacos at street corners and events
- [x] Kebab shop building — `34-urban-life-gta-style-locations/kebab-shop-building.glb` — late-night kebab shop storefront for urban streets
- [x] Donut shop building — `34-urban-life-gta-style-locations/donut-shop-building.glb` — donut shop storefront for roadside and town scenes
- [x] Chinese restaurant building — `34-urban-life-gta-style-locations/chinese-restaurant-building.glb` — Chinese takeaway restaurant storefront for high streets
- [x] Gas station convenience — `34-urban-life-gta-style-locations/gas-station-convenience.glb` — convenience store with pump island for roadside stops

### Motels and trailer parks

- [x] Motel building — `34-urban-life-gta-style-locations/motel-building.glb` — roadside motel building with exterior room doors and parking
- [x] Check-in office — `34-urban-life-gta-style-locations/check-in-office.glb` — motel check-in office with front desk and canopy
- [x] Trailer home — `34-urban-life-gta-style-locations/trailer-home.glb` — single-wide mobile home for trailer park scenes
- [x] Trailer park sign — `34-urban-life-gta-style-locations/trailer-park-sign.glb` — entrance sign marking a trailer park
- [x] Trailer park pad — `34-urban-life-gta-style-locations/trailer-park-pad.glb` — concrete plot with hookups for a trailer home

### Slums and tenements

- [x] Shack — `34-urban-life-gta-style-locations/shack.glb` — ramshackle tin shed for poor and rural dwellings
- [x] Slum house — `34-urban-life-gta-style-locations/slum-house.glb` — small tin-roofed slum house for shanty town scenes
- [x] Tin roof cluster — `34-urban-life-gta-style-locations/tin-roof-cluster.glb` — group of makeshift corrugated roofs for shanty clusters
- [x] Tenement block — `34-urban-life-gta-style-locations/tenement-block.glb` — old brick tenement block with repeated windows for dense cities
- [x] Fire escape — `34-urban-life-gta-style-locations/fire-escape.glb` — zigzag steel fire escape mounted on a tenement facade
- [x] Fire escape ladder — `34-urban-life-gta-style-locations/fire-escape-ladder.glb` — drop ladder at the foot of a fire escape

### Rooftops and balconies

- [x] Rooftop water tank — `34-urban-life-gta-style-locations/rooftop-water-tank.glb` — wooden water tank on a rooftop tower frame
- [x] Rooftop AC unit — `34-urban-life-gta-style-locations/rooftop-ac-unit.glb` — rooftop air conditioning box for commercial roofs
- [x] Rooftop antenna cluster — `34-urban-life-gta-style-locations/rooftop-antenna-cluster.glb` — group of TV aerials on a residential rooftop
- [x] Rooftop garden — `34-urban-life-gta-style-locations/rooftop-garden.glb` — planted roof garden for urban rooftop scenes
- [x] Rooftop access door — `34-urban-life-gta-style-locations/rooftop-access-door.glb` — roof access door and hatch for building tops
- [x] Rooftop billboard frame — `34-urban-life-gta-style-locations/rooftop-billboard-frame.glb` — steel frame holding a rooftop billboard
- [x] Balcony railing — `34-urban-life-gta-style-locations/balcony-railing.glb` — iron balcony railing for apartment facades
- [x] Balcony table — `34-urban-life-gta-style-locations/balcony-table.glb` — small balcony table for apartment exteriors
- [x] Window air conditioner — `34-urban-life-gta-style-locations/window-air-conditioner.glb` — window-mounted air conditioner box for apartment walls
- [x] Satellite dish small — `34-urban-life-gta-style-locations/satellite-dish-small.glb` — small home satellite dish on roofs and balconies
- [x] Clothesline — `34-urban-life-gta-style-locations/clothesline.glb` — laundry line strung between buildings or in yards

### Alleys

- [x] Alley wall — `34-urban-life-gta-style-locations/alley-wall.glb` — weathered brick alley wall section for back-street scenes
- [x] Alley dumpster — `34-urban-life-gta-style-locations/alley-dumpster.glb` — large steel dumpster sitting in an alley
- [x] Alley fire escape — `34-urban-life-gta-style-locations/alley-fire-escape.glb` — steel fire escape stair for alley back walls
- [x] Alley door — `34-urban-life-gta-style-locations/alley-door.glb` — back door of a building opening onto an alley
- [x] Alley graffiti panel — `34-urban-life-gta-style-locations/alley-graffiti-panel.glb` — tagged wall panel with street graffiti for alleys
- [x] Alley pipes — `34-urban-life-gta-style-locations/alley-pipes.glb` — building drainpipes running along an alley wall

### Back yards and driveways

- [x] Back-yard fence — `34-urban-life-gta-style-locations/back-yard-fence.glb` — wooden backyard fence enclosing a residential garden
- [x] Back-yard swing — `34-urban-life-gta-style-locations/back-yard-swing.glb` — garden swing bench for backyard family scenes
- [x] Back-yard pool — `34-urban-life-gta-style-locations/back-yard-pool.glb` — small swimming pool for backyard scenes
- [x] Back-yard barbecue — `34-urban-life-gta-style-locations/back-yard-barbecue.glb` — charcoal barbecue grill for backyard cookouts
- [x] Back-yard shed — `34-urban-life-gta-style-locations/back-yard-shed.glb` — small wooden shed for backyard storage
- [x] Back-yard trampoline — `34-urban-life-gta-style-locations/back-yard-trampoline.glb` — backyard trampoline with safety net
- [x] Back-yard patio set — `34-urban-life-gta-style-locations/back-yard-patio-set.glb` — patio table and chairs for backyard terraces
- [x] Back-yard hot tub — `34-urban-life-gta-style-locations/back-yard-hot-tub.glb` — garden hot tub for backyard relaxation scenes
- [x] Back-yard garden bed — `34-urban-life-gta-style-locations/back-yard-garden-bed.glb` — raised vegetable bed for backyard gardens
- [x] Back-yard compost bin — `34-urban-life-gta-style-locations/back-yard-compost-bin.glb` — compost bin for backyard gardening scenes
- [x] Back-yard mailbox — `34-urban-life-gta-style-locations/back-yard-mailbox.glb` — post box at the back gate of a yard
- [x] Back-yard garage door — `34-urban-life-gta-style-locations/back-yard-garage-door.glb` — up-and-over garage door for backyard garages
- [x] Driveway tile — `34-urban-life-gta-style-locations/driveway-tile.glb` — concrete driveway tile leading to a garage
- [x] Driveway basketball hoop — `34-urban-life-gta-style-locations/driveway-basketball-hoop.glb` — basketball hoop mounted over a driveway
- [x] Front yard sign — `34-urban-life-gta-style-locations/front-yard-sign.glb` — real estate sale sign standing in a front yard

### Front yards and suburban streets

- [x] Front porch — `34-urban-life-gta-style-locations/front-porch.glb` — covered front porch for suburban houses
- [x] Front porch swing — `34-urban-life-gta-style-locations/front-porch-swing.glb` — hanging bench swing for a front porch
- [x] Front steps — `34-urban-life-gta-style-locations/front-steps.glb` — three concrete steps up to a front door
- [x] Front door — `34-urban-life-gta-style-locations/front-door.glb` — residential entry door with frame and step
- [x] Garage door sectional — `34-urban-life-gta-style-locations/garage-door-sectional.glb` — sectional roll-up garage door for suburban homes
- [x] Suburban fence white — `34-urban-life-gta-style-locations/suburban-fence-white.glb` — white picket fence for suburban front yards
- [x] Suburban hedge — `34-urban-life-gta-style-locations/suburban-hedge.glb` — clipped hedge lining a suburban front yard
- [x] Suburban lawn tile — `34-urban-life-gta-style-locations/suburban-lawn-tile.glb` — grass lawn tile for suburban lots
- [x] Suburban sidewalk tile — `34-urban-life-gta-style-locations/suburban-sidewalk-tile.glb` — concrete sidewalk tile for suburban streets
- [x] Suburban cul-de-sac tile — `34-urban-life-gta-style-locations/suburban-cul-de-sac-tile.glb` — dead-end cul-de-sac road tile for suburbs
- [x] Suburban mailbox row — `34-urban-life-gta-style-locations/suburban-mailbox-row.glb` — cluster of mailboxes on a post for a suburban street

### Downtown skyscrapers and landmarks

- [x] Skyscraper downtown — `34-urban-life-gta-style-locations/skyscraper-downtown.glb` — tall downtown skyscraper landmark for city centres
- [x] Skyscraper art deco — `34-urban-life-gta-style-locations/skyscraper-art-deco.glb` — stepped art deco skyscraper for classic city skylines
- [x] Skyscraper glass — `34-urban-life-gta-style-locations/skyscraper-glass.glb` — glass curtain-wall mirror tower for modern downtowns
- [x] Skyscraper construction — `34-urban-life-gta-style-locations/skyscraper-construction.glb` — unfinished steel frame tower for construction skylines
- [x] Landmark bridge tower — `34-urban-life-gta-style-locations/landmark-bridge-tower.glb` — suspension bridge tower landmark for city waterfronts
- [x] City hall — `34-urban-life-gta-style-locations/city-hall.glb` — civic city hall building for municipal plazas
- [x] Stock exchange — `34-urban-life-gta-style-locations/stock-exchange.glb` — columned stock exchange building for financial districts
- [x] Courthouse steps — `34-urban-life-gta-style-locations/courthouse-steps.glb` — wide stone steps in front of a courthouse
- [x] Prison tower tall — `34-urban-life-gta-style-locations/prison-tower-tall.glb` — tall prison guard tower for prison and city scenes
- [x] Radio tower downtown — `34-urban-life-gta-style-locations/radio-tower-downtown.glb` — rooftop broadcast mast on a downtown building
- [x] Ferry building — `34-urban-life-gta-style-locations/ferry-building.glb` — clock tower ferry terminal building for harbour fronts

### Boardwalk and beach

- [x] Pier arcade — `34-urban-life-gta-style-locations/pier-arcade.glb` — boardwalk arcade building with storefronts for seaside piers
- [x] Boardwalk tile — `34-urban-life-gta-style-locations/boardwalk-tile.glb` — wooden plank tile for boardwalk walkways
- [x] Boardwalk stand — `34-urban-life-gta-style-locations/boardwalk-stand.glb` — snack stand kiosk along a boardwalk
- [x] Boardwalk railing — `34-urban-life-gta-style-locations/boardwalk-railing.glb` — wooden boardwalk railing along the promenade
- [x] Beach hut — `34-urban-life-gta-style-locations/beach-hut.glb` — small wooden beach hut for sandy beach scenes
- [x] Beach shower — `34-urban-life-gta-style-locations/beach-shower.glb` — outdoor beach shower post for shower stations
- [x] Beach volleyball net — `34-urban-life-gta-style-locations/beach-volleyball-net.glb` — volleyball net on sand for beach sports
- [x] Beach lifeguard station — `34-urban-life-gta-style-locations/beach-lifeguard-station.glb` — lifeguard tower on a beach
- [x] Beach flag — `34-urban-life-gta-style-locations/beach-flag.glb` — warning flag on a pole for beach safety zones
- [x] Surf board rack — `34-urban-life-gta-style-locations/surf-board-rack.glb` — rack holding surfboards on a beach or pier
- [x] Surfboard — `34-urban-life-gta-style-locations/surfboard.glb` — single surfboard prop for beach scenes
- [x] Beach chair — `34-urban-life-gta-style-locations/beach-chair.glb` — folding beach chair for sunbathing spots
- [x] Beach cooler — `34-urban-life-gta-style-locations/beach-cooler.glb` — cool box for beach picnics
- [x] Tiki bar — `34-urban-life-gta-style-locations/tiki-bar.glb` — thatched tiki bar for beach and resort scenes

### Pier and marina

- [x] Pier — `34-urban-life-gta-style-locations/pier.glb` — wooden pier structure reaching into the sea
- [x] Pier fishing rod holder — `34-urban-life-gta-style-locations/pier-fishing-rod-holder.glb` — rod rack for anglers on a pier
- [x] Pier bench — `34-urban-life-gta-style-locations/pier-bench.glb` — wooden bench along a pier
- [x] Fish and chip shop — `34-urban-life-gta-style-locations/fish-and-chip-shop.glb` — seaside fish and chip shop for harbour fronts
- [x] Fishing shop — `34-urban-life-gta-style-locations/fishing-shop.glb` — tackle shop with rods and nets for harbour towns
- [x] Boat shop — `34-urban-life-gta-style-locations/boat-shop.glb` — boat chandler shop for marinas
- [x] Marina office — `34-urban-life-gta-style-locations/marina-office.glb` — small harbour office hut at a marina
- [x] Marina fuel dock — `34-urban-life-gta-style-locations/marina-fuel-dock.glb` — fuel pier for refuelling boats at a marina
- [x] Marina slip — `34-urban-life-gta-style-locations/marina-slip.glb` — wooden dock slip for mooring a boat
- [x] Boat lift — `34-urban-life-gta-style-locations/boat-lift.glb` — boat hoist lifting a boat out of the water
- [x] Boat storage rack — `34-urban-life-gta-style-locations/boat-storage-rack.glb` — dry stack rack storing boats at a marina

## 35. INDUSTRIAL & MILITARY EXTRAS (BUILDINGS)

### Automotive and electronics factories

- [x] Car factory shell — `35-industrial-military-extras/car-factory-shell.glb` — large assembly hall shell for a car factory
- [x] Car factory line — `35-industrial-military-extras/car-factory-line.glb` — assembly line conveyor with chassis for car plants
- [x] Car factory robot — `35-industrial-military-extras/car-factory-robot.glb` — welding robot arm for automotive assembly lines
- [x] Car factory car body — `35-industrial-military-extras/car-factory-car-body.glb` — raw car body shell on the assembly line
- [x] Car factory engine cradle — `35-industrial-military-extras/car-factory-engine-cradle.glb` — engine cradle jig on a car production line
- [x] Car factory paint line — `35-industrial-military-extras/car-factory-paint-line.glb` — enclosed paint tunnel for car paint shops
- [x] Electronics factory line — `35-industrial-military-extras/electronics-factory-line.glb` — PCB assembly line with conveyor for electronics plants

### Textile and drinks production

- [x] Textile mill — `35-industrial-military-extras/textile-mill.glb` — brick textile mill building for cloth production scenes
- [x] Textile loom — `35-industrial-military-extras/textile-loom.glb` — weaving loom machine for textile mill interiors
- [x] Textile spool — `35-industrial-military-extras/textile-spool.glb` — thread spool prop for textile production scenes
- [x] Food factory line — `35-industrial-military-extras/food-factory-line.glb` — packaging line conveyor for food processing plants
- [x] Bottling plant — `35-industrial-military-extras/bottling-plant.glb` — bottling line with bottles for drinks plants

### Breweries and distilleries

- [x] Brewery — `35-industrial-military-extras/brewery.glb` — brick brewery building with tanks for industrial districts
- [x] Brewery tank — `35-industrial-military-extras/brewery-tank.glb` — brewing vessel for brewery interiors
- [x] Brewery keg stack — `35-industrial-military-extras/brewery-keg-stack.glb` — stack of beer kegs in a brewery yard
- [x] Distillery — `35-industrial-military-extras/distillery.glb` — distillery building for spirit production scenes
- [x] Distillery still — `35-industrial-military-extras/distillery-still.glb` — copper pot still for distillery interiors

### Cement, steel and glass works

- [x] Cement plant — `35-industrial-military-extras/cement-plant.glb` — cement works block for heavy industry zones
- [x] Cement kiln — `35-industrial-military-extras/cement-kiln.glb` — rotary kiln drum for cement plants
- [x] Cement silo — `35-industrial-military-extras/cement-silo.glb` — tall cement silo beside a plant
- [x] Steel mill — `35-industrial-military-extras/steel-mill.glb` — steel works hall for heavy industrial districts
- [x] Steel crucible — `35-industrial-military-extras/steel-crucible.glb` — steel ladle crucible for foundries and steel mills
- [x] Foundry — `35-industrial-military-extras/foundry.glb` — foundry hall for metal casting scenes
- [x] Foundry mould — `35-industrial-military-extras/foundry-mould.glb` — casting mould box for foundry floors
- [x] Glass factory — `35-industrial-military-extras/glass-factory.glb` — glassworks furnace hall for industrial zones

### Paper, bricks and plastics

- [x] Paper mill — `35-industrial-military-extras/paper-mill.glb` — pulp mill building for riverside industry
- [x] Paper roll — `35-industrial-military-extras/paper-roll.glb` — jumbo paper reel for paper mill scenes
- [x] Pulp pile — `35-industrial-military-extras/pulp-pile.glb` — wood chip pile in a paper mill yard
- [x] Brick factory — `35-industrial-military-extras/brick-factory.glb` — brickworks building with drying sheds
- [x] Brick kiln — `35-industrial-military-extras/brick-kiln.glb` — tunnel kiln for brick production
- [x] Brick stack — `35-industrial-military-extras/brick-stack.glb` — stacked brick pallets in a brickyard
- [x] Tile factory — `35-industrial-military-extras/tile-factory.glb` — ceramic tile works hall for industrial zones
- [x] Plastic factory — `35-industrial-military-extras/plastic-factory.glb` — plastic injection hall for manufacturing districts
- [x] Plastic granule silo — `35-industrial-military-extras/plastic-granule-silo.glb` — plastic granule storage silo beside a plant

### Chemical and explosives plants

- [x] Chemical plant — `35-industrial-military-extras/chemical-plant.glb` — chemical works with pipe racks for refinery districts
- [x] Chemical reactor tower — `35-industrial-military-extras/chemical-reactor-tower.glb` — tall reactor column for chemical plants
- [x] Chemical storage sphere — `35-industrial-military-extras/chemical-storage-sphere.glb` — spherical pressure storage tank for chemical plants
- [x] Fertiliser plant — `35-industrial-military-extras/fertiliser-plant.glb` — fertiliser production plant for industrial outskirts
- [x] Fertiliser bag stack — `35-industrial-military-extras/fertiliser-bag-stack.glb` — stacked fertiliser sacks in a storage yard
- [x] Fireworks factory — `35-industrial-military-extras/fireworks-factory.glb` — small fireworks factory shed for back-lot industry
- [x] Fireworks crate — `35-industrial-military-extras/fireworks-crate.glb` — sealed fireworks crate prop for fireworks scenes
- [x] Gunpowder-free storage shed — `35-industrial-military-extras/gunpowder-free-storage-shed.glb` — empty storage shed for factory compounds

### Mills and food processing

- [x] Mill wheel — `35-industrial-military-extras/mill-wheel.glb` — wooden waterwheel on a mill wall
- [x] Water mill sluice — `35-industrial-military-extras/water-mill-sluice.glb` — wooden sluice gate feeding a mill wheel
- [x] Flour mill — `35-industrial-military-extras/flour-mill.glb` — old stone flour mill building for rural towns
- [x] Flour sack stack — `35-industrial-military-extras/flour-sack-stack.glb` — stacked flour sacks in a mill or bakery yard
- [x] Sugar refinery — `35-industrial-military-extras/sugar-refinery.glb` — sugar refinery block for port and industrial scenes
- [x] Cannery — `35-industrial-military-extras/cannery.glb` — fish cannery building for harbour industry
- [x] Slaughterhouse — `35-industrial-military-extras/slaughterhouse.glb` — abattoir building for industrial outskirts
- [x] Meat hook rail — `35-industrial-military-extras/meat-hook-rail.glb` — overhead meat hook rail for slaughterhouse interiors
- [x] Cold store — `35-industrial-military-extras/cold-store.glb` — cold store warehouse with insulated doors
- [x] Ice factory — `35-industrial-military-extras/ice-factory.glb` — ice plant building for industrial harbour scenes
- [x] Ice block stack — `35-industrial-military-extras/ice-block-stack.glb` — stack of ice blocks outside an ice factory

### Leather, dye and soap works

- [x] Tannery — `35-industrial-military-extras/tannery.glb` — leather works building for riverside industry
- [x] Tannery vat — `35-industrial-military-extras/tannery-vat.glb` — tanning vat for tannery interiors
- [x] Dye works — `35-industrial-military-extras/dye-works.glb` — dye house building for old industrial districts
- [x] Dye vat — `35-industrial-military-extras/dye-vat.glb` — colour dye vat for dye works interiors
- [x] Soap factory — `35-industrial-military-extras/soap-factory.glb` — soap factory building with storage tanks

### Craft workshops

- [x] Candle workshop — `35-industrial-military-extras/candle-workshop.glb` — small candle making workshop for craft quarters
- [x] Pottery workshop — `35-industrial-military-extras/pottery-workshop.glb` — pottery kiln shed for craft scenes
- [x] Pottery wheel — `35-industrial-military-extras/pottery-wheel.glb` — potter wheel for pottery workshop interiors
- [x] Pottery kiln — `35-industrial-military-extras/pottery-kiln.glb` — pottery kiln for ceramics workshops
- [x] Glassblowing furnace — `35-industrial-military-extras/glassblowing-furnace.glb` — glassblowing furnace for glass craft workshops
- [x] Blacksmith workshop — `35-industrial-military-extras/blacksmith-workshop.glb` — smithy with forge and anvil for old towns
- [x] Carpentry workshop — `35-industrial-military-extras/carpentry-workshop.glb` — timber workshop shed for towns and farms
- [x] Carpentry bench — `35-industrial-military-extras/carpentry-bench.glb` — workbench for carpentry interiors
- [x] Saw pit — `35-industrial-military-extras/saw-pit.glb` — pit saw frame for timber yards
- [x] Boat workshop — `35-industrial-military-extras/boat-workshop.glb` — boatyard shed for coastal towns
- [x] Wagon workshop — `35-industrial-military-extras/wagon-workshop.glb` — cart shed workshop for rural towns
- [x] Locksmith shop — `35-industrial-military-extras/locksmith-shop.glb` — small locksmith key shop for urban streets
- [x] Watch shop — `35-industrial-military-extras/watch-shop.glb` — clock repair shop front for old town streets

### Print and communications workshops

- [x] Print shop old — `35-industrial-military-extras/print-shop-old.glb` — old letterpress print shop for town streets
- [x] Printing press — `35-industrial-military-extras/printing-press.glb` — letterpress printing machine for print shop interiors
- [x] Newspaper office — `35-industrial-military-extras/newspaper-office.glb` — newspaper press room office for town scenes
- [x] Telegraph office — `35-industrial-military-extras/telegraph-office.glb` — old telegraph office for period town scenes

### Railway and aviation works

- [x] Railway workshop — `35-industrial-military-extras/railway-workshop.glb` — railway repair hall with tracks for depots
- [x] Aircraft factory — `35-industrial-military-extras/aircraft-factory.glb` — plane factory hangar for aviation industry scenes
- [x] Aircraft wing jig — `35-industrial-military-extras/aircraft-wing-jig.glb` — wing assembly jig for aircraft factories

### Shipyard

- [x] Shipyard hull block — `35-industrial-military-extras/shipyard-hull-block.glb` — prefabricated hull section in a shipyard
- [x] Shipyard crane — `35-industrial-military-extras/shipyard-crane.glb` — gantry crane straddling a shipyard slipway
- [x] Shipyard hall — `35-industrial-military-extras/shipyard-hall.glb` — shipyard building hall with slipway

### Space launch facilities

- [x] Rocket launch pad — `35-industrial-military-extras/rocket-launch-pad.glb` — launch pad with flame trench for spaceports
- [x] Rocket gantry — `35-industrial-military-extras/rocket-gantry.glb` — service tower beside a rocket on the pad
- [x] Rocket assembly hall — `35-industrial-military-extras/rocket-assembly-hall.glb` — high bay vertical assembly building for rockets
- [x] Rocket engine test stand — `35-industrial-military-extras/rocket-engine-test-stand.glb` — rocket engine test stand for space centre grounds
- [x] Launch control bunker — `35-industrial-military-extras/launch-control-bunker.glb` — concrete blockhouse for launch operations
- [x] Space centre building — `35-industrial-military-extras/space-centre-building.glb` — space centre headquarters building for spaceport complexes
- [x] Satellite dish array — `35-industrial-military-extras/satellite-dish-array.glb` — field of satellite dishes for space centre grounds
- [x] Hangar space shuttle — `35-industrial-military-extras/hangar-space-shuttle.glb` — large hangar for shuttles and heavy lifters

### Mission control

- [x] Mission control room shell — `35-industrial-military-extras/mission-control-room-shell.glb` — consoles room shell for mission control interiors
- [x] Mission control console — `35-industrial-military-extras/mission-control-console.glb` — row of control desks for mission control rooms
- [x] Giant wall screen — `35-industrial-military-extras/giant-wall-screen.glb` — giant wall display screen for mission control rooms

## 36. VEHICLE WRECKS & ABANDONED ZONES

### Abandoned vehicles

- [x] Abandoned rusted sedan — `36-vehicle-wrecks-abandoned/abandoned-rusted-sedan.glb` — rusted sedan left on flat tyres for abandoned zones
- [x] Abandoned stripped pickup — `36-vehicle-wrecks-abandoned/abandoned-stripped-pickup.glb` — pickup missing wheels and panels for wasteland yards
- [x] Abandoned delivery van — `36-vehicle-wrecks-abandoned/abandoned-delivery-van.glb` — forgotten van with open rear doors for derelict streets
- [x] Abandoned cargo truck — `36-vehicle-wrecks-abandoned/abandoned-cargo-truck.glb` — dusty freight truck left on a deserted road
- [x] Abandoned semi trailer — `36-vehicle-wrecks-abandoned/abandoned-semi-trailer.glb` — detached trailer left behind for truck graveyards
- [x] Abandoned coach — `36-vehicle-wrecks-abandoned/abandoned-coach.glb` — empty coach with broken windows for deserted highways
- [x] Abandoned car on blocks — `36-vehicle-wrecks-abandoned/abandoned-car-on-blocks.glb` — wheelless car resting on blocks for derelict lots
- [x] Overgrown car wreck — `36-vehicle-wrecks-abandoned/overgrown-car-wreck.glb` — car swallowed by weeds for long-abandoned areas

### Burning wrecks

- [x] Burning sedan wreck — `36-vehicle-wrecks-abandoned/burning-sedan-wreck.glb` — sedan on fire for fresh combat or riot scenes
- [x] Burning van wreck — `36-vehicle-wrecks-abandoned/burning-van-wreck.glb` — van on fire blocking a street
- [x] Burning truck wreck — `36-vehicle-wrecks-abandoned/burning-truck-wreck.glb` — freight truck with flaming cab and cargo
- [x] Burning bus wreck — `36-vehicle-wrecks-abandoned/burning-bus-wreck.glb` — bus on fire as a large street obstacle
- [x] Burning military truck wreck — `36-vehicle-wrecks-abandoned/burning-military-truck-wreck.glb` — army truck on fire after an ambush
- [x] Smouldering car hulk — `36-vehicle-wrecks-abandoned/smouldering-car-hulk.glb` — burnt-out car with embers for the aftermath of a fire

### Exploded wrecks

- [x] Exploded sedan shell — `36-vehicle-wrecks-abandoned/exploded-sedan-shell.glb` — car torn open by a blast for bombed streets
- [x] Exploded SUV shell — `36-vehicle-wrecks-abandoned/exploded-suv-shell.glb` — blown-apart off-road car for combat zones
- [x] Exploded truck cab — `36-vehicle-wrecks-abandoned/exploded-truck-cab.glb` — split truck cab after a direct hit
- [x] Exploded tanker wreck — `36-vehicle-wrecks-abandoned/exploded-tanker-wreck.glb` — ruptured fuel tanker for large blast sites
- [x] Exploded military truck wreck — `36-vehicle-wrecks-abandoned/exploded-military-truck-wreck.glb` — army transport destroyed by a mine
- [x] Flipped exploded car — `36-vehicle-wrecks-abandoned/flipped-exploded-car.glb` — car thrown on its roof by an explosion

### Scattered vehicle parts

- [x] Torn-off car door — `36-vehicle-wrecks-abandoned/torn-off-car-door.glb` — loose door lying on the road
- [x] Torn-off car hood — `36-vehicle-wrecks-abandoned/torn-off-car-hood.glb` — bent hood thrown clear of a wreck
- [x] Torn-off bumper — `36-vehicle-wrecks-abandoned/torn-off-bumper.glb` — broken bumper on the asphalt
- [x] Detached vehicle wheel — `36-vehicle-wrecks-abandoned/detached-vehicle-wheel.glb` — single wheel lying near a wreck
- [x] Burnt tyre remains — `36-vehicle-wrecks-abandoned/burnt-tyre-remains.glb` — charred tyre with exposed wire
- [x] Ripped-out car seat — `36-vehicle-wrecks-abandoned/ripped-out-car-seat.glb` — seat thrown out of a destroyed cabin
- [x] Loose engine block — `36-vehicle-wrecks-abandoned/loose-engine-block.glb` — engine block torn from a chassis
- [x] Broken axle with wheel — `36-vehicle-wrecks-abandoned/broken-axle-with-wheel.glb` — snapped axle for blast sites
- [x] Detached truck wheel pair — `36-vehicle-wrecks-abandoned/detached-truck-wheel-pair.glb` — twin truck wheels torn from an axle
- [x] Vehicle metal fragment scatter — `36-vehicle-wrecks-abandoned/vehicle-metal-fragment-scatter.glb` — small twisted metal pieces spread around an explosion
- [x] Vehicle glass shard scatter — `36-vehicle-wrecks-abandoned/vehicle-glass-shard-scatter.glb` — broken auto glass covering the ground
- [x] Spilled truck cargo — `36-vehicle-wrecks-abandoned/spilled-truck-cargo.glb` — crates and boxes fallen from a wrecked truck
- [x] Vehicle fuel fire patch — `36-vehicle-wrecks-abandoned/vehicle-fuel-fire-patch.glb` — burning puddle of leaked fuel
- [x] Vehicle scorch mark decal — `36-vehicle-wrecks-abandoned/vehicle-scorch-mark-decal.glb` — blackened ground under a burnt vehicle

### Zone set pieces

- [x] Highway pile-up — `36-vehicle-wrecks-abandoned/highway-pile-up.glb` — cluster of crashed cars blocking a road
- [x] Wreck barricade — `36-vehicle-wrecks-abandoned/wreck-barricade.glb` — stacked wrecks used as a makeshift roadblock
- [x] Ambushed convoy segment — `36-vehicle-wrecks-abandoned/ambushed-convoy-segment.glb` — line of destroyed trucks for ambush scenes

## 37. CRIME SCENES & FORENSICS

### Shot-up vehicles

- [x] Bullet-riddled sedan — `37-crime-scenes-forensics/bullet-riddled-sedan.glb` — sedan covered in bullet holes with shattered glass
- [x] Bullet-riddled SUV — `37-crime-scenes-forensics/bullet-riddled-suv.glb` — off-road car shot up after an ambush
- [x] Bullet-riddled van — `37-crime-scenes-forensics/bullet-riddled-van.glb` — van pierced along its side panels
- [x] Bullet-riddled police car — `37-crime-scenes-forensics/bullet-riddled-police-car.glb` — patrol car shot up with broken light bar
- [x] Bullet-riddled truck cab — `37-crime-scenes-forensics/bullet-riddled-truck-cab.glb` — truck cab with holed windscreen and doors
- [x] Sealed car with slumped driver — `37-crime-scenes-forensics/sealed-car-with-slumped-driver.glb` — taped-off car with a victim slumped over the wheel and blood stains
- [x] Sealed car with passenger victim — `37-crime-scenes-forensics/sealed-car-with-passenger-victim.glb` — taped-off car with a body in the passenger seat

### Victims and traces

- [x] Covered body under sheet — `37-crime-scenes-forensics/covered-body-under-sheet.glb` — sheet-covered victim on the ground
- [x] Zipped body bag — `37-crime-scenes-forensics/zipped-body-bag.glb` — closed body bag awaiting transport
- [x] Chalk body outline — `37-crime-scenes-forensics/chalk-body-outline.glb` — chalk outline marking where a victim lay
- [x] Blood pool decal — `37-crime-scenes-forensics/blood-pool-decal.glb` — dark pool of blood on the ground
- [x] Blood splatter decal — `37-crime-scenes-forensics/blood-splatter-decal.glb` — splatter for walls and vehicle panels
- [x] Blood drag trail — `37-crime-scenes-forensics/blood-drag-trail.glb` — smeared trail leading away from a scene
- [x] Bullet casing scatter — `37-crime-scenes-forensics/bullet-casing-scatter.glb` — spent casings around a shooting
- [x] Bullet hole decal cluster — `37-crime-scenes-forensics/bullet-hole-decal-cluster.glb` — bullet impacts for walls and doors

### Forensic equipment

- [x] Police tape line — `37-crime-scenes-forensics/police-tape-line.glb` — stretched cordon tape on posts
- [x] Forensic evidence markers — `37-crime-scenes-forensics/forensic-evidence-markers.glb` — numbered markers placed beside clues
- [x] Forensic tent — `37-crime-scenes-forensics/forensic-tent.glb` — white tent shielding a victim
- [x] Forensic privacy screen — `37-crime-scenes-forensics/forensic-privacy-screen.glb` — folding screen hiding a scene from view
- [x] Forensic field case — `37-crime-scenes-forensics/forensic-field-case.glb` — open kit with swabs and bags
- [x] Forensic evidence table — `37-crime-scenes-forensics/forensic-evidence-table.glb` — folding table with sealed evidence bags
- [x] Forensic camera tripod — `37-crime-scenes-forensics/forensic-camera-tripod.glb` — scene photography camera on a tripod
- [x] Forensic floodlight — `37-crime-scenes-forensics/forensic-floodlight.glb` — portable work light for night investigations
- [x] Forensic stretcher — `37-crime-scenes-forensics/forensic-stretcher.glb` — wheeled stretcher for body removal
- [x] Coroner van — `37-crime-scenes-forensics/coroner-van.glb` — dark transport van for the morgue
- [x] Forensic lab van — `37-crime-scenes-forensics/forensic-lab-van.glb` — investigation team van with open rear doors

## 38. NIGHTLIFE & STRIP CLUBS

### Exterior

- [x] Strip club building — `38-nightlife-strip-clubs/strip-club-building.glb` — windowless street club with a neon frontage
- [x] Strip club neon sign — `38-nightlife-strip-clubs/strip-club-neon-sign.glb` — large neon roof sign for night streets
- [x] Strip club entrance canopy — `38-nightlife-strip-clubs/strip-club-entrance-canopy.glb` — awning and double doors for the front
- [x] Strip club pylon sign — `38-nightlife-strip-clubs/strip-club-pylon-sign.glb` — roadside sign on a tall post
- [x] Strip club bouncer podium — `38-nightlife-strip-clubs/strip-club-bouncer-podium.glb` — door staff stand by the entrance
- [x] Strip club queue rope — `38-nightlife-strip-clubs/strip-club-queue-rope.glb` — velvet rope posts for the queue

### Interior

- [x] Strip club pole stage — `38-nightlife-strip-clubs/strip-club-pole-stage.glb` — raised stage with a dance pole
- [x] Strip club runway stage — `38-nightlife-strip-clubs/strip-club-runway-stage.glb` — long catwalk stage with two poles
- [x] Strip club bar counter — `38-nightlife-strip-clubs/strip-club-bar-counter.glb` — back-lit bar for the club floor
- [x] Strip club VIP booth — `38-nightlife-strip-clubs/strip-club-vip-booth.glb` — curved sofa booth with low table
- [x] Strip club private room shell — `38-nightlife-strip-clubs/strip-club-private-room-shell.glb` — small curtained room shell
- [x] Strip club DJ booth — `38-nightlife-strip-clubs/strip-club-dj-booth.glb` — raised booth with decks
- [x] Strip club stage curtain — `38-nightlife-strip-clubs/strip-club-stage-curtain.glb` — heavy curtain backing the stage
- [x] Strip club light rig — `38-nightlife-strip-clubs/strip-club-light-rig.glb` — coloured spot truss above the stage
- [x] Strip club tip bucket — `38-nightlife-strip-clubs/strip-club-tip-bucket.glb` — stage-side bucket with banknotes
- [x] Strip club dressing mirror — `38-nightlife-strip-clubs/strip-club-dressing-mirror.glb` — lit make-up table for the backstage
