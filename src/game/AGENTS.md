# Rules for the game

They add to the root `AGENTS.md`. `src/game/` never imports React nor `src/ui/`, and runs in Node without a DOM: no `window`, no `document`.

- Never change the balance, the physics or the controls unless the task asks for it: tests pin many of these values on purpose.
- Gameplay randomness comes from `core/rng.ts`, never `Math.random()`: a run hands each domain its own `SeededRandom`, drawn from the run's seed, so two domains never shift each other's draws. Visual effects keep their own generator.
- Damage goes through `Actor.isAttacked()`, healing through `heal()`: no health is written anywhere else.
- In the loop: no allocation, no DOM read, and no light added or removed (it recompiles every shader).
- Whatever a run creates is disposed of at its end.
- `render/` reads the state and never writes it: a view follows what a system decided, never the other way round.
- The numbers a player feels (waves, stations, prices, tuning) live in `data/`, named and frozen; never a literal in a system.

Add a system:

1. `systems/<domain>/<name>-system.ts`, its state on the `Game`;
2. created in `run/run-systems.ts`, beside the systems it depends on, and disposed in `disposeRunSystems` of the same file;
3. a test beside it, in Node.

Add a kind of zombie: a sheet in `data/zombies/`, its entity in `entities/enemy/zombies/`, both registered in their `index.ts`; `tools/zombies/import-zombies.ts` keeps only the clips its `ZombieSpec` plays.
