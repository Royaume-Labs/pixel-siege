# AGENTS.md — `src/game/world/`

Scoped rules for the world domain. They complete `/AGENTS.md` and `src/game/AGENTS.md` and never override them.

The world is the generated environment of a run: its seed, its theme, its structures, its colliders and the positions gameplay systems need (player spawn, enemy spawn candidates, chest spots). It describes _what exists and what blocks movement_; it never renders anything and never owns gameplay entities.

## World ownership and lifecycle

- `World` is the single owner of the generated environment. It holds the normalized seed string, the numeric seed, the theme, the structure instances, the collider collection, the spawn data and the minimap data.
- `World` never owns the player, enemies, projectiles, pickups or any other gameplay entity. Gameplay systems read positions from the world through its public API; they do not store state in it.
- `World` is created by its owner (`Game`), never as a module-level singleton, never as a static cache. Two worlds may coexist in tests without interacting.
- `regenerate(seedInput, options)` rebuilds the world from scratch: previous structures, colliders, spawn data and minimap data are disposed and replaced. A regeneration never keeps a stale reference, a stale collider or a stale runtime flag from the previous generation.
- `dispose()` releases everything the world owns and is idempotent. A disposed world is inert: queries return empty results instead of throwing on half-cleared data.
- Generation (turning seed + theme into structures) is separated from runtime state (what gameplay later does to those structures). `WorldGenerator` is a pure producer: same input, same output, no side effect on the world or on the renderer.

- The concrete `World` API is the only door into the generated environment: read-only getters (`seed`, `seedStr`, `theme`, `structures`, `buildings`, `props`, `spawn`, `enemySpawnCandidates`, `chestSpots`, `keyLocations`, `environmentKinds`, `occupancy`, `colliders`, `generator`), lookups (`getStructure`, `getStructuresByDefinition`, `getEnvironment`, `getKeyLocation`) and lifecycle mutations (`regenerate`, `addCollider`, `removeCollider`, `removeStructure`, `dispose`).
- `World` delegates generation to the generator injected in its constructor: `regenerate(seedInput, options)` calls `generator.generate(seedInput, options)`, validates the `WorldGeneration` contract (seed, theme, structures, colliders, spawn data, environment, occupancy) and only then swaps the world. A generator error or an invalid result leaves the previous world untouched.
- Collections exposed by the world are frozen read-only values: `colliders` is a frozen snapshot rebuilt whenever the collection changes, and `occupancy` is a defensive copy. Both are mutated only by the world's own methods. The world holds no player, enemy or other gameplay entity and no rendering object.

## Deterministic generation

- World generation is the behavioural reference of the legacy `genWorld`: grid `64 × 64` (`MAP_SIZE`), tile size from the legacy `T`, world half-extent from `HALF`, building placement, accessory placement, prop placement, occupancy rules, spawn and chest positions, theme-specific rules.
- All randomness in generation goes through the existing `SeededRandom` from `core/rng.js`. `Math.random()` is forbidden in `src/game/world/`.
- The seed is normalized exactly like the legacy implementation: `(seedInput || '').toUpperCase().slice(0, 16) || 'ROYAUME'`, then hashed with `hashSeed`. The theme comes from the existing `themeFor(seed)`.
- **The draw order is part of the contract.** The seed roll, the per-attempt weighted definition pick (one `rng.next()`), the tile width and depth rolls, the tile position rolls, the height roll and the chest spot rolls happen in that exact order, as documented on `WorldGenerator`. Fixed ranges (`min === max`) consume no draw. Do not add a draw, remove a draw, or move a draw without updating the module documentation and the determinism tests.
- New content must not disturb the existing draw sequences: extra randomness either happens in its own isolated block after the existing draws or uses its own `SeededRandom` stream derived from the seed. A definition that is not eligible (wrong theme, weight 0) never changes a sequence it does not take part in.
- When the legacy has an inconsistency or a rounding quirk that affects placement, it is preserved as-is. Fixing it changes worlds for existing seeds and is a separate, explicit decision.
- Determinism is currently verified by the generator tests (same seed + theme = identical world, ids and colliders included; different seeds = different worlds) and by the World integration tests. Exact legacy fixtures (placements, dimensions, colliders, spawns, chests, occupancy) belong to the dedicated legacy-parity validation step of the migration; parts of the legacy builders not migrated yet (openings, decorations, accessories) are listed in the generator section below.

