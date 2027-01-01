# Rules for the game

They add to the root `AGENTS.md`. `src/game/` never imports React nor the interface, and runs in Node without a DOM: no `window`, no `document`.

- Never change the balance, the physics or the controls unless the task asks for it: tests pin many of these values on purpose.
- Gameplay randomness comes from `core/rng.ts`, never `Math.random()`: a run hands each domain its own `SeededRandom`, drawn from the run's seed, so two domains never shift each other's draws. Visual effects keep their own generator.
- Damage goes through `Actor.isAttacked()`, healing through `heal()`: no health is written anywhere else.
- In the loop: no allocation, no DOM read, and no light added or removed (it recompiles every shader).
- Whatever a run creates is disposed of at its end.
- `render/` reads the state and never writes it: a view follows what a system decided, never the other way round.
- The numbers a player feels (waves, stations, prices, tuning) live in `data/`, named and frozen; never a literal in a system.
- The keys of the game are read in one place: `core/game-input.ts` names them (`readFrame`, read off `game.asks` in the frame). A system takes a `GameInput`, a test hands `createStubInput()`: never `input?.method?.()`.
- Nobody patches an entity from outside. A player on another machine is a `StandInPlayer` with a `line`, a mirrored zombie an `Enemy` with a `line`, and each reads its own row (`follow(row)`).
- A kept run is put back by `run/restore.ts` alone: a new kept form is read there (`fromSave`, `fromCheckpoint`), never applied where it arrives.
- A player holds one saved run, an Operation Royaume one: the server refuses another (`already-held`) and the run under way gives way to the one held. `rapid` and `duel` are sessions, played in one sitting: no save written, lost when left.
- A mod's numbers live once in `MOD_EFFECTS` (`data/mods.ts`) and its French line is made of them; what taking a mod keeps on the weapons is `MODS_KEPT`, the rest is read where it acts.
- The king's wave is `data/boss.ts` (`isKingWave`, `BOSS_SEATS`, `isBoss`): never `wave >= WAVES.total` elsewhere; a boss says `boss: true` on its sheet.

Add a system:

1. `systems/<domain>/<name>-system.ts`, its state on the `Game`;
2. created in `run/run-systems.ts`, beside the systems it depends on, and disposed in `disposeRunSystems` of the same file;
3. a test beside it, in Node.

Add a kind of zombie: a sheet in `data/zombies/`, its entity in `entities/enemy/zombies/`, both registered in their `index.ts`; `tools/zombies/import-zombies.ts` keeps only the clips its `ZombieSpec` plays.

Add a map: its ground, its places and what moves in it as a `MapDefinition` (`world/map-definition.ts`) in a folder of `world/`, registered by its mode in `world/maps.ts`; the mode alone chooses it, a seed never does. Its drawing (`render/`) and its sound (`systems/audio/`) are reached through its `id`. A map keeps its own light (`sky: "fixed"`) or goes through the cycle of the day (`world/environment/atmosphere.ts`, `sky: "cycle"`): Operation Royaume keeps its red night.

What moves in the buildings of a map goes through `game.fixtures` (`systems/world/fixtures-system.ts`): alone or hosting, the local machine decides; a guest asks the host and replays its snapshots. A view of the map calls `drawn()` and animates them itself; otherwise `update(dt)` does: never both.

The models of a map are streamed by `render/royaume/static-scene.ts`: melted per sector, square and material, shown by the distance of the eye and released a square past it, each client on its own; the host simulates whatever is drawn, and players and zombies are never streamed. A map that keeps its light bakes its shadows once at load: what moves casts none.
