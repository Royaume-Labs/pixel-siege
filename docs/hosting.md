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

## Online games

A player who leaves an online game can join it again with the same code, and finds their kit and their place. If the host leaves, another player takes over. Once nobody is left the run is frozen, saved in the same SQLite file and kept for `ROOM_TTL_DAYS` days (7); the first player back becomes the host.

## Discord sign-in

With these three variables set, players sign in with Discord before they can play: maps, saved games and sessions are refused otherwise. Without them the game is open to anyone.

| Variable                | Value                                                   |
| ----------------------- | ------------------------------------------------------- |
| `DISCORD_CLIENT_ID`     | Application ID, Discord developer portal, OAuth2 page   |
| `DISCORD_CLIENT_SECRET` | Client secret, same page                                |
| `PUBLIC_URL`            | Address players use, such as `https://play.example.com` |

On the same page, add the redirect `<PUBLIC_URL>/api/auth/callback`. Keep the values in a `.env` file beside `compose.yaml` (ignored by git). A session lasts seven days.

## ROY

Without `ROY_API_KEY`, machines take a fictive ROY, for development: each kill of the run earns 10. With `ROY_API_KEY` set (a key made by the casino admins, sign-in required), kills earn nothing and purchases take the player's real ROY: the server pays the bank with `POST /bank/payments` of the [ROY API](https://roy.leroyaume.fun/openapi.json). Prices are decided by the server (`src/game/data/pricing.ts`); the wave and the rarity of the weapon are reported by the game. In the kingdom, three stations stand near each player during the 60 s break after a wave: supplies (ammunition, medkits, grenades), the workbench (tunes and rarity of the carried weapons) and the armoury. Prices rise with the wave, and with the rarity for what goes on a weapon. On the legacy maps, weapons and upgrades are only sold during the wave before a mega boss, two of each per player, and ammunition and shields are free, once a wave. Spending is unlimited. Solo and multiplayer alike. Each cleared wave of the kingdom pays `100 + wave - 1` ROY (500 at most) with `POST /bank/payouts`, one payout a minute per player, `ROY_DAILY_REWARD` per player and per UTC day (3000), and all players together at most `ROY_BANK_SHARE` of the bank balance per day (0.02). These counts are kept in memory, and the server cannot check that a wave was really played. `ROY_API_URL` points elsewhere for tests. A player the casino does not know yet cannot pay.

Weapon skins are sold for the same ROY (`docs/skins.md`); what is bought is kept in the database of the saved games, never purged: back that volume up.

## Without Docker

```bash
npm ci
npm run build
npm start            # PORT=8080 npm start for another port
```

## Online

Put the server behind a proxy that ends TLS and lets WebSocket upgrades through: the client then uses `wss` on its own, and voice chat, which browsers only allow on HTTPS, works. `GET /health` answers `ok`. Sessions and cached maps live in memory, so run a single instance.

## Player statistics

`/api/stats/:chapter` counts how far each player got (`server/stats-api.ts`), in
the same database as the saved games. It is never purged. A player is their
Discord account, or an anonymous cookie when sign-in is off: without sign-in,
one person on two browsers counts twice. The wave is the one the game reports.
