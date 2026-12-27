# Architecture

```text
src/
├── main.tsx        entry point: sign-in, then loads the application
├── app.tsx         picks the screen from the state of the game
├── app/            hooks that tie the game to the interface
├── game/
│   ├── core/       Game, its loop, events, random numbers, settings
│   ├── run/        the parts of a run, one file each
│   ├── data/       tables: weapons, zombies, waves, prices, map
│   ├── entities/   Player, Enemy and one class per zombie
│   ├── components/ movement and weapons of the player
│   ├── weapons/    triggers, deliveries and payloads weapons are made of
│   ├── systems/    what happens between entities, frame after frame
│   ├── world/      ground, collisions, spawn points, map of the kingdom
│   ├── render/     Three.js views
│   └── net/        sessions and replication
├── ui/             React screens, components, hooks, styles, voice chat
└── shared/         types and helpers used by every layer
server/             Node server: files, saved games, sessions, sign-in, ROY
scripts/            formatter and commit message check
tools/              importers of the owner's models
art/                Blockbench sources
```

## Imports

Everything under `src/` imports through the `@/` alias, without extension:
`@/game/core/game` is `src/game/core/game.ts`. The path starts from the root of
the browser code, whatever the folder of the file that writes it.

Vite maps `@` to `src/` in `vite.config.ts`, Vitest with it, and `tsconfig.json`
maps `@/*` for TypeScript. Node reads neither: whatever runs under Node starts
with the loader `server/alias.mjs`, whose resolve hook maps `@/x` to `src/x` and
tries `.ts`, `.tsx`, `.json` and `/index.ts` behind a specifier without
extension.

```bash
npm start   # node --import ./server/alias.mjs server/main.ts, the CMD of the image
node --import ./server/alias.mjs tools/zombies/import-zombies.ts <folder>
```

The header of a tool that reaches `src/` gives its command with the loader.
Vite bundles its configuration, where no alias is resolved yet, and the API of
its servers (`server/vite-game-api.ts`) reaches `src/`: Node loads that API the
same way once a server runs, which asks for Node 22.18 or later.

## The game

`Game` (`core/game.ts`) is a state machine: `menu`, `playing`, `paused`, `mods`,
`shop`, `end`. It creates the renderer and the map, starts and ends runs, and
hands the rest to `run/`:

| File                                | Role                                             |
| ----------------------------------- | ------------------------------------------------ |
| `run-lifecycle.ts`                  | what a run sets up, and what it leaves when over |
| `run-systems.ts`                    | creates and disposes of the systems of a run     |
| `run-frame.ts`                      | what a frame does, in order                      |
| `run-events.ts`                     | what follows an event: notices, sounds, effects  |
| `run-views.ts`, `run-sound.ts`      | what is drawn and heard                          |
| `arrival.ts`                        | flight, jump and parachute                       |
| `squad.ts`, `teammates.ts`          | online run, and the other players in it          |
| `kit.ts`, `supplies.ts`             | weapons, grenades and medkits carried            |
| `station-shop.ts`, `station-hud.ts` | purchases between two waves                      |
| `revival.ts`, `second-chance.ts`    | falling, buying a second chance, coming back     |
| `discoveries.ts`                    | which zombies the player has seen                |
| `hud-report.ts`                     | the snapshot the interface shows                 |

A frame runs `update`, then `render`. Pausing stops the first, not the second.

## Game and interface

The game emits events and, ten times a second, a read-only snapshot of the HUD.
React shows them and calls the methods of `Game`. The game knows nothing about
React and holds no wording, apart from the names in `data/` and a few notices.

The page first loads a small file for the sign-in, then the application. Three.js,
React and the map are files of their own, which the browser keeps from one
version to the next.

## Online

`game/net/` holds the `Session` interface: `LocalSession` alone, `SocketSession`
through the relay of the server (`/api/session`). Up to twelve players join with
a five-character code. If the host leaves, another player takes over.

The host runs the zombies, the waves, the score and the chests. Each player moves
and takes damage on their own machine and reports their hits. Between two
waves, the host puts the same three mods to the vote of everybody, and the most
voted one goes to each player. `world-delta.ts` turns the world into tables,
sends one full copy to newcomers, then only what changed.
`systems/multiplayer/` fills and applies these tables. A game is private by
default, joined by its code; a public one is listed by `GET /api/sessions`.

Once everybody sits in their pause menu, the run stops for all
(`systems/multiplayer/pause-vote.ts`).

The host trusts the movement and the hits it is told about, and its tab must stay
visible.

Voices travel directly between players over WebRTC (`ui/voice/`), and fade with
the distance during a run. The server names the STUN and TURN servers to use at
`GET /api/webrtc` (see `hosting.md`): a TURN relay is optional, so two players
behind strict networks may not hear each other without one.

## The store

What the server keeps between two runs is behind `GameStore`
(`server/game-store.ts`): saved games, rooms, skins, ROY, statistics. SQLite
answers it directly; PostgreSQL answers it through Drizzle
(`server/postgres-store.ts`), with every table declared in `server/schema.ts`.

The statements that create the tables at the first start
(`server/postgres-schema.ts`) are kept true to that schema by a test: there is
no migration tool, nothing to run before a deployment.

## Adding something

- **A weapon**: a row in `data/arsenal.ts` and its model in `data/kingdom-arms.ts`.
- **A zombie**: a spec in `data/zombies/`, its class in `entities/enemy/zombies/`,
  a line in `data/zombies/roster.ts`.
- **A screen**: a file in `ui/screens/`, built from `ui/components/`.
- **A step of the frame**: `run/run-frame.ts`. The order is part of the gameplay.
