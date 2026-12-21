# Pixel Siege 3D

3D pixel-art arena shooter, rewritten in React + Vite + Three.js.

The legacy version (`legacy/pixel-siege-3d.html`) remains the behavioural
reference during the migration. The technical audit and migration plan are in
[`docs/audit-legacy.md`](docs/audit-legacy.md), the static data layer
(`src/game/data/`) is described in [`docs/data-layer.md`](docs/data-layer.md),
the rendering foundation and external asset pipeline are documented in
[`docs/asset-pipeline.md`](docs/asset-pipeline.md), and the deterministic world
generation, structure system and world saves are documented in
[`docs/world-architecture.md`](docs/world-architecture.md). Development rules live in
[`AGENTS.md`](AGENTS.md) and in the `AGENTS.md` files of each subdirectory.

## Development

```bash
npm install
npm run dev          # development server
npm run build        # production build in dist/
npm run preview      # serve the production build
npm run lint         # oxlint
npm run format       # format with Prettier
npm run format:check # check formatting without writing
npm test             # run Vitest once
```

## Structure

| Path                          | Role                                                                                                                 |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/main.jsx`, `src/app.jsx` | entry point and root React component                                                                                 |
| `src/game/`                   | game engine, ES modules without React: `core/`, `data/`, `entities/`, `components/`, `systems/`, `world/`, `render/` |
| `src/ui/`                     | React interface: `components/`, `screens/`, `hooks/`, `styles/`                                                      |
| `src/shared/`                 | shared constants and utilities                                                                                       |
| `legacy/`                     | self-contained old HTML build, read-only reference, temporary                                                        |
| `docs/`                       | technical audit of the legacy version, data layer, asset pipeline and world architecture documentation               |

Detailed responsibilities of each folder are in the matching `AGENTS.md` files.
