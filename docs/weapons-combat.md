# Weapons and combat architecture — `src/game/weapons/`, `components/`, `systems/combat/`, `render/weapon-presentation.ts`

This document describes the weapon SDK and the combat stack delivered by Task
08 and its addendum. It covers the capability-based architecture, how to define
and register a weapon, how to add a new capability, the damage, projectile,
explosion and status flows, the asset presentation rules and the remaining
limitations. Legacy formulas and constants are listed in
[`audit-legacy.md`](audit-legacy.md); this document does not duplicate them.

Related documents:

- [`AGENTS.md`](../AGENTS.md) — repository rules, language rules, dependency
  direction and validation commands.
- [`src/game/AGENTS.md`](../src/game/AGENTS.md) — game engine conventions and
  lifecycle.
- [`src/game/systems/AGENTS.md`](../src/game/systems/AGENTS.md) — system
  rules, including the combat systems.
- [`player-architecture.md`](player-architecture.md) — player, input, movement,
  physics and camera stack the combat systems plug into.
- [`world-architecture.md`](world-architecture.md) — collision and ray queries
  (`rayWorld`, `rayEnemies`, `colliders`) consumed by deliveries, projectiles
  and explosions.

## 1. Module map

| Module                                   | Exports                                                                                                                                                                      | Role                                                                                                                                                                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `weapons/capability-registry.ts`         | `CAPABILITY_KINDS`, `CapabilityRegistry`                                                                                                                                     | Open registry of composable capabilities, one bucket per kind (`trigger`, `delivery`, `modifier`, `payload`, `status`); validates the contract of each kind at registration.                                                  |
| `weapons/weapon-definition.ts`           | `defineWeapon`, `normalizePayloads`                                                                                                                                          | Validates and deeply freezes a weapon definition: `stats`, `trigger`, `delivery`, `modifiers`, `payload`, `presentation`, `legacy`, `tags`.                                                                                   |
| `weapons/weapon-registry.ts`             | `WeaponRegistry`                                                                                                                                                             | Registers definitions, validates every capability reference at registration, creates runtime instances (`createInstance`), exposes `damageOf`.                                                                                |
| `weapons/weapon-runtime.ts`              | `WeaponRuntime`                                                                                                                                                              | Per-instance runtime state: rarity, magazine, reserve ammunition, trigger state, `reset`, `upgradeRarity`, `consumeRound`, cooldown helpers.                                                                                  |
| `weapons/weapon-modifiers.ts`            | `MOD_EFFECTS`, `hasMod`, `damageMultiplier`, `spreadMultiplier`, `reloadMultiplier`, `fireRateMultiplier`, `magazineSize`, `startingAmmo`, `weaponDamage`, `pelletsFalloff`… | Legacy mod formulas recovered from `legacy/pixel-siege-3d.html`.                                                                                                                                                              |
| `weapons/weapon-executor.ts`             | `WeaponExecutor`, `DELIVERY_DAMAGE_TYPES`                                                                                                                                    | Stateless pipeline: builds the shot descriptor, runs modifiers, runs the delivery, applies payload lists.                                                                                                                     |
| `weapons/weapon-arsenal.ts`              | `createDefaultCapabilityRegistry`, `createWeaponRegistry`, `buildLegacyWeaponDefinition`, `buildLegacyWeaponDefinitions`                                                     | Registers the built-in capabilities and builds the 12 legacy weapon definitions from `data/weapons.ts`.                                                                                                                       |
| `weapons/damage.ts`                      | `DAMAGE_TYPES`, `createDamageSource`, `resolveDamageAttacker`, `applyDamage`                                                                                                 | Structured damage sources and the single routing helper to `Actor.isAttacked`.                                                                                                                                                |
| `weapons/weapon-events.ts`               | `WEAPON_EVENTS`                                                                                                                                                              | Combat facts emitted on the `EventBus` (`weapon-fired`, `weapon-reload-started`, `weapon-reload-finished`, `weapon-switched`, `weapon-empty`, `weapon-projectile-impacted`, `explosion`, `status-applied`, `status-removed`). |
| `weapons/capabilities/triggers.ts`       | `BUILTIN_TRIGGERS` (`tap`, `automatic`, `burst`)                                                                                                                             | Trigger capabilities: how many shots are requested this frame.                                                                                                                                                                |
| `weapons/capabilities/deliveries.ts`     | `BUILTIN_DELIVERIES` (`hitscan`, `melee`, `projectile`, `flame-cone`, `chain-lightning`), `aimDirection`                                                                     | Hit detection strategies and their FX requests.                                                                                                                                                                               |
| `weapons/capabilities/modifiers.ts`      | `BUILTIN_MODIFIERS` (`pellet-falloff`, `pierce`, `explosive-round`)                                                                                                          | Shot descriptor modifiers run before the delivery.                                                                                                                                                                            |
| `weapons/capabilities/payloads.ts`       | `BUILTIN_PAYLOADS` (`damage`, `explode`, `bind`, `knockback`)                                                                                                                | Gameplay effects applied to every hit through the combat context.                                                                                                                                                             |
| `weapons/capabilities/status.ts`         | `BUILTIN_STATUSES` (`bind`)                                                                                                                                                  | Status capability contract and the reusable binding/wrapping capability (buildup, movement restriction, expiry).                                                                                                              |
| `data/weapon-profiles.ts`                | `LEGACY_WEAPON_PROFILES`, `LEGACY_COMBAT_TUNING`                                                                                                                             | Structural capability composition of the 12 legacy weapons and the legacy tuning constants.                                                                                                                                   |
| `data/weapon-presentation.ts`            | `LEGACY_WEAPON_PRESENTATION`                                                                                                                                                 | Declarative presentation block of the legacy weapons (`modelAssetId`, optional `rarityAssets`, `sfx`, `beam`). Never read by gameplay.                                                                                        |
| `components/player/weaponry.ts`          | `Weaponry`                                                                                                                                                                   | Player-owned weapon inventory and firing timers (`weapons`, `curW`, `fireCd`, `reloadT`, `swapT`, `swingT`) with the legacy `giveWeapon` / `switchWeapon` rules.                                                              |
| `components/status-effects.ts`           | `StatusEffects`                                                                                                                                                              | Per-actor map of active statuses; delegates every rule to the registered status capability and exposes `movementScale` / `immobilized`.                                                                                       |
| `systems/combat/combat-system.ts`        | `CombatSystem`                                                                                                                                                               | Run-scoped combat pipeline: weapon timers, selection, reload, trigger capability, `#tryFire`, shot context, projectile impacts, speed multiplier.                                                                             |
| `systems/combat/projectile-system.ts`    | `ProjectileSystem`                                                                                                                                                           | Player-fired projectiles (rockets and custom projectile deliveries): motion, gravity, world/actor collision, impact, cleanup.                                                                                                 |
| `systems/combat/explosion-system.ts`     | `ExplosionSystem`                                                                                                                                                            | Area damage with falloff, duplicate-hit guard, player damage, collider damage extension point and `explosion` fact.                                                                                                           |
| `systems/combat/status-effect-system.ts` | `StatusEffectSystem`                                                                                                                                                         | Applies and ticks statuses on host actors, removes expired effects and reports them.                                                                                                                                          |
| `render/weapon-presentation.ts`          | `resolveWeaponPresentation`, `PRESENTATION_SLOTS`, `WEAPON_ASSET_SOURCES`                                                                                                    | Render-layer resolver turning the `presentation` block into asset identifiers and paths through the `AssetManager`.                                                                                                           |

