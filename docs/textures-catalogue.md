# Texture production catalogue — Pixelated Military Realism

> **Active tracking list.** This file is the canonical checklist of every
> texture to produce, driven by the production rules in
> [`texture-production-rules.md`](texture-production-rules.md). Produce the
> textures one at a time, in category order, and tick an entry only once its
> file exists at the listed path and has been verified (resolution, format,
> readability). No code references these paths yet.

- Art direction: Pixelated Military Realism
- Target resolution: 128×128 px
- Format: PNG
- Entries: 286 textures + 8 technical maps (to evaluate against the rendering pipeline)
- Target directory: `public/assets/textures/` (see `docs/asset-pipeline.md`)
- File naming: `public/assets/textures/<category>/<texture-slug>.png`, English kebab-case and ASCII
- Production tool: Blockbench (native texture and pixel editing), one texture at a time, 128×128 px, seamless when the material repeats

Statuses: `[ ]` to do · `[x]` done and verified. Variants listed separately are distinct textures. Produce them one by one, in category order.

Every entry ends with a short use case saying what the texture is for and where it is used in game: `- [x] Name — `path` — short use case`. The sync script (`npm run textures:issue`) refuses to run when one is missing, and the tracking issue (#27) shows it next to the preview, the name and the status.

## Progress

| Category           | Done | Total |
| ------------------ | ---- | ----- |
| TERRAIN            | 30   | 30    |
| CONCRETE MASONRY   | 27   | 27    |
| WOOD               | 18   | 18    |
| METALS             | 24   | 24    |
| ROADS URBAN        | 21   | 21    |
| VEGETATION         | 21   | 21    |
| SOFT TEXTILES      | 21   | 21    |
| INDUSTRIAL         | 16   | 16    |
| INTERIOR           | 19   | 19    |
| MILITARY           | 16   | 16    |
| SIGNAGE DECORATION | 20   | 20    |
| WATER LIQUIDS      | 13   | 13    |
| WEAR DAMAGE DECALS | 22   | 22    |
| EMISSIVE EFFECTS   | 18   | 18    |
| TECHNICAL MAPS     | 8    | 8     |

## TERRAIN

- [x] Green grass — `01-terrain/green-grass.png` — Fields, parks and roadside ground cover
- [x] Dry grass — `01-terrain/dry-grass.png` — Dry savanna and late-summer hills
- [x] Dark grass — `01-terrain/dark-grass.png` — Shaded forest edges and undergrowth
- [x] Natural soil — `01-terrain/natural-soil.png` — Ploughed fields and bare ground
- [x] Dry soil — `01-terrain/dry-soil.png` — Arid fields and dusty tracks
- [x] Wet soil — `01-terrain/wet-soil.png` — Rain-soaked ground and field margins
- [x] Cracked soil — `01-terrain/cracked-soil.png` — Drought ground and dried mud flats
- [x] Mud — `01-terrain/mud.png` — Battlefield mud, shell holes and tracks
- [x] Light sand — `01-terrain/light-sand.png` — Beaches, dunes and bright desert flats
- [x] Dark sand — `01-terrain/dark-sand.png` — Volcanic beaches and dark desert ground
- [x] Wet sand — `01-terrain/wet-sand.png` — Tidal shoreline and waterline sand
- [x] Fine gravel — `01-terrain/fine-gravel.png` — Paths, shoulders and courtyards
- [x] Coarse gravel — `01-terrain/coarse-gravel.png` — Driveways, road shoulders and rubble
- [x] Grey rock — `01-terrain/grey-rock.png` — Cliffs, boulders and quarried faces
- [x] Dark rock — `01-terrain/dark-rock.png` — Shadowed cliffs and basalt outcrops
- [x] Volcanic rock — `01-terrain/volcanic-rock.png` — Lava fields and scorched slopes
- [x] Limestone — `01-terrain/limestone.png` — Quarry walls, cliffs and stone buildings
- [x] Eroded stone — `01-terrain/eroded-stone.png` — Weathered cliffs and worn mountain paths
- [x] Forest floor — `01-terrain/forest-floor.png` — Woodland floor under trees and ferns
- [x] Leaf-covered ground — `01-terrain/leaf-covered-ground.png` — Autumn woodland floor and park trails
- [x] Swampy ground — `01-terrain/swampy-ground.png` — Bog, marsh and soggy lowlands
- [x] Snow-covered ground — `01-terrain/snow-covered-ground.png` — Winter fields and snow-blanketed slopes
- [x] Fresh snow — `01-terrain/fresh-snow.png` — Untouched snowfields and mountain tops
- [x] Dirty snow — `01-terrain/dirty-snow.png` — Trampled snow along roads and trenches
- [x] Ice — `01-terrain/ice.png` — Frozen lakes, rivers and icy paths
- [x] Cracked ice — `01-terrain/cracked-ice.png` — Thin lake ice and frozen puddles
- [x] Ashy ground — `01-terrain/ashy-ground.png` — Ash fields around battle-damaged areas
- [x] Burnt ground — `01-terrain/burnt-ground.png` — Scorched earth after fire or shelling
- [x] Desert ground — `01-terrain/desert-ground.png` — Arid desert plains and dunes
- [x] Rocky ground — `01-terrain/rocky-ground.png` — Scree, rubble slopes and rough terrain

## CONCRETE MASONRY

- [x] Fresh concrete — `02-concrete-masonry/fresh-concrete.png` — New-build walls, floors and bunkers
- [x] Raw concrete — `02-concrete-masonry/raw-concrete.png` — Unfinished poured slabs and pillars
- [x] Grey concrete — `02-concrete-masonry/grey-concrete.png` — Standard walls, floors and kerbs
- [x] Light concrete — `02-concrete-masonry/light-concrete.png` — Bright facades and modern floors
- [x] Dark concrete — `02-concrete-masonry/dark-concrete.png` — Foundations, bunkers and dark interiors
- [x] Weathered concrete — `02-concrete-masonry/weathered-concrete.png` — Old walls exposed to rain and wind
- [x] Cracked concrete — `02-concrete-masonry/cracked-concrete.png` — Damaged walls, floors and road slabs
- [x] Destroyed concrete — `02-concrete-masonry/destroyed-concrete.png` — Collapsed structures and rubble piles
- [x] Stained concrete — `02-concrete-masonry/stained-concrete.png` — Industrial walls with grime and leaks
- [x] Wet concrete — `02-concrete-masonry/wet-concrete.png` — Rain-soaked slabs and dockside surfaces
- [x] Mossy concrete — `02-concrete-masonry/mossy-concrete.png` — Damp garden walls and old foundations
- [x] Burnt concrete — `02-concrete-masonry/burnt-concrete.png` — Walls blackened by fire or blast
- [x] Industrial concrete — `02-concrete-masonry/industrial-concrete.png` — Factory floors, silos and plant structures
- [x] Reinforced concrete — `02-concrete-masonry/reinforced-concrete.png` — Bunker walls and load-bearing structures
- [x] Cinder block — `02-concrete-masonry/cinder-block.png` — Compound walls, sheds and partitions
- [x] Red brick — `02-concrete-masonry/red-brick.png` — Houses, chimneys and old town buildings
- [x] Old brick — `02-concrete-masonry/old-brick.png` — Aged warehouses and worn street walls
- [x] Destroyed brick — `02-concrete-masonry/destroyed-brick.png` — Bombed buildings and rubble walls
- [x] Painted brick — `02-concrete-masonry/painted-brick.png` — Renovated facades and interior brickwork
- [x] Building stone — `02-concrete-masonry/building-stone.png` — Stone houses, churches and walls
- [x] Dressed stone — `02-concrete-masonry/dressed-stone.png` — Facades, arches and decorative masonry
- [x] Old stone — `02-concrete-masonry/old-stone.png` — Ancient walls, castles and ruins
- [x] Cracked stone — `02-concrete-masonry/cracked-stone.png` — Damaged walls, ruins and quarry blocks
- [x] Mortar — `02-concrete-masonry/mortar.png` — Joint filler between bricks and stones
- [x] Wall render — `02-concrete-masonry/wall-render.png` — Coated exterior walls and building fronts
- [x] Plaster — `02-concrete-masonry/plaster.png` — Smooth interior and exterior wall finishes
- [x] Roughcast — `02-concrete-masonry/roughcast.png` — Rough pebble-dash facade walls

## WOOD

- [x] Light wood — `03-wood/light-wood.png` — Light furniture, crates and interior fittings
- [x] Dark wood — `03-wood/dark-wood.png` — Dark furniture, doors and panelling
- [x] Natural wood — `03-wood/natural-wood.png` — Unstained planks, beams and crates
- [x] Raw wood — `03-wood/raw-wood.png` — Unfinished timber and fresh lumber
- [x] Varnished wood — `03-wood/varnished-wood.png` — Polished floors, tables and rifle stocks
- [x] Painted wood — `03-wood/painted-wood.png` — Painted doors, shutters and fence boards
- [x] Weathered wood — `03-wood/weathered-wood.png` — Old barns, fences and outdoor decking
- [x] Wet wood — `03-wood/wet-wood.png` — Docks, rafts and rain-soaked planks
- [x] Rotten wood — `03-wood/rotten-wood.png` — Decayed sheds, swamp bridges and ruins
- [x] Burnt wood — `03-wood/burnt-wood.png` — Charred beams and fire-damaged structures
- [x] Cracked wood — `03-wood/cracked-wood.png` — Aged timber and stressed beams
- [x] Scratched wood — `03-wood/scratched-wood.png` — Worn floors, desks and duty furniture
- [x] Joined planks — `03-wood/joined-planks.png` — Floors, walls and crate panelling
- [x] Plywood — `03-wood/plywood.png` — Boarded windows, temporary walls and crates
- [x] OSB — `03-wood/osb.png` — Site hoardings, sheds and rough boarding
- [x] Pallet wood — `03-wood/pallet-wood.png` — Pallets, crates and makeshift barricades
- [x] Bark — `03-wood/bark.png` — Tree trunks and fallen logs
- [x] Driftwood — `03-wood/driftwood.png` — Beached logs and shore debris

## METALS

- [x] Raw steel — `04-metals/raw-steel.png` — Structural frames, plates and machinery
- [x] Brushed steel — `04-metals/brushed-steel.png` — Kitchen fittings, doors and railings
- [x] Polished steel — `04-metals/polished-steel.png` — Chrome trim, rails and clean metal parts
- [x] Dark steel — `04-metals/dark-steel.png` — Weapons, vehicles and heavy machinery
- [x] Industrial steel — `04-metals/industrial-steel.png` — Factory equipment, tanks and catwalks
- [x] Rusted steel — `04-metals/rusted-steel.png` — Wrecks, old fences and abandoned equipment
- [x] Painted steel — `04-metals/painted-steel.png` — Vehicle panels and painted metal hulls
- [x] Scratched steel — `04-metals/scratched-steel.png` — Worn doors, panels and high-traffic metal
- [x] Aluminium — `04-metals/aluminium.png` — Aircraft skins, cases and light fittings
- [x] Brushed aluminium — `04-metals/brushed-aluminium.png` — Aircraft panels and modern fittings
- [x] Iron — `04-metals/iron.png` — Gates, railings, radiators and old machines
- [x] Oxidised iron — `04-metals/oxidised-iron.png` — Old gates, pipes and abandoned machinery
- [x] Copper — `04-metals/copper.png` — Pipes, wiring and roof flashing
- [x] Oxidised copper — `04-metals/oxidised-copper.png` — Old roofing and weathered pipework
- [x] Brass — `04-metals/brass.png` — Fittings, ammo casings and valves
- [x] Zinc — `04-metals/zinc.png` — Roofing, bins and galvanised parts
- [x] Sheet metal — `04-metals/sheet-metal.png` — Shed walls, panels and vehicle bodies
- [x] Corrugated sheet — `04-metals/corrugated-sheet.png` — Shanty roofs, hangars and fence panels
- [x] Rusted sheet — `04-metals/rusted-sheet.png` — Old roofs, sheds and wrecks
- [x] Perforated metal — `04-metals/perforated-metal.png` — Vents, grilles and machinery guards
- [x] Wire mesh — `04-metals/wire-mesh.png` — Fences, cages and window bars
- [x] Anti-slip plate — `04-metals/anti-slip-plate.png` — Ramps, walkways and tank decking
- [x] Burnt metal — `04-metals/burnt-metal.png` — Wrecked vehicles and fire-damaged plates
- [x] Dented metal — `04-metals/dented-metal.png` — Battle-damaged panels and old doors

## ROADS URBAN

- [x] Fresh asphalt — `05-roads-urban/fresh-asphalt.png` — New roads, car parks and hangars
- [x] Old asphalt — `05-roads-urban/old-asphalt.png` — Worn streets and aged road surfaces
- [x] Cracked asphalt — `05-roads-urban/cracked-asphalt.png` — Neglected roads and damaged pavement
- [x] Repaired asphalt — `05-roads-urban/repaired-asphalt.png` — Patched streets and road repair strips
- [x] Bitumen — `05-roads-urban/bitumen.png` — Tar seams, sealing strips and patch edges
- [x] Dusty road — `05-roads-urban/dusty-road.png` — Dry dirt roads and desert tracks
- [x] Wet road — `05-roads-urban/wet-road.png` — Rain-soaked streets and tarmac puddles
- [x] Snowy road — `05-roads-urban/snowy-road.png` — Winter streets with slush and ice
- [x] White road marking — `05-roads-urban/white-road-marking.png` — Lane borders, stop lines and arrows
- [x] Yellow road marking — `05-roads-urban/yellow-road-marking.png` — Centre lines and no-parking zones
- [x] Pedestrian crossing — `05-roads-urban/pedestrian-crossing.png` — Zebra crossings and school zones
- [x] Dashed line — `05-roads-urban/dashed-line.png` — Lane dividers along roads
- [x] Solid line — `05-roads-urban/solid-line.png` — Road edges and one-way lane borders
- [x] Concrete sidewalk — `05-roads-urban/concrete-sidewalk.png` — Pavements along streets and buildings
- [x] Cobblestones — `05-roads-urban/cobblestones.png` — Old town streets and historic alleys
- [x] Urban paving slabs — `05-roads-urban/urban-paving-slabs.png` — Plazas, sidewalks and courtyards
- [x] Sidewalk kerbs — `05-roads-urban/sidewalk-kerbs.png` — Street edges and raised pavement borders
- [x] Manhole cover — `05-roads-urban/manhole-cover.png` — Street drains and utility access covers
- [x] Drain grate — `05-roads-urban/drain-grate.png` — Gutter drains and storm outlets
- [x] Parking surface — `05-roads-urban/parking-surface.png` — Parking bays and depot lanes
- [x] Worn road paint — `05-roads-urban/worn-road-paint.png` — Faded markings on busy streets

## VEGETATION

- [x] Light green foliage — `06-vegetation/light-green-foliage.png` — Tree crowns and hedges in spring and summer
- [x] Dark green foliage — `06-vegetation/dark-green-foliage.png` — Dense forest canopies and shaded bushes
- [x] Autumn foliage — `06-vegetation/autumn-foliage.png` — Autumn trees and seasonal maps
- [x] Dry foliage — `06-vegetation/dry-foliage.png` — Dry bushes, savanna and arid maps
- [x] Tropical foliage — `06-vegetation/tropical-foliage.png` — Jungle canopies and tropical maps
- [x] Dead foliage — `06-vegetation/dead-foliage.png` — Bare branches and devastated zones
- [x] Short grass — `06-vegetation/short-grass.png` — Lawns, meadows and field ground cover
- [x] Tall grass — `06-vegetation/tall-grass.png` — Fields, verges and concealed positions
- [x] Fern — `06-vegetation/fern.png` — Forest undergrowth and shaded slopes
- [x] Moss — `06-vegetation/moss.png` — Stone, tree trunks and damp ground
- [x] Lichen — `06-vegetation/lichen.png` — Old rock faces and weathered stone
- [x] Light bark — `06-vegetation/light-bark.png` — Birch and light tree trunks
- [x] Dark bark — `06-vegetation/dark-bark.png` — Oak, pine and dark tree trunks
- [x] Roots — `06-vegetation/roots.png` — Tree bases and exposed soil
- [x] Dead leaves — `06-vegetation/dead-leaves.png` — Woodland floor and roadside litter
- [x] Pine needles — `06-vegetation/pine-needles.png` — Conifer forest floor and pine cover
- [x] Wildflowers — `06-vegetation/wildflowers.png` — Meadows and roadside flower patches
- [x] Petals — `06-vegetation/petals.png` — Fallen petals and decorated ground
- [x] Mushrooms — `06-vegetation/mushrooms.png` — Forest floor details and cover
- [x] Reeds — `06-vegetation/reeds.png` — Marsh edges and waterline banks
- [x] Algae — `06-vegetation/algae.png` — Ponds, stagnant water and wet rocks

## SOFT TEXTILES

- [x] Military canvas — `07-soft-textiles/military-canvas.png` — Tents, sandbags and tarps
- [x] Tent canvas — `07-soft-textiles/tent-canvas.png` — Barracks tents and field shelters
- [x] Khaki fabric — `07-soft-textiles/khaki-fabric.png` — Uniforms, bags and covers
- [x] Beige fabric — `07-soft-textiles/beige-fabric.png` — Uniforms, awnings and light covers
- [x] Black fabric — `07-soft-textiles/black-fabric.png` — Bags, gloves and tactical gear
- [x] Forest camouflage — `07-soft-textiles/forest-camouflage.png` — Woodland uniforms and helmets
- [x] Desert camouflage — `07-soft-textiles/desert-camouflage.png` — Arid uniforms and veils
- [x] Urban camouflage — `07-soft-textiles/urban-camouflage.png` — City uniforms and gear
- [x] Snow camouflage — `07-soft-textiles/snow-camouflage.png` — Winter uniforms and covers
- [x] Nylon — `07-soft-textiles/nylon.png` — Jackets, straps and backpacks
- [x] Leather — `07-soft-textiles/leather.png` — Belts, holsters and boots
- [x] Worn leather — `07-soft-textiles/worn-leather.png` — Used boots, seats and straps
- [x] Rubber — `07-soft-textiles/rubber.png` — Tyre sidewalls, gaskets and boots
- [x] Rigid plastic — `07-soft-textiles/rigid-plastic.png` — Crates, cases and hard equipment
- [x] Matte plastic — `07-soft-textiles/matte-plastic.png` — Grip panels, magazines and tools
- [x] Glossy plastic — `07-soft-textiles/glossy-plastic.png` — Bottles, containers and casing
- [x] Military tarp — `07-soft-textiles/military-tarp.png` — Cargo covers and field shelters
- [x] Industrial tarp — `07-soft-textiles/industrial-tarp.png` — Covers on pallets, freight and machinery
- [x] Torn fabric — `07-soft-textiles/torn-fabric.png` — Battle-damaged uniforms and covers
- [x] Dusty fabric — `07-soft-textiles/dusty-fabric.png` — Field gear and arid-zone covers
- [x] Wet fabric — `07-soft-textiles/wet-fabric.png` — Rain-soaked tarps and uniforms

## INDUSTRIAL

- [x] Industrial plastic — `08-industrial/industrial-plastic.png` — Machine housings, tanks and panels
- [x] Industrial rubber — `08-industrial/industrial-rubber.png` — Conveyor belts, seals and hoses
- [x] Thermal insulation — `08-industrial/thermal-insulation.png` — Pipes, boilers and heated ducts
- [x] Anti-slip coating — `08-industrial/anti-slip-coating.png` — Walkways, ramps and workshop floors
- [x] Industrial paint — `08-industrial/industrial-paint.png` — Factory walls, beams and machine frames
- [x] Flaking paint — `08-industrial/flaking-paint.png` — Old walls, doors and neglected frames
- [x] Military paint — `08-industrial/military-paint.png` — Vehicle hulls, crates and equipment
- [x] Safety paint — `08-industrial/safety-paint.png` — Marked machinery, railings and posts
- [x] Galvanised coating — `08-industrial/galvanised-coating.png` — Fences, railings and ducting
- [x] Fibreglass — `08-industrial/fibreglass.png` — Boats, tanks and lightweight panels
- [x] Composite material — `08-industrial/composite-material.png` — Armour panels and modern vehicle parts
- [x] Carbon fibre — `08-industrial/carbon-fibre.png` — Racing parts and lightweight armour
- [x] Industrial ceramic — `08-industrial/industrial-ceramic.png` — Kilns, insulators and hard-wearing plates
- [x] Fireproof coating — `08-industrial/fireproof-coating.png` — Fire doors, bulkheads and ducts
- [x] Painted pipework — `08-industrial/painted-pipework.png` — Factory, refinery and bunker pipe runs
- [x] Pipe insulation — `08-industrial/pipe-insulation.png` — Exposed pipes in coolers and plants

## INTERIOR

- [x] White wall paint — `09-interior/white-wall-paint.png` — Clean rooms, corridors and offices
- [x] Grey wall paint — `09-interior/grey-wall-paint.png` — Utility rooms and industrial interiors
- [x] Beige wall paint — `09-interior/beige-wall-paint.png` — Living quarters and field offices
- [x] Green wall paint — `09-interior/green-wall-paint.png` — Garrisons, wards and older buildings
- [x] Wallpaper — `09-interior/wallpaper.png` — Apartments, halls and old rooms
- [x] Interior plaster — `09-interior/interior-plaster.png` — Worn interior walls and patched rooms
- [x] White tile — `09-interior/white-tile.png` — Bathrooms, kitchens and medical rooms
- [x] Grey tile — `09-interior/grey-tile.png` — Utility areas and shower rooms
- [x] Industrial tile — `09-interior/industrial-tile.png` — Factories, kitchens and clean areas
- [x] Light parquet — `09-interior/light-parquet.png` — Living rooms, halls and offices
- [x] Dark parquet — `09-interior/dark-parquet.png` — Studies, lounges and headquarters
- [x] Laminate flooring — `09-interior/laminate-flooring.png` — Offices, houses and corridors
- [x] Carpet — `09-interior/carpet.png` — Offices, lounges and HQ interiors
- [x] Linoleum — `09-interior/linoleum.png` — Kitchens, corridors and labs
- [x] PVC flooring — `09-interior/pvc-flooring.png` — Wards, labs and utility rooms
- [x] Industrial flooring — `09-interior/industrial-flooring.png` — Workshops and factory interiors
- [x] Acoustic ceiling — `09-interior/acoustic-ceiling.png` — Offices, classrooms and corridors
- [x] Concrete ceiling — `09-interior/concrete-ceiling.png` — Bunkers, basements and warehouses
- [x] Metal wall cladding — `09-interior/metal-wall-cladding.png` — Hangars, workshops and clean rooms

## MILITARY

- [x] Woodland camouflage — `10-military/woodland-camouflage.png` — Vehicles and crates in temperate forests
- [x] Desert camouflage — `10-military/desert-camouflage.png` — Vehicles and gear in arid zones
- [x] Urban camouflage — `10-military/urban-camouflage.png` — City vehicles and street cover
- [x] Snow camouflage — `10-military/snow-camouflage.png` — Winter vehicles and equipment
- [x] Olive green paint — `10-military/olive-green-paint.png` — Military vehicles, crates and weapons
- [x] Matte military paint — `10-military/matte-military-paint.png` — Low-glare vehicle hulls and gear
- [x] Worn military paint — `10-military/worn-military-paint.png` — Old vehicles and used crates
- [x] Military markings — `10-military/military-markings.png` — Vehicle sides, crates and structures
- [x] Vehicle markings — `10-military/vehicle-markings.png` — Stencils on tanks, trucks and jeeps
- [x] Tactical numbers — `10-military/tactical-numbers.png` — Unit numbering on gear and vehicles
- [x] Military insignia — `10-military/military-insignia.png` — Uniform, crate and vehicle markings
- [x] Base signage — `10-military/base-signage.png` — Base gates, buildings and directions
- [x] Crate markings — `10-military/crate-markings.png` — Stencils on military crates and boxes
- [x] Container markings — `10-military/container-markings.png` — Shipping containers and supply pods
- [x] Hazard markings — `10-military/hazard-markings.png` — Danger zones, tanks and weapon lockers
- [x] Safety stripes — `10-military/safety-stripes.png` — Railings, edges and hazard areas

## SIGNAGE DECORATION

- [x] Road signs — `11-signage-decoration/road-signs.png` — Speed limits, stop and warning signs
- [x] Directional signs — `11-signage-decoration/directional-signs.png` — Street directions and wayfinding
- [x] Hazard signs — `11-signage-decoration/hazard-signs.png` — Danger warnings on doors and tanks
- [x] Prohibition signs — `11-signage-decoration/prohibition-signs.png` — Restricted and no-entry notices
- [x] Military signage — `11-signage-decoration/military-signage.png` — Checkpoints, gates and barracks
- [x] Industrial signage — `11-signage-decoration/industrial-signage.png` — Factory zones, rules and warnings
- [x] Advertising posters — `11-signage-decoration/advertising-posters.png` — Shop windows and city walls
- [x] Torn posters — `11-signage-decoration/torn-posters.png` — Peeling billboards and war-torn walls
- [x] Graffiti — `11-signage-decoration/graffiti.png` — Alley walls and abandoned buildings
- [x] Stickers — `11-signage-decoration/stickers.png` — Fridges, lockers and vehicle panels
- [x] Labels — `11-signage-decoration/labels.png` — Crates, bottles and equipment tags
- [x] Barcodes — `11-signage-decoration/barcodes.png` — Packages, crates and inventory tags
- [x] Documents — `11-signage-decoration/documents.png` — Desks, noticeboards and dossiers
- [x] Newspapers — `11-signage-decoration/newspapers.png` — Tables, benches and floors
- [x] Maps — `11-signage-decoration/maps.png` — Planning walls, briefings and rooms
- [x] Blueprints — `11-signage-decoration/blueprints.png` — Workshops, offices and planning tables
- [x] Information displays — `11-signage-decoration/information-displays.png` — Terminals, boards and transit points
- [x] Floor markings — `11-signage-decoration/floor-markings.png` — Workshops, warehouses and parking
- [x] Fictional logos — `11-signage-decoration/fictional-logos.png` — In-world brands and company murals
- [x] Numbering — `11-signage-decoration/numbering.png` — Doors, containers and lot numbers

## WATER LIQUIDS

- [x] Clear water — `12-water-liquids/clear-water.png` — Ponds, rivers and clean water
- [x] Dark water — `12-water-liquids/dark-water.png` — Deep water and shaded pools
- [x] Cloudy water — `12-water-liquids/cloudy-water.png` — Silty rivers and stirred water
- [x] Muddy water — `12-water-liquids/muddy-water.png` — Flooded trenches and marshes
- [x] Stagnant water — `12-water-liquids/stagnant-water.png` — Swamps and standing puddles
- [x] Polluted water — `12-water-liquids/polluted-water.png` — Drainage zones around factories
- [x] Seawater — `12-water-liquids/seawater.png` — Coasts, harbours and seawalls
- [x] Puddle — `12-water-liquids/puddle.png` — Potholes and post-rain streets
- [x] Wet surface — `12-water-liquids/wet-surface.png` — Damp ground and road sheen
- [x] Oil — `12-water-liquids/oil.png` — Leaks, workshops and fuel spills
- [x] Petrol — `12-water-liquids/petrol.png` — Fuel spills around vehicles
- [x] Industrial liquid — `12-water-liquids/industrial-liquid.png` — Tanks, vats and chemical leaks
- [x] Liquid stains on the ground — `12-water-liquids/liquid-stains-on-the-ground.png` — Spills and soaked patches on ground

## WEAR DAMAGE DECALS

- [x] Fine cracks — `13-wear-damage-decals/fine-cracks.png` — Walls, glass and plaster surfaces
- [x] Deep cracks — `13-wear-damage-decals/deep-cracks.png` — Damaged roads, concrete and rocks
- [x] Light scratches — `13-wear-damage-decals/light-scratches.png` — Glass, furniture and paintwork
- [x] Deep scratches — `13-wear-damage-decals/deep-scratches.png` — Vehicle panels and worn floors
- [x] Bullet impacts — `13-wear-damage-decals/bullet-impacts.png` — Walls, vehicles and cover surfaces
- [x] Concrete chips — `13-wear-damage-decals/concrete-chips.png` — Damaged wall corners and slabs
- [x] Paint chips — `13-wear-damage-decals/paint-chips.png` — Old doors, crates and vehicles
- [x] Light rust — `13-wear-damage-decals/light-rust.png` — Ageing pipes, fences and tools
- [x] Advanced rust — `13-wear-damage-decals/advanced-rust.png` — Wrecks, hulls and abandoned metal
- [x] Damp stains — `13-wear-damage-decals/damp-stains.png` — Walls, ceilings and concrete seams
- [x] Oil stains — `13-wear-damage-decals/oil-stains.png` — Garages, workshops and roadsides
- [x] Burn marks — `13-wear-damage-decals/burn-marks.png` — Scorched walls and vehicle panels
- [x] Soot — `13-wear-damage-decals/soot.png` — Chimneys, fires and blast areas
- [x] Dust — `13-wear-damage-decals/dust.png` — Windows, furniture and stored gear
- [x] Dried mud — `13-wear-damage-decals/dried-mud.png` — Lower walls, tyres and boots
- [x] Scuff marks — `13-wear-damage-decals/scuff-marks.png` — Floors, doors and high-traffic walls
- [x] Dirt smudges — `13-wear-damage-decals/dirt-smudges.png` — Handled surfaces and lower walls
- [x] Mould — `13-wear-damage-decals/mould.png` — Damp corners and neglected rooms
- [x] Metal chips — `13-wear-damage-decals/metal-chips.png` — Machining debris in workshops
- [x] Broken glass — `13-wear-damage-decals/broken-glass.png` — Windows, streets and battle debris
- [x] Explosion marks — `13-wear-damage-decals/explosion-marks.png` — Ground and walls after blasts
- [x] Blood stains — `13-wear-damage-decals/blood-stains.png` — Medical areas and combat scenes

## EMISSIVE EFFECTS

- [x] White emissive — `14-emissive-effects/white-emissive.png` — Ceiling lamps, bulbs and headlights
- [x] Red emissive — `14-emissive-effects/red-emissive.png` — Warning lamps and alarm lights
- [x] Green emissive — `14-emissive-effects/green-emissive.png` — Status indicators and exit lights
- [x] Blue emissive — `14-emissive-effects/blue-emissive.png` — Screens, signs and dash lights
- [x] Neon lights — `14-emissive-effects/neon-lights.png` — Signs, bars and shop fronts
- [x] Glowing screens — `14-emissive-effects/glowing-screens.png` — Monitors, terminals and radar screens
- [x] Industrial indicators — `14-emissive-effects/industrial-indicators.png` — Panels, control boards and machinery
- [x] Illuminated signs — `14-emissive-effects/illuminated-signs.png` — Night-time signs and billboards
- [x] Traffic lights — `14-emissive-effects/traffic-lights.png` — Intersections and road signals
- [x] Flames — `14-emissive-effects/flames.png` — Fires, barrels and burning wrecks
- [x] Smoke — `14-emissive-effects/smoke.png` — Fires, exhausts and battle haze
- [x] Embers — `14-emissive-effects/embers.png` — Fires and smouldering debris
- [x] Sparks — `14-emissive-effects/sparks.png` — Sparks from metal, wires and impacts
- [x] Dust particles — `14-emissive-effects/dust-particles.png` — Rubble, tracks and blasts
- [x] Fog — `14-emissive-effects/fog.png` — Weather and low-visibility patches
- [x] Steam — `14-emissive-effects/steam.png` — Vents, kettles and leaking pipes
- [x] Gas — `14-emissive-effects/gas.png` — Toxic zones and leaking canisters
- [x] Heat effects — `14-emissive-effects/heat-effects.png` — Haze over fires and hot machinery

## TECHNICAL MAPS

- [x] Base Colour / Albedo — `technical-maps/base-colour-albedo.png` — Surface colour map used as the base layer
- [x] Normal Map — `technical-maps/normal-map.png` — Surface direction detail for lighting
- [x] Roughness Map — `technical-maps/roughness-map.png` — Controls wet, dry and gloss response
- [x] Metallic Map — `technical-maps/metallic-map.png` — Marks conductive metal areas
- [x] Ambient Occlusion — `technical-maps/ambient-occlusion.png` — Darkens crevices and contact areas
- [x] Emissive Map — `technical-maps/emissive-map.png` — Glow mask for lights and screens
- [x] Height Map — `technical-maps/height-map.png` — Surface relief for parallax or depth
- [x] Opacity Map — `technical-maps/opacity-map.png` — Alpha cut-out masks for decals and glass

Technical maps are not required for every texture: produce them only if the rendering pipeline supports them and they bring a real benefit.

## Production notes

- Session 1 (2026-12-21): 6 textures produced, 280 remaining. Next catalogue
  item: Cracked soil (`01-terrain/cracked-soil.png`).
  - Green grass, Dry grass, Dark grass, Natural soil, Dry soil, Wet soil.
  - Method: each texture is created in Blockbench through its MCP server
    (`create_texture` at 128×128 px, then `paint_texture` with absolute pixel
    operations) and read back with `get_texture` to export the PNG. The pixel
    patterns are designed procedurally (deterministic, tileable) and painted
    pixel-exactly onto the Blockbench canvas; no PNG is imported into
    Blockbench.
  - Verification: 128×128 px opaque PNG, 6–7 colour palette, pixels compared
    with the painted pattern, wrap-around seam compared with interior
    neighbours (no visible edge).

- Session 2 (2026-12-21): cancelled, nothing produced. The Blockbench MCP server
  was not available in that session, and the six textures that had been
  generated by an external script (Cracked soil, Mud, Light sand, Dark sand,
  Wet sand, Fine gravel) were removed for that reason: they were not painted in
  Blockbench and were made without visual reference, which breaks the visual
  consistency required by `texture-production-rules.md`. Total back to 6
  textures produced out of 286, next catalogue item: Cracked soil
  (`01-terrain/cracked-soil.png`).

- Session 3 (2026-12-21): 6 textures produced, 274 remaining. Next catalogue
  item: Coarse gravel (`01-terrain/coarse-gravel.png`).
  - Cracked soil, Mud, Light sand, Dark sand, Wet sand, Fine gravel — the six
    entries that Session 2 had produced outside Blockbench and that were
    reverted, repainted natively in Blockbench from the preserved palettes.
  - Method: the Blockbench MCP server is reachable over streamable HTTP at
    `https://blockbench-mcp-bloop.gaetanhus.fr/mcp` (the workspace is a
    `free` project named `Pixel Siege textures`). For each texture:
    `create_texture` at 128×128 px, then `paint_texture` with absolute pixel
    operations (single pixels and run-length rectangles), then `get_texture`
    to read the canvas back and export its PNG. No PNG is imported into
    Blockbench. Blockbench 5.2.4, MCP server 0.5.0.
  - Recipes: Cracked soil = 5×5 tileable Worley plates, dark crack core
    (`#30261a`/`#403324`), one-step eroded shoulders, grain speckles. Mud =
    low-frequency blotches with smooth dark puddles, a broken moss patch
    (`#68705e`) and sparse wet highlights. Light sand = tileable cosine wind
    ripples (7 and 13 cycles, noise-warped) plus grain. Dark sand = coarse
    blotches and 1–2 px pebble clusters. Wet sand = damp ripples with smooth
    dark water patches and a thin sheen line on the crests. Fine gravel =
    23×23 jittered Worley pebbles, dark gaps (`#544f46`), per-pebble tone,
    brighter centres and rare quartz chips.
  - Verification: 128×128 px, opaque RGBA PNG, 6 colours (Cracked soil 8, Fine
    gravel 7), palettes identical to the Session 2 attempts, colour shares and
    luminance spread in the range of the Session 1 textures, wrap-around seam
    difference at or below the interior neighbour difference on both axes, and
    every exported pixel compared with the painted pattern (0 mismatch).

- Session 4 (2026-12-21): 6 textures produced, 268 remaining. Next catalogue
  item: Forest floor (`01-terrain/forest-floor.png`).
  - Coarse gravel, Grey rock, Dark rock, Volcanic rock, Limestone, Eroded
    stone — the six terrain entries that follow Fine gravel in catalogue order.
  - Method: same pipeline as Session 3 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (single pixels and
    run-length rectangles), then `get_texture` to read the canvas back and
    export its PNG. No PNG is imported into Blockbench.
  - Recipes: Coarse gravel = 11×11 jittered Worley stones with an octile
    distance (chunky angular pebbles about twice the size of Fine gravel),
    dark gaps (`#4a453c`), per-stone tone, darker inner rim, lighter core and
    rare quartz chips. Grey rock = 5×5 angular Voronoi plates, dark cracks
    (`#34373a`), one-step eroded shoulders, tonal fbm mottling per plate and
    grain speckles. Dark rock = 4×4 basalt plates with wide dark cracks
    (`#151719`), hard tonal steps, hairline fractures and sparse highlights.
    Volcanic rock = warm charcoal fbm body, 9×9 vesicle pits with raised rims,
    thin rust veins (`#604836`/`#82472a`). Limestone = wavy sedimentary
    bedding (6 and 13 cycles, noise-warped), darker bedding seams, grain
    speckles and tiny shell flecks on a pale buff palette. Eroded stone =
    weathered warm-grey layers with worn ridges, 13×13 erosion pits and
    pitting speckles.
  - Verification: 128×128 px, opaque RGBA PNG, 6–7 colours, colour shares in
    the range of the Session 1–3 textures, wrap-around seam difference inside
    the normal distribution of interior neighbour differences on both axes,
    and every exported pixel compared with the painted pattern (0 mismatch).

- Session 5 (2026-12-21): 12 textures produced, 256 remaining. TERRAIN category
  complete (30/30). Next catalogue item: Fresh concrete
  (`02-concrete-masonry/fresh-concrete.png`).
  - Forest floor, Leaf-covered ground, Swampy ground, Snow-covered ground,
    Fresh snow, Dirty snow, Ice, Cracked ice, Ashy ground, Burnt ground,
    Desert ground, Rocky ground — the twelve remaining TERRAIN entries, in
    catalogue order.
  - Method: same pipeline as Session 3–4 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (single pixels and
    run-length rectangles), then `get_texture` to read the canvas back and
    export its PNG. No PNG is imported into Blockbench.
  - Recipes: Forest floor = dark humus fbm mottling, broken moss patches
    (`#33402a`/`#4c5230`), jittered needle-litter strokes (`#8a7050`). Leaf-
    covered ground = dark soil under 21×21 jittered wrapped leaf ellipses with
    muted autumn tones (browns, ochre, tan, olive) and a one-step darker rim.
    Swampy ground = olive moss fbm with flat dark pools (`#1a2117`), peat
    banks and vertical reed tufts near the water. Snow-covered ground = pale
    snow drifts with fbm-warped local drift shading and exposed earth patches
    (`#4a4740`/`#625d54`). Fresh snow = two low-frequency tileable cosine
    dunes, noise-warped, on a six-tone pale palette. Dirty snow = snow drifts
    cut by low-frequency grime blotches and slush fringes (`#4f4a41` to
    `#86847d`). Ice = large translucent blue-grey fbm blotches, trapped air
    bubble clusters and eight hairline cracks. Cracked ice = 6×6 Worley plates
    with a dark crevasse core, cool shoulder and frost-bright glints. Ashy
    ground = soft grey ash drifts, charcoal flakes and pale ash flecks. Burnt
    ground = 6×6 octile charred plates, black cracks and warm charred debris.
    Desert ground = warped ripples, scattered stone ellipses and dark grit.
    Rocky ground = 9×9 Worley stones embedded in earth gaps, per-stone grey
    tone and small centre highlights.
  - Verification: 128×128 px, opaque RGBA PNG, 6–8 colours, wrap-around seam
    difference at or below the interior neighbour difference on both axes, and
    every exported pixel compared with the painted pattern (0 mismatch).

- Session 6 (2026-12-21): 12 textures produced, 232 remaining. CONCRETE MASONRY
  12/27. Next catalogue item: Industrial concrete
  (`02-concrete-masonry/industrial-concrete.png`).
  - Fresh concrete, Raw concrete, Grey concrete, Light concrete, Dark concrete,
    Weathered concrete, Cracked concrete, Destroyed concrete, Stained
    concrete, Wet concrete, Mossy concrete, Burnt concrete — the first twelve
    CONCRETE MASONRY entries, in catalogue order.
  - Method: same pipeline as Session 3–5 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (run-length rectangles),
    then `get_texture` to read the canvas back and export its PNG. No PNG is
    imported into Blockbench.
  - Recipes: Fresh concrete = low-contrast cool-grey fbm body with faint
    horizontal float sweeps, sparse pores and pale flecks. Raw concrete =
    warm grey-beige fbm body with dense exposed aggregate grains (paired light
    grains and dark pits). Grey concrete = neutral mid-grey fbm mottling with
    two-scale patches, pores and aggregate specks. Light concrete = pale
    low-contrast body with soft float sweeps and fine pores. Dark concrete =
    charcoal slate fbm body with dark pores and light aggregate flecks.
    Weathered concrete = dirty grey-green fbm with vertical run-off streaks
    and spalled patches (pale core, dark rim). Cracked concrete = grey fbm
    body crossed by four wrapped random-walk cracks with branches and chipped
    lips. Destroyed concrete = warped 5×5 Voronoi slabs, dark gaps, pale
    broken faces and rubble speckles. Stained concrete = grey body with
    rust-brown blotches, darker cores and short drip trails. Wet concrete =
    darkened soaked patches with broken specular glints along their rims.
    Mossy concrete = grey body under clustered two-octave moss patches with a
    ragged dark fringe. Burnt concrete = dark soot-dominant body with scorch
    brown patches, charred cracks and ash flecks.
  - Verification: 128×128 px, opaque RGBA PNG, 7–8 colours, wrap-around seam
    difference at or below the interior neighbour difference on both axes, and
    every exported pixel compared with the painted pattern (0 mismatch).

- Session 7 (2026-12-21): 12 textures produced, 220 remaining. CONCRETE MASONRY
  24/27. Next catalogue item: Wall render
  (`02-concrete-masonry/wall-render.png`).
  - Industrial concrete, Reinforced concrete, Cinder block, Red brick, Old
    brick, Destroyed brick, Painted brick, Building stone, Dressed stone, Old
    stone, Cracked stone, Mortar — the next twelve CONCRETE MASONRY entries,
    in catalogue order.
  - Method: same pipeline as Session 3–6 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (run-length rectangles),
    then `get_texture` to read the canvas back and export its PNG. No PNG is
    imported into Blockbench.
  - Recipes: Industrial concrete = dark cool-grey fbm body with broken
    formwork grooves every 32 px, tie holes and rust staining along them.
    Reinforced concrete = mid-grey fbm body with two broken horizontal rebar
    bars showing through, ribbed rust-brown, with dark spall halos and pits.
    Cinder block = two-block running bond of 32 px courses, per-block tones,
    light aggregate flecks, cinder pits and varied mortar joints. Red brick =
    classic running bond of 16 px courses with four red-brown brick tones,
    dark pits and varied mortar. Old brick = same bond in weathered, desaturated
    browns with crumbled dark faces and pale worn spots. Destroyed brick =
    running bond with a large irregular hole plus a smaller one, dark rubble,
    exposed brick fragments, a ragged rim and cracked neighbouring bricks.
    Painted brick = faded cream paint over brick with mortar ghosting through
    and peeling patches rimmed in dark, revealing red brick. Building stone =
    irregular ashlar courses (44/40/44 px) in grey-brown with pitted
    surfaces and darker joints. Dressed stone = neat 32 px courses, tight 1–2 px
    joints, light cut-stone tones, chisel strokes and sparse pits. Old stone =
    same ashlar courses with dirt wear, moss growing in the joints and on
    blocks, and deep dark joint sections. Cracked stone = neat 32 px courses
    crossed by a wandering main crack with three branches and chipped edges.
    Mortar = stretched fbm render body with fine sand-grain pits, pale specks
    and short trowel ridge strokes.
  - Verification: 128×128 px, opaque RGBA PNG, 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes, and every exported pixel compared with the painted pattern
    (0 mismatch).

- Session 8 (2026-12-21): 12 textures produced, 208 remaining. CONCRETE MASONRY
  27/27 complete, WOOD 9/18. Next catalogue item: Burnt wood
  (`03-wood/burnt-wood.png`).
  - Wall render, Plaster, Roughcast, Light wood, Dark wood, Natural wood, Raw
    wood, Varnished wood, Painted wood, Weathered wood, Wet wood, Rotten wood —
    the last three CONCRETE MASONRY entries then the first nine WOOD entries, in
    catalogue order.
  - Method: same pipeline as Session 3–7 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (run-length rectangles),
    then `get_texture` to read the canvas back and export its PNG. No PNG is
    imported into Blockbench.
  - Recipes: Wall render = warm light-grey fbm body with low-frequency warped
    trowel sweeps and fine grain. Plaster = cream off-white low-contrast body
    with fine mottling and sparse clustered shallow pits. Roughcast = pebbled
    surface built from three octaves of lumpy fbm, recessed gaps between
    lumps. Light wood = vertical meandering grain (10 dark grain lines) over
    stretched fbm streaks in pale tan. Dark wood = same grain engine with 12
    finer lines and a deep brown palette. Natural wood = vertical grain with
    two wrapped knot rosettes (rings around a darker core). Raw wood = rough
    sawn stock: wide torn grain bands, torn dark fibre tears, coarse detail.
    Varnished wood = smoother 8-line grain, low-contrast amber body with warm
    sheen highlights. Painted wood = sage-green paint field with two-scale
    mottling and about 4.5% chips revealing two bare wood tones. Weathered wood
    = silvered grey meandering grain with deep vertical splits and bleached
    ridges. Wet wood = dark saturated grain with soaked patches and sparse
    bright specular glints along the grain. Rotten wood = brown grain with
    dark decayed cavities and two-tone moss patches over one fifth of the
    surface.
  - Verification: 128×128 px, opaque RGBA PNG, 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes, and every exported pixel compared with the painted pattern
    (0 mismatch).

- Session 9 (2026-12-21): 9 textures produced, 199 remaining. WOOD 18/18
  complete, WOOD now closed; next catalogue item: Raw steel
  (`04-metals/raw-steel.png`).
  - Burnt wood, Cracked wood, Scratched wood, Joined planks, Plywood, OSB,
    Pallet wood, Bark, Driftwood — the nine remaining WOOD entries, in
    catalogue order.
  - Method: same pipeline as Session 3–8 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at 128×128 px,
    `paint_texture` with absolute pixel operations (run-length rectangles),
    then `get_texture` to read the canvas back and export its PNG. No PNG is
    imported into Blockbench; the temporary canvases were removed from the
    live Blockbench project after export.
  - Recipes: Burnt wood = the three-log engine clamped to charcoal with
    alligator-char plate cracks, pale ash streaks and ash edges. Cracked wood =
    brown logs split by four deep jagged longitudinal cracks with pale exposed
    lips and branching hairline splits. Scratched wood = brown logs scored with
    140 light diagonal scratches (shadowed) and six deep two-pixel gouges.
    Joined planks = four vertical boards with seams, one butt joint and two
    nails each, per-board tone shifts. Plywood = smooth rotary-cut veneer:
    wavy figure bands, five faint grain lines, two pin knots, light sheen.
    OSB = 260 overlapping flakes at mixed orientations over dark gaps, shaded
    edges and pale glints. Pallet wood = four weathered slats with dark gaps,
    saw marks, chipped edges, two nails per slat. Bark = vertical ridges with
    nine deep fissures, staggered plate cracks, pits and pale lichen flecks.
    Driftwood = bleached pale logs with soft erosion grooves, thin fissures
    and sheen highlights.
  - Verification: 128×128 px, opaque RGBA PNG, 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes, and every exported pixel compared with the painted pattern
    (0 mismatch).

- Session 10 (2026-12-21): 24 textures produced, 187 remaining. METALS 24/24
  complete, METALS now closed; next catalogue item: Fresh asphalt
  (`05-roads-urban/fresh-asphalt.png`).
  - Raw steel, Brushed steel, Polished steel, Dark steel, Industrial steel,
    Rusted steel, Painted steel, Scratched steel, Aluminium, Brushed
    aluminium, Iron, Oxidised iron, Copper, Oxidised copper, Brass, Zinc,
    Sheet metal, Corrugated sheet, Rusted sheet, Perforated metal, Wire mesh,
    Anti-slip plate, Burnt metal, Dented metal - all 24 METALS entries, in
    catalogue order.
  - Method: same pipeline as Session 3-9 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `new_project` in the session's own
    Blockbench instance, `create_texture` at 128x128 px, `paint_texture` with
    absolute pixel operations (run-length rectangles), then `get_texture` to
    read the canvas back and export its PNG. No PNG is imported into
    Blockbench; the rearing canvases live in the session instance that is
    released at the end of the session.
  - Recipes: Raw steel = hot-rolled blue-grey fbm with mill-scale patches,
    rolling streaks, pits and flecks. Brushed steel = per-row tone bands with
    fine horizontal brush streaks, bright/dark hairlines and light drags.
    Polished steel = broad diagonal sheen bands, faint mottling, sparse hair
    scratches and specks. Dark steel = charcoal fbm with blued patches, rolled
    specks and pits. Industrial steel = dark plate with crossed panel seams at
    64 px, rivets along both seams and scuffs. Rusted steel = dark steel body
    under fbm rust patches in four tones with dark oxide rims and pits.
    Painted steel = olive paint field with sparse chips revealing bare steel
    (dark rim, light core). Scratched steel = brushed grey body with 110 light
    diagonal scratches (+shadow pair) and five deep two-pixel gouges. Aluminium
    = bright matte silver with soft sheen, rolled streaks and sparse specks.
    Brushed aluminium = bright horizontal brushed rows with hairlines. Iron =
    rough dark cast iron from high-frequency grain, pitting and carbon flecks.
    Oxidised iron = dark iron under rust blooms plus flaking scale chips with
    bright centres. Copper = warm reddish fbm with sheen, rolled streaks and
    glints. Oxidised copper = copper body under verdigris patches and vertical
    drips. Brass = yellow-olive fbm with sheen bands, tarnish specks and rolled
    streaks. Zinc = wrapped Voronoi spangle crystals with per-cell tones, dark
    borders and glints. Sheet metal = light grey fbm with two faint horizontal
    creases and soft dings. Corrugated sheet = 16 px cosine corrugation shaded
    in seven bands with along-ridge wear. Rusted sheet = corrugated sheet under
    rust tones with corroded flakes revealing pale steel. Perforated metal =
    grey plate with a staggered 16 px lattice of punched holes and bevel rims.
    Wire mesh = plain weave of 16 px square wires (over/under alternation)
    over dark gaps. Anti-slip plate = grey plate with staggered raised lozenges
    in alternating diagonal directions and dark bevel rims. Burnt metal = soot
    body with blued and violet/warm oxide heat-tint zones, charred cracks and
    ash flecks. Dented metal = steel sheet with ten shaded dents (concave
    profile), scratches and dings.
  - Verification: 128x128 px, opaque RGBA PNG, 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes (checked on the exported files), and every exported pixel compared
    with the painted pattern (0 mismatch on the 24 files).

- Session 11 (2026-12-21): 12 textures produced, 175 remaining. ROADS URBAN
  12/21; next catalogue item: Solid line (`05-roads-urban/solid-line.png`).
  - Fresh asphalt, Old asphalt, Cracked asphalt, Repaired asphalt, Bitumen,
    Dusty road, Wet road, Snowy road, White road marking, Yellow road marking,
    Pedestrian crossing, Dashed line - the first 12 ROADS URBAN entries, in
    catalogue order.
  - Method: same pipeline as Session 3-10 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0): `new_project` in the session's own
    instance, `create_texture` at 128x128 px, `paint_texture` with absolute
    pixel operations (run-length rectangles), then `get_texture` to read the
    canvas back and export its PNG, and the temporary canvas removed from the
    project afterwards. The session's instance was recycled twice by the
    shared pool during the batch (one texture was re-painted after the
    reconnect); each texture is verified right after its export, so no work
    was lost.
  - Recipes: Fresh asphalt = dark cool charcoal fbm with roller bands and
    sparse exposed aggregate specks. Old asphalt = lighter faded grey fbm with
    sun-bleached patches, greasy stains and exposed aggregate. Cracked asphalt
    = mid asphalt under two Voronoi crack networks (20 and 54 cells, metric
    exponent 2.4/2.0) with dark cores and lighter chipped lips. Repaired
    asphalt = older asphalt with a darker fresh-mix rectangular patch, a
    two-tone tar seal around it, a horizontal tar seam and a lifted edge
    highlight. Bitumen = near-black smooth tar with soft horizontal sheen
    waves and blister pits with bright rims. Dusty road = tan packed dust with
    two compacted wheel ruts running along x, loose dust drifts and pebbles
    (bright core, dark rim). Wet road = very dark wet asphalt with puddle
    masks reflecting a pale sky, ripple lines inside puddles and dark wet
    rims. Snowy road = asphalt under snow cover with grey slush rims, ploughed
    tyre tracks along x and packed-snow highlights. White road marking =
    worn white paint field (brush streaks along x) with clustered chips
    revealing the asphalt. Yellow road marking = same worn paint field in road
    yellow. Pedestrian crossing = asphalt with 16 px zebra bars along x, worn
    bar edges, chipped paint and a tyre-wear band across the middle. Dashed
    line = asphalt with a 16 px horizontal white dash band (white x 0-64,
    gap 64-128), worn band edges and scuffs through the paint.
  - Verification: 128x128 px, opaque RGBA PNG, 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes (checked on the exported files), and every exported pixel compared
    with the painted pattern (0 mismatch on the 12 files).

