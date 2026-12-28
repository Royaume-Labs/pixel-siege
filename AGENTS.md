# Pixel Siege 3D: rules for contributors and agents

Pixel Siege 3D is a co-op zombie shooter played in the browser: 500 waves, 1 to
12 players, one fixed map. How the code works is in
[`docs/architecture.md`](docs/architecture.md); how issues, branches and pull
requests work is in [`docs/github-workflow.md`](docs/github-workflow.md).

The first version of the game lives on the `legacy` branch. Never change that
branch, and never bring its systems back (missiles, train, drones, weather,
destruction, kill streaks).

## Language

What the player reads is in French. Everything else is in English: code,
comments, file names, tests, commits, issues, pull requests.

## Commands

npm is the only package manager.

| Command                | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | development server                                   |
| `npm run build`        | production build in `dist/`                          |
| `npm run lint`         | oxlint                                               |
| `npm run typecheck`    | TypeScript                                           |
| `npm run format`       | format the repository, or the files given after `--` |
| `npm run format:check` | same, without writing                                |
| `npm test`             | Vitest                                               |
| `npm run hooks`        | format and check the commit message at each commit   |

Run `lint`, `typecheck`, `format:check`, `test` and `build` before a pull
request, and say what you could not check.

## Code

- Files are in kebab-case, 600 lines at most (oxlint refuses more). Split by
  responsibility, not by length.
- No dead code, no code for later, no placeholder. No new dependency without a
  good reason.
- A comment says why, or what a name cannot. It does not repeat the code nor tell
  its history.
- Nothing in the repository is in French, file names included: what the player
  reads alone is. The models of a delivery take English names as the import
  tool brings them in.
- Every import that reaches `src/` goes through the `@/` alias, without
  extension, in the game as in the server, the tools and the scripts:
  `import { WAVES } from '@/game/data/waves'`. Node resolves it with
  `server/alias.mjs`. An import that stays inside `server/`, `tools/` or
  `scripts/` keeps its relative path with its extension.
- Tests sit beside the code they cover and run in Node. One that needs a DOM asks
  for it in its first line.
- The look of the code (line width, blank lines, broken-up objects) is the
  formatter's business: `scripts/format-style.ts`.

## Layers

An import only goes down this list.

| Layer                                                                                | Uses                                                       |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `src/app.tsx`, `src/app/`                                                            | the game and the interface                                 |
| `src/ui/`                                                                            | sessions and catalogues of the game; its hooks call `Game` |
| `src/game/core/game.ts`, `src/game/run/`                                             | the whole game                                             |
| `src/game/render/`                                                                   | Three.js; reads the state, never writes it                 |
| `src/game/systems/`                                                                  | world, weapons, entities, network                          |
| `src/game/world/`, `src/game/entities/`, `src/game/components/`, `src/game/weapons/` | data                                                       |
| `src/game/net/`, `src/game/data/`                                                    | data, `src/shared/`                                        |
| `src/shared/`                                                                        | nothing else                                               |

`src/game/` never imports React nor `src/ui/`, and runs in Node without a DOM.

## Game rules to respect

- Do not change the balance, the physics or the controls unless the task asks
  for it. Tests pin many of these values on purpose.
- Gameplay randomness comes from `core/rng.ts`, never from `Math.random()`.
  Visual effects have their own generator.
- Damage goes through `Actor.isAttacked()`, healing through `heal()`.
- In the loop: no allocation, no DOM read, and no light added or removed (it
  recompiles every shader).
- Whatever a run creates is disposed of at its end.

## Assets

The models are the owner's Blockbench exports. They are never redrawn by hand:
an import tool in `tools/` turns a delivery into what `public/` serves.

| Delivery           | Tool                                      |
| ------------------ | ----------------------------------------- |
| map of the kingdom | `tools/environment/import-kingdom-map.ts` |
| weapons and arms   | `tools/weapons/import-arms.ts`            |
| weapon skins       | `tools/weapons/import-skins.ts`           |
| wardrobe           | `tools/character/import-wardrobe.ts`      |
| zombies and king   | `tools/zombies/import-zombies.ts`         |
| chests             | `tools/loot/import-chests.ts`             |

`public/` only holds what the game loads. Sources we own go to `art/`.