Tests sit next to the modules: `capability-registry.test.ts`,
`weapon-definition.test.ts`, `weapon-registry.test.ts`, `weapon-runtime.test.ts`,
`weapon-modifiers.test.ts`, `weapon-executor.test.ts`, `weapon-arsenal.test.ts`,
`damage.test.ts`, `capabilities/*.test.js`, `components/status-effects.test.ts`,
`components/player/weaponry.test.ts`, `systems/combat/*.test.js`,
`render/weapon-presentation.test.ts`, `weapons/weapon-sdk.test.ts` and
`core/game-combat.test.ts`.

## 2. Capability model

A weapon is not a member of a closed list of types. `defineWeapon()` freezes a
definition composed of capabilities, each referenced by its kind and identifier:

| Kind       | Contract                                                                                                                                              | Built-ins                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `trigger`  | `fire(state, input, config) → number of shots requested` (`state` is `runtime.triggerState`, `input` is `{ pressed, held, dt }`)                      | `tap`, `automatic`, `burst`                                       |
| `delivery` | `execute(context, config, shot) → { hit, killed, … }`; performs hit detection and calls the context                                                   | `hitscan`, `melee`, `projectile`, `flame-cone`, `chain-lightning` |
| `modifier` | `apply(shot, config, context)`; only alters the shot descriptor                                                                                       | `pellet-falloff`, `pierce`, `explosive-round`                     |
| `payload`  | `apply(context, config, hit) → { applied, killed, exploded, statusApplied, knocked, … }`                                                              | `damage`, `explode`, `bind`, `knockback`                          |
| `status`   | `create(config)`, `apply(state, config, application)`, `tick(state, config, dt)`, `movementScale(state, config)` and optional `active(state, config)` | `bind`                                                            |

