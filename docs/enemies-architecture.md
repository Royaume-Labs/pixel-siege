# Enemies and AI

## Layout

| File                                  | Role                                                         |
| ------------------------------------- | ------------------------------------------------------------ |
| `data/enemies.ts`                     | Frozen legacy stats of the five archetypes                   |
| `data/enemy-behaviour-profiles.ts`    | Tuning values and the behaviour ids of each archetype        |
| `entities/enemy/enemy.ts`             | `Enemy extends Actor`: runtime state only                    |
| `systems/enemies/enemy-registry.ts`   | Archetype registry and factory (difficulty and wave scaling) |
| `systems/enemies/enemy-behaviours.ts` | Behaviour modules and their registry                         |
| `systems/enemies/enemy-system.ts`     | Spawn, update, movement, attacks, orbs, death and cleanup    |

`Game` creates one `EnemySystem` per run with its own seeded stream (`enemy:<seed>`) and feeds its enemies to the combat, explosion and missile systems. Nothing spawns enemies by itself: wave scheduling is Task 10 and calls `game.enemySystem.spawn(kind, spot, wave)`.

## Frame

For each live enemy: spawn delay, turn towards the player, knockback, behaviours of its profile in order, then movement (`World.collideCircle`, stuck detection, world bounds, ground height). Orbs move after the enemies. Dead enemies leave the list at the end of the update.

Damage goes through `Actor.isAttacked` in both directions. Events: `enemy-spawned`, `enemy-killed` (`score`, `corpseTime`), `enemy-orb-fired`, `enemy-orb-impacted`, `enemy-hurt-player`.

Navigation is the legacy steering: walk at the target and, when blocked, slide sideways for 1.3 s. A target that cannot be reached is circled along the obstacle; there is no path finding.

## Adding an archetype

```ts
registry.register({
  ...registry.get('grunt'),
  id: 'sentinel',
  behaviours: ['keep-range', 'ranged-attack', 'separation'],
  ranged: true,
  range: 10,
  fireCd: 2,
  projSpd: 18,
})
```

## Adding a behaviour

```ts
behaviours.register({
  id: 'circle',
  update({ enemy, away, move }) {
    move.x -= away.z * enemy.speed
    move.z += away.x * enemy.speed
  },
})
```

Pass both registries to `new EnemySystem({ registry, behaviours, ... })`. A behaviour accumulates velocity in `move` or acts through `meleeHit` and `fireOrb`.

## Limitations and kept quirks

- No model or animation: the render layer does not show enemies yet, and the events above are its entry point.
- The melee push moves the player towards the attacker, as the legacy did.
- Explosions use the same spawn protection as other hits (legacy explosions also skipped the last 0.25 s of the spawn animation).
- Enemy orbs do not damage destructible scenery.
- Loot, score totals and waves belong to Task 10.
