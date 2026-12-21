# World architecture — `src/game/world/`

`src/game/world/` produces and owns the generated environment of a run: the
normalized seed, the theme, the structure instances (buildings and props), the
flat collider collection and the positions gameplay systems will need (player
spawn, chest spots, key locations, occupancy grid). It is pure ES module logic:
no React, no DOM, no `three`, no rendering objects. The world describes _what
exists and what blocks movement_; the render layer decides how it looks.

This document describes the code as it is on the `agent/feat/world-generation`
branch. Task 06 is delivered in several issues: world ownership, structure
classes, definitions, the registry, the generator, the six legacy buildings,
world saves, the seven legacy props and their deterministic placement (#9), the
collision query API (#10), the spawn manager (#11) and the minimap data
exposure (#12) are all in place. Every section below describes the delivered
code and what is kept out of scope for later tasks.

Related documents:

- [`AGENTS.md`](../AGENTS.md) — repository rules, language rules, dependency
  direction and validation commands.
- [`src/game/world/AGENTS.md`](../src/game/world/AGENTS.md) — the scoped
  rules of this domain (ownership, determinism, colliders, cleanup).
- [`audit-legacy.md`](audit-legacy.md) — the technical audit of the legacy
  build: legacy formulas, quirks and the migration plan. Not duplicated here.
- [`data-layer.md`](data-layer.md) — the frozen theme table (`THEMES`) the
  generator reads.
- [`asset-pipeline.md`](asset-pipeline.md) — how external models and textures
  are registered and loaded by the render layer.

## 1. Module map

| Module                               | Exports                                                                                                                                                                                                    | Role                                                                                                                |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `world-constants.js`                 | `MAP_SIZE`, `TILE_SIZE`, `WORLD_HALF_EXTENT`, `WORLD_BORDER`, `DEFAULT_SEED`, `MAX_SEED_LENGTH`, `DEFAULT_SPAWN`, `OCCUPANCY`, `STRUCTURE_CATEGORIES`, `OPENING_SIDES`, `OPENING_TYPES`, `ENTRANCE_STATES` | Legacy constants shared by the whole domain.                                                                        |
| `world.js`                           | `World`                                                                                                                                                                                                    | Owner of one generated world: validation, adoption, lookups, collider collection, cleanup.                          |
| `world-generator.js`                 | `WorldGenerator`, `WORLD_GENERATOR_VERSION`, `WORLD_KEY_LOCATIONS`, `themeForSeed`, `resolveThemeId`, `drawPoolFor`                                                                                        | Pure producer of a `WorldGeneration` from a seed, an optional theme and a registry.                                 |
| `building-modules.js`                | `ROOF_KINDS`, `rollOpenings`, `segmentWall`, `createWallColliders`, `roofBands`, `createBuildingModules`, `createBuildingDecor`                                                                            | Openings, wall segmentation, colliders and module descriptors of a building.                                        |
| `opening-spec.js`                    | `readOpeningSpec`, `DEFAULT_DOOR_WIDTH`, `DEFAULT_DOOR_HEIGHT`, `DEFAULT_WINDOW_WIDTH`, `DEFAULT_SILL`, `DEFAULT_HEAD`                                                                                     | Validates the `generation.placement.openings` spec of a building definition at registration.                        |
| `prop-placement.js`                  | `PropPlacer`, `readPropSteps`                                                                                                                                                                              | Validates the `generation.placement.steps` of prop definitions and replays the legacy accessory block.              |
| `structures/structure.js`            | `Structure`                                                                                                                                                                                                | Abstract base class: identity, transform, dimensions, footprint, metadata, colliders, runtime state.                |
| `structures/building.js`             | `Building`, `readBuildingFields`                                                                                                                                                                           | Building fields: wall thickness, modules, openings, entrances, structural/interior/exterior data.                   |
| `structures/prop.js`                 | `Prop`, `readPropFields`                                                                                                                                                                                   | Prop fields: collision, interaction, destructibility, explosive/explosion, environment kind, integrity.             |
| `structures/structure-config.js`     | Validation and cloning helpers                                                                                                                                                                             | Non-empty strings, plain objects, numbers, plain-data clone, frozen records, positions, dimensions, collider lists. |
| `structures/structure-definition.js` | `createStructureDefinition`, `computeDefinitionVersion`, `verifyDefinitionVersion`, `COMMON_DEFINITION_FIELDS`, `BUILDING_DEFINITION_FIELDS`, `PROP_DEFINITION_FIELDS`                                     | Validates and deep-freezes a definition, derives its FNV-1a version.                                                |
| `structures/structure-registry.js`   | `StructureRegistry`                                                                                                                                                                                        | Owns definitions of one run: register, get, has, list, versions, verifyVersions, create.                            |
| `structures/legacy-buildings.js`     | `LEGACY_BUILDING_DEFINITIONS`, `createLegacyStructureRegistry`                                                                                                                                             | The six legacy building definitions as plain data and a factory returning a fresh registry.                         |
| `structures/legacy-props.js`         | `LEGACY_PROP_DEFINITIONS`                                                                                                                                                                                  | The seven legacy prop definitions as plain data (colliders, destructibility, placement steps).                      |
| `world-save.js`                      | `WORLD_SAVE_FORMAT`, `createWorldSave`, `readWorldSave`, `restoreWorldFromSave`                                                                                                                            | Save bridge: JSON-safe description of a generated world, drift checks, restore.                                     |

Tests sit next to their module (`*.test.js`); `world-generator.golden.test.js`
pins the current generator version.

## 2. World ownership and lifecycle

`World` is the single owner of a generated environment. It never owns the
player, enemies, projectiles, pickups or any other gameplay entity, and never
renders anything. It is created by its owner (`Game`, later) as a regular
instance — never a module-level singleton or a static cache — so two worlds can
coexist in tests without interacting.

```js
import { World } from './world.js'
import { WorldGenerator } from './world-generator.js'
import { createLegacyStructureRegistry } from './structures/legacy-buildings.js'

const registry = createLegacyStructureRegistry()
const world = new World({ generator: new WorldGenerator({ registry }) })
world.regenerate('ROYAUME')
```

### Construction and injection

The constructor takes `{ generator }`. The generator must expose a
`generate(seedInput, options)` method (any object implementing that contract
can be injected in tests). Without a generator the world stays empty and
`regenerate()` throws. The generator is never swapped afterwards:
`world.generator` returns it read-only.

`World` itself never generates anything: `regenerate(seedInput, options)` calls
`generator.generate(seedInput, options)`, fully validates the returned
`WorldGeneration` (seed string, numeric seed, theme with a non-empty id,
colliders as an array of unique objects, structures with unique non-empty ids
and valid categories whose owned colliders all appear in the flat collection,
environment entries pointing at known structures, key locations with unique
ids, finite spawn coordinates, optional `Int8Array` occupancy of
`MAP_SIZE * MAP_SIZE` cells) and only then swaps the world. A generator error
or an invalid result leaves the previous world untouched.

### State exposed to consumers

| Getter                             | Content                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `generator`                        | Injected generator, or `null`.                                                                                           |
| `isGenerated`, `isDisposed`        | Lifecycle flags.                                                                                                         |
| `seedStr`, `seed`, `theme`         | Normalized seed string, its numeric hash, the frozen theme from `data/themes.js`.                                        |
| `structures`, `buildings`, `props` | Frozen arrays of structure instances, in generation order.                                                               |
| `colliders`, `colliderCount`       | Frozen snapshot of the flat collider collection (stable identity until the collection changes) and its length.           |
| `spawn`                            | Frozen `{ x, z }` player spawn point.                                                                                    |
| `enemySpawnCandidates`             | Frozen array of `{ x, z }` candidate enemy spawn points, emitted by `WorldGenerator` from their own seed-derived stream. |
| `chestSpots`                       | Frozen array of `{ x, z, inside }` chest positions.                                                                      |
| `keyLocations`                     | Frozen array of `{ id, x, z }` (the generator emits `plaza` at the centre).                                              |
| `environmentKinds`                 | Frozen list of tracked environment kinds (barrels, crates, lamps), populated by the generated props.                     |
| `occupancy`                        | Defensive copy of the `64 × 64` `Int8Array` occupancy grid, or `null`; mutating the copy never affects the world.        |

All these are read-only values (frozen arrays or copies). `getStructure(id)`,
`getStructuresByDefinition(definitionId)`, `getEnvironment(kind)` and
`getKeyLocation(id)` return the instance or a frozen list, or `null` / an empty
frozen list.

### Collision queries

Gameplay systems query the world instead of iterating `world.colliders`:

| Method                                                             | Role                                                                                                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `collideCircle(pos, radius, feetY, bodyHeight, doResolve?, out?)`  | Legacy `collideCircle`: circle versus AABB, support detection, optional resolution of `pos` in place, `{ hit, support }`.                   |
| `rayWorld(ox, oy, oz, dx, dy, dz, maxT, skipCollider?, out?)`      | Legacy `rayWorld`: nearest alive collider hit `{ t, col, ground: false }` or ground hit `{ t, col: null, ground: true }`, `null` on a miss. |
| `rayEnemies(enemies, ox, oy, oz, dx, dy, dz, maxT, ignore?, out?)` | Legacy `rayEnemies` over caller-provided enemy views; the world never owns enemies.                                                         |
| `collidersOfKind(kind)`                                            | Frozen snapshot of the colliders of one kind, in collection order.                                                                          |

An ungenerated or disposed world is inert: `collideCircle` returns
`{ hit: false, support: null }` without moving `pos`, `rayWorld` and
`rayEnemies` return `null`, and `collidersOfKind` returns an empty frozen list.

### Lifecycle mutations

- `regenerate(seedInput, options)` disposes every previous structure, drops
  every previous collider, spawn point, lookup and occupancy value, adopts the
  new generation and attaches the world as `colliderOwner` to every adopted
  structure (`structure.attachColliderOwner(world)`). No stale structure, collider
  or runtime flag survives. Returns the world for chaining. Throws on a
  disposed world.
- `dispose()` releases everything the world owns (structures are disposed,
  colliders dropped, collections and spawn data cleared) and is idempotent.
  A disposed world is inert: getters return empty results, `addCollider`,
  `removeCollider` and `removeStructure` return `false`, collision queries
  return their inert result (`{ hit: false, support: null }`, `null` or an
  empty frozen list), and `regenerate()` throws.
- `addCollider(collider)` registers a runtime collider (duplicate registration
  is ignored, returns `false`), `removeCollider(collider)` drops one, and
  `removeStructure(structure)` removes a structure instance from the world: its
  colliders leave the flat collection in the same operation, the collider owner
  is detached, the instance is disposed, and every lookup (`structures`,
  `buildings`, `props`, `getStructure`, `getStructuresByDefinition`,
  `environment`) stops referencing it. Gameplay systems never splice the
  collider array themselves.

`World` holds no player, enemy or rendering object, and registers no timer,
`requestAnimationFrame`, DOM listener or global handler.

## 3. Structure inheritance and composition

`Structure` → `Building` / `Prop`. There is no class per building or prop type:
a house, a warehouse or a barrel is a `Building` or `Prop` instance created
from a definition. The hierarchy is never deeper than these two levels;
reusable behaviour is a module or a small collaborator, not a subclass.

| Layer       | Owns                                                                                                                                                                                                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Structure` | `id`, `definitionId` (alias `type`), `definitionVersion`, `category`, frozen `position` (`{x,y,z}`), `rotation`, `dimensions`, `footprint`, `metadata`, optional `assetId`, owned `colliders`, and the shared runtime state (`state`, `isAlive`, `isDestroyed`, `isDisposed`, `damageTaken`). |
| `Building`  | `wallThickness` (default `0.5`), `modules`, `openings`, derived `entrances` (one access point per `door` opening, id `door-<SIDE>-<n>`, started `open`), read-only `structural`, `interior`, `exterior`, and the door `setEntranceState()`.                                                   |
| `Prop`      | `collision`, `interaction`, `destructibility`, `explosive`, `explosion`, `environmentKind` and the per-instance integrity (`hp`, `maxHp`).                                                                                                                                                    |

Rules that hold for every structure instance:

- Instances are independent. Every nested config value is cloned per instance
  (`readConfigColliders`, `readPlainData`) and read-only data is deeply frozen,
  so two instances built from the same definition never share a mutable object,
  a collider or a runtime flag.
- Collider ownership changes only through `addCollider`, `removeCollider` and
  `replaceColliders`; the attached collider owner (`World`) is notified so its
  flat collection stays in sync. `attachColliderOwner(owner)` /
  `detachColliderOwner()` manage that link; `World` attaches itself when it
  adopts a structure.
- Mutations are intent-level methods, not public writable fields:
  `applyDamage(amount)` records damage and calls the protected `consumeDamage`
  hook; the base implementation keeps the structure alive, `Prop` reduces its
  `hp` when destructible; `refreshColliders()` re-synchronises colliders with
  the runtime state; `destroy()` deactivates every owned collider
  (`alive = false`, `solid = false`), drops it from the collider owner and
  detaches the owner; `dispose()` releases everything and makes the instance
  inert. Both are idempotent. Destroying is not disposing: a destroyed
  structure stays in the world (a ruin keeps its state, lookups and
  environment kind) until it is removed or regenerated, and it refuses any
  later collider change (`addCollider`, `replaceColliders`,
  `attachColliderOwner` throw).

`Structure` is abstract: instantiating it directly throws. Each subclass
declares its static category (`building` / `prop`), which the registry uses to
pick the class.

## 4. Definition registry

Definitions describe a type of structure as plain data; instances describe one
placed structure during a run. `createStructureDefinition(input)` validates
and deep-freezes a definition; `StructureRegistry` stores them.

Definition fields (unknown fields throw, including a field of the other
category, so a typo fails loudly):

| Group    | Fields                                                                                                                                                                                                                                                                        |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Common   | `id`, `name` (defaults to `id`), `category` (`building` / `prop`), `dimensions` (`{width,height,depth}`, positive), `footprint` (defaults to horizontal dimensions), `assetId` (optional), `metadata`, `colliders`, `generation`, `version` (derived, never written by hand). |
| Building | `wallThickness`, `modules`, `openings`, `structural`, `interior`, `exterior`.                                                                                                                                                                                                 |
| Prop     | `collision`, `interaction`, `destructibility`, `explosive`, `explosion`, `environmentKind`.                                                                                                                                                                                   |

The category fields go through the same readers as `Building` and `Prop`
(`readBuildingFields`, `readPropFields`), so a definition accepts exactly what
the matching class accepts.

`generation` holds the selection data: `weight` (non-negative number, default
`1`; `0` means the definition is never picked), `themes` (`null` = every theme,
or an array of theme ids from `data/themes.js`, duplicates refused) and
`placement` (read-only constraints read by the generator, see §5). The
`placement.openings` spec is validated at registration by `readOpeningSpec()`.

### Versions

Every definition carries a `version` derived from its normalized content:
`computeDefinitionVersion()` hashes the canonical JSON (object keys sorted
recursively, arrays kept in order) with FNV-1a and returns `v1-<8 hex digits>`.
Any change to the data, placement rules included, changes the version;
`createStructureDefinition()` recomputes it and rejects a mismatched `version`
field. `verifyDefinitionVersion(definition, expected)` is the single check.

### Registry API

`StructureRegistry` is owned explicitly and passed through constructors: no
global singleton, no module-level map, two registries never share a definition.

| Method                             | Behaviour                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `register(definition)`             | Validates, freezes, refuses duplicate ids, returns the frozen definition.                                                                        |
| `get(id)` / `has(id)`              | Lookup by id; `get` returns `null` when unknown.                                                                                                 |
| `list({ category?, theme? })`      | Frozen list in registration order, optionally filtered by category and/or the definitions a theme may pick (`themes` null or containing the id). |
| `versions()`                       | Frozen `{ [definitionId]: version }` snapshot.                                                                                                   |
| `verifyVersions(versions)`         | Refuses a saved definition that is not registered anymore or whose version drifted.                                                              |
| `create(definitionId, overrides?)` | Instantiates the definition's category (`Building` or `Prop`).                                                                                   |
| `definitions`, `size`              | Frozen list of all registered definitions and count.                                                                                             |

`create()` overrides may replace instance-level fields (`id`, `position`,
`rotation`, `dimensions`, `footprint`, `assetId`, `metadata`, `colliders` and
the category-specific fields). They never change `definitionId`, `category` or
`definitionVersion`, and an unknown override throws. Without an `id` override
the registry generates `<definitionId>-<n>` from its own counter; `position`
defaults to the origin.

Adding a building or prop type means writing a definition and registering it.
`WorldGenerator` never names a type and never creates a structure that is not
registered, so content changes never touch the generator.

## 5. How to add a new building

A complete `BuildingDefinition`, copyable as-is:

```js
import { STRUCTURE_CATEGORIES } from './world-constants.js'
import { StructureRegistry } from './structures/structure-registry.js'

const clocktowerDefinition = {
  id: 'clocktower',
  name: 'Beffroi',
  category: STRUCTURE_CATEGORIES.BUILDING,
  // Nominal size used when the definition is instantiated outside the generator.
  dimensions: { width: 4.5, height: 6.5, depth: 4.5 },
  // Tile footprint (in world units) used to derive default tiles when
  // generation.placement.tiles is omitted.
  footprint: { width: 7.5, depth: 7.5 },
  wallThickness: 0.6,
  modules: [
    { kind: 'parapet', height: 0.4, thickness: 0.3, offset: 0.15 },
    {
      kind: 'chimney',
      chance: 0.5,
      width: 0.8,
      depth: 0.8,
      height: 1.4,
      spread: 0.2,
    },
  ],
  structural: {
    roof: { expand: { width: 0.8, depth: 0.8 }, thickness: 0.4 },
  },
  interior: { floors: 2 },
  metadata: { legacyKind: 'clocktower' },
  generation: {
    weight: 1,
    themes: ['ruins', 'desert'],
    placement: {
      tiles: { width: { min: 3, max: 4 }, depth: { min: 3, max: 4 } },
      height: { min: 6, max: 8 },
      inset: 1.2,
      clearance: 1,
      margin: 2,
      minRadius: 8,
      chestSpots: { min: 1, max: 2, inset: 2 },
      openings: {
        doors: 1,
        doorWidth: 2.2,
        doorHeight: 2.5,
        windows: { min: 2, max: 3 },
        sill: 3,
        head: 4.2,
      },
    },
  },
}

const registry = new StructureRegistry()
const definition = registry.register(clocktowerDefinition)
```

What each placement field drives in `WorldGenerator`:

| Field               | Effect                                                                                                                                                                                              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tiles.width/depth` | Integer `{ min, max }` tile footprint rolled with `rng.int`; defaults to the footprint divided by `TILE_SIZE`, rounded (minimum 1). Must fit inside the grid minus `margin`.                        |
| `height`            | `{ min, max }` wall height rolled with `rng.range`; defaults to `dimensions.height`.                                                                                                                |
| `inset`             | Legacy body inset: `body = tiles * TILE_SIZE - inset` on both horizontal axes (legacy buildings use `1.2`).                                                                                         |
| `clearance`         | Free tiles required around the footprint (legacy `areaFree` halo); default `0`.                                                                                                                     |
| `margin`            | Free tiles kept along the grid border; default `0` (legacy buildings use `2`).                                                                                                                      |
| `minRadius`         | Minimum distance of the building centre from the world origin; default `0`.                                                                                                                         |
| `chestSpots`        | `{ min, max, inset }`: count rolled with `rng.int`, then `min..max` spots placed `inside: true` within `inset` of the body edges (`{ x, z }` pairs, `x` then `z` per spot). Absent = no chest spot. |
| `openings`          | Door/window/gap spec validated at registration (see §7). Absent = solid walls with no opening.                                                                                                      |

`weight` and `themes` decide the draw pool: `registry.list({category: 'building', theme })`
filtered to positive weights. In a registry holding only the clocktower, every
building slot is a clocktower; registered next to the legacy definitions in the
same registry (for example `createLegacyStructureRegistry()` followed by
`registry.register(clocktowerDefinition)`), it competes with them by weight in
registration order, and only for the themes it allows. It never appears in a
`neon`, `boreal` or `toxic` world because of `themes: ['ruins', 'desert']`.

The definition's `version` is derived (`v1-ea061f47` for the example above);
never write it by hand. Changing any value above changes the version, which is
what makes world saves refuse a drifted registry (§12).

## 6. How to add a new prop

A complete `PropDefinition`:

```js
import { STRUCTURE_CATEGORIES } from './world-constants.js'

const barrelDefinition = {
  id: 'barrel',
  name: 'Baril explosif',
  category: STRUCTURE_CATEGORIES.PROP,
  dimensions: { width: 0.9, height: 1.2, depth: 0.9 },
  footprint: { width: 0.9, depth: 0.9 },
  colliders: [
    {
      kind: 'prop',
      map: true,
      structureId: null,
      minx: -0.45,
      maxx: 0.45,
      miny: 0,
      maxy: 1.2,
      minz: -0.45,
      maxz: 0.45,
      alive: true,
      solid: true,
      destructible: true,
      explosive: true,
      hp: 30,
      maxhp: 30,
      score: 25,
    },
  ],
  collision: { solid: true, kind: 'prop' },
  interaction: { usable: false },
  destructibility: { destructible: true, maxHp: 30, score: 25 },
  explosive: true,
  explosion: {
    radius: 6,
    enemyDamage: 60,
    playerDamage: 35,
    structureDamage: 40,
  },
  environmentKind: 'barrel',
  metadata: { legacyKind: 'barrel' },
  generation: { weight: 2, themes: null },
}
```

Field semantics:

- `collision`: `{ solid?: boolean, kind?: string }` (defaults `solid: true`,
  `kind: 'prop'`). `kind` is the legacy collider kind.
- `interaction`: read-only metadata record, empty by default.
- `destructibility`: `{ destructible?: boolean, maxHp?: number, score?: number }`;
  a destructible prop must declare a positive `maxHp`. The instance starts
  with `hp = maxHp`; `applyDamage()` reduces it and destroys the prop at `0`.
  Indestructible props ignore damage.
- `explosive`: boolean, `false` by default. `explosion` is only allowed on an
  explosive prop and requires `radius`; `enemyDamage`, `playerDamage`,
  `structureDamage` default to `0`.
- `environmentKind`: optional string under which the prop is tracked (for
  example `barrel`, `crate`, `lamp`); `null` when absent.
- `colliders`: descriptors cloned per instance (`readConfigColliders`). When a
  caller builds an instance by hand with `registry.create('barrel')`, the
  descriptors keep their fields verbatim (`structureId: null` in the example);
  the generator produces the colliders of an instance itself and stamps
  `structureId` with the instance id.
- `generation`: `weight` / `themes` (same pool rule as buildings) and
  `placement: { steps }`, the placement blocks that emit the prop during
  generation (§8).
- `collision`: also accepts `map` (boolean, default `true`), the legacy
  minimap flag: `false` keeps the collider off the minimap (exactly like the
  legacy `map: true` literals read by the minimap builder).

`registry.register(barrelDefinition)`, `registry.list({ category: 'prop' })`
and `registry.create('barrel', { id, position })` work and return a `Prop`
instance with the metadata above and its collider owned through the collider
owner once attached to a world. During generation, `WorldGenerator` lists the
theme's draw pool with `registry.list({ theme })` (buildings and props,
positive weight) and runs the prop steps after the building loop: see §8 for
the step schema and the legacy accessory order. The seven legacy props are
registered as plain data in `structures/legacy-props.js`
(`LEGACY_PROP_DEFINITIONS`) and registered by
`createLegacyStructureRegistry()` right after the six buildings.

## 7. Defining reusable building modules

A building is composed of modules, not subclasses. Two layers:

**Openings** (`opening-spec.js`, `building-modules.js`). The definition's
`generation.placement.openings` spec is validated by `readOpeningSpec()` at
registration. It either describes doors/windows or ruin gaps, never both:

- Doors and windows: `doors` (0..4), `doorWidth` (2.2), `doorHeight` (2.5),
  `windows` (`null`, a count or `{ min, max }`), `windowWidth` (1.7), `sill`
  (1.0), `head` (2.2). When only one of `sill` / `head` is given it is compared
  against the other bound's default, and `head <= sill` is refused.
- Gaps: `{ chance?, start?, length?, spacing?, edge?, stop? }` where `start`,
  `length` and `spacing` are ranges. Used by the ruin.

`rollOpenings(spec, rng, body)` rolls the openings of one instance in the
legacy order and returns `{ side: 'N'|'S'|'E'|'W', start, end, type: 'door'|'window'|'gap', height, sill, head }`
entries. `segmentWall({ side, length, height }, openings)` cuts a wall around
them: a door leaves the wall above the door head, a window leaves a sill
segment below and a lintel above, a gap leaves a full-height breach; segment
tolerances (`SEGMENT_TOLERANCE`, `MIN_SEGMENT_LENGTH`) and door/window head
gaps mirror the legacy `buildWallSide`.

**Modules and decor** (`definition.modules`, `createBuildingModules`,
`createBuildingDecor`). `modules` is a list of read-only descriptors, each
with a `kind`; `createBuildingDecor(definition, rng, bounds)` turns them into
colliders plus module records. Supported kinds:

| `kind`            | Effect                                                                                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parapet`         | Four solid roof boxes on the roof edge (`height`, `thickness`, `offset`), as `roof` colliders with `map: false`.                                                     |
| `chimney`         | Rolls `rng.chance(chance)`; on success one roof box at a random spot within `spread` of the centre (`width`, `depth`, `height`).                                     |
| `pillar`          | Four interior wall pillars (`size`, `offset` as a fraction of width/depth) as `wall` colliders with `map: true`.                                                     |
| `partition`       | Interior wall along X with a rolled door opening (`thickness`, `doorWidth`, `doorHeight`, `door: { min, margin }` or `null`).                                        |
| `cross-partition` | Second partition along Z, rolled only when the body is deeper than `minDepth`; `chance`, `offset`, `thicknessRatio`, `shrink`, fixed `door: { start, end, height }`. |
| `roof-plot`       | Four solid `roof` boxes on the roof corners (`size`, `height`, `inset`).                                                                                             |
| `rubble`          | `count: { min, max }` destructible-looking rubble boxes on the floor (`lengthMin/Max`, `heightMin/Max`, `depthMin/Max`, `inset`), as `prop` colliders.               |
| `column`          | Rolls `rng.chance(chance)`; on success one remaining wall column (`spread`, `size`, `extraHeight`).                                                                  |

An unknown `kind` throws when the definition is generated.

**Roofs.** `structural.roof` is optional (`ruin` has none): either a single
slab `{ expand: { width, depth }, thickness }` (kind `slab`), or the legacy
warehouse skylight bands `{ expand, thickness, bands: { strip, middle, overhang } }`
(kind `bands`), which `roofBands()` places as three strips. The bands are
transcribed from the legacy formula, middle strip included (`z + strip / 2`,
off-centre in the legacy build). `createBuildingModules()` emits read-only
`wall`, `roof` and `roof-bands` module records; `createWallColliders()` and
`createRoofColliders()` produce the matching colliders.

## 8. WorldGenerator and the deterministic generation contract

`WorldGenerator` (`world-generator.js`) is the pure producer injected into
`World`. It is constructed with `{ registry, buildingCount = 9, buildingCountSpread = 3 }`
and exposes `generate(seedInput, { theme? })` plus read-only `registry`,
`buildingCount` and `buildingCountSpread` getters. It is driven only by the
registry: it lists the theme's eligible buildings, picks one by weight, rolls
its placement from the definition data and instantiates it through
`registry.create()`. It knows no building by name.

### Seed, theme and random source

1. `seedStr` is normalized: `String(seedInput ?? '').toUpperCase().slice(0, 16) || 'ROYAUME'`
   (`DEFAULT_SEED`).
2. `seed = hashSeed(seedStr)` — FNV-1a, unsigned 32-bit (`core/rng.js`).
3. The single random source is `new SeededRandom(seed)` (mulberry32), with
   `next`, `int`, `pick`, `chance`, `range` and `shuffle`. Its draw order is
   part of the contract.
4. The theme defaults to `themeForSeed(seed)` = `THEMES[seed % THEMES.length]`
   (five themes in `data/themes.js`). `options.theme` forces a theme id;
   an unknown id throws, and any other option key throws.

### Draw order

This is the exact sequence `generate()` performs. Fixed ranges (`min === max`)
consume no draw (`drawInt` / `drawRange` helpers).

1. **Building target**: `buildingCount` when `buildingCountSpread === 0`,
   otherwise `buildingCount + rng.int(0, buildingCountSpread)`.
2. **Per placement attempt** (at most `MAX_PLACEMENT_ATTEMPTS = 600`, until the
   target is reached):
   1. weighted definition pick — one `rng.next()` against the cumulative
      weights of the theme's pool in registration order (`pickDefinition`);
      the loop stops when the pool is empty;
   2. tile width, then tile depth (`drawInt` on `tiles.width` / `tiles.depth`);
   3. `i0 = rng.int(margin, MAP_SIZE - margin - widthTiles)`, then
      `j0 = rng.int(margin, MAP_SIZE - margin - depthTiles)`;
   4. free-area check (`isAreaFree`, including the `clearance` halo and the
      `margin` border). Failure ends the attempt — no height draw;
   5. `x = (i0 + widthTiles / 2 - MAP_SIZE / 2) * TILE_SIZE` and the matching
      `z`; the `minRadius` check ends the attempt if too close to the origin;
   6. wall height (`drawRange` on `height`);
   7. body `width = widthTiles * TILE_SIZE - inset`, `depth = depthTiles * TILE_SIZE - inset`
      (a non-positive body throws); the footprint is marked in the occupancy
      grid (`OCCUPANCY.STRUCTURE`);
   8. openings (`rollOpenings`): for doors/windows the window count is drawn
      first, then `rng.shuffle(SIDES)` and one `range` per door, then per
      window one `pick` for the side and one `range` for the start (the pick
      is drawn even when the side is too short and the window is skipped); for
      ruin gaps, each side `N, S, E, W` rolls its gaps (start, then per gap
      length, chance and spacing);
   9. decor modules (`createBuildingDecor`, in `definition.modules` order):
      chimney and column roll `chance`, rubble rolls its count then six ranges
      per box, partition rolls its door offset, cross-partition rolls its
      chance;
   10. chest spots: count `drawInt(min, max)`, then `rng.range` for `x` and
       for `z` of each spot.

3. **Accessory block** (once the building loop is over, `PropPlacer.placeAll`):
   1. the free-tile list is built once from the occupancy grid (`occ === 0`,
      `j = 1..MAP_SIZE-2` then `i = 1..MAP_SIZE-2`) and shuffled with a single
      `rng.shuffle(free)`;
   2. `takeSpot(minRadius)` walks that shuffled list, skips consumed entries,
      computes `x = (i + 0.5 - MAP_SIZE / 2) * TILE_SIZE` and the matching
      `z`, rejects `Math.hypot(x, z) < minRadius`, marks the tile
      `OCCUPANCY.ACCESSORY` and consumes it;
   3. every step of every prop definition of the pool is sorted by `order`
      (stable) and run:
      - `1` containers: `free-spot`, `minRadius` 14, count 3, `alongXChance`
        0.5, `variant` pick among 4 colours;
      - `2` rocks: `free-spot`, `minRadius` 10, `rerollCount`, count 8..12,
        scale 0.9..1.6;
      - `3` trees: `free-spot`, `minRadius` 9, `rerollCount`, count 8..12;
      - `4` palisades: `rows`, 6 rows, `minRadius` 16, `alongXChance` 0.5,
        count 2..3, spacing 3.3, margin 4 (a segment past `HALF - 4` ends the
        row);
      - `5` barrels: `free-spot`, `minRadius` 10, `rerollCount`, count
        12..16;
      - `6` crates: `free-spot`, `minRadius` 9, `rerollCount`, count 7..10,
        size 1.25..1.6, companion `chance` 0.45, `offsetX` 1.9..2.3,
        `offsetZ` -1.6..1.6, size 1.1..1.45, margin 4 (chance and offsets are
        drawn before the `HALF - margin` bound is checked, the size only when
        the companion is placed);
      - `7` road lamps: `road-line`, `i = -26..26` step 9, four placements per
        stop using `(i + 0.5 - MAP_SIZE / 2) * TILE_SIZE` and the
        `±3.6 / ±4.6` offsets;
      - `8` warehouse crates: `attached`, the `pendingProps` emitted by the
        `prop-stash` decor module of the warehouse during the building loop
        (legacy `WORLD.pendingCrates`);
      - `9` plaza lamps: `ring`, 4 lamps at radius 7.5, angle
        `PI / 4 + index * PI / 2`.
   - Legacy quirk preserved: a step with `rerollCount: true` replays the
     legacy `for (i = 0; i < rng.int(min, max); i++)` — the count is drawn
     again on every loop test, so one draw per iteration plus one failing
     test. Without it the count is drawn once. Rocks, trees, barrels and
     crates set it.
   - Legacy-only visuals that used `Math.random` (crate wood, container and
     rock colours) consume no seeded draw and are not generated.

The instance is then created through `registry.create(definition.id, …)` with
its id, position, rolled dimensions, tile footprint, colliders, openings and
modules; the prop instances are created the same way from their definition,
with the rolled position, `alongX`, `variant`, `scale` and `size` and their
colliders. Colliders are appended to the flat collection in the order: the four
world border colliders first, then per building the wall segments (`N, S, W, E`
order), decor colliders and roof colliders, then per prop in accessory order its
own collider. Tracked props (`environmentKind`) are collected into the
generated `environment` map.

### Instance ids

`createInstanceId(definitionId, seedHex, themeId, i0, j0)` produces
`<definitionId>-<seedHex>-<themeId>-<i0>-<j0>` from the definition, the seed,
the theme and the footprint-origin tile. The placement counter, the weights
and the registry content are deliberately excluded: adding a definition or
rebalancing weights cannot slide an id onto another structure, and a forced
theme never shares an id with the seed's default theme. Two buildings can
never share a footprint origin (the occupancy marks the footprint plus
clearance), so the id is unique per world; `World` refuses duplicate ids.

### Occupancy grid and key locations

The grid is `MAP_SIZE × MAP_SIZE` (64 × 64) tiles of `TILE_SIZE` (2.5) world
units; `WORLD_HALF_EXTENT` is `80`. `createOccupancyGrid()` marks the legacy
cross road (`|i - 32| <= 3` or `|j - 32| <= 3`) and the central plaza
(`|i - 32| <= 4` and `|j - 32| <= 4`) as `OCCUPANCY.ROAD`; placed structures
mark `OCCUPANCY.STRUCTURE`; `ACCESSORY` marks the tiles consumed by prop
placement (`takeSpot`). The plaza is kept clear
by the grid, so `WORLD_KEY_LOCATIONS` can always point at `plaza` `(0, 0)`.
The spawn point is `DEFAULT_SPAWN` `(0, 0)`.

### Isolated randomness and versioning

- New content must not disturb the existing sequences: extra randomness goes
  in its own block after the existing draws, or in its own `SeededRandom`
  stream derived from the seed. A definition that is not eligible (other
  theme, weight 0) never changes a sequence it does not take part in.
- `WORLD_GENERATOR_VERSION` (currently `4`) versions the generation algorithm
  itself: bump it on every change that can alter what an existing seed
  produces (draw order, placement loop, occupancy rules, id derivation,
  content rules baked in the algorithm). It is never used to version
  definition content, which carries its own `version` (§4). The border
  colliders landed with version 3 (no random draw, structure fingerprint
  unchanged, `GOLDEN_SNAPSHOTS[3]` reuses the version 1 fingerprint). Version
  4 appends the accessory block: props, their colliders and `environment`
  join generated worlds and accessory tiles are marked `OCCUPANCY.ACCESSORY`.
  The building draws are untouched; the golden registry declares buildings
  only, so the prop placer has no step to run, consumes no draw and
  `GOLDEN_SNAPSHOTS[4]` is still the version 1 structure fingerprint.
- The golden test (`world-generator.golden.test.js`) locks the bump: a frozen
  registry owned by the test (never the legacy registry) over fixed seeds
  covering every theme plus non-default `buildingCount` / `buildingCountSpread`,
  fingerprinted by instance id, definition id, position and dimensions and
  compared against `GOLDEN_SNAPSHOTS[WORLD_GENERATOR_VERSION]`. A bump without
  a recorded snapshot fails, and an algorithm change without a bump fails the
  fingerprint comparison. Older snapshots stay as the record of each version.
- Legacy inconsistencies and rounding quirks that affect placement are kept
  as-is (the full list lives in [`audit-legacy.md`](audit-legacy.md)); fixing
  one changes worlds for existing seeds and is a separate, explicit decision.

### Legacy content and what is still missing

`structures/legacy-buildings.js` holds `LEGACY_BUILDING_DEFINITIONS`, the six
legacy building definitions as plain data transcribed from the legacy
builders — house (weight 3), warehouse (2), lab (1), bunker (1), ruin (2),
tower (1) — and `structures/legacy-props.js` holds
`LEGACY_PROP_DEFINITIONS`, the seven legacy props transcribed from the legacy
accessory builders (`propBarrel`, `propCrate`, `propContainer`, `propRock`,
`propTree`, `propLamp`, `propPalisade`). `createLegacyStructureRegistry()`
returns a fresh registry holding the six buildings then the seven props.

The seven legacy accessories are migrated (#9): prop definitions carry their
legacy collider box, `kind`, `map` flag, `hp` / `score`, destructibility,
explosive metadata, `environmentKind` and their placement steps; the
generator places them in the legacy order and populates `world.props`,
`world.environmentKinds` / `world.getEnvironment(kind)` and the `ACCESSORY`
occupancy.

The legacy world is fully covered on this branch: the collision query API
(#10), the spawn manager and deterministic enemy spawn candidates (#11) and
the logical minimap data (#12) are delivered.

## 9. Colliders and collision queries

A collider is a flat logical AABB in legacy format, with no `THREE.Mesh`, no
material and no scene reference:

```js
{
  kind: 'wall', map: true, structureId: 'house-…',
  minx, maxx, miny, maxy, minz, maxz,
  alive: true, solid: true,
  destructible: false, explosive: false,
  hp: 0, maxhp: 0, score: 0,
}
```

On this branch the generator produces these kinds: `border` (world-owned, see
below), `wall` (wall segments, pillars, partitions, columns), `roof` (roof
slabs, bands, parapets, chimneys, roof plots), `prop` (ruin rubble boxes with
`map: true`, plus containers, rocks, trees and lamps with `map: false`),
`barrel` and `crate` (`map: false`, `hp` 26 / 42, `score` 15 / 25, barrels
`explosive: true`) and `weak` (palisades, `map: true`, `hp` 70, `score` 20).
Everything is created by `WorldGenerator` from the definition data and owned
by the structure instance it belongs to; the world
owns the flat collection (`world.colliders`, in emission order).

The four world border colliders open the collection (`kind: 'border'`,
`structureId: null`, `solid: true`, `alive: true`, `map: true`, `hp: 0`,
`maxhp: 0`, `destructible: false`, `explosive: false`, `score: 0`). They are
built from `WORLD_BORDER` (`offset: 0.5`, `thickness: 1.2`, `height: 7`,
`length: WORLD_HALF_EXTENT * 2 + 2.4`) with the legacy arithmetic, are not
structures, cannot be removed by `removeStructure()`, and are replaced by
`regenerate()` / cleared by `dispose()`. They sit first so collision
resolution iterates them before every building collider, like the legacy.
The decorative legacy buttresses along the borders are visual only and
produce no collider.

Ownership flow: the structure clones its definition colliders and exposes
them read-only; runtime changes go through `structure.addCollider`,
`removeCollider` or `replaceColliders`, which forward to the attached
collider owner (`World.addCollider` / `World.removeCollider`). Destroying a
structure deactivates its colliders and removes them from the flat collection
in the same operation.

Collision queries live in `collision/collision-queries.js` and are built on
the `Collider` class (`collision/collider.js`), which owns the legacy AABB
fields and lifecycle (`setAlive`, `setSolid`, `deactivate`,
`setStructureId`). The module exports the pure legacy helpers
`collideCircle` (circle vs AABB with ground support detection and optional
movement resolution), `rayAABB`, `rayWorld`, `rayEnemies`, the
category-filtered `collidersOfKind` and the boundary check
`isInsideWorldBounds(x, z, margin)` (`HALF - 3` free-spot rule with
`margin = 3`, `HALF - 4` generation guard with `margin = 4`). Tolerances,
filters and push rules mirror the legacy helpers exactly; results can be
returned in a caller-provided `out` object for an allocation-free hot path.
The queries stay free of `three` and never mutate colliders or structures.

`World` exposes these queries through `collideCircle`, `rayWorld`,
`rayEnemies` and `collidersOfKind` (see the query table above), reading the
live collider collection; an ungenerated or disposed world returns the inert
result instead of throwing.

## 10. Spawn management

`spawn-manager.js` owns the spawn responsibility of the world and is exposed
as `world.spawnManager` (rebuilt on `regenerate()`, reset on `dispose()`). It
describes positions only and never spawns or owns an entity; it reads the
world's live collider array, so runtime collider changes are seen at once.

- Player spawn: `spawn` / `DEFAULT_SPAWN` `{ x: 0, z: 0 }`, the central plaza
  kept clear by the occupancy grid.
- Enemy spawn candidates: `world.enemySpawnCandidates` is emitted by
  `WorldGenerator` through `createEnemySpawnCandidates()`, which draws 24 free
  spots from its own `SeededRandom` stream derived from the normalized seed
  (`hashSeed(seedStr + ':enemy-spawn')`), in the legacy wave ring
  `15..34` units around the player spawn. They never depend on the player
  position, never use `Math.random()` and never consume a building draw.
- Chest spots and key locations: `chestSpots` (the chest positions rolled per
  building, `{ x, z, inside: true }`) and `keyLocations` (`plaza` at `(0, 0)`).
- Valid placement check: `isFreeSpot(x, z, r)` — outside `HALF - 3`
  (`FREE_SPOT_BOUND_MARGIN`), skipping `!alive || !solid` and colliders with
  `maxy < 0.5`, rejecting inside the collider expanded by `r + 0.6`.
- Boundary constraints: `isInsideBounds(x, z, margin)` with the legacy
  `HALF - 3` free-spot rule by default and `GENERATION_BOUND_MARGIN` (`4`)
  for the `HALF - 4` generation guard.
- RNG-driven lookup: `randomFreeSpot(rng, origin, minD, maxD)` takes an
  explicit RNG (callable or `{ next() }`, such as a caller's own
  `SeededRandom`), runs up to 200 attempts of exactly two draws
  (`a = rng() * TAU`, then `d = lerp(minD, maxD, sqrt(rng()))`), accepts the
  first spot passing the `0.7` radius check and returns `null` otherwise.

Wave scheduling and enemy spawning stay outside this domain.

## 11. Minimap data

`minimap-data.js` builds the frozen logical minimap snapshot exposed as
`world.minimap`: null before generation and after `dispose()`, rebuilt lazily
whenever the collider collection changes (runtime `addCollider`,
`removeCollider`, `removeStructure`, `regenerate`). It stays independent from
React and from rendering objects.

- Projection: `worldToMinimap(v) = (v + HALF) / (HALF * 2) * 128` and
  `minimapLength()`, on the legacy 128 px canvas (`MINIMAP_SIZE`) with the
  legacy background `#151226`.
- Geometry: the 5-tile road cross (`MINIMAP_ROAD_TILES`, two segments in
  minimap pixels) in the theme road colour (`theme.road` from
  `data/themes.js`), and the 16-unit central plaza (`MINIMAP_PLAZA_SIZE`).
- Footprints: every collider that is `alive`, `map === true` and not
  `kind: 'border'` becomes a plain descriptor
  `{ kind, group, color, structureId, x, y, width, height }` projected with
  `worldToMinimap` and clamped to a 1 px minimum on both axes. Colour groups:
  `wall` `#a9a2c9`, `roof` `#5a5580`, `prop` `#7d76a0`. Border, dead and
  `map: false` colliders are excluded, like the legacy `prerenderMinimap`.
- Markers: projected `spawn`, `keyLocations`, `chestSpots` and
  `enemySpawnCandidates`.

Rendering data (occupancy grid, structure instances, theme) remains available
on the world (`world.occupancy`, `world.structures`, `world.theme`) for a
future minimap UI. What the snapshot excludes: no canvas, no DOM, no React
component, no Three.js mesh or material, no collider instance and no gameplay
entity.

## 12. World saves

`world-save.js` is the persistence bridge. A save is the description of the
generated world, not its runtime state (destroyed structures and collected
chests are not persisted): deterministic generation can rebuild the same
structures, ids and colliders from the seed, the theme, the generator version
and settings, the definition versions and the draw pool.

Save format `WORLD_SAVE_FORMAT = 3`, plain JSON-safe frozen record:

| Field                                  | Content                                                                                                          |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `format`                               | `3`. Bumped only when the stored record shape changes, never for a definition change.                            |
| `seedStr`                              | Normalized seed string.                                                                                          |
| `themeId`                              | Id of the theme the world was generated with.                                                                    |
| `generatorVersion`                     | `WORLD_GENERATOR_VERSION` at save time.                                                                          |
| `buildingCount`, `buildingCountSpread` | Generator settings read from `world.generator`.                                                                  |
| `definitionVersions`                   | `{ [definitionId]: version }` of the definitions the world actually used (the `definitionId` of its structures). |
| `definitionPool`                       | `[{ id, version }]` snapshot of the theme's draw pool (`drawPoolFor(registry, themeId)`) in registration order.  |

API:

- `createWorldSave(world, registry)` refuses a world that was never generated
  or was disposed, and a generator that does not expose its settings.
- `readWorldSave(save, registry)` validates the record and refuses it as soon
  as the format is unknown, the generator version differs, a used definition
  changed or is not registered anymore (`registry.verifyVersions()`), or the
  theme's draw pool differs from the saved one: an eligible definition added,
  removed (including muted to weight 0), reordered or modified refuses the
  save even when the saved world never instantiated it, because the weighted
  pick walks that pool in registration order. Definitions the saved theme can
  never pick (`themes` list, weight 0) are neither stored nor checked. Since
  generator version 4 the pool holds the theme-eligible building and prop
  definitions alike, so a prop definition added, removed, muted, reordered or
  modified refuses the save the same way a building one does.
- `restoreWorldFromSave(save, registry, world)` checks that the registry is
  the exact one (`===`) the world's generator was built with, checks that the
  generator's `buildingCount` / `buildingCountSpread` match the save, then
  regenerates the world from the saved seed and theme. A refused save throws
  before anything is regenerated and leaves the world untouched.

This is why a drifted save is refused: rebuilding a world with a modified
algorithm, another draw order, another theme pool or another definition would
silently produce different structures for the same seed.

**Status:** the bridge is not wired into a game save flow yet. The game has no
persistence layer and `Game` does not own a `World`; the module is exposed
for the persistence task that will plug it in.

## 13. Logical structures and visual assets

- `src/game/world/` never imports `three`, never touches the DOM and never
  builds geometry, materials or textures.
- A structure's `assetId` is optional and only ever set to an identifier that
  is actually registered in the render asset registry (Task 05, see
  [`asset-pipeline.md`](asset-pipeline.md)). There are no placeholder paths,
  no fake ids and no procedural meshes in this domain; the legacy building
  definitions carry no `assetId` today.
- Generation works fully with no external asset: a definition without an
  `assetId` is still a valid, collidable structure. The render layer may
  associate a visual object with a structure separately, reading its logical
  description (position, rotation, dimensions, footprint, modules, openings,
  metadata, theme) and never mutating it.

## 14. Future integration points

What is already represented in the world, and what belongs to later tasks:

- **Damage and destruction hooks**: `applyDamage(amount)` →
  `consumeDamage(amount)` → `destroy()`, plus `refreshColliders()`, exist on
  every structure; `Prop` tracks `hp` / `maxHp` from `destructibility`.
  Destroying deactivates and drops the owned colliders through the world.
  Combat rules, drops, score awards and destruction effects are not
  implemented here and belong to future gameplay systems.
- **Explosives**: `Prop.explosive` and `Prop.explosion`
  (`radius`, `enemyDamage`, `playerDamage`, `structureDamage`) are validated
  metadata only. No explosion logic, no area damage and no chain reaction
  exists yet.
- **Entrances and doors**: `Building.entrances` (one per door opening, ids
  `door-<SIDE>-<n>`) with `getEntrance(id)` and `setEntranceState(id, 'open'|'closed')`
  are per-instance runtime state. Door blocking/unblocking colliders, door
  systems and interaction belong to later tasks; the default state is `open`.
- **Environment state**: `Prop.environmentKind`, `world.environmentKinds`,
  `world.getEnvironment(kind)` and the generator's `environment` output are
  wired through `World` validation and lookups; prop placement (#9) populates
  them for barrels, crates and lamps, and runtime destruction stays for later
  gameplay tasks.
- **Gameplay entities**: player, enemies, projectiles and pickups are never
  owned by the world. The world only exposes positions (`spawn`,
  `enemySpawnCandidates`, `chestSpots`, `keyLocations`), blocking geometry
  (`colliders`) and the collision queries (`collideCircle`, `rayWorld`,
  `rayEnemies`).
- **Persistence**: `world-save.js` provides `createWorldSave` /
  `readWorldSave` / `restoreWorldFromSave` (§12), waiting for the game save
  flow that will own a `World` through `Game`.
