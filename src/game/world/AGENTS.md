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

- The concrete `World` API is the only door into the generated environment: read-only getters (`seed`, `seedStr`, `theme`, `structures`, `buildings`, `props`, `spawn`, `enemySpawnCandidates`, `chestSpots`, `keyLocations`, `environmentKinds`, `occupancy`, `colliders`), lookups (`getStructure`, `getStructuresByDefinition`, `getEnvironment`, `getKeyLocation`) and lifecycle mutations (`regenerate`, `addCollider`, `removeCollider`, `removeStructure`, `dispose`).
- `World` delegates generation to the generator injected in its constructor: `regenerate(seedInput, options)` calls `generator.generate(seedInput, options)`, validates the `WorldGeneration` contract (seed, theme, structures, colliders, spawn data, environment, occupancy) and only then swaps the world. A generator error or an invalid result leaves the previous world untouched.
- Collections exposed by the world are frozen read-only values: `colliders` is a frozen snapshot rebuilt whenever the collection changes, and `occupancy` is a defensive copy. Both are mutated only by the world's own methods. The world holds no player, enemy or other gameplay entity and no rendering object.

## Deterministic generation

- World generation is the behavioural reference of the legacy `genWorld`: grid `64 × 64` (`MAP_SIZE`), tile size from the legacy `T`, world half-extent from `HALF`, building placement, accessory placement, prop placement, occupancy rules, spawn and chest positions, theme-specific rules.
- All randomness in generation goes through the existing `SeededRandom` from `core/rng.js`. `Math.random()` is forbidden in `src/game/world/`.
- The seed is normalized exactly like the legacy implementation: `(seedInput || '').toUpperCase().slice(0, 16) || 'ROYAUME'`, then hashed with `hashSeed`. The theme comes from the existing `themeFor(seed)`.
- **The draw order is part of the contract.** Every `rng.int`, `rng.pick`, `rng.range`, `rng.chance` and `rng.shuffle` call happens in the same order, in the same loop, with the same arguments as in the legacy code. Do not add a draw, remove a draw, or move a draw between loops or functions.
- New content must not disturb the legacy-compatible path: an extensible selection that needs extra draws is isolated from it (the legacy kinds remain the default generation pool, and their draw sequence stays identical).
- When the legacy has an inconsistency or a rounding quirk that affects placement, it is preserved as-is. Fixing it changes worlds for existing seeds and is a separate, explicit decision.
- Determinism is verified against fixtures captured from the legacy implementation (placements, dimensions, colliders, spawns, chests, occupancy), not only against a "same seed, same output" self-check.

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
- `create()` overrides replace instance-level fields (`id`, `position`, `rotation`, `dimensions`, `footprint`, `assetId`, `metadata`, `colliders` and the category-specific config). They never change `definitionId` or `category`, and an unknown override key throws. Without an `id` override the registry generates a unique id (`<definitionId>-<n>`), `position` defaults to the origin.
- Adding a building or a prop means writing a definition and registering it. It never requires editing `WorldGenerator` or the generation loops.
- `assetId` is only set when the asset is actually registered in the render asset registry from Task 05. No fake asset ids, no placeholder paths, no generated meshes to fill the gap.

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
