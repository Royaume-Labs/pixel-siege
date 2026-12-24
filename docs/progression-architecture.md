# Progression

## Layout

| File                                        | Role                                                            |
| ------------------------------------------- | --------------------------------------------------------------- |
| `data/waves.ts`                             | Wave count, size, composition bands, cadence                    |
| `data/loot.ts`                              | Drops, chest contents, rarity bounds, pickup and shield values  |
| `systems/progression/progression-system.ts` | Waves, score, mod offer and effects, shield timers              |
| `systems/progression/loot-system.ts`        | Pickups and chests: spawn, collect, open, expiry                |
| `systems/progression/loot-rolls.ts`         | Pure reward rolls                                               |
| `systems/progression/rewards.ts`            | What each pickup and chest reward does                          |
| `data/loot-sites.ts`                        | Survival camps and loot sites: props, loot table, biome weights |

Each map also gets up to three camps or loot sites on free, level ground (`lootCamp` in `world/scenario/sites.ts`). Their chest is always placed, on top of the five ordinary ones, and draws from the site's loot table: a selection of the chest table, never a new reward.

`Game` creates both systems per run, each with its own seeded stream (`waves:<seed>`, `loot:<seed>`). `game.startWaves()` places the chests and starts wave 1; a cleared wave opens the mod screen and `game.chooseMod(id)` starts the next one; wave 500 ends the run. Waves 1 to 10 keep the legacy sizes; later ones grow by `lateCountPerWave` up to `lateMaxCount`, health and speed stop rising after `maxHpSteps` and `maxSpeedSteps`, every 25th wave adds brutes, at most `liveCap` enemies are alive at once, and waves chain once every mod is owned.

`startWaves()` is not called automatically: enemies, pickups and chests have no visuals, and the HUD does not show waves yet.

## Events

`wave-started`, `wave-cleared` (with the offered mods), `run-completed`, `mod-applied`, `score-changed`, `pickup-spawned`, `pickup-removed`, `chest-spawned`, `chest-opened`. Objectives, unlocks and trophies subscribe to these and to `enemy-killed`.

## Registering content

- Wave: edit the bands or extras of `data/waves.ts`; a kind is an id of the enemy registry.
- Reward: `loot.registerReward('pickup' | 'chest', type, (context, content) => { ... })`. A new chest type also needs a row in `CHEST_TABLE`.
- Mod: add it to `data/mods.ts`; its effect goes where the value it changes lives.

## Gaps kept from the legacy

- `lucky` has no effect: the legacy `lootMul()` that reads it is never called.
- The legacy `rarityFor` is never called either and is not ported.
- The shield can be granted by a pickup, but its activation key is not ported.
- World events (meteors, shower, supply drop, storm, quake) are not migrated here.
- Weapons replaced by a chest weapon are not dropped on the ground: picking up and dropping weapons is separate work.

## Loot containers

`data/loot-containers.ts` describes a container (clip name, duration, item slots). `LootContainer` goes `closed` → `opening` → `open` → `emptied`; the reward is granted when it is open. No chest model has a clip yet, so chests open at once and `LootSystem` reports it. Items shown in the slots wait for the models (#154, #155).
