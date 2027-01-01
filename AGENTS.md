# Pixel Siege 3D

A co-op zombie shooter played in the browser: 500 waves, 1 to 12 players, one
fixed map. Nested `AGENTS.md` files are authoritative for their directory;
this file holds the repo-wide rules alone.

The first version of the game lives on the `legacy` branch. Never change that
branch, and never bring its systems back (missiles, train, drones, weather,
destruction, kill streaks).

## Language

Code, comments, file names, commits, issues and pull requests are in English;
so are the addresses of the screens (`/shop/armes`). What the player reads is
French, kept in the screen that shows it. The models of a delivery take
English names as the import tool brings them in, through
`src/game/data/delivery-ids.ts`. [test: scripts/english-names.test.ts; review]

## Commands

npm is the only package manager. `npm run dev`, `build`, `lint`, `typecheck`,
`format`, `format:check`, `test`, `hooks`. Before a pull request: lint,
typecheck, format:check, test, build; say what could not be checked.
[CI: .github/workflows/ci.yml]

## Files

A folder is a feature; a file is named after what it holds. Never the feature
or its prefix in a file name: `hud/crosshair.tsx`, not `hud-crosshair.tsx`;
`locker/attachments.tsx`, not `locker-attachments.tsx`. A hook keeps `use-`.
[test: scripts/architecture.test.ts; review]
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
feature. [test: architecture]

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

A component of the interface is an arrow function, one a file, styled by
Tailwind classes in its JSX, read from the tokens of `src/styles/tailwind.css`
(the values in `tokens.css`). Every length is in units (`p-4` is
`calc(var(--ui-unit) * 4)`): no `rem`, no colour outside the theme, no
`!important`. Corners are cut to the pixel step (`px-notch`, `px-stair`): no
rounded corner, no anti-aliased line. Blocks are flat: no shadow under a
button, the fill darkens when pressed; only what floats above the scene casts
`--px-lift`, and it stays translucent (`--color-plate`). What two components
share is a component; a variant is a prop, never a restyle elsewhere. [review]

## Interface

Components of `src/components/` take plain props and never read a provider:
the screen hands them what they show. [test: architecture]
The interface reaches the game through `EnginePort` (`src/engine/port.ts`)
alone, given at the root: `src/engine/game/` holds what wraps `Game`,
`src/engine/server/` the contract with the game's server. [test:
architecture]
The catalogues under `src/data/` mirror the data of the game: a row added
there shows in every screen that lists it; no condition by item in a
component. The browser never decides a level, a price or a draw: the provider
under `src/app/providers/` stands on the server.
The interface keeps the prototype's layout: Prettier alone lays its files
(`scripts/format.ts` knows them); the game and what wraps it follow
`format-style.ts`. [review]
`/kit` and `/hud` are pages of development alone (`import.meta.env.DEV`,
listed in `src/app/router/screens.ts`): nothing of them reaches the
production build. [test: architecture; build]

## Layers

An import only goes down this list.

| Layer                                                                                | Uses                                                                                                           |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `src/main.tsx`, `src/app/`                                                           | the game's port, the providers, the router, the shell                                                          |
| `src/features/<feature>/`                                                            | a screen and its parts; the providers and the router of `src/app/`                                             |
| `src/components/{game,navigation,ui,icons,layout}`                                   | plain props: never a provider, nor the game                                                                    |
| `src/engine/`, `src/engine/three/`, `src/engine/fallbacks/`                          | the port the game plugs into, its Three.js previews, its drawn fallbacks; no `Game`                            |
| `src/engine/game/`                                                                   | the page's game: `Game`, its run, `src/engine/server/`                                                         |
| `src/engine/server/`                                                                 | the contract with the server: `src/game/data/`, `src/shared/`                                                  |
| `src/data/`, `src/types/`                                                            | the catalogues and their shapes, French strings; the data of the game, the names of the icons and of the tones |
| `src/game/core/game.ts`, `src/game/run/`                                             | the whole game                                                                                                 |
| `src/game/render/`                                                                   | Three.js; reads the state, never writes it                                                                     |
| `src/game/systems/`                                                                  | world, weapons, entities, network                                                                              |
| `src/game/world/`, `src/game/entities/`, `src/game/components/`, `src/game/weapons/` | data                                                                                                           |
| `src/game/net/`, `src/game/data/`                                                    | data, `src/shared/`                                                                                            |
| `src/hooks/`, `src/lib/`                                                             | the small helpers; `src/types/`                                                                                |
| `src/shared/`                                                                        | nothing else                                                                                                   |

`src/game/` never imports React nor the interface, and runs in Node without a
DOM. [test: architecture]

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