`CapabilityRegistry` exposes `register(kind, id, capability)` (returns an
unregister function), `unregister`, `has`, `get`, `require`, `list` and
`dispose`. Every kind is an open map: there is no ceiling on the number of
capabilities, weapons, modifiers, payloads or deliveries. The only limits are
contract validation (missing methods, empty identifiers, unknown kinds,
duplicates).

The `context` passed to deliveries, payloads and modifiers is built once per
`CombatSystem`:

- `shooter` (the player), `world`, `enemies` (target views
  `{ actor, x, y, z, radius, height, dead }`), `colliders`, `mods`, `yaw`,
  `pitch`, `rayOrigin`, `muzzle`, `source`, `dynamicModifiers`, `fx`
  (`{ beams: [], particles: [] }`);
- `random()` (gameplay RNG draw in `[0, 1)`);
- `applyPayloads(payloads, hit)`, `applyDamage(target, amount, meta)`,
  `explode(spec)`, `spawnProjectile(spec)`,
  `damageCollider(collider, damage, point, source)`,
  `applyStatus(target, statusId, config, application)` and
  `knockback(target, x, z, duration)`.

Capabilities never write actor state directly: every gameplay effect goes
through those context callbacks.

## 3. Defining and registering a weapon

```js
import { defineWeapon } from './weapon-definition.ts'
import { createWeaponRegistry } from './weapon-arsenal.ts'

const registry = createWeaponRegistry() // 12 legacy weapons + built-in capabilities

registry.register(
  defineWeapon({
    id: 'sticky-bomb',
    stats: { damage: 40, cooldown: 0.8, mag: 2, ammoMax: 8, reload: 1.6 },
    trigger: { type: 'tap' },
    delivery: { type: 'projectile', speed: 22, gravity: 6 }, // built-in capability
    payload: [
      { type: 'damage' },
      { type: 'explode', radius: 3.2, damageFactor: 2, damageWorld: 60 },
    ],
    presentation: { modelAssetId: 'WEAPON_STICKY_BOMB', sfx: 'rocket' },
  }),
)

// Give it to a player during a run:
player.weaponry.giveWeapon(registry, 'sticky-bomb', {
  rarityIdx: 2,
  ammoFactor: 1,
  mods: player.mods,
})
```

`WeaponRegistry.register()` refuses a definition referencing an unknown
capability, a duplicate identifier or a malformed definition. Runtime instances
are created from a definition with `registry.createInstance(id, { rarityIdx,
ammoFactor, mods })`; rarity multipliers, magazine scaling and starting
ammunition are applied by `WeaponRuntime` from `data/rarities.ts` and
`weapon-modifiers.ts`.

The 12 legacy weapons are built by `buildLegacyWeaponDefinitions()` from the
frozen `data/weapons.ts` rows and the capability compositions of
`data/weapon-profiles.ts`: `pistol`, `smg`, `shotgun`, `rifle`, `sniper`,
`railgun`, `minigun`, `rocket`, `flamer`, `tesla`, `axe` and `duals`. No
weapon-specific conditional exists in `CombatSystem` or `WeaponExecutor`.

## 4. Adding a new capability

A developer adds a behaviour by registering a new capability object and
referencing it from a definition. No combat core file changes.

