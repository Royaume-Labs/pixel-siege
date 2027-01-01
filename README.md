<div align="center">

<img src="public/assets/ui/title-logo.png" alt="Pixel Siege 3D: Opération Royaume" width="720">

**Voxel co-op zombie survival shooter, playable in the browser**

1 to 12 players · 500 waves · one kingdom to take back

</div>

---

## The story

> _The kingdom has fallen. The zombies hold the town and the castle. Our troops
> on the ground have not answered for three nights._
>
> **Mission: survive, and free the kingdom.**

You fly in at night, by combat helicopter when you play alone or by cargo plane
with your squad. Stand up, switch on your night vision, jump, open your
parachute and steer to the flare. The first wave starts the moment you land.

Somewhere past the town, the zombified king sleeps on his throne with his tiger
at his side.

## What you do

- **Hold out** against waves that grow with every player in the squad.
- **Loot** the chests of the town. You land with an assault rifle and a pistol, and
  carry one big weapon and one small one.
- **Learn your enemy.** New zombie variants show up as the waves go by, and each
  one you meet fills your bestiary.
- **Wake the king** at wave 500. Beat him and the run is won.

## Features

- A hand-built kingdom in eight sector models: a military camp by the river, a
  bridge to the ramparts and their great gate, a royal market, streets of
  houses, an arms factory, a barracks with its shooting range, the royal
  gardens, and the king's castle with its long nave, under a red night that
  dawns when the king falls.
- Playable arrival by air with a parachute jump.
- Online co-op with text and proximity voice chat. Leave and join again with the
  same code; the run goes on if the host leaves.
- A modular soldier: mix pieces from 20 collections, visible to your whole squad.
- Keyboard and mouse, or touch controls on phones.
- Optional Discord sign-in. The game is played in French.

## By the numbers

|                 |                                        |
| --------------- | -------------------------------------- |
| Zombies         | 84, plus the king and his tiger        |
| Weapons         | 32, with first-person arms             |
| Waves           | 500                                    |
| Players         | 1 to 12                                |
| Map             | 4 km square of relief, 1 km of kingdom |
| Kingdom         | 8 sector models, some 1,200 placements |
| Wardrobe        | 648 pieces in 20 collections           |
| Code            | about 60,000 lines of TypeScript       |
| Automated tests | more than 1,800                        |

## How it is made

| Part        | Technology                                                 |
| ----------- | ---------------------------------------------------------- |
| 3D engine   | [Three.js](https://threejs.org)                            |
| Interface   | [React](https://react.dev) and Base UI                     |
| Language    | TypeScript                                                 |
| Build       | [Vite](https://vite.dev)                                   |
| Server      | Node.js, WebSocket (`ws`), PostgreSQL                      |
| 3D models   | [Blockbench](https://www.blockbench.net), exported to glTF |
| Tests, lint | Vitest, oxlint, Prettier                                   |
| Hosting     | Docker                                                     |

## Run it

```bash
npm install
npm run dev          # development server
npm run build        # production build in dist/
npm start            # production server, see docs/hosting.md
npm test             # run the tests
npm run lint         # oxlint
npm run format       # format the code
npm run hooks        # format and check at each commit
```

It takes Node 22.18 or later: the server, the API of the development server and the tests read TypeScript as it is.

The server keeps everything in PostgreSQL: put `DATABASE_URL` in `.env`, never
in the repository. For example, with a database of its own:

```bash
docker run -d --name pixel-siege-db -p 5432:5432 \
  -e POSTGRES_USER=pixel_siege -e POSTGRES_PASSWORD=pixel_siege \
  -e POSTGRES_DB=pixel_siege postgres:17-alpine
```

then, in `.env`,
`DATABASE_URL=postgres://pixel_siege:pixel_siege@localhost:5432/pixel_siege`.
The tests start a throwaway PostgreSQL themselves when Docker is available;
`TEST_DATABASE_URL` names another one.

Or with Docker: `docker compose up -d --build`, then http://localhost:8080.

On a touch screen the game is played in landscape with on-screen controls. Add
`?touch` to the address to try them on a computer.

## Documentation

| Path                                                     | Content                   |
| -------------------------------------------------------- | ------------------------- |
| [`docs/architecture.md`](docs/architecture.md)           | how the code is organised |
| [`docs/royaume-map.md`](docs/royaume-map.md)             | the map of the kingdom    |
| [`docs/arrival-cinematic.md`](docs/arrival-cinematic.md) | the arrival by air        |
| [`docs/wardrobe.md`](docs/wardrobe.md)                   | the modular soldier       |
| [`docs/skins.md`](docs/skins.md)                         | weapon skins and prices   |
| [`docs/day-night/README.md`](docs/day-night/README.md)   | the day and the night     |
| [`docs/hosting.md`](docs/hosting.md)                     | hosting, sign-in, ROY     |
| [`docs/github-workflow.md`](docs/github-workflow.md)     | issues, branches, PRs     |
| [`AGENTS.md`](AGENTS.md)                                 | development rules         |

---

> **PS:** looking for the old game? It is kept as it was on the
> [`legacy` branch](https://github.com/Royaume-Labs/pixel-siege/tree/legacy).
