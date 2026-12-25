# Player architecture — `src/game/entities/player/`, `components/player/`, `systems/input/`, `systems/player/`, `systems/camera/`, `render/`

This document describes the player stack delivered by Task 07: the logical
`Player` entity, its movement component, the input abstraction, the movement
and physics systems, the interaction entry point, the camera controller and how
`Game` wires them in a run. It covers the code as delivered and does not
duplicate the established formulas.

Related documents:

- [`AGENTS.md`](../AGENTS.md) — repository rules, language rules, dependency
  direction and validation commands.
- [`src/game/AGENTS.md`](../src/game/AGENTS.md) — game engine conventions and
  lifecycle.
- [`src/game/entities/AGENTS.md`](../src/game/entities/AGENTS.md) — entity and
  actor rules.
- [`src/game/systems/AGENTS.md`](../src/game/systems/AGENTS.md) — system
  rules, including the player, input and camera systems.
- [`world-architecture.md`](world-architecture.md) — the collision and ray
  queries (`collideCircle`, `rayWorld`) the player systems consume.

## 1. Module map

| Module                                        | Exports                                                                                           | Role                                                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entities/player/player-state.ts`             | `PLAYER_DIMENSIONS`, `PLAYER_MOVEMENT`, `PLAYER_LOOK`, `PLAYER_ANIMATION_STATES`, `PLAYER_EVENTS` | Player constants derived from `core/constants.ts`, look, dash, jump, slam and boundary values, animation state labels, event names.                              |
| `entities/player/player.ts`                   | `Player`                                                                                          | Logical player state and rules: health through `Actor`, dimensions, view, posture, timers, animation state label, reset and disposal.                            |
| `components/player/player-movement.ts`        | `PlayerMovement`                                                                                  | Movement capability owned by the player: grounded state, jump chain, dash timers, super-jump forward boost, speed multiplier, walk cycle values.                 |
| `systems/input/input-bindings.ts`             | `INPUT_ACTIONS`, `WHEEL_ACTION`, `HELD_ACTIONS`, `parseWeaponSlot`                                | Actions and how they are read; default keys in `shared/constants/controls.ts`.                                                                                   |
| `systems/input/input-system.ts`               | `InputSystem`, `INPUT_EVENTS`                                                                     | The only DOM input owner: keyboard, mouse, wheel, pointer lock, focus loss; exposes held state, edges, look delta and wheel steps.                               |
| `systems/player/player-movement-system.ts`    | `PlayerMovementSystem`                                                                            | One frame of player movement: mouse look, view toggle, dash and jump edges, timers, horizontal displacement, then horizontal collision and vertical physics.     |
| `systems/player/player-physics-system.ts`     | `PlayerPhysicsSystem`                                                                             | Gravity, ground support, jumps, landings, slam impact facts, collision resolution through `World.collideCircle` and world bound clamping.                        |
| `systems/player/player-interaction-system.ts` | `PlayerInteractionSystem`                                                                         | Registry of interaction handlers invoked on the `interact` edge. No chest, pickup or inventory logic lives here.                                                 |
| `systems/camera/camera-collision.ts`          | `CAMERA_COLLISION`, `resolveCameraCollision`                                                      | Third-person backward ray through `World.rayWorld` with the legacy distances, margin and floor clamp.                                                            |
| `systems/camera/camera-controller.ts`         | `CameraController`, `CAMERA`                                                                      | First- and third-person camera poses, zoom FOV smoothing, recoil pitch, shake offset, view mode synchronization with `CameraManager`.                            |
| `render/character-view.ts`                    | `PlayerCharacterView`                                                                             | Existing render integration (Task 05/character runtime): mirrors `Player` state on the `character-base.glb` rig in first and third person, including animations. |

Tests sit next to the modules (`player.test.ts`, `player-movement.test.ts`,
`input-system.test.ts`, `player-movement-system.test.ts`,
`player-physics-system.test.ts`, `player-interaction-system.test.ts`,
`camera-controller.test.ts`, `camera-collision.test.ts`, `game-run.test.ts`).
`systems/player/player-test-world.ts` is a test-only helper that builds a real
`World` around one collider box; application code never imports it.

## 2. Player entity and Actor responsibilities

`Player extends Actor`. It reuses `Entity` identity and position, the `Actor`
health rules (`isAttacked(damage, source)`, `heal(amount)`, `die()`, `actor-hit`
/ `actor-killed`) and adds only what belongs to the player:

- body dimensions: `radius = 0.4`, `height = 1.78` (alias `PLAYER_CONSTANTS`),
  while the camera reads `PLAYER_DIMENSIONS.eyeHeight` (`1.64`) and
  `PLAYER_DIMENSIONS.headHeight` (`1.55`);
- position convention: `position.y` is the height of the feet, also exposed as
  `player.feetY` (legacy `P.feetY`); `yaw` and `pitch` are radians in the
  legacy convention, forward = `(-sin yaw, -cos yaw)`, default `yaw = Math.PI`;
- state accessors: `grounded`, `moving`, `walkPhase`, `bobTime`, `dashing`,
  `slamming`, `viewMode` (alias of `view`), `posture`, `animationState`;
- player timers: `invuln`, `hurtT`, `recoil`, `shieldT`, `shieldCd`,
  `landingTimer` (the shield fields are state only; shield rules arrive with
  the mods task);
- view state: `PLAYER_VIEWS.THIRD_PERSON` by default, `setViewMode(mode)`,
  `toggleView()` (emits `player-view-changed` with `{ player, view }`) and
  `isFirstPersonView()` which returns `true` in first person **or when the
  player is dead** (legacy `G.view === 0 || P.dead`);
- immunity: `isImmune()` is `true` while dead, while `invuln > 0` or while the
  shield is active. `Actor.isAttacked()` consults it through the overridable
  hook; nothing else decrements `hp`;
- `die()` stops vertical speed, dash and slam state and clears the super-jump
  boost;
- `animationState` is a derived label (`PLAYER_ANIMATION_STATES`: `idle`,
  `walking`, `running`, `jumping`, `falling`, `landing`, `dashing`,
  `slamming`, or `null` when dead). It never stores state and no animation clip
  is loaded for it in gameplay code;
- `reset(options)` restores a new run (full health, spawn transform, cleared
  timers and movement state, kept id, dimensions and view);
- `dispose()` releases the player-owned references idempotently.

`Player` never reads input, never moves itself, never resolves collisions and
never touches the camera or the DOM. `PlayerMovement` (the component) holds
the per-run movement capability: grounded flag, jump count, `superUsed`,
`slamming`, air time, `dashT` / `dashCd` / `dashDir`, `dashCooldown`, the
super-jump forward boost (`forwardBoost`, `forwardBoostDir`), the
`speedMultiplier` hook for future movement modifiers, and the walk cycle
values. Its transitions are explicit (`beginJump`, `beginSuperJump`,
`startDash`, `tick`, `markGrounded`, `reset`).

```js
import { Player } from './player.ts'
import { PLAYER_VIEWS } from './player-state.ts'