```js
import { CAPABILITY_KINDS } from './capability-registry.ts'
import {
  createDefaultCapabilityRegistry,
  createWeaponRegistry,
} from './weapon-arsenal.ts'

const capabilities = createDefaultCapabilityRegistry()

// Custom delivery: performs hit detection and calls back the context.
capabilities.register(CAPABILITY_KINDS.DELIVERY, 'toilet-paper-stream', {
  execute(context, config, shot) {
    const targetView = context.enemies.find(
      (view) => !view.dead && view.actor?.alive !== false,
    )
    if (!targetView) return { hit: false, killed: false }
    const target = targetView.actor ?? targetView
    context.applyPayloads(shot.payload, {
      target,
      point: { x: targetView.x, y: targetView.y + 1, z: targetView.z },
      direction: { x: 0, y: 0, z: -1 },
      amount: shot.damage,
      knockback: null,
      source: shot.source,
      weaponId: shot.weaponId,
      damageType: shot.damageType,
    })
    return { hit: true, killed: target.alive === false }
  },
})

// Custom payload: reuses the reusable `bind` status capability.
capabilities.register(CAPABILITY_KINDS.PAYLOAD, 'wrap', {
  apply(context, config = {}, hit) {
    if (!hit.target) return { statusApplied: false }
    context.applyStatus(hit.target, config.status ?? 'bind', config, {
      buildup: config.buildup,
      source: hit.source,
      weaponId: hit.weaponId,
    })
    return { statusApplied: true }
  },
})

// Build the registry from the shared capability registry so the legacy
// arsenal and the custom weapon live in the same registry.
const registry = createWeaponRegistry({ capabilities })

registry.register(
  defineWeapon({
    id: 'toilet-paper-launcher',
    stats: { damage: 0, cooldown: 0.1, mag: 5, ammoMax: 20, reload: 1 },
    trigger: { type: 'tap' },
    delivery: { type: 'toilet-paper-stream', range: 20 },
    payload: [
      {
        type: 'wrap',
        status: 'bind',
        threshold: 1,
        buildup: 0.5,
        duration: 4,
        immobilizeDuration: 2,
      },
    ],
    presentation: {
      modelAssetId: 'WEAPON_TOILET_PAPER',
      rarityAssets: { rare: { textureAssetId: 'TEX_TOILET_PAPER_RARE' } },
    },
  }),
)
```

Behaviour of the example (covered by `weapons/weapon-sdk.test.ts`): each hit
adds `buildup` to the `bind` status; movement slows linearly with buildup
(`movementScale = 1 - (1 - minMoveScale) * buildup / threshold`, default
`minMoveScale = 0.25`), and the target is immobilized (`movementScale = 0`)
once `threshold` is reached. `StatusEffectSystem.update(dt)` ticks the
remaining durations; once the effect expires (or is removed with
`remove(target, 'bind')`) the build-up resets and the target moves freely
again. Custom triggers use the same registration path, with their per-runtime
counter kept in `runtime.triggerState`.

The same building blocks cover other ideas without new core code: stretch
film, nets, adhesive foam, sticky explosives (a projectile delivery with a
delayed detonation payload), bouncing projectiles (a custom delivery or
modifier), traps and deployables. The `status` kind is itself extensible: a
new status capability only has to honour the `create / apply / tick /
movementScale` contract.

## 5. Shot, damage, projectile and explosion flow

One combat frame (`CombatSystem.update(dt)`):

1. tick weapon timers (`weaponry.tick(dt)`), publish reload completion;
2. apply weapon selection from input (digit slots, wheel) and the reload key;
3. resolve the trigger capability from the equipped weapon definition and ask
   it how many shots are requested this frame;
4. for each request, `#tryFire()` mirrors the legacy `tryFire()`: cooldown,
   reload and swap gates, empty-magazine handling (reload, empty click and
   automatic switch), round consumption, cooldown, recoil (random pitch factor
   drawn from the gameplay RNG even at zero recoil);
5. publish `player.movement.speedMultiplier = weapon.moveMul * status
movementScale`.

`#tryFire()` builds the shot context and calls `WeaponExecutor.execute()`:

- `buildShot()` computes damage (`stats.damage * rarity.mul * mods`), spread,
  pellets, pierce, payload list, beam presentation, damage type, then runs the
  definition modifiers in order followed by the context dynamic modifiers (the
  legacy `explosive` mod becomes an `explosive-round` dynamic modifier for
  hitscan weapons);
- the delivery capability performs hit detection against
  `world.rayWorld`, `world.rayEnemies` and the actor views;
- every hit calls `context.applyPayloads(payloads, hit)`, which runs each
  registered payload capability and aggregates its result (`applied`, `killed`,
  `exploded`, `statusApplied`, `knocked`, `any`);
- the `damage` payload routes `hit.amount` through `applyDamage()` →
  `Actor.isAttacked(damage, source)` with a frozen structured source
  `{ attacker, weaponId, rarity, damageType }` created by
  `createDamageSource()`;
- `WEAPON_EVENTS.FIRED` is emitted with the player, weapon id, rarity, hit and
  kill flags, the FX requests (`beams`, `particles`) and the SFX family.

