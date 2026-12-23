# AGENTS.md — `src/game/systems/`

Scoped rules for gameplay systems. They complete `/AGENTS.md` and `src/game/AGENTS.md` and never override them.

Systems are invisible to the player: class names, file names, identifiers, comments, logs and event names are in English, files and events in kebab-case (see the Language rules in `/AGENTS.md`). No French string belongs in this layer.

A system owns one cross-entity behavior and runs it every frame. It is a small class with a constructor that receives its dependencies, an `update(dt)` method and, when needed, `reset()` and `dispose()`.

## Single-responsibility system design

- One system, one domain. A system that would need a paragraph of "and" in its description must be split.
- Systems are created and owned by `Game` (or by the manager whose domain they serve) and live for a run or for the lifetime of the game. No system is a singleton, none is imported as a ready-made instance, none registers itself anywhere.
- Dependencies are injected through the constructor (event bus, world, registries, render accessors, configuration). No module-level mutable state, no hidden globals, no `window` access outside `InputSystem`.
- Keep systems short and cohesive. Behavior that belongs to one entity is a method on that entity; behavior that belongs to a single capability is a component; the rest is the system.
- The legacy dispatch by flags (`rocket`, `flamer`, `ranged`, `flying`, `melee`) becomes polymorphism or data-driven tables inside the owning system or the relevant entity/component, not one giant `if` chain spread across systems.
- Systems never import `core/game.js`, `ui/`, React, CSS or `three`.

Suggested ownership (matching `docs/audit-legacy.md`):

| System                    | Owns                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `InputSystem`             | Keyboard, mouse, wheel and pointer-lock listeners; exposes an input state and button edges. The only system allowed to touch DOM events.                      |
| `PlayerMovementSystem`    | Player look, view toggle, dash, jump / super-jump triggers, player timers and horizontal displacement relative to yaw.                                        |
| `PlayerPhysicsSystem`     | Gravity, ground support, jumps, landings, slam impact facts, collision resolution through `World.collideCircle` and world bound constraints.                  |
| `PlayerInteractionSystem` | Registry and dispatch of world interaction handlers on the `interact` edge; no chest, pickup or inventory logic.                                              |
| `EnemyAiSystem`           | Line of sight, engagement range, strafing, firing decisions, melee contact, flying, separation, obstacle avoidance.                                           |
| `CombatSystem`            | Firing, reloading, weapon switching, hitscan rays, melee arcs, flamethrower, Tesla chain, pellet falloff and damage application through `Actor.isAttacked()`. |
| `ProjectileSystem`        | Enemy orbs and player rockets: motion, gravity, world and actor hits, expiration.                                                                             |
| `ExplosionSystem`         | `explode()`: radius queries, damage to actors through `isAttacked()`, collider destruction requests, barrel chains.                                           |
| `PickupSystem`            | Pickup physics, magnet, lifetime, collection.                                                                                                                 |
| `ChestSystem`             | Chest opening, loot rolls, proximity highlight, supply drops.                                                                                                 |
| `WaveSystem`              | Wave queue, spawn points, spawn protection, wave completion and scaling.                                                                                      |
| `EventSystem`             | Timed world events (meteor, shower, supply, storm, quake) and their effects.                                                                                  |
| `FxSystem`                | Beams, camera shake, hit flash and particle requests through render-owned pools.                                                                              |
| `CameraController`        | First/third person pose, zoom FOV, recoil pitch, shake offset, third-person occlusion through `World.rayWorld`.                                               |
| `AudioSystem`             | WebAudio synthesis and sound triggering.                                                                                                                      |
| `HudBridge`               | Throttled (about 10 Hz) immutable snapshots and facts published to the UI.                                                                                    |

## Player domain rules

- `Player` and `PlayerMovement` hold state and rules only. Input produces intentions (`InputSystem`), `PlayerMovementSystem` applies look, dash, jump triggers, timers and horizontal displacement, `PlayerPhysicsSystem` applies gravity, support, landing and collision resolution, `CameraController` follows the resulting transform. Never invert those roles.
- Collision and ray queries go through the `World` API (`collideCircle`, `rayWorld`). No player or camera system reimplements a collision formula, and none of them iterates `world.colliders`.
- One frame of player movement ends with `physics.resolveHorizontal(player)` then `physics.updateVertical(player, dt, support)`; the camera and the character view update after that in the same frame so there is no frame delay between movement and camera.
- Gameplay facts are emitted, never commanded: `player-jumped`, `player-super-jumped`, `player-dashed`, `player-landed`, `player-slam-impact`, `player-view-changed`, `player-interacted`. Slam/landing damage, explosions, dust and audio belong to the future combat, explosion and FX systems, which subscribe to those facts.
- `InputSystem` is the only DOM input owner and the only place `Game` reads actions from. Pointer-lock loss is emitted as `pointer-lock-lost`; `Game` decides to pause.
- `CameraController` never reads input and never mutates the player; the only randomness it may use is the injected visual `random` source for shake.