- Session 12 (2026-12-21): 12 textures produced, 171 remaining. ROADS URBAN
  complete (21/21), VEGETATION 3/21; next catalogue item: Dry foliage
  (`06-vegetation/dry-foliage.png`).
  - Solid line, Concrete sidewalk, Cobblestones, Urban paving slabs, Sidewalk
    kerbs, Manhole cover, Drain grate, Parking surface, Worn road paint, Light
    green foliage, Dark green foliage, Autumn foliage - the nine remaining
    ROADS URBAN entries plus the first three VEGETATION entries, in catalogue
    order.
  - Method: same pipeline as Session 3-11 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0) inside the session's shared instance
    that already had another project open: `create_texture` at 128x128 px,
    `paint_texture` with absolute pixel operations (run-length rectangles),
    `get_texture` to read the canvas back and export its PNG, then the
    temporary canvas removed with `execute_script` (the foreign project was
    never touched).
  - Recipes: Solid line = asphalt under one continuous 16 px white band along x
    with ragged edges, clustered chips and tyre scuffs. Concrete sidewalk =
    64x64 concrete slabs with 2 px joints, per-slab tone, bevel edge, mottling
    and one hairline crack. Cobblestones = 8x9 jittered Worley setts with a
    dark gap core, rounded centre highlight and darker rim. Urban paving slabs
    = staggered 32x32 slabs with 1 px joints, per-slab tone and mottling.
    Sidewalk kerbs = two staggered courses of long concrete blocks with a
    chamfer highlight on the top edge, dark bottom shadow, mottling and edge
    chips. Manhole cover = asphalt around a cast-iron circular cover: rim ring,
    concentric grooves, a raised stud lattice, a 4-way grid centre and eight
    rim bolts. Drain grate = asphalt around a steel frame with pitch-8 vertical
    bars, a cross bar, bevel tones and wet glints in the slots. Parking surface
    = asphalt with a horizontal bay line and a vertical divider line, chipped
    paint and darker tyre-wear lanes. Worn road paint = old white paint broken
    into irregular remnants over asphalt with scuff streaks and chipped edges.
    Light, Dark green and Autumn foliage = 10x10 jittered Worley leaves with
    dark gaps, per-leaf tone, centre highlight, shaded rims and fbm mottling,
    each in its own palette (light green, deep green, muted autumn).
  - Verification: 128x128 px, opaque RGBA PNG, 7 colours (Manhole cover and
    Drain grate 8), wrap-around seam difference at or below the interior
    neighbour difference on both axes (checked on the exported files after
    rolling grid-based maps onto a matching seam), and every exported pixel
    compared with the painted pattern (0 mismatch on the 12 files).