`ProjectileSystem` owns player-fired projectiles. `spawnProjectile(spec)`
stores a runtime record; `update(dt)` applies gravity, moves the record, checks
lifetime, `minY` and world bounds, then casts the travel segment against the
world and actor views. On impact it calls `CombatSystem.handleProjectileImpact`,
which runs the projectile payloads at the impact point (rocket: direct damage
then explosion) and emits `weapon-projectile-impacted`.

`ExplosionSystem.explode(spec)` preserves the legacy `explode()` rules:

- enemies within `radius + actorRadius` take `damageEnemies * falloff` with
  `falloff = clamp(1 - distance / (radius + actorRadius), 0.25, 1)` and a
  knockback of `7 * falloff`; each enemy is hit at most once per explosion (a
  `Set` guards the loop);
- the player inside `radius` takes `damagePlayer * clamp(1 - distance / radius,
0.2, 1)` (2D distance);
- destructible colliders within `radius * 0.95` receive
  `damageWorld * clamp(1 - distance / radius, 0.2, 1)` through the injected
  `damageCollider` extension point;
- the `explosion` fact is emitted; `Game` subscribes to it and asks the
  `CameraController` to shake when `radius > 2.5` with
  `clamp(radius / 7, 0.25, 1.1)`.

`StatusEffectSystem` applies statuses from weapon payloads
(`context.applyStatus` → `target.statusEffects.apply(...)`), keeps the set of
hosts and ticks them every frame; expired or removed effects drop the host and
emit `status-removed`. Dead hosts are cleared without emitting.

## 6. Rarity and asset presentation

Rarity gameplay data stays in `data/rarities.ts` (5 frozen rarities:
`common`, `uncommon`, `rare`, `epic`, `legendary`). Rarity scaling is applied
by `WeaponRuntime` (`damageMul`, magazine size) and never coupled to
presentation.

Weapon visuals are declared separately in the definition `presentation` block:

- `modelAssetId`: default model identifier (legacy weapons use the
  `WEAPON_*` ids from `render/asset-registry.ts` `ASSET_IDS`, currently
  declared but not yet present in `ASSET_PATHS`);
- `textureAssetId`: optional default texture identifier;
- `rarityAssets`: optional per-rarity overrides,
  `{ [rarityId]: { modelAssetId?, textureAssetId? } }`. Each weapon decides
  which rarity gets an override, if any; no rarity colour or file name is
  hardcoded in rendering code;
- `sfx` and `beam`: SFX family key and beam presentation used by FX requests.

`resolveWeaponPresentation(definition, { rarityId, assetManager })` in
`render/weapon-presentation.ts` applies the fallback order per slot
(`PRESENTATION_SLOTS = ['model', 'texture']`):

1. weapon-specific override for the current rarity
   (`rarityAssets[rarityId][`${slot}AssetId`]`, source `rarity`);
2. weapon default (`presentation[`${slot}AssetId`]`, source `default`);
3. fallback with `assetId: null` and `path: null` (source `fallback`),
   meaning the renderer uses its default presentation.

An override declared but not registered on the `AssetManager` is skipped, so a
missing optional rarity texture never breaks weapon loading. Unknown rarity
identifiers resolve to the weapon defaults only. The resolver returns a frozen
`{ weaponId, rarityId, assets: { model, texture }, usesFallback }` structure
where each slot is `{ assetId, source, path }`.

Example override for `pistol`:

```js
presentation: {
  modelAssetId: 'WEAPON_PISTOL',
  textureAssetId: 'TEX_PISTOL_DEFAULT',
  rarityAssets: {
    common: { textureAssetId: 'TEX_PISTOL_GREEN' },
    rare: { textureAssetId: 'TEX_PISTOL_RED' },
    // epic: no override → default texture; other rarities fall back the same way.
  },
}
```

The same mechanism accepts future rarity-specific models
(`rarityAssets.legendary.modelAssetId`) without touching the resolver.

## 7. Game lifecycle integration

`Game` (`core/game.ts`) owns the weapon registry for the lifetime of the game
(disposed with the game when it created it) and creates the run-scoped combat
stack in `startRun()`:

- a seeded gameplay RNG `new SeededRandom(hashSeed('combat:<seed>'))`, reset
  each run so two runs with the same seed draw the same sequence;
