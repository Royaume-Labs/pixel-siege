# AGENTS.md — `src/game/entities/`

Scoped rules for entities. They complete `/AGENTS.md` and `src/game/AGENTS.md` and never override them.

Entities are invisible to the player: every class name, file name, identifier, comment and log here is in English and files are kebab-case (see the Language rules in `/AGENTS.md`).

An entity is a thing that exists in the world: it has an identity, state and a lifecycle. Entities hold state and the rules attached to that state; systems decide what happens across entities and call into them.

## Entity identity and lifecycle

- `Entity` is the root base class. It owns an `id` unique within a run (non-zero, never reused), a `type` discriminant in English (`player`, `enemy`, `projectile`, `pickup`, `chest`, `meteor`), a position and an `alive` flag.
- An entity is created by its owner (`Game`, a system or a manager), never by itself. It never registers itself in a global list, a singleton or an event bus on construction.
- Construction does not touch the scene or the DOM. The 3D representation is built by the render layer and handed to the entity through its `rig` component.
- Death is handled in one place: `die()` runs the actor's own cleanup (state flags, timers, components), and the owner removes the entity from its collection at the end of the frame. Dead entities must not be updated, hit or collected again.
- Destroying an entity releases what it owns (components, subscriptions, references to a rig). Nothing an entity owns may outlive it.
- Never store entity instances in module-level variables. Every collection is owned by a `Game` object, a manager or a system, and is emptied on run teardown.
- There are no static caches keyed by entity and no cross-run identity: a new run means new ids from zero.

## Hierarchy

`Entity` → `Actor` → `Player` / `Enemy`

Keep the hierarchy shallow. Inheritance is used for what an entity _is_ (an actor has health, hits and death); everything else is composition through components.

### Entity

Base state and identity only: `id`, `type`, `position`, `alive`. No health, no collision shape, no weapon, no AI. Non-actor objects (`Projectile`, `Pickup`, `Chest`, `Meteor`) derive from `Entity` directly.

### Actor

Everything that lives in the world, can be hit, and can be removed by damage: `Player`, `Enemy`, and later NPCs. An actor owns:

- transform and body: position, yaw, velocity/knockback, radius, height;
- `maxHp`, `hp` and the shared health rules;
- `isAttacked(damage, source)` and `heal(amount)`, the only ways to change `hp`;
- `die()`, the single death path;
- its components (`health`, `rig`, and for some actors `weaponry` or `ai`).

Shared responsibilities stay in `Actor`: hit validation, hit-point clamping, the `actor-hit` / `actor-killed` events, knockback state, death state. If a rule applies to the player and to enemies, it belongs in `Actor`.

### Player

`Player extends Actor`. Additional responsibilities:

- player-owned resources and state: shield, dash, jump / super-jump / slam state, invulnerability and damage timers;
- the `PlayerMovement` component (`components/player/player-movement.js`) for movement state and its transitions (grounded, jump chain, dash timers, super-jump boost, speed multiplier, walk cycle);
- `position.y` is the height of the feet (alias `feetY`); yaw/pitch follow the legacy convention (forward = `(-sin yaw, -cos yaw)`);
- `weaponry` component: weapon inventory, current weapon, ammo, reload and fire timers, mods affecting the player;
- view state (first/third person, aim, recoil, zoom timers) as values read by camera and render systems;
- the rules the player alone has: weapon upgrade/merge on pickup, mod applications, chest interaction, pickup collection.

The player never reads the keyboard or the mouse, never owns the camera, never writes the HUD. `InputSystem` produces intentions, `PlayerMovementSystem` and `CombatSystem` apply them, the player only exposes state and rules.

### Enemy

`Enemy extends Actor`. Additional responsibilities:

- a frozen definition from `data/enemies.js` and the scaling applied for the current difficulty and wave (max health, speed, damage, score);
- spawn protection timer and hit state (flash timer, knockback) owned by the actor;
- an `ai` profile component describing behavior parameters (melee, ranged, heavy, flying), not the behavior logic;
- loot and score contribution declared as data, applied by the systems that handle death.

