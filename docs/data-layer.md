# Data layer — `src/game/data/`

The data layer is the single source of truth for the static definitions of the game: environment themes, difficulties, weapons, rarities, mods, enemy archetypes and world events. Every value comes from `legacy/pixel-siege-3d.html` (v5) and is reproduced without rebalancing.

## Responsibilities

- Declare the static game definitions as plain ES module exports.
- Keep the definitions declarative: frozen objects, arrays and nested configuration, no functions, no runtime state, no Three.js or DOM objects.
- Stay independent from the rendering layer and from external asset files.

The layer does not own scheduling, random draws, formulas or behaviour. Those belong to the systems and entities that will read these tables.

## Module ownership

| Module            | Export                                      | Owns                                                                                                                                                                |
| ----------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `themes.js`       | `THEMES`                                    | The five environment themes (ruins, desert, neon, boreal, toxic): colours, lighting, fog, ground/wall palettes, weather kind.                                       |
| `difficulties.js` | `DIFFICULTIES`                              | The four difficulties keyed by id: enemy count/hp/damage/speed multipliers, score and loot multipliers, starting weapons and ammunition.                            |
| `weapons.js`      | `WEAPONS`                                   | The twelve weapon definitions with their firing, magazine, spread, recoil, zoom, movement and weapon-specific (`rocket`, `flamer`, `tesla`, `melee`) configuration. |
| `rarities.js`     | `RARITIES`                                  | The five rarities: identifier, name, damage multiplier, hex and CSS colours.                                                                                        |
| `mods.js`         | `MODS`                                      | The twelve mods: identifier, name, description and CSS colour.                                                                                                      |
| `enemies.js`      | `ENEMIES`                                   | The five enemy archetypes keyed by kind: health, speed, damage, dimensions, score, colours and AI flags (ranged, heavy, flying, range, cooldown, projectile speed). |
| `events.js`       | `EVENT_KINDS`, `EVENTS`, `EVENT_SCHEDULING` | The five world events keyed by kind (meteor, shower, supply, storm, quake) plus the shared scheduling parameters.                                                   |

`EVENT_KINDS` keeps the legacy order used for the uniform random pick; `EVENTS` holds the per-kind configuration and `EVENT_SCHEDULING` the delay, first wave and early-wave substitution rules.

Lookups are derived by the consumer (`WEAPONS.find((w) => w.id === id)`, `ENEMIES[kind]`, `DIFFICULTIES[id]`). The legacy helper tables `WEAPON_BY_ID` and `themeFor(seed)` are code, not data, and are not part of this layer.

## Static definitions and runtime state

A definition describes an archetype; a runtime instance describes one entity during a run.

- Definitions never change during a run: health, multipliers and colours are frozen at any depth.
- Scaling (difficulty and wave multipliers), current health, cooldowns, positions, ownership and per-run state live on entities, components, systems or the `Game` instance.
- Derived runtime values (weapon instances, scaled enemy stats) must copy the numbers they need rather than annotate the tables. The legacy code wrote an `idx` property on rarity objects; that mutation is intentionally not reproduced.
- Rarity selection, event scheduling, loot rolls and mod effects stay out of the data layer, even when they read from it.

## Consuming definitions

```js
import { WEAPONS } from './weapons.js'
import { ENEMIES } from './enemies.js'
import { DIFFICULTIES } from './difficulties.js'
```

- Import the module that owns the table, not a central index.
- Read the frozen definitions; never mutate or store per-run data on them.
- Keep the legacy values and ordering: tests compare each table to the literal extracted from `legacy/pixel-siege-3d.html`, and the events tests match every extracted event value to its legacy statement.
- `src/game/data/` may import `src/shared/` and other `data/` modules only. It must not import `core/`, entities, systems, world, render, React or Three.js.

## Game data and external visual assets

The project will later use 3D models and textures created separately (for example with Blockbench) by the project owner. The data layer is ready for that separation without implementing the pipeline:

- No module references a model or texture path, and none imports Three.js or an asset format.
- Colour, palette and sound-family fields (`color`, `col`, `col2`, `eye`, `ground`, `walls`, `sfx`, …) are legacy definition properties, kept for parity. They are not asset references and do not prescribe how models are built or textured.
- Rendering code (model factory, materials, weather, particle pool) will own asset loading, animation and resource lifecycle, and will read the definitions from this layer.

## Legacy inconsistencies kept as-is

The extraction is faithful, so the following legacy quirks are preserved rather than fixed.

| Where                           | Observation                                                                                                                                                                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `THEMES[].ember`                | Present on all five themes (`false`) but never read in the legacy code.                                                                                                                                                                                                      |
| `DIFFICULTIES[].extraHeal`      | Present on all four difficulties but never read in the legacy code.                                                                                                                                                                                                          |
| `RARITIES[].idx`                | Legacy runtime assigns `idx` onto the rarity objects when creating weapon instances. Not a data field; deliberately absent here.                                                                                                                                             |
| `rarityFor` / rarity thresholds | The legacy `rarityFor` is never called, and `rarityFromRng` uses different thresholds. Both are logic and out of scope for this layer.                                                                                                                                       |
| `MODS` numeric effects          | The legacy mod table only stores `id`, `name`, `desc` and `col`. Effect values are hardcoded in helpers (`reloadMul`, `fireRateMul`, `dmgMul`, `spreadMul`, `shieldDur`, `shieldCD`, `dashCD`, `lootMul`) and inline `hasMod()` checks; they stay in the future mods system. |
| `WEAPONS[].color` and `sfx`     | Presentational hooks embedded in the legacy table: the colour feeds the procedural model builder, `sfx` feeds the audio family. Kept verbatim.                                                                                                                               |
| `axe`                           | Uses `mag: Infinity`, `ammoMax: Infinity` and `pellets: 0`; the legacy code special-cases it through `melee`. Infinite values are preserved.                                                                                                                                 |
| `themes.js` colour formats      | `sky`, `fog`, `sun`, `trim` and `accent` are numeric `0xRRGGBB` values while `ground`, `road` and `walls` are CSS strings, as in the legacy table.                                                                                                                           |
| `events.js` has no legacy table | There is no `EVENTS` object in the legacy file; values were gathered from `startEvent`, `updateEvents`, `addMeteor`, `updateMeteors`, `addSupplyChest` and `updateChests`.                                                                                                   |
| `EVENT_SCHEDULING.defaultTimer` | The initial `G.eventTimer` literal is `20`, but `startGame` immediately resets it to `18`. Both values are recorded.                                                                                                                                                         |
| `supply` spawn position         | Unlike `meteor` and `shower`, supply chests are not clamped to the arena bounds in the legacy code; only a free-spot retry loop applies. Kept as-is.                                                                                                                         |
| `quake` collider damage         | Only colliders flagged `destructible` within `18` units are damaged, for `55`.                                                                                                                                                                                               |
| `EVENTS visual tuning`          | Ring/beam colours, particle bursts and fog overlay opacity stay in the future render layer; only timing, distance, damage and gameplay parameters are extracted.                                                                                                             |