## `update(dt)` conventions

- `dt` is elapsed seconds, already clamped by the game loop (`0.05` max). Systems never read the clock, never use `performance.now()` and never compute their own delta.
- `update(dt)` only advances state for the current frame. It does not call `render`, does not await, does not schedule timers, and does not decide to pause or end the run: it emits facts and `Game` reacts.
- Systems are called once per frame by `Game` in the fixed legacy order (player → enemies → enemy orbs → rockets → pickups → chests → beams → waves → events → camera → HUD). Do not reorder them and do not rely on an order that is not written in `Game`.
- No allocations in `update`: reuse scratch vectors/objects stored on the instance, iterate with indexed loops, avoid array literals, closures and object spreads in hot paths.
- Never mutate an entity collection while iterating it. Spawn requests and removals are queued and applied at the end of the update, through the owner of the collection.
- Iterate only over what the system owns or was given. A system that needs another system's result reads it through the public state or reacts to its events.

## Communication between systems and entities

- Systems call the public API of entities (`isAttacked(damage, source)`, `heal(amount)`, `addWeapon(...)`, `selectWeapon(...)`) and read their public state. They never write private entity fields behind the entity's back, and never decrement `hp`.
- Systems own the calculations: damage modifiers, rarity, falloff, difficulty scaling and knockback vectors are computed in the system, then passed to `Actor.isAttacked(damage, source)`.
- Systems receive their collaborators through the constructor. A direct dependency is fine when one system clearly drives another (for example `CombatSystem` owning reload timers); it is forbidden to create cycles between systems. If A needs B and B needs A, communicate through the `EventBus`.
- Systems never access `Game`, never read `Game.state` to branch, and never call the render layer outside the interfaces given to them at construction.

## Ownership of gameplay operations

- Every gameplay operation has exactly one owner: the system listed above. Other systems request it through a method or react to its events; they never reimplement it.
- Projectiles, pickups, chests, meteors and corpses are spawned and removed by the owning system. Entities never spawn other entities.
- Destruction of world objects (`damageCollider`, crate loot, barrel chain reactions) goes through the world collider ownership; systems call it, they do not delete meshes themselves.
- Score, loot drops and kill attribution are produced by the systems listening to `actor-killed` and `collider-destroyed`, never inside `Actor.isAttacked()`.
- When two systems must stay in sync, emit a single fact from the state owner after the change is applied.

## Event emission and subscription

- Emit facts in the past tense, after the state change, with plain documented payloads (`actor-hit`, `actor-killed`, `collider-destroyed`, `weapon-fired`, `wave-started`, `wave-ended`, `run-ended`). Never emit commands (`spawn-enemy`, `apply-damage`) and never use the bus as a method call.
- Subscribe in the constructor or in `reset()`, and keep the unsubscribe function returned by `EventBus.on()`. Remove every subscription in `dispose()` and every run-scoped subscription in `reset()`.
- Listeners must be short, must not throw on missing optional data, and must not emit a feedback event that the original emitter listens to in the same frame.
- Do not subscribe to an event that the system itself emits.

## Lifecycle and cleanup

- `Game` creates systems, calls `reset()` when a run starts and `dispose()` when the game is destroyed. A run ends when the player wins, dies or returns to the menu.
- `reset()` restores every per-run field to its initial value: timers, pools cursors, queued spawns, counters, subscriptions made for the run.
- `dispose()` removes all listeners (bus and DOM), clears pools and references to entities, the world, the renderer and audio nodes it created.
- After `dispose()` the system must be garbage-collectable. A system without cleanup code is a leak.

## Rendering and UI restrictions

- Systems never touch the DOM, React components, CSS classes or French display strings. Player-facing wording belongs to `src/ui/`; systems emit states and facts.
- `InputSystem` is the only system allowed to register DOM input listeners, and it must remove them in `dispose()`.
- Systems never import `three` and never create, clone or dispose geometries, materials or textures. Visual effects go through `FxSystem`, the render layer accessors or events consumed by render.
- `HudBridge` is the only bridge to React. It publishes serializable snapshots and throttles them (about 10 Hz, not once per frame) so the interface is not re-rendered every tick.
- No system reads `localStorage` except the progression owner behind the high-score records, and no system contains UI text such as the score labels or the end screen messages.
