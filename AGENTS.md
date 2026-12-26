# AGENTS.md — Pixel Siege 3D

Permanent development rules for every agent working on this repository. Read this file in full before touching anything. Domain-specific instructions live next to the code they govern and are mandatory as well:

- `src/game/AGENTS.md` — game architecture, lifecycle, loop and EventBus conventions.
- `src/game/entities/AGENTS.md` — Entity → Actor → Player / Enemy foundation.
- `src/game/systems/AGENTS.md` — gameplay systems.
- `src/ui/AGENTS.md` — React interface.

Scoped files add domain detail to these rules; they never contradict them. When two instructions seem to conflict, the root file wins unless the scoped file is strictly more specific about its own domain.

## Language rules

One rule decides the language of everything in this repository: **visible to the player = French, invisible to the player = English.**

- Issues, pull requests (title, description, review comments), commit messages, branch names and any writing on GitHub: English.
- Code, identifiers, comments, documentation, test names, developer logs and error messages: English.
- Files, directories, paths, asset folders, slugs and categories: English, kebab-case, ASCII (`textures-catalogue.md`, `public/assets/textures/01-terrain/green-grass.png`). No French path or file name anywhere, `public/` included.
- Everything a player can read (labels, buttons, HUD, prompts, dialogs, tooltips, `<title>`, `alt`, `aria-label`): French, following the existing wording unless a task asks for a change. See `src/ui/AGENTS.md`.
- The only exception is a task that explicitly states otherwise for a specific item.

## Project

Pixel Siege 3D is a 3D pixel-art arena shooter: ten waves, twelve weapons, five enemy types, twelve mods, supply chests, pickups, weather and world events. The application is modular; the former single-file implementation has been removed and is not a reference. Do not restore it or build from it: the current code, its tests and the task are the reference. It remains in git history as a backup only.

- `src/` is the new application. Gameplay is implemented progressively, task by task, one system at a time. Files are created when a task needs them: no placeholder classes, no speculative abstractions.

## Stack and commands

TypeScript (strict, see `docs/typescript-migration.md`), Vite 8, ES Modules (`"type": "module"`), React 19 for the interface, Three.js installed from npm (`three`) instead of the embedded global build. npm is the only package manager (`package-lock.json` is committed); do not introduce another one. oxlint lints, Prettier formats, Vitest tests.

| Command                | Purpose                             |
| ---------------------- | ----------------------------------- |
| `npm install`          | install dependencies                |
| `npm run dev`          | Vite development server             |
| `npm run build`        | production build in `dist/`         |
| `npm run preview`      | serve the production build          |
| `npm run lint`         | oxlint                              |
| `npm run format`       | format the repository with Prettier |
| `npm run format:check` | verify formatting without writing   |
| `npm run typecheck`    | TypeScript check (app and tools)    |
| `npm test`             | run the Vitest suite once           |

## Repository layout

```text
src/
├── main.tsx            # browser entry point, mounts React
├── app.tsx             # root React component
├── game/               # game engine, independent from React and the DOM
│   ├── core/           # infrastructure: game loop, EventBus, RNG, constants, Game orchestrator
│   ├── data/           # frozen data tables: themes, difficulties, weapons, enemies, mods, events
│   ├── entities/       # Entity → Actor → Player / Enemy, plus Projectile, Pickup, Chest, Meteor
│   ├── components/     # reusable capabilities owned by entities
│   ├── systems/        # cross-entity behaviour, each with update(dt)
│   ├── net/            # sessions, relay client and replication
│   ├── world/          # deterministic world generation, colliders, collision queries
│   └── render/         # Three.js renderer, model factory, particle pool, weather
├── ui/                 # React interface only
│   ├── components/     # reusable UI pieces
│   ├── screens/        # menu, pause, HUD, mod picker, end screen
│   ├── hooks/          # React hooks around the game-facing interface
│   └── styles/         # CSS
└── shared/
    ├── constants/      # values shared between layers
    ├── types/          # types shared between layers
    └── utils/          # pure helpers with no game rule
docs/                   # architecture references
```

