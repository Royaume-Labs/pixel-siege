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

## Discord sign-in

With these three variables set, players sign in with Discord before they can play: maps, saved games and sessions are refused otherwise. Without them the game is open to anyone.

| Variable                | Value                                                   |
| ----------------------- | ------------------------------------------------------- |
| `DISCORD_CLIENT_ID`     | Application ID, Discord developer portal, OAuth2 page   |
| `DISCORD_CLIENT_SECRET` | Client secret, same page                                |
| `PUBLIC_URL`            | Address players use, such as `https://play.example.com` |

On the same page, add the redirect `<PUBLIC_URL>/api/auth/callback`. Keep the values in a `.env` file beside `compose.yaml` (ignored by git). A session lasts seven days.

## ROY

Without `ROY_API_KEY`, machines take a fictive ROY, for development: each kill of the run earns 10. With `ROY_API_KEY` set (a key made by the casino admins, sign-in required), kills earn nothing and the machines take the player's real ROY: the server pays the bank with `POST /api/bank/payments` of the [ROY API](https://royaume-games.camilledugas.me/api/docs). Prices are those of the machines, decided by the server; the wave that raises them is reported by the game. `ROY_API_URL` points elsewhere for tests. A player the casino does not know yet cannot pay.

## Without Docker

```bash
npm ci
npm run build
npm start            # PORT=8080 npm start for another port
```

## Online

Put the server behind a proxy that ends TLS and lets WebSocket upgrades through: the client then uses `wss` on its own, and voice chat, which browsers only allow on HTTPS, works. `GET /health` answers `ok`. Sessions and cached maps live in memory, so run a single instance.
