# Hosting

One Node server (`server/main.ts`) serves the built client, the map API (`/api/map`), the saved games (`/api/games`) and the multiplayer sessions (`/api/session`, WebSocket). It needs Node 22.18 or later.

## With Docker

```bash
docker compose up -d --build     # http://localhost:8080
```

`compose.yaml` runs two services: `web` (nginx, the built client) and `server` (Node: maps, sessions, saved games). `WEB_PORT` changes the published port.

The server alone can also serve everything:

```bash
docker build -t pixel-siege .
docker run -p 4173:4173 -v pixel-siege-data:/data pixel-siege
```

## Saved games

Each run is saved at the start of every wave in a SQLite file (`GAMES_DB`, `.data/games.sqlite` by default, `/data/games.sqlite` in Docker), and can be resumed from the menu of the browser that played it. A game unused for `GAME_TTL_DAYS` days (30) is deleted.

The id that opens a game is only stored as a keyed hash. The key is drawn at the first start and kept in a `secret` file beside the database; `GAMES_SECRET` overrides it. There is nothing to configure.

## Without Docker

```bash
npm ci
npm run build
npm start            # PORT=8080 npm start for another port
```

## Online

Put the server behind a proxy that ends TLS and lets WebSocket upgrades through: the client then uses `wss` on its own, and voice chat, which browsers only allow on HTTPS, works. `GET /health` answers `ok`. Sessions and cached maps live in memory, so run a single instance.