- Session 13 (2026-12-21): 24 textures produced, 147 remaining. VEGETATION
  complete (21/21), SOFT TEXTILES 6/21; next catalogue item: Desert camouflage
  (`07-soft-textiles/desert-camouflage.png`).
  - Dry foliage, Tropical foliage, Dead foliage, Short grass, Tall grass, Fern,
    Moss, Lichen, Light bark, Dark bark, Roots, Dead leaves, Pine needles,
    Wildflowers, Petals, Mushrooms, Reeds, Algae, Military canvas, Tent canvas,
    Khaki fabric, Beige fabric, Black fabric, Forest camouflage - the eighteen
    remaining VEGETATION entries then the first six SOFT TEXTILES entries, in
    catalogue order.
  - Method: same pipeline as Session 3-12 through the Blockbench MCP server
    (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`, streamable HTTP,
    Blockbench 5.2.4, MCP server 0.5.0) in a fresh `free` project: a single
    MCP session, `create_texture` at 128x128 px, `paint_texture` with absolute
    pixel operations (run-length rectangles), `get_texture` to read the canvas
    back and export its PNG, then the temporary canvas removed with
    `execute_script`.
  - Recipes: Dry, Tropical and Dead foliage = 9x9 jittered Worley leaf clusters
    with per-cluster tone, centre highlight and blob fbm, in dry khaki, lush
    green and weathered grey-brown palettes. Short grass = dense 5-11 px blade
    strokes over a three-tone ground. Tall grass = fewer 18-38 px blades with
    bent tips and seed heads. Fern = nine curved fronds with paired tapering
    leaflets over dark undergrowth. Moss = lumpy multi-octave fbm with
    per-cell tone, centre lift and bright sporophyte specks. Lichen = irregular
    pale crusty patches with a dark rim and crust ring on dark bark-like
    background, lobed interior tones. Light bark and Dark bark = vertical ridge
    engine (three anisotropic ridge octaves plus tonal fbm), fine fissures and
    coarse furrows. Roots = 24 wandering wavy strands over dark soil, thick and
    thin roots with lighter knots. Dead leaves = 34 rotated wrapped leaf
    ellipses in muted browns and tans on dark soil. Pine needles = 620 short
    needle strokes in brown and olive tones over dark litter. Wildflowers =
    grass base with 26 pale cream and ochre flower clusters and dark centres.
    Petals = 170 small rose and tan petals scattered over dark ground.
    Mushrooms = 11 clusters of capped mushrooms with stems, shaded caps and
    pale spots on forest floor. Reeds = 46 tall vertical stalks with nodes and
    tan seed heads over dark marsh ground. Algae = murky water fbm with
    floating mats in three green tones and bright flecks. Military canvas, Tent
    canvas, Khaki fabric, Beige fabric, Black fabric = 2x2 basket-weave threads
    with per-thread tone, thread-centre highlights and shadows, tonal fbm. Forest
    camouflage = fbm camouflage blobs (dark green, olive, khaki green, brown)
    modulated by the same 2x2 weave highlights and shadows.
  - Verification: 128x128 px, opaque RGBA PNG, 6-8 colours (7 for all but
    Fern/Roots 6 and Wildflowers/Mushrooms 8), wrap-around seam difference at
    or below the interior neighbour difference on both axes (checked after
    rolling the pattern to the best matching cut), and every exported pixel
    compared with the painted pattern (0 mismatch on the 24 files).

- Session 10 (2026-12-21): 24 textures produced, 123 remaining. Next catalogue
  item: Fibreglass (`08-industrial/fibreglass.png`).
  - Soft textiles completed (15): Desert camouflage, Urban camouflage, Snow
    camouflage, Nylon, Leather, Worn leather, Rubber, Rigid plastic, Matte
    plastic, Glossy plastic, Military tarp, Industrial tarp, Torn fabric, Dusty
    fabric, Wet fabric. Industrial started (9): Industrial plastic, Industrial
    rubber, Thermal insulation, Anti-slip coating, Industrial paint, Flaking
    paint, Military paint, Safety paint, Galvanised coating.
  - Method: same Blockbench MCP pipeline (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`,
    streamable HTTP, Blockbench 5.2.4, MCP server 0.5.0): `create_texture` at
    128x128 px, `paint_texture` with run-length rectangle operations (2.5k-11k
    rects per texture, sent in chunks), `get_texture` read-back to export the
    PNG, then the temporary texture removed with `execute_script`. No PNG is
    imported into Blockbench.
  - Recipes: Desert / Urban / Snow camouflage = three-tone fbm camouflage blobs
    with a fourth patch colour from a second fbm field. Nylon = fine diagonal
    twill over tonal fbm. Leather and Worn leather = 18x18 / 16x16 jittered
    Worley grain cells with per-cell tone and dark creases, worn leather adds a
    pale scuff field. Rubber and Matte plastic = fine multi-frequency fbm with a
    per-pixel grain. Rigid plastic = olive plastic with staggered moulded
    stipple dots. Glossy plastic = diagonal sheen bands (integer frequency, so
    they tile) with sharp highlight crests. Military tarp and Industrial tarp =
    olive / blue-grey tarp cloth: twill weave, folds from an fbm ridge mask and
    large stains or scuffs. Torn fabric = khaki twill with dark ragged holes and
    a pale frayed rim. Dusty fabric = olive-khaki cloth under a low-frequency
    sand-dust gradient. Wet fabric = dark saturated cloth with wet patches and
    sparse sheen highlights. Industrial plastic = grey-blue mottled plastic.
    Industrial rubber = conveyor rubber with a 16 px rib profile, grain and
    grooves. Thermal insulation = 5x5 Worley foil facets with bright crease
    lines between the cells. Anti-slip coating = charcoal grit from 22x22
    Worley granules with sparse ochre grit specks. Industrial paint = blue-grey
    roller-stippled paint with a few primer chips. Flaking paint = olive-grey
    paint around rust patches (fbm mask) with lifted pale flake rims. Military
    paint = olive drab with scuffs. Safety paint = ochre/charcoal hazard
    stripes (32 px diagonal period, wobbled) with worn metal chips. Galvanised
    coating = 9x9 zinc spangle facets with bright spangle edges and fine grain.
  - Verification: 128x128 px, opaque RGBA PNG, 7 colours each, wrap-around seam
    difference at or below the interior neighbour difference on both axes
    (index maps rolled to the best matching cut, light neighbour dither where
    needed), and every exported pixel compared with the painted pattern (0
    mismatch on the 24 files).