## Structure hierarchy

`Structure` → `Building` / `Prop`

- `Structure` is abstract and carries only what every structure shares: unique runtime instance id, definition id and category, position, rotation, dimensions and footprint, runtime state, owned colliders, metadata, optional visual asset id, `dispose()`.
- `Building` adds building-only concepts: building configuration, grid footprint, modules, entrances and openings, interior/exterior data, structural metadata and building runtime state.
- `Prop` adds prop-only concepts: collision configuration, interaction metadata, destructibility metadata, explosive properties, environment category and prop runtime state.
- There is no JavaScript class per building or prop type. A house, a warehouse, a bunker or a barrel is a `Building` or a `Prop` instance created from its definition. New content is new data, not new classes.
- Prefer composition: reusable behaviour is a module or a small collaborator owned by the structure, not a deeper inheritance chain. Do not go deeper than `Structure` → `Building`/`Prop`.
- Runtime instances are independent: two structures created from the same definition never share a mutable object. Runtime state is created per instance from the definition, and nested definition data (footprint, colliders, modules, metadata) is frozen and read-only.
- Instances expose intent-level methods for future gameplay (`damage`-style hooks, access-point state changes, collider refresh) instead of letting external systems mutate their fields. Gameplay systems will say what happened to a structure; the structure keeps its own state consistent.
- Structure mutations that change physical presence go through the structure, which asks the world collider owner to update or remove its colliders.
- The structure classes live in `structures/`: `structure.js` (abstract `Structure`), `building.js` (`Building`), `prop.js` (`Prop`) and `structure-config.js` (shared config validation and cloning). Tests sit next to them.
- `Structure` owns `id`, `definitionId` (readable as `type`), `category`, frozen `position`, `rotation`, `dimensions`, `footprint`, `metadata`, optional `assetId`, its owned `colliders` and the shared runtime state (`state`, `isAlive`, `isDestroyed`, `isDisposed`, `damageTaken`). Collider ownership changes only through `addCollider`, `removeCollider` and `replaceColliders`; `applyDamage` → `consumeDamage` → `destroy` and `refreshColliders` are the damage and destruction hooks.
- `Building` adds `wallThickness`, `modules`, `openings`, derived `entrances` (one access point per door opening, state changed through `setEntranceState`) and read-only `structural`, `interior` and `exterior` data.
- `Prop` adds `collision`, `interaction`, `destructibility`, `explosive`, `explosion`, `environmentKind` and the per-instance integrity (`hp`, `maxHp`).
- Every nested config value is cloned per instance; read-only data is deep-frozen and runtime state lives in private fields. A config object is never mutated or frozen.
- `World` attaches itself as `colliderOwner` (`addCollider` / `removeCollider`) to every structure it adopts and detaches it before disposing a structure, so runtime collider changes stay in sync with the flat collection.
- `destroy()` and `dispose()` are not the same thing. Destroying deactivates the owned colliders, drops them from the world collection through the collider owner and detaches the owner; the instance stays in the world (a ruin keeps its state, its lookups and its environment kind) until it is removed or regenerated. Disposing releases everything and makes the instance inert. A destroyed structure refuses any later collider ownership change (`addCollider`, `replaceColliders`, `attachColliderOwner`).

## Definition registration