Enemy decisions and steering (line of sight, range, strafing, firing, flying, separation, obstacle avoidance) live in `EnemyAiSystem`. The enemy exposes state and helpers; it does not implement a `think()` loop and does not move other entities. Corpses are handled by the death pipeline, not by keeping dead enemies in the enemy list.

### Future NPCs

NPCs do not exist in the legacy game. Do not create an `Npc` class, an NPC system, NPC data or fake NPC behavior until a task explicitly asks for it.

The foundation must nevertheless allow one later without redesign: an NPC will extend `Actor` and reuse health, `isAttacked(damage, source)`, death, body and components, with its own system for behavior. Never add NPC-only branches, flags or abstract hooks in advance. If a shared rule is needed by the player and enemies, put it in `Actor` because it is genuinely shared.

## Damage handling

`Actor.isAttacked(damage, source)` is the single entry point for damage on every actor. Nothing else may decrement `hp`.

- Callers: hitscan rays, melee arcs, flamethrower rays, Tesla chains, rockets and their explosions, enemy orbs, enemy melee, environmental damage (meteor, quake, barrel chain). The same method serves the player and enemies.
- `damage` is a positive number after the caller has applied its own modifiers (rarity, falloff, difficulty, enemy scaling). The method does not recompute weapon formulas.
- `source` is the actor that caused the damage, or `null` for environmental or unknown sources. Knockback, score and kill attribution are derived from it by the systems that listen to the events.
- The method returns the damage actually applied: `0` when the actor is already dead or protected by an immunity (spawn protection, invulnerability, active shield rules for the player).
- It clamps `hp` to `[0, maxHp]`, emits `actor-hit` with `{ actor, damage, source }`, and when `hp` reaches zero emits `actor-killed` with `{ actor, source }` exactly once before calling `die()`.
- It contains no side effects beyond the actor's own state and events: no score, no loot, no particles, no sound, no camera shake, no explosions. Score, drops, FX and audio are produced by systems subscribed to the events or by the system that owns the operation.
- `heal(amount)` is the only way to raise `hp`; it clamps to `maxHp` and never revives a dead actor.
- Explosion chain reactions never call into another actor's private state: a barrel or collider is destroyed by its own owner (`Collider` destroy path in the world), and any resulting blast goes through `explode()` in the explosion system, which in turn calls `isAttacked()`.

## Composition and component ownership

- Components are plain capability objects created by the entity constructor and stored on the entity (`actor.health`, `actor.weaponry`, `actor.ai`, `actor.rig`). The entity owns them; when the entity dies or is destroyed, its components are released with it.
- A component holds data and rules local to its capability. It never holds a reference to the owning entity's world, the game, the scene, the event bus or another entity. The entity passes what a component needs as arguments.
- Components never iterate over entities and never call systems.
- `rig` is a passive holder of model references provided by the render layer (body parts, anchors, muzzle, health bar). Entities never create, clone, load or dispose Three.js objects; they only read or update numeric values that the renderer consumes.
- If a behavior needs several entities, it is a system. If a capability is needed by several entity types and has no cross-entity rule, it is a component.

## Restrictions on other entities

- Entities must not access other entities directly, except the `source` received in `isAttacked` when an attribution is unavoidable, and even then only to read its public identity. They never call methods on the source.
- Entities never read or write global collections of actors, projectiles, pickups or colliders. They do not know how many enemies exist, where the player is, or which wave is running.
- Entities never add, remove or move other entities, never spawn projectiles or pickups, never trigger explosions. Systems do that.
- Entities never touch the DOM, React, CSS, UI text, audio, particles, the camera or pointer lock. They may emit facts on the injected `EventBus`.
- Entities never depend on `ui/`, on systems, on world managers or on the render layer.
