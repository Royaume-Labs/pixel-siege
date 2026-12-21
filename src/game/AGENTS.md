# AGENTS.md — `src/game/`

Scoped rules for the game engine. They complete `/AGENTS.md` and never override it.

`src/game/` is the game itself. It contains no React, no JSX, no CSS, no DOM querying and no UI text. Everything in `src/game/` is invisible to the player: identifiers, file and directory names, comments, documentation, test names, logs, error messages and event names are in English, kebab-case for files and events (see the Language rules in `/AGENTS.md`). It must be importable and runnable in a plain Node environment: if a test needs a browser, it is not testing game logic.

## Architecture and lifecycle

The domain is a set of small classes with one responsibility each, organised by architectural layer and, inside a layer, by domain (combat, weapons, waves, inventory, world generation). Related files stay together; do not scatter a single feature across unrelated directories and do not create deep folder nesting.

### Layers

| Layer         | Role                                                                             | Examples                                                                                                |
| ------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `core/`       | Infrastructure without gameplay rules                                            | `game-loop.js`, `event-bus.js`, `rng.js`, `constants.js`, `game.js`                                     |
| `data/`       | Pure frozen tables and definitions                                               | `themes.js`, `difficulties.js`, `weapons.js`, `rarities.js`, `mods.js`, `enemies.js`, `events.js`       |
| `entities/`   | Identity, state and lifecycle of things that exist in the world                  | `entity.js`, `actor.js`, `player.js`, `enemy.js`, `projectile.js`, `pickup.js`, `chest.js`, `meteor.js` |
| `components/` | Reusable capabilities owned by an entity                                         | `health.js`, `weaponry.js`, `ai-profile.js`, `rig.js`                                                   |
| `systems/`    | Cross-entity behaviour applied every frame                                       | `combat-system.js`, `enemy-ai-system.js`, `wave-system.js`, `camera-controller.js`                      |
| `world/`      | Deterministic generation, colliders, collision and raycast queries, minimap data | `world.js`, `world-generator.js`, `collider.js`, `buildings.js`, `props.js`, `collision.js`             |
| `render/`     | Three.js scene, procedural models, particles, weather                            | `renderer.js`, `model-factory.js`, `particle-pool.js`, `weather.js`                                     |

- **Data** is declarative and immutable: objects are frozen, contain no runtime state, no functions that mutate anything, and no Three.js objects. Runtime state lives on entities, components, systems or the `Game` instance, never in `data/`.
- **Components** are capabilities owned by one entity (`actor.health`, `actor.weaponry`). They are not managers, singletons or global registries, and they never iterate over other entities.
- **Systems** own all behavior that involves several entities. When behavior needs to loop over actors, colliders or projectiles, it belongs in a system, not in an entity.
- **Managers** such as `World` own one domain: its data and its lifetime. They are created by `Game`, not by other systems or entities.
- **`core/game.js`** is the composition root and the state machine (`menu`, `playing`, `paused`, `mods`, `end`). It builds the world, renderer, systems and entities, registers the update order, and tears everything down. It is the only core file allowed to import the other layers.

### Lifecycle of a run

1. `Game` starts in `menu` with an orbit camera preview and no run objects.
2. Starting a run creates the world from the seed, the player, the initial enemies/chests, and resets every system and the RNG.
3. Pausing stops gameplay updates but keeps rendering: the scene must stay visible behind the pause screen.
4. Ending a run (victory, defeat or return to menu) removes and disposes all run objects, unsubscribes every listener registered for the run and clears the RNG state.
5. Every object created for a run must be destroyed by the same owner that created it. If a new pooled object or subscription is added and not cleared, it leaks into the next run.

## Dependency boundaries

The full table is in `/AGENTS.md`. In addition to it:

- Entities never import systems, `world/`, `render/` or each other's concrete classes; systems pass collaborators as arguments or through constructors.
- `data/` has no dependency on any other game layer.
- `render/` reads gameplay state (entity transforms, visibility, flash timers) and never writes it. It never emits gameplay events.
- `world/` generates the static scene and owns colliders; it never ticks actors.
- `systems/` never import `core/game.js`. `Game` depends on systems, never the reverse.
- Only `render/` and `world/` (static scene graph) import `three`. Other layers use plain data and access the 3D objects handed to them.
- No circular imports. If two modules need each other, move the shared concept down a layer (usually to `core/` or `data/`).

## Game loop conventions

- `GameLoop` owns `requestAnimationFrame`, computes `dt` in seconds and clamps it to `MAX_DELTA_TIME` (`0.05`), as in the legacy `frame()`.
- The loop calls `game.update(dt)` then `game.render()`; rendering keeps running while paused and in menus, gameplay updates do not.
- `Game.update(dt)` calls systems in a fixed, explicit order. The legacy order is preserved: player → enemies → enemy orbs → rockets → pickups → chests → beams → waves → events → camera → HUD. Any change to this order is a gameplay change and must be requested explicitly.
- Each system exposes `update(dt)` and may expose `reset()` / `dispose()`. It receives `dt` only, never the raw timestamp.
- No `new` allocations, array literals, closures, DOM reads or Three.js object creation inside per-frame methods when a reusable field or pool can do the job. Preallocate pools at run start.
- Keep systems stateless toward the outside world: everything a system needs comes from its constructor or its arguments.

## EventBus usage

`EventBus` (`core/event-bus.js`) is a minimal synchronous emitter with `on`, `once`, `off`, `emit` and `clear`. It has no dependencies and no knowledge of gameplay.

- Event names are English, kebab-case, in the past tense for facts: `actor-hit`, `actor-killed`, `collider-destroyed`, `weapon-fired`, `wave-started`, `wave-ended`, `game-state-changed`, `run-ended`.
- Payloads are plain objects documented at the emission site and at every subscription. Keep payloads immutable by convention: listeners read, they do not mutate the arguments.
- Use the bus for facts that several unrelated layers must observe: gameplay → FX, audio, HUD bridge, progression/score. Use direct method calls when one system is clearly responsible for an operation: `CombatSystem` calls `Actor.isAttacked(damage, source)` directly instead of emitting a pre-damage event.
- Do not build event chains that end up calling back into their emitter in the same frame. If a listener triggers a gameplay operation, emit the resulting fact, never the decision.
- Every subscription made for a run is removed on teardown, either with the returned unsubscribe function or `off`. Listeners registered once for the lifetime of `Game` are removed in `Game.dispose()`.
- The bus never carries Three.js objects to the UI, and never carries French display text. Events describe facts; the UI decides wording.

## Deterministic simulation requirements

- Never call `Math.random()`. Every random value comes from the seeded generator in `core/rng.js` (`hashSeed` with FNV-1a + `SeededRandom` wrapping `mulberry32`).
- Preserve the existing RNG API and semantics (`int`, `pick`, `chance`, `range`, `shuffle`) and the exact order of draws inside world generation. Two runs with the same seed and difficulty must produce the same world, chests, pickups and enemy rolls.
- Do not move a random draw into another layer, loop, or system, and do not skip a draw because a branch is unused today: the order is part of the contract.
- Rendering, particles, weather visuals, audio and UI never consume the gameplay RNG.
- Physics and combat use the same formulas and constants as the legacy game (see `docs/audit-legacy.md`), named in `core/constants.js` or `data/` rather than inline numbers.
- Deterministic behavior must be covered by tests: same seed → same output, known legacy values preserved.