Empty directories are tracked with a `.gitkeep` file. Do not leave dead modules behind.

## Naming conventions

- Files and directories: English, kebab-case only (`game-loop.ts`, `event-bus.ts`, `enemy-ai-system.js`, `model-factory.ts`, `menu-screen.tsx`).
- Classes: PascalCase, in English (`Player`, `EnemyAiSystem`).
- Functions, methods and variables: camelCase, in English.
- Constants: UPPER_SNAKE_CASE (`MAX_HEALTH`).
- Comments, documentation, identifiers, event names, developer logs and error messages: English.
- Everything displayed to the player: French.
- Tests: `*.test.ts` / `*.test.tsx` next to the code they cover (`rng.test.ts` beside `rng.ts`).

## General development rules

1. Always inspect the existing implementation before modifying it.
2. Respect the established architecture and directory boundaries.
3. Never introduce unnecessary dependencies.
4. Never duplicate existing functionality.
5. Never create monolithic classes or modules.
6. Prefer small, composable and testable implementations.
7. Never silently change existing gameplay mechanics.
8. Preserve existing behavior unless a change is explicitly requested.
9. Never leave dead code, temporary debugging statements or unused imports.
10. Validate changes before considering a task complete.

## Architecture rules

1. Separate business logic, rendering, UI and infrastructure.
2. Game entities must not directly manipulate unrelated entities.
3. Systems own cross-entity behavior.
4. Components represent reusable entity capabilities, not global managers.
5. Use the EventBus for decoupled communication when appropriate.
6. Avoid unnecessary event indirection when direct dependencies are clearer.
7. Avoid circular imports.
8. Respect the dependency direction established by the architecture.
9. Keep data definitions separate from runtime state.
10. Make entity creation and destruction lifecycle-safe.

### Dependency direction

The layers form a one-way graph. An import that points the wrong way is a bug.