- the normal-difficulty starting loadout (`pistol`, `startAmmo` 1.0);
- `ExplosionSystem` (no enemy source until Task 09, player damage enabled,
  `damageCollider: null`), `StatusEffectSystem`, `ProjectileSystem` (impacts
  routed to `CombatSystem.handleProjectileImpact`) and `CombatSystem` (random
  draws from the run RNG, `getEnemies` empty until Task 09).

`Game.update(dt)` order for the combat stack: player movement → `CombatSystem`
→ `ProjectileSystem` → `StatusEffectSystem` → camera zoom from the equipped
weapon (`cameraController.setZoom(stats.zoom ?? 1)`) → interaction → camera →
character view. `#teardownRun()` (also called by `endRun()` and `dispose()`)
disposes every combat system and clears the run RNG and player.

Facts published on the bus for future consumers (FX, audio, HUD bridge,
progression): `weapon-fired`, `weapon-reload-started`, `weapon-reload-finished`,
`weapon-switched`, `weapon-empty`, `weapon-projectile-impacted`, `explosion`,
`status-applied`, `status-removed` (see `weapons/weapon-events.ts`).

## 8. Known limitations and deferred work

- **Enemies (Task 09):** no enemy actors exist yet. `Game` passes an empty
  enemy source to the combat systems; hit detection, damage and statuses are
  exercised with `Actor` instances in tests. Enemy scaling, spawn protection
  and AI behaviour are out of scope.
- **Environment damage:** `CombatSystem` and `ExplosionSystem` accept a
  `damageCollider` hook, but `Game` wires `null` (a no-op). Crate/barrel
  destruction, barrel chains and full terrain destruction are deferred to a
  dedicated task; the hook is the extension point.
- **Weapon assets:** no Blockbench weapon model or rarity texture has been
  delivered (`ASSET_PATHS` registers only `CHARACTER_BASE`). Definitions
  declare `WEAPON_*` identifiers and `rarityAssets` is empty for the legacy
  arsenal; the resolver returns the fallback so loading is unaffected.
- **Muzzle anchor:** without weapon models the render layer does not supply
  `getMuzzle`; `CombatSystem` uses the legacy anchors (first-person
  `(right 0.34, up -0.3, forward 0.62)` relative to the eye, third-person
  `(0.22, 1.06, 1.2)`). A render-side `getMuzzle` override is supported.
- **Audio and HUD:** `WEAPON_EVENTS.FIRED` carries the SFX key and FX lists,
  but no `AudioSystem`, `FxSystem` or `HudBridge` listens yet (Task 11).
  Presentation beams and particles are collected on the event payload.
- **Progression:** loot, chests, pickups, weapon discovery, mastery and
  trophies are out of scope (Task 10). The `Weaponry.giveWeapon` inventory rules
  are implemented and tested but only the starting loadout is wired in `Game`.
- **Browser verification:** the test suite runs headless in Node (no DOM, no
  WebGL); no in-browser manual run was performed for this task.
- **Dual muzzle:** the legacy `duals` second muzzle (`muzzle2`) is not
  modelled; the default muzzle is used for every weapon.

## Thrown weapons

The grenade and the cocktail come on top of the legacy twelve. They use the `charge` trigger: hold the fire button to wind up and release to throw, the longer the hold the further (full after 1.2 s); the right button lobs short at once. The throw is a projectile under gravity that explodes on impact or after 2.5 s.

## Catalogue weapons

`data/arsenal.ts` adds the other 43 weapons, which completes the 56 of the catalogue (the railgun and the tesla gun share the energy weapon model). Each entry names a `base` weapon: it borrows its delivery, trigger, recoil pose and sounds, and overrides its numbers. `binds` adds the wrapping status. They come out of chests like the others.

Behaviours of their own (smoke, blinding, sticking, remote detonation, bouncing, shrinking, propelling, sauces on the ground) are not implemented: those weapons currently act as their base.

## Shot effects

What a shot looks like is visual only and lives in
`src/game/data/shot-effects.ts`: muzzle flash, tracer, kick and ejected casing.
A weapon takes the look of its class (`type`), with per id overrides, so a new
weapon needs no entry.

- `render/shot-effects-view.ts` draws it from pools, starting at the `_muzzle`
  node of the held model, and plays the impact of the surface hit.
- `render/weapon-recoil.ts` is the kick of the held weapon; the `_bolt` and
  `_charging_handle` nodes of the model cycle with it.
- `render/projectile-view.ts` draws projectiles leaving the barrel before they
  join their gameplay path.