const player = new Player({
  id: 1,
  events,
  position: { x: spawn.x, y: 0, z: spawn.z },
})
player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
player.isAttacked(12, source) // Actor damage path, returns the applied damage
```

## 3. InputSystem

`InputSystem` is the only class allowed to register DOM listeners. It never
moves the player and never touches React. Every browser target is injectable
(`documentTarget`, `windowTarget`, `canvas`, `eventBus`) so it runs in Node
tests; without targets `attach()` is a no-op.

Default bindings (`shared/constants/controls.ts`). The player rebinds every one
but `Escape` in the settings; `InputSystem.setControls()` applies them with the
mouse sensitivity, inverted axis and toggle options:

| Action                   | Binding                                                               |
| ------------------------ | --------------------------------------------------------------------- |
| Move forward / backward  | `KeyW` / `ArrowUp`, `KeyS` / `ArrowDown`                              |
| Strafe left / right      | `KeyA` / `ArrowLeft`, `KeyD` / `ArrowRight`                           |
| Jump (and super-jump)    | `Space` (the second press in the air is the super-jump, no extra key) |
| Dash                     | `ShiftLeft`, `ShiftRight`                                             |
| Aim (held)               | right mouse button (`button = 2`)                                     |
| Fire (held)              | left mouse button (`button = 0`)                                      |
| Interact                 | `KeyF`                                                                |
| Toggle view              | `KeyV`                                                                |
| Reload / shield (future) | `KeyR`, `KeyE`                                                        |
| Switch weapon / slots    | `Tab`, `Digit1`..`Digit9`, mouse wheel (`deltaY` sign)                |
| Pause / toggle pause     | `Escape`, `KeyP` (read before the playing-state filter)               |
| Toggle audio             | `KeyM`                                                                |
| Chat / talk / voice      | `KeyT`, `KeyB`, `KeyN`                                                |

Reading model:

- `isDown(action)` — held state (movement keys, fire button). Held keys are
  tracked in every game state, like the legacy `MOVE_KEYS` handler.
- `wasPressed(action)` — one-frame press edge, cleared by `Game` at the end of
  each gameplay update through `endFrame()`. `Escape` and `KeyP` edges are
  recorded even outside the playing state; other edges and mouse look require
  `setActive(true)`.
- `consumeLook(out)` — accumulated mouse delta (`movementX` / `movementY`) in
  raw pixels, only while pointer locked and active; reading clears it.
- `consumeWheelSteps()`, `consumeWeaponSlot()` — reserved for the weapon
  system.
- `setActive(active)` — enabled by `Game` when entering or leaving `playing`.
  Deactivating clears edges, look and wheel state.

Pointer lock follows the legacy behavior: a canvas/left-click requests the
lock when `document.pointerLockElement` is empty; `pointerlockchange` emits
`pointer-lock-changed` with `{ locked }`, and losing a lock that was previously
held during an active run emits `pointer-lock-lost` with `{}`. `Game`
subscribes once and pauses the run on that fact. Window blur clears held keys,
buttons, edges and look. `attach()` is idempotent (no duplicated listeners),
`requestPointerLock()` / `exitPointerLock()` delegate to the targets, and
`dispose()` removes every listener and clears the state.

## 4. PlayerMovementSystem

`PlayerMovementSystem` turns input into movement intentions. Its constructor
takes `{ player, input, physics, events }`. `update(dt)` runs the legacy frame
order:

1. apply the accumulated mouse look: `yaw -= x * 0.0022`,
   `pitch = clamp(pitch - y * 0.0022, -1.35, 1.35)`;
2. view toggle on the `toggle-view` edge (`player.toggleView()`);
3. dash trigger on the `dash` edge (see §6);
4. jump / super-jump trigger on the `jump` edge (`physics.jump(player)`);
5. tick the player timers: `invuln`, `hurtT`, `recoil` (lerp to 0 at
   `dt * 10`), `landingTimer` and the `PlayerMovement` dash timers;
6. integrate horizontal displacement, then ask `physics.resolveHorizontal`
   for the support and `physics.updateVertical` for gravity and landing.

Horizontal movement reads `mx = right - left`, `mz = forward - backward`,
normalizes diagonals, rotates by yaw (`wx = mx * cos - mz * sin`,
`wz = -mx * sin - mz * cos`) and applies the legacy base speed `6.4`:

- `speedMultiplier` is the movement modifier hook (default `1`, legacy
  `moveMul()`); while a dash is active the multiplier is bypassed
  (`6.4 * (dashT > 0 ? 1 : speedMultiplier)`), preserving the legacy quirk;
- airborne movement is multiplied by `0.8`;
- while `dashT > 0` the dash vector adds `13` units/s; the super-jump forward
  boost adds `7.2` units/s along its stored direction and decays at `14`/s;
- `walkPhase` advances by `dt * baseSpeed * 1.7` while moving on the ground
  and lerps to `0` at `dt * 6` otherwise; `bobT` advances at
  `baseSpeed * 1.7` while moving and `1.5` while idle.

A dead player is frozen: no look, view, dash, jump, timers or displacement.

Owner-requested additions on top of the legacy movement:

- walk inertia: the ground velocity heads for its target within
  `PLAYER_MOVEMENT.acceleration` / `deceleration`, about a tenth of a second
  to full speed or to a stop;
- evades (`player-evade.ts`): two taps of a direction within
  `doubleTapWindow` roll forward or backward, or slide sideways. They need the
  ground, block the dash, jump and sprint while they last, give no
  invulnerability and are followed by `evadeCooldown`;
- the camera dips during an evade, smooths kerbs and stairs out of the eye
  height and widens the field of view while sprinting.

## 5. PlayerPhysicsSystem

`PlayerPhysicsSystem` owns gravity, support, jumping, landing and collision
resolution. Constructor: `{ world, events }` where `world` exposes
`collideCircle(pos, radius, feetY, height, doResolve, out)` and optionally
`rayWorld(...)` (the Task 06 `World` API). It never computes horizontal
velocity and never duplicates a collision formula.

- `resolveHorizontal(player)` calls
  `world.collideCircle(player.position, 0.4, player.feetY, 1.78, true, out)`:
  the collision query pushes the position out of colliders and reports the
  support top height; the system then clamps `x` and `z` to
  `±(WORLD_HALF_EXTENT - 2)` (`±78`). The reusable result object
  `physics.collision` keeps the hot path allocation-free.
- `supportAt(player)` queries the support height without resolution (`0` for
  the ground plane).
- `jump(player)` implements the legacy jump chain: grounded → `vy = 8.6`,
  `jumps = 1`, `superUsed = false`, emits `player-jumped`; airborne with
  `jumps === 1 && !superUsed` → `vy = 9.8`, `jumps = 2`, `superUsed = true`,
  `slamming = true`, forward boost `7.2` along the facing direction, emits
  `player-super-jumped`; otherwise nothing. Returns `'jump'`,
  `'super-jump'` or `null`.
- `updateVertical(player, dt, supportTop)` applies gravity `25` when airborne
  or moving up (`vy -= 25 * dt; feetY += vy * dt; airTime += dt`), lands when
  `feetY <= support + 0.001 && vy <= 0`, releases the ground when
  `feetY > support + 0.06` (the legacy support tolerance), and keeps the
  legacy elevated-without-support snap.

Landing emits `player-landed` with `{ player, velocity, hard, slamming }`,
where `hard` is `slamming || velocity < -9`. A slam landing also emits
`player-slam-impact` with `{ player, x, y, z }` (the impact point at the
support height) and clears `slamming`. Damage, explosion radius and camera
shake are intentionally **not** applied here: the future combat/explosion/FX
systems subscribe to these facts. Landing also calls `player.markLanded()` so
the transient `landing` animation state stays active for
`PLAYER_LANDING_ANIMATION_TIME` (`0.12` s).

## 6. Dash, jump, super-jump and slam

| Mechanic   | Values                                                                                                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jump       | Impulse `8.6`, only from the ground; resets on landing.                                                                                                                                                       |
| Super-jump | Second press in the air while `jumps === 1 && !superUsed`: impulse `9.8`, arms the slam, forward boost `7.2` decaying at `14`/s, once per airtime.                                                            |
| Slam       | Armed by the super-jump; on landing emits `player-landed` (`hard: true`, `slamming: true`) and `player-slam-impact`, then clears `slamming`. Enemy stomp damage and the blast radius belong to future combat. |
| Dash       | Duration `0.2` s, speed `13` units/s along the input direction (or facing direction without input), invulnerability `0.28` s, cooldown `2.8` s (`dashCooldownReduced = 1.4` reserved for the future mod).     |
| Guard      | `PlayerMovement.canDash` only when `dashCd <= 0`; `PlayerMovementSystem` also ignores the dash for a dead player.                                                                                             |

Dash emits `player-dashed` with `{ player, direction: { x, z } }` where the
direction is normalized. The dash timers tick every frame inside the movement
system, so a dash lasts one frame less than its configured duration in the
frame it starts, exactly like the legacy keydown-before-`updatePlayer` order.

## 7. CameraController and camera collision

`CameraController` computes and applies the camera pose. It never reads input
and never mutates the player: it follows `player.position`, `feetY`, `yaw`,
`pitch`, `recoil`, `view` and `alive`.

Constructor: `{ player?, world?, camera?, cameraManager?, random? }`. `random`
feeds the visual shake only (never the gameplay RNG). The camera is either the
`CameraManager` camera (the controller keeps `cameraManager.viewMode` in sync
and changes FOV through `setFov`) or any object exposing `position.set`,
`rotation.set`, `rotation.z`, `lookAt` and `fov`. Without a camera the pose is
still computed and exposed on `controller.pose`, and `update()` returns it (or
`null` when no player is followed).

First person (`player.isFirstPersonView()`):

- position `(x + shakeX, feetY + 1.64 + shakeY, z)`;
- rotation `(pitch + recoil * 0.05 + shakeY * 0.3, yaw + shakeX * 0.3, shakeX * 0.4)` with order `YXZ`.

Third person:

- shoulder pivot `ox = x + cos(yaw) * 0.75`, `oz = z - sin(yaw) * 0.75`,
  `oy = feetY + 1.55`;
- backward ray `(sin(yaw) cos(pitch), -sin(pitch), cos(yaw) cos(pitch))`,
  maximum distance `4.9`;
- `resolveCameraCollision(world, ox, oy, oz, bx, by, bz, out)` asks
  `world.rayWorld(..., 4.9, null)`; on a hit the distance becomes
  `max(0.6, t - 0.35)`, the height is clamped to `y >= 0.35`, and the camera
  looks at a point `12` units ahead along the forward vector, shifted by
  `0.4` of the shoulder offset;
- shake adds `x / y` offsets and a `z` roll after `lookAt`.

Zoom is the weapon integration point: `setZoom(factor)` (validated positive
finite), applied only in first person and while alive, smooths the FOV from
`78` toward `78 / zoom` at `5`/s and releases at `6`/s. `addShake(amount)` keeps
the strongest active shake and decays it at `2.4`/s. `reset()` restores shake,
zoom and view smoothing for a new run; `dispose()` releases references
idempotently and makes the setters throw.

View switching is driven by `player.toggleView()` (input edge or the pause
menu). The controller recomputes the pose from the same player transform in
the same frame, so switching never moves the player, never teleports the
camera elsewhere than the eye/shoulder pivot and keeps yaw and pitch intact.
A dead player always renders in first person, like the legacy camera.

## 8. Player visual integration

The player representation is the existing character runtime of `render/`:

- `PlayerCharacterView` loads the registered `character-base` model through
  the Task 05 asset pipeline (`AssetManager` / `ModelFactory`) and builds a
  first-person and a third-person representation (`character-rig` bones). No
  procedural player mesh or placeholder texture is generated by gameplay code;
  when no model is registered the runtime simply skips the view.
- `update(dt, player)` reads `position`, `feetY`, `yaw`, `viewMode`,
  `grounded`, `moving`, `walkPhase`, `posture`, `landingTimer` and
  `animationState`; the TPS root follows the player transform, the FPS body
  follows the eye view (with its documented backward offset), and `Game`
  disposes the view when the run ends.
- Animation states are labels only. A future Blockbench model may ship its own
  clips; `player.animationState` and the `PLAYER_ANIMATION_STATES` constants
  are the contract between movement state and that future animation layer.
- Postures (`PLAYER_POSTURES`: `standing`, `crouched`, `prone`, `sliding`,
  `rolling`) are already rendered by the rig; the gameplay rules that drive
  them belong to their own task. Task 07 leaves the player standing.

## 9. Interaction foundation

`PlayerInteractionSystem` is the extension point for world interactions. Its
constructor takes `{ input, events?, world? }`. Other systems register a
handler and never modify `PlayerMovementSystem`:

```js
const unregister = interaction.register('chest', {
  enabled: ({ player }) => player.alive,
  interact: ({ player, world, events }) => {
    // return truthy when the press was handled
    return true
  },
})
```

On the `interact` edge (`KeyF`), `update(dt, player)` offers the press to the
handlers in registration order; disabled handlers and handlers returning a
falsy value are skipped, the first handled press wins and emits
`player-interacted` with `{ player, interaction: id }`. The system implements
no chest opening, pickup collection or inventory logic; those systems will
register their handlers in `Game`. `unregister(id)` and the function returned
by `register` remove a handler; `dispose()` clears every handler.

## 10. Game integration and update order

`Game` is the composition root:

- **Construction** creates the world (default generated legacy world or an
  injected one), `InputSystem` (attached), `PlayerPhysicsSystem`,
  `PlayerInteractionSystem` and `CameraController` (when a camera manager or
  camera exists), and subscribes once to `pointer-lock-lost` → `pause()` while
  playing.
- **`startRun(seed)`** regenerates the world, spawns `Player` at
  `world.spawn` (`y = 0`, `yaw = Math.PI`), builds `PlayerMovementSystem` with
  `{ player, input, physics, events }`, resets the camera controller, gives it
  the world and the player, and creates the `PlayerCharacterView` when the
  rendering stack exists.
- **Per frame while playing** (`Game.update(dt)`):
  1. `Escape` / `KeyP` edge → `pause()` and stop;
  2. `time += dt`;
  3. `movementSystem.update(dt)` — look, view toggle, dash, jump, timers,
     horizontal move, horizontal collision (support), vertical physics and
     landing;
  4. `interaction.update(dt, player)` — consume the interact edge;
  5. `cameraController.update(dt, player)` — follow the resulting transform in
     the same frame (no frame delay);
  6. `characterView.update(dt, player)` — mirror the resulting state;
  7. `input.endFrame()` — clear the one-frame edges and look delta.

  This preserves the legacy player-before-camera order while pausing guards
  the state machine; `render()` keeps running in every state.

- **Teardown** (`endRun()`, `returnToMenu()` or `startRun()` teardown)
  disposes the movement system, the player and the character view, and resets
  the camera controller. `dispose()` also releases the interaction, physics,
  camera controller, input, renderer, scene, camera manager, model factory,
  asset manager and owned world.

## 11. How future systems interact with the player

- **Read state**: `player.position`, `player.feetY`, `player.yaw`, `player.pitch`,
  `player.view`, `player.alive`, `player.hp` / `maxHp`, `player.invuln`,
  `player.shieldT`, `player.movement` (`onGround`, `jumps`, `superUsed`,
  `slamming`, `dashT`, `dashCd`, `speedMultiplier`), `player.grounded`,
  `player.moving`, `player.animationState`.
- **Change state through the owner**:
  - damage and healing: `player.isAttacked(damage, source)` / `player.heal(amount)`;
  - movement modifiers: write `player.movement.speedMultiplier` or configure
    `PlayerMovement` overrides (`dashCooldownReduced`) from the mods owner;
  - view: `player.setViewMode(...)`, `player.toggleView()`;
  - camera effects: `cameraController.addShake(amount)`, `cameraController.setZoom(factor)`.
- **Events** (`PLAYER_EVENTS`): `player-jumped`, `player-super-jumped`,
  `player-dashed` (`{ player, direction }`), `player-landed`
  (`{ player, velocity, hard, slamming }`), `player-slam-impact`
  (`{ player, x, y, z }`), `player-view-changed` (`{ player, view }`),
  `player-interacted` (`{ player, interaction }`). Combat and FX systems
  consume the landing and dash facts (slam blast, dust, sounds) instead of
  the movement systems emitting commands.
- **Input for new actions** is read by the owning system through
  `input.wasPressed(...)` / `input.isDown(...)` (fire, reload, shield, weapon
  slots, wheel are already tracked and cleared by `Game`).
- **World interactions** register handlers on `game.interaction` and return
  truthy when handled.

## 12. Constants and legacy parity

Values preserved from the former single-file game and pinned by tests:
radius `0.4`, height `1.78`, eye height `1.64`, third-person head height
`1.55`, gravity `25`, jump `8.6`, super-jump `9.8`, super-jump forward boost
`7.2` decaying at `14`/s, dash speed `13` for `0.2` s, dash invulnerability
`0.28` s, dash cooldown `2.8` s (reduced `1.4` s reserved), base speed `6.4`,
air movement factor `0.8`, landing tolerance `0.001`, ground loss tolerance
`0.06`, hard landing speed `-9`, look sensitivity `0.0022`, pitch clamp
`±1.35`, world bounds `±(HALF - 2) = ±78`, camera FOV `78`, zoom speeds `5`/`6`,
recoil pitch factor `0.05`, shake amplitude `0.35` decaying at `2.4`/s,
shoulder offset `0.75`, camera distance `4.9`, minimum distance `0.6`,
occlusion margin `0.35`, camera floor `0.35`, look-ahead `12`.