- Definitions (`BuildingDefinition` / `PropDefinition`) describe a type: id, display name, category, dimensions, placement constraints, allowed themes, generation weight, collider description, destructibility, entrances/modules (buildings) or interaction/explosive metadata (props), and an optional asset id. Definitions are immutable and validated at construction.
- `StructureRegistry` stores definitions and is owned explicitly (passed through constructors). No global mutable singleton, no module-level map that tests have to reset.
- The registry registers, looks up by id, rejects duplicate ids, validates definitions, lists by category and filters by theme, and returns frozen definitions.
- The definition modules live next to the structure classes: `structure-definition.js` (`createStructureDefinition`) validates and deep-freezes a definition from plain data, `structure-registry.js` (`StructureRegistry`) stores and instantiates them. Both reuse `structure-config.js` and the field readers exported by `building.js` (`readBuildingFields`) and `prop.js` (`readPropFields`), so a definition accepts exactly what the matching class accepts.
- A definition is plain data: `id`, `name` (defaults to `id`), `category`, `dimensions`, `footprint` (defaults to the horizontal dimensions), `assetId` (optional), `metadata`, `colliders` (cloned per instance), `generation` (`weight` default 1, `themes` default `null` meaning every theme, `placement` read-only constraints) plus the `Building` fields or the `Prop` fields. A field from the other category is rejected, so a typo fails loudly instead of being ignored.
- `StructureRegistry` API: `register(definition)` returns the frozen definition and throws on duplicates, `get(id)` returns the definition or `null`, `has(id)`, `list({ category, theme })` returns a frozen list in registration order, `definitions` / `size`, and `create(definitionId, overrides)` instantiates `Building` or `Prop` from the definition category. Two registries never share a definition.
- Every definition carries a `version` derived from its normalized content (`computeDefinitionVersion`: FNV-1a hash of the canonical JSON, `v1-<hex>`, placement rules included). `StructureRegistry.versions()` snapshots `{ [definitionId]: version }` and `verifyVersions(versions)` refuses a recorded definition that changed or is not registered anymore; `verifyDefinitionVersion(definition, expected)` is the single-definition check. A definition never stores a hand-written version: `createStructureDefinition()` recomputes it and rejects a mismatched `version` field.
- `world-save.js` is the persistence bridge (save format 2): `createWorldSave(world, registry)` writes the JSON-safe save of a generated world (`format`, `seedStr`, `themeId`, `definitionVersions` with only the definitions the world actually used, i.e. the `definitionId` of its structures, so changing a definition the world never instantiated never refuses the save, and `definitionPool`, the ordered `[{ id, version }]` snapshot of the theme's draw pool returned by `drawPoolFor(registry, themeId)`), `readWorldSave(save, registry)` validates it, runs `registry.verifyVersions()` on the used definitions and verifies the draw pool before anything is rebuilt — a load is refused as soon as an eligible definition was added, removed (or muted to weight 0), reordered or modified, even when the saved world never instantiated it, because the weighted pick walks that pool in registration order — and `restoreWorldFromSave(save, registry, world)` checks that `registry` is the exact registry (`===`) the world's generator was built with (exposed read-only as `World.generator` and `WorldGenerator.registry`), then regenerates the world from the saved seed and theme. A save is only the description of the generated world (seed + theme + used definition versions + draw pool), never its runtime state; a refused save leaves the world untouched. Definitions the saved theme can never pick (another `themes` list, weight 0) are neither stored nor checked, so adding or drifting one never refuses a save. The pool rule applies to props too: when prop definitions join the generator's draw pool, they are listed in `definitionPool` (registration order, theme-eligible, positive weight) and verified the same way. The registry is passed explicitly, `World` does not hold it. The bridge is not wired into a game save flow yet (the game has no persistence layer and `Game` does not own a `World`): it is exposed for the persistence task that will plug it in.
- `generation.placement.openings` is validated when the definition is registered (`readOpeningSpec()` in `opening-spec.js`), not when a world is generated: an unknown field, a malformed door/window/gap count or a `head` not above the `sill` throws at registration. A spec that only gives `sill` or only `head` is compared against the roll default of the missing bound (`DEFAULT_SILL` 1.0, `DEFAULT_HEAD` 2.2), the same defaults `rollOpenings()` uses.
- `create()` overrides replace instance-level fields (`id`, `position`, `rotation`, `dimensions`, `footprint`, `assetId`, `metadata`, `colliders` and the category-specific config). They never change `definitionId` or `category`, and an unknown override key throws. Without an `id` override the registry generates a unique id (`<definitionId>-<n>`), `position` defaults to the origin.
- Adding a building or a prop means writing a definition and registering it. It never requires editing `WorldGenerator` or the generation loops.
- `assetId` is only set when the asset is actually registered in the render asset registry from Task 05. No fake asset ids, no placeholder paths, no generated meshes to fill the gap.

## World generator and legacy content

- `WorldGenerator` (`world-generator.js`) is the pure producer injected into `World`. It is constructed with `{ registry, buildingCount?, buildingCountSpread? }` and exposes `generate(seedInput, { theme? })` and a read-only `registry` getter. The registry is the only source of content: the generator lists the `building` definitions eligible for the theme with `registry.list({ category: 'building', theme: theme.id })`, picks one by weight and instantiates it through `registry.create()`. It knows no type by name and never creates a structure that is not registered. That draw pool is exported as `drawPoolFor(registry, themeId)`: the theme-eligible building definitions with a positive weight, in registration order — the exact list the pick walks (and the list a world save records).
- The seed is normalized (`(seedInput || '').toUpperCase().slice(0, 16) || 'ROYAUME'`) and hashed with `hashSeed`. The theme defaults to `themeForSeed(seed)` (`THEMES[seed % THEMES.length]`, the legacy `themeFor`) and can be forced with `options.theme` (an id from `data/themes.js`; an unknown id throws). Unknown options throw.
- A definition's `generation.placement` is the vocabulary the generator honours; unknown fields throw:
  - `tiles.width` / `tiles.depth`: integer `{ min, max }` tile footprint rolled with `rng.int` (defaults to the definition footprint divided by the tile size);
  - `height`: `{ min, max }` wall height rolled with `rng.range` (defaults to `dimensions.height`);
  - `inset`: legacy body inset (`body = tiles * TILE_SIZE - inset`) applied to both horizontal dimensions;
  - `clearance`: number of free tiles required around the footprint (legacy `areaFree` halo, 1 for the legacy buildings);
  - `margin`: free tiles kept along the grid border (legacy 2);
  - `minRadius`: minimum distance of the centre from the world origin;
  - `chestSpots`: `{ min, max, inset }`, number of chest spots rolled with `rng.int` and placed `inside: true` within `inset` of the body edges;
  - `openings`: door/window/gap spec read by `readOpeningSpec()` (`opening-spec.js`), validated at definition registration (see below).
- `generation.weight` drives the weighted pick: weight 0 means never picked, a registry without an eligible definition still yields a valid empty world. Registration order is the tie order (the legacy pool order `house ×3, warehouse ×2, lab, bunker, ruin ×2, tower` is reproduced by the weights).
- Instance ids are derived from the definition, the seed, the theme and the placement location, never from a counter: `<definitionId>-<seedHex>-<themeId>-<i0>-<j0>` (tile coordinates of the footprint origin), passed as the `id` override. Neither the placement index, nor the weights, nor the registry content enter the id: adding a definition or rebalancing weights cannot slide an existing id onto another structure (two buildings can never share a footprint origin, so the id stays unique), and a forced theme (`options.theme`) never shares ids with the seed's default theme. The generator never relies on the registry auto-id counter (which is per registry and therefore not stable across regenerations); the `World` refuses duplicate instance ids, so two registries both handing out `house-1` is rejected on `regenerate()`.
- Placement runs on the `64 × 64` occupancy grid (`MAP_SIZE`, `TILE_SIZE`): the cross road (`±3` tiles) and the central plaza (`±4` tiles) are marked `ROAD`, a placed footprint is marked `STRUCTURE`, and nothing may touch road, plaza, margin or another footprint's clearance halo. The player spawn and every entry of `keyLocations` (`plaza`, the legacy world centre) stay outside every footprint.
- `generate()` returns the `WorldGeneration` contract: seed, theme, structures, the flat collider list (the structures' own colliders, snapshot of the clones each instance owns), spawn, chest spots, key locations and the occupancy grid. Colliders of a building instance are built from its definition: one solid `wall` slab per side (`kind: 'wall'`, `map: true`, wall thickness from `wallThickness`, height from the rolled height) plus the optional solid `roof` slab from `structural.roof` (`expand: { width, depth }`, `thickness`, `kind: 'roof'`, `map: false`). None of the legacy buildings is destructible or explosive. Wall segmentation around doors and windows arrives with the building modules.
- Legacy content lives next to the definitions in `structures/legacy-buildings.js`: `LEGACY_BUILDING_DEFINITIONS` holds the six legacy building definitions as plain data (values transcribed from the legacy builders: tile ranges, heights, wall thickness, roof slab, chest spot rules, weights), and `createLegacyStructureRegistry()` returns a fresh `StructureRegistry` holding them. There is no class per building type. The seven legacy accessories are not migrated yet.
- Three things are deliberately still missing from the legacy world and come with their own lots: the seven accessories and their props (`environment` tracking, spawn candidates from free tiles), the building modules (openings/doors/windows cut into the wall colliders, interior walls, decorations), and the collision queries.

## Collider ownership

- A `Collider` is a logical AABB with the legacy fields and conventions: position, min/max coordinates, width/height/depth, kind/category, owning structure id, destructibility metadata (`destructible`, `hp`, `score`) and collision state (`alive`, `solid`). No third-party physics engine.
- Colliders are created from a structure's definition and owned by that structure's instance; the world owns the flat collection used for queries. One structure may own several colliders.
- Registration, removal and cleanup go through the world (or its collision owner). Gameplay systems never push to or splice the collider array themselves; they request destruction and the world applies it and emits the fact.
- Colliders carry no `THREE.Mesh`, no material and no scene reference. The logical world and its collisions are testable in Node without WebGL; a render layer may associate a visual object with a structure separately.
- When a structure is destroyed, removed or regenerated, its colliders are marked dead and removed from the collection in the same operation.

## Logical world and visual rendering

- `src/game/world/` never imports `three`, never touches the DOM and never builds geometry, materials or textures. The world describes structures, dimensions, footprint and geometry description; the render layer decides how they look.
- World generation stays fully functional with no external asset: a definition without an asset id is still a valid, collidable structure.
- Theme-specific data (colors, names, tags) is read from `data/themes.js`; the world does not duplicate or redefine theme tables.

## Dynamic environment metadata

- Structures declare what they _are_ so future systems can act on them: static structure, destructible structure, explosive object, interactive object (doors, openings). Mechanics (combat, explosions, damage, destruction effects) are not implemented in this domain.
- Metadata is data on the definition and read-only state on the instance; future systems will ask the world to change it.
- Because runtime state is per instance, a barrel destroyed on one side of the map never affects another barrel created from the same definition.

## Collision query conventions

- Collision queries live in a dedicated module and are consumed through the world's public API; callers never iterate the internal collider array directly.
- The query API covers: circle versus AABB (with movement resolution and support/ground detection), ray versus AABB, ray versus world colliders, ground/support detection, world boundary checks, and queries filtered by collider category.
- Tolerances, thresholds and resolution rules mirror the legacy implementation exactly (support band, vertical overlap window, nearest-edge push when the centre is inside a box, minimum epsilons).
- Queries are allocation-free on the hot path: results are returned in reused or caller-provided objects, no array literal per call, no temporary vectors created per collider, indexed loops over the collider collection.
- Queries are pure with respect to the world: a query never mutates colliders or structures. Only an explicit resolve call may move the queried position vector.
- Queries are independent from rendering objects and from `three`.

## Resource cleanup

- `dispose()` frees what the object owns: structures release their colliders and references to external assets, the world clears its collections and spawn data and leaves no listener or timer behind.
- Cleanup is idempotent everywhere: calling `dispose()` twice is safe and silent.
- Nothing in `src/game/world/` registers timers, `requestAnimationFrame`, DOM listeners or global handlers. There is nothing to unregister except what an owner injected.
- After `regenerate()` or `dispose()`, no reference to a previous structure instance survives in the world, in its colliders or in its minimap data.
