# Pixel Siege 3D

A co-op zombie shooter played in the browser: 500 waves, 1 to 12 players, one
fixed map. Nested `AGENTS.md` files are authoritative for their directory;
this file holds the repo-wide rules alone.

The first version of the game lives on the `legacy` branch. Never change that
branch, and never bring its systems back (missiles, train, drones, weather,
destruction, kill streaks).

## Language

Code, comments, file names, commits, issues and pull requests are in English.
What the player reads is French, kept in the screen that shows it. The models
of a delivery take English names as the import tool brings them in, through
`src/game/data/delivery-ids.ts`. [test: scripts/english-names.test.ts; review]

## Commands

npm is the only package manager. `npm run dev`, `build`, `lint`, `typecheck`,
`format`, `format:check`, `test`, `hooks`. Before a pull request: lint,
typecheck, format:check, test, build; say what could not be checked.
[CI: .github/workflows/ci.yml]

## Files

A folder is a feature; a file is named after what it holds. Never the feature
or its prefix in a file name: `locker/attachments.tsx`, not
`locker-attachments.tsx`. A hook keeps `use-`. [test:
scripts/architecture.test.ts, to write; review]
Kebab-case, one component a file. [test: architecture]
600 lines by lint, 300 by review. [lint: max-lines; review]
A test sits beside the code it covers, named after the rule it pins, and runs
in Node. One that needs a DOM asks for it in its first line. [test:
architecture]

## Imports

Every import that reaches `src/` goes through the `@/` alias, without
extension; Node resolves it with `server/alias.ts`. An import that stays
inside `server/`, `tools/` or `scripts/` keeps its relative path with its
extension. Never `../` to leave a folder of `src/`. [test: architecture]
An import only goes down the layers below. A feature never imports another
feature; what two share is in `src/shared/`. [test: architecture]

## Code

Arrow functions only; no `function` declaration. [lint: func-style]
No `any`. [lint: typescript/no-explicit-any]
No `!` nor `as` outside a boundary (a request body, a JSON file, storage, a
DOM event). [lint: typescript/no-non-null-assertion, warning until zero;
review]
A type has one home: its feature, or `src/shared/types/` when two layers read
it. Never two declarations of one name. [test: architecture]
A function holds 150 lines and 4 parameters at most. [lint:
max-lines-per-function, max-params]
A number the player feels is a named constant in a data file, never a literal
in the loop. [review]
An error is handled where something can be done: no empty catch, a refusal
said to the player. [lint: no-empty, default-case; review]
No `console` in the game; the server logs through its `log`. [lint:
no-console]
No dead code, no code for later, no placeholder. No new dependency without a
good reason. [review]

## Tests

A test pins a rule the owner decided, a number, or a behaviour a player sees.
None pins a layout, a class name or an implementation detail. [review; lint:
vitest/no-identical-title]
A regression test whenever a plausible bug would come back unnoticed. [review]
Assert on what is stored, never on a mocked call shape. Mock an external
service only. [review]

## Comments

A comment says why, or what a name cannot say. It never repeats the code nor
tells its history. [review]

## Styles

A component of the interface is written with arrow functions, styled by
Tailwind classes read from the tokens of `src/ui/styles/tailwind.css`; one
component a file; a variant is a prop; the old sheets gain no rule. The whole
of it is in `src/ui/AGENTS.md`. [review]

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
[test: architecture]

## Game rules

Do not change the balance, the physics or the controls unless the task asks
for it: tests pin many of these values. Gameplay randomness comes from
`core/rng.ts`; damage goes through `Actor.isAttacked()`, healing through
`heal()`. In the loop: no allocation, no DOM read, no light added or removed.
Whatever a run creates is disposed of at its end. The whole of it, with the
recipes of a system and of a zombie, is in `src/game/AGENTS.md`. [review]

## Assets

The models are the owner's Blockbench exports, never redrawn by hand: an
import tool under `tools/` turns a delivery into what `public/` serves, and
refuses one that breaks its contract. The deliveries and their contracts are
in `tools/AGENTS.md`. [test: each tool's test]

`public/` only holds what the game loads. Sources we own go to `art/`.

## Commits

Conventional Commits, `type(scope): summary`, checked by the commit-msg hook.
[hook: .githooks/commit-msg]

## Writing AGENTS.md

An AGENTS.md says how to work in its directory. It is not documentation of
what the code does. Add a line only if an agent would make a mistake without
it and the code does not already say it. Allowed: commands, recipes ("Add an
X: 1, 2, 3"), invariants, security rules, contracts with another layer. Not
allowed: descriptions of the interface, walkthroughs, lists of fields, routes
or files, history, TODOs, known gaps. Edit one only when a rule or a recipe
changed, and replace the old line instead of appending. Stay under about 40
lines. [test: architecture, on the length]
