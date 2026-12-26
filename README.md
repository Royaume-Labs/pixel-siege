# Pixel Siege 3D — Opération Royaume

<img src="public/assets/ui/royaume-logo.png" alt="Pixel Siege 3D — Opération Royaume" width="600">

3D pixel-art co-op survival shooter in a kingdom overrun by zombies, built with
React, Vite and Three.js.

The static data layer
(`src/game/data/`) is described in [`docs/data-layer.md`](docs/data-layer.md),
the rendering foundation and external asset pipeline are documented in
[`docs/asset-pipeline.md`](docs/asset-pipeline.md), and the deterministic world
generation, structure system and world saves are documented in
[`docs/world-architecture.md`](docs/world-architecture.md). Development rules live in
[`AGENTS.md`](AGENTS.md) and in the `AGENTS.md` files of each subdirectory. Start
with [`docs/architecture.md`](docs/architecture.md).

## Development

```bash
npm install
npm run dev          # development server
npm run build        # production build in dist/
npm run preview      # serve the production build
npm start            # production server, see docs/hosting.md
npm run lint         # oxlint
npm run format       # format with Prettier
npm run format:check # check formatting without writing
npm test             # run Vitest once
```

## Phones

On a touch screen the run is played with on-screen controls
(`src/ui/components/touch-controls.tsx`) and always in landscape: the browser
is asked to lock it, and an upright page is rotated where it cannot (iOS). Add
`?touch` to the address to try the controls on a computer.

## Structure

| Path                          | Role                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/main.tsx`, `src/app.tsx` | entry point and root React component                                                                                 |
| `src/game/`                   | game engine, ES modules without React: `core/`, `data/`, `entities/`, `components/`, `systems/`, `world/`, `render/` |
| `src/ui/`                     | React interface: `components/`, `screens/`, `hooks/`, `styles/`                                                      |
| `src/shared/`                 | shared constants and utilities                                                                                       |
| `docs/`                       | data layer, asset pipeline and world architecture documentation                                                      |

Detailed responsibilities of each folder are in the matching `AGENTS.md` files.