| Layer                   | May import                                                                      | Must not import or do                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/shared/`           | only `shared/`                                                                  | anything from `game/` or `ui/`, React, Three.js                                                              |
| `src/game/data/`        | `shared/`, other `data/` modules                                                | runtime state, mutating functions, Three.js, DOM, React                                                      |
| `src/game/core/`        | `shared/`, `data/`                                                              | entities, components, systems, world, render, React, DOM, Three.js                                           |
| `src/game/components/`  | `shared/`, `core/`, `data/`                                                     | entities, systems, world, render, React, Three.js                                                            |
| `src/game/entities/`    | `shared/`, `core/`, `data/`, `components/`                                      | systems, world, render, `ui/`, React                                                                         |
| `src/game/world/`       | `shared/`, `core/`, `data/`, `entities/`, `components/`                         | systems, `ui/`, React                                                                                        |
| `src/game/render/`      | `shared/`, `core/`, `data/`, Three.js                                           | systems, `ui/`, React; it reads entity state and never mutates it                                            |
| `src/game/net/`         | `shared/`                                                                       | DOM, React, Three.js, systems, render                                                                        |
| `src/game/systems/`     | everything in `game/` except the `Game` orchestrator                            | `ui/`, React, DOM (the input system alone owns DOM input listeners)                                          |
| `src/ui/`               | React, `shared/`, the game-facing interface (HUD bridge, commands, event names) | entities, systems internals, world, render, components, `core/game.ts`, Three.js, direct game state mutation |
| `src/game/core/game.ts` | the whole `game/` tree                                                          | `ui/`, React, DOM                                                                                            |

`src/game/core/game.ts` is the composition root: it is the only core file allowed to know and wire the other game layers. `src/game/` must never import React or anything from `src/ui/`, and must be runnable in a plain Node environment (Vitest) without a DOM.

## Gameplay rules

1. Preserve deterministic procedural generation.
2. Preserve the existing RNG implementation and random draw order (`hashSeed` FNV-1a, `mulberry32`, the draw order inside `genWorld`).
3. Preserve existing physics constants and collision behavior (player radius 0.4, height 1.78, gravity 25, `dt` clamp 0.05, support tolerances, world bounds).
4. Preserve weapon damage calculations and difficulty multipliers (rarity factor, pellet falloff, difficulty and wave scaling).
5. Preserve wave progression and enemy scaling (10 waves, spawn thresholds, spawn protection).
6. Preserve existing input and camera behavior (pointer lock, automatic pause on lock loss, first/third person, sniper zoom, camera occlusion).

Owner-approved exception to rules 1, 2 and 6: the game's maps come from the
scenario generator (`docs/world-scenarios.md`), with relief, road networks and
enterable buildings. The legacy generator keeps its parity rules, and
`hashSeed` / `mulberry32` stay the only source of randomness.

The survival mode is played on one fixed map, the kingdom
(`src/game/world/royaume/`): boxes planned in code, 1.5 km across, closed
buildings, drawn by `render/kingdom-view.ts`.
Its train, launcher and hill are in `world/royaume/fittings.ts`; explosions cut
its boxes (`world/royaume/carve.ts`), for the collisions and the view alike.

The guns of the kingdom live in `public/assets/models/weapons/kingdom/`: run
`node tools/weapons/build-kingdom-weapons.ts` after changing a source there or
one of the rigs it is built on.

Owner-approved exception to rules 5 and 7: a run lasts 500 waves (#165).
Waves 1 to 10 keep the legacy values.

Owner-approved exception to rules 4, 5 and 7: the survival mode spawns zombies
only. Four in five are the base one, the rest are variants unlocked by wave
(`data/zombies/`). A wave comes in over more than three minutes
(`WAVES.spawnSeconds`), grows with the players, and no single hit kills a
zombie. The legacy wave sizes no longer apply.

The zombie models are the owner's Blockbench exports, never redrawn by hand.
`tools/zombies/import-zombies.ts` turns them into glb files and keeps the clips
their `ZombieSpec` plays; a zombie has its own spec and class.

Wave 500 is the zombified king and his tiger alone (`data/boss.ts`): asleep at
the throne before the castle until a player comes near, one health bar in three
stages, and the run is won when the king falls.

Formulas, thresholds and quirks pinned by tests stay as they are until a task explicitly asks for a change.

## Performance rules

1. Avoid unnecessary allocations inside the game loop.
2. Reuse geometries and materials where appropriate.
3. Reuse object pools for frequently created objects.
4. Avoid unnecessary DOM updates.
5. Avoid expensive repeated collision and raycast calculations.
6. Ensure event listeners and Three.js resources are properly disposed of.

## Code quality

1. Prefer explicit and readable code over clever shortcuts.
2. Use meaningful names.
3. Avoid excessively long functions.
4. Avoid magic numbers; use named constants or configuration.
5. Handle errors explicitly.
6. Keep functions and classes independently testable.
7. Add tests for important behavior and regression-sensitive logic.

Tests run with Vitest (`npm test`) in a Node environment by default, because game logic must not need a DOM. The configuration lives in `vite.config.ts` (`test` block) and picks up `src/**/*.test.{ts,tsx}`. UI tests that need a DOM must opt in explicitly per file rather than switching the global environment.

## Localization rules

1. Visible to the player = French. Invisible to the player = English (see Language rules).
2. All player-facing text must be in French; issues, pull requests, code, comments, identifiers, paths and file names must remain in English.
3. Avoid hardcoding UI text throughout gameplay systems: gameplay emits state and events, the UI owns the wording.
4. Keep localization concerns separate from game logic.

## Asset deliveries

Every asset delivered in the Discord channel (weapon, character, texture, environment, animation) ships with its visual: attach the 256x256 px preview PNG or the editable Blockbench `.bbmodel` source to the message. Naming the files and the commit in text is not a delivery.

## Validation and git workflow

Before considering a task complete, run `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test` and `npm run build`. Report what could not be verified.

Work on a dedicated branch and open or update a pull request. Use focused commits with clear messages (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`). Rebase your branch onto `main` whenever the root or a scoped `AGENTS.md` file changes, so every open pull request follows the current rules. Never force-push a shared branch or rewrite shared history; rebasing your own feature branch onto `main` is expected.