- Session 11 (2026-12-21): 64 textures produced, 59 remaining. Next catalogue
  item: Cloudy water (`12-water-liquids/cloudy-water.png`).
  - Industrial completed (7): Fibreglass, Composite material, Carbon fibre,
    Industrial ceramic, Fireproof coating, Painted pipework, Pipe insulation.
    Interior completed (19): White, Grey, Beige and Green wall paint,
    Wallpaper, Interior plaster, White, Grey and Industrial tile, Light and
    Dark parquet, Laminate flooring, Carpet, Linoleum, PVC flooring, Industrial
    flooring, Acoustic ceiling, Concrete ceiling, Metal wall cladding. Military
    completed (16): Woodland, Desert, Urban and Snow camouflage, Olive green
    paint, Matte military paint, Worn military paint, Military markings,
    Vehicle markings, Tactical numbers, Military insignia, Base signage, Crate
    markings, Container markings, Hazard markings, Safety stripes. Signage and
    decoration completed (20): Road signs, Directional signs, Hazard signs,
    Prohibition signs, Military signage, Industrial signage, Advertising
    posters, Torn posters, Graffiti, Stickers, Labels, Barcodes, Documents,
    Newspapers, Maps, Blueprints, Information displays, Floor markings,
    Fictional logos, Numbering. Water and liquids started (2): Clear water,
    Dark water.
  - Method: same Blockbench MCP pipeline (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`,
    streamable HTTP, Blockbench 5.2.4, MCP server 0.5.0) in a fresh `free`
    project, one MCP session for the 64 textures: `create_texture` at 128x128
    px, `paint_texture` with run-length rectangle operations (1.6k-12.8k rects
    per texture, sent in chunks of 1800), `get_texture` read-back to export
    the PNG, then the temporary texture removed with `execute_script`. No PNG
    is imported into Blockbench.
  - Recipes: surface materials are quantised from periodic noise fields (fbm,
    anisotropic fbm, periodic Worley) into a 7-tone palette. Fibreglass =
    diagonal glass strands over a pale mat. Composite material = mottled
    laminate with faint panel alternation. Carbon fibre = 2x2 twill weave with
    per-cell strand direction and tone. Industrial ceramic = glazed cream
    plates with Worley crackle lines. Fireproof coating = coarse chalky
    stucco bumps. Painted pipework = olive-grey paint with vertical streaks and
    bolted flange bands every 64 px. Pipe insulation = brushed aluminium
    jacketing with wrap joints every 32 px. Wall paints = roller stipple and
    tonal drift (white, grey, beige, institutional green). Wallpaper = 16 px
    vertical stripes with a staggered diamond damask motif. Interior plaster =
    lumpy trowel texture with re-plastered patches. Tiles = 32 px (white,
    grey) and 16 px (industrial) grids with per-tile tone and grout lines.
    Parquet and laminate = staggered plank rows with anisotropic grain and
    joint lines. Carpet = 44-cell Worley looped pile; linoleum = marbled fbm
    with chips; PVC flooring = soft mottle with weld seams; industrial
    flooring = dark concrete with aggregate specks and expansion joints.
    Acoustic ceiling = perforated 32 px panels with 4 px pin holes. Concrete
    ceiling = raw board-marked concrete. Metal cladding = 16 px vertical rib
    profile with panel seams. Camouflage = large fbm blobs (5 camo tones) plus
    dust and scratch accents. Olive green, matte and worn military paint =
    olive tone fields, worn paint adding rust patches and bare-metal
    scratches. Safety stripes = 8 px diagonal yellow/charcoal hazard stripes
    with worn patches. Clear water and dark water = integer-frequency ripple
    waves plus fbm. Markings, signs, posters, documents, maps and displays are
    painted directly: stencil lettering (3x5 pixel font), chevrons, hazard
    bands, warning triangles, round signs, frames, torn-poster mask, brick
    wall with spray strokes, sticker and label sheets, generated barcode
    columns, newspaper columns with a photo block, contour-line map with river
    and road, blueprint grid with plan outlines, terminal rows, floor lane
    paint and emblem badges.
  - Verification: 128x128 px, opaque RGBA PNG, 6 or 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both axes
    for every tiling material (index maps rolled to the best matching cut,
    boundary rows blended or duplicated where needed), and every exported pixel
    compared with the painted pattern (0 mismatch on the 64 files).

- Session 12 (2026-12-21): 59 textures produced, 0 remaining (catalogue
  complete, 294 / 294). The batch covers every item still unchecked.
  - Water and liquids completed (11): Cloudy water, Muddy water, Stagnant
    water, Polluted water, Seawater, Puddle, Wet surface, Oil, Petrol,
    Industrial liquid, Liquid stains on the ground. Wear, damage and decals
    completed (22): Fine cracks, Deep cracks, Light scratches, Deep scratches,
    Bullet impacts, Concrete chips, Paint chips, Light rust, Advanced rust,
    Damp stains, Oil stains, Burn marks, Soot, Dust, Dried mud, Scuff marks,
    Dirt smudges, Mould, Metal chips, Broken glass, Explosion marks, Blood
    stains. Emissive and effects completed (18): White, Red, Green and Blue
    emissive, Neon lights, Glowing screens, Industrial indicators,
    Illuminated signs, Traffic lights, Flames, Smoke, Embers, Sparks, Dust
    particles, Fog, Steam, Gas, Heat effects. Technical maps completed (8):
    Base colour / Albedo, Normal map, Roughness map, Metallic map, Ambient
    occlusion, Emissive map, Height map, Opacity map.
  - Method: same Blockbench MCP pipeline (`https://blockbench-mcp-bloop.gaetanhus.fr/mcp`,
    streamable HTTP, Blockbench 5.2.4, MCP server 0.5.0), one MCP session for
    the 59 textures in a fresh `free` project: `create_texture` at 128x128 px,
    `paint_texture` with run-length rectangle operations (300-6.2k rects per
    texture, sent in chunks of 2000), `get_texture` read-back to export the
    PNG, then the temporary texture removed with `execute_script`. No PNG is
    imported into Blockbench.
  - Recipes: tiling liquids are quantised from periodic ripple waves plus
    fbm. Cloudy water = silty blue-grey ripple; muddy water = ochre-brown
    silt; stagnant water = dark green water with a pale scum film in fbm
    blobs; polluted water = grey-violet water with chemical film patches;
    seawater = teal ripple with bright foam crests; puddle = asphalt with
    shallow sky-toned water patches; wet surface = dark ground with glossy
    sheen; oil = near-black with blue-grey iridescent sheen; petrol = navy
    with violet sheen; industrial liquid = toxic green with bright bubbles;
    liquid stains = ground with dark soaked blobs and spatter.
  - Decals: every wear texture starts from a concrete, plaster, painted or
    glass base and paints its damage on top. Fine cracks = hairline random
    walks with a pale rim; deep cracks = wide dark cracks with chipped light
    lips; scratches = sparse streaks on dark panels (light: hairlines, deep:
    wide bright gouges with a dark side); bullet impacts = dark holes with
    light spalled rims; concrete chips = pale broken patches with a bevel
    edge; paint chips = olive paint broken to bare grey metal and rust; light
    rust = rims around fbm rust blooms; advanced rust = full orange-brown
    scale with dark pits; damp stains = dark blobs with a tide-mark rim; oil
    stains = black blotches on grey ground; burn marks = graduated charcoal
    halo; soot = charcoal smudge clouds; dust = pale film patches; dried mud =
    Worley cell polygons with dark cracks between plates; scuff marks =
    bright streaks with a dark shadow line; dirt smudges = brown blotches;
    mould = dark colonies with dense spores; metal chips = pale swarf
    streaks; broken glass = radial shards around an off-centre impact hole;
    explosion marks = charred centre with radial streaks; blood stains = dark
    red pools with spatter droplets.
  - Emissive and effects: the four emissive tints share one lamp-glow field
    (bright Worley cores fading to the corners) in white, red, green and
    blue; neon lights = magenta and cyan tubes with halos on a dark wall;
    glowing screens = monitors with scanline text blocks; industrial
    indicators = 4x4 LED cells (green, amber, red, off); illuminated signs =
    lit boxes with glyph blocks; traffic lights = housing with red lit, amber
    and green dimmed; flames = vertically stretched fbm tongues with bright
    ember streaks; smoke, fog, steam, gas and heat effects = fbm clouds
    (steam stretched vertically, heat effects domain-warped); embers = dark
    ash with glowing specks; sparks = bright streaks with hot cores; dust
    particles = tan cloud with specks.
  - Technical maps: base colour = neutral grey albedo; normal map = bumpy
    height field gradient quantised to 7 canonical normals around
    #8080ff; roughness = greyscale roughness patches; metallic = bright metal
    blobs on a dark dielectric field; ambient occlusion = darkness in Worley
    crevices; emissive map = black with soft glow blobs; height map =
    greyscale fbm heightfield; opacity map = white with black cut-out holes
    and grey anti-aliased edges.
  - Verification: 128x128 px, opaque RGBA PNG, 6 or 7 colours each, wrap-around
    seam difference at or below the interior neighbour difference on both
    axes for every tiling material (index maps rolled to the best matching
    cut, boundary pixels blended where needed), and every exported pixel
    compared with the painted pattern (0 mismatch on the 59 files).
