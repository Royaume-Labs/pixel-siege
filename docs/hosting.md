# Hosting

One Node server (`server/main.ts`) serves the built client, the saved games (`/api/games`) and the multiplayer sessions (`/api/session`, WebSocket). It needs Node 22.18 or later.

## With Docker

```bash
docker compose up -d --build     # http://localhost:4173
```

`compose.yaml` runs one service: the Node server. It serves the built client, the saved games, the sessions, sign-in, ROY and the bot. `WEB_PORT` changes the published port.

The image can also be built and run alone:

```bash
docker build -t pixel-siege .
docker run -p 4173:4173 -v pixel-siege-data:/data pixel-siege
```

## Saved games

Each run is saved at the start of every wave in a SQLite file (`GAMES_DB`, `.data/games.sqlite` by default, `/data/games.sqlite` in Docker), and can be resumed from the menu of the browser that played it. A game unused for `GAME_TTL_DAYS` days (365) is deleted, and a store full of them makes room by dropping the least recently used one: a save is never refused.

The id that opens a game is only stored as a keyed hash. The key is drawn at the first start and kept in a `secret` file beside the database; `GAMES_SECRET` overrides it. There is nothing to configure.

## Online games

A player who leaves an online game can join it again with the same code, and finds their kit and their place. If the host leaves, another player takes over. Once nobody is left the run is frozen, saved in the same SQLite file and kept for `ROOM_TTL_DAYS` days (365); the first player back becomes the host.

## Discord sign-in

With these three variables set, players sign in with Discord before they can play: maps, saved games and sessions are refused otherwise. Without them the game is open to anyone.

| Variable                | Value                                                   |
| ----------------------- | ------------------------------------------------------- |
| `DISCORD_CLIENT_ID`     | Application ID, Discord developer portal, OAuth2 page   |
| `DISCORD_CLIENT_SECRET` | Client secret, same page                                |
| `PUBLIC_URL`            | Address players use, such as `https://play.example.com` |

On the same page, add the redirect `<PUBLIC_URL>/api/auth/callback`. Keep the values in a `.env` file beside `compose.yaml` (ignored by git). A session lasts seven days.

## ROY

ROY always come from the [ROY API](https://roy.leroyaume.fun/openapi.json): a
cleared wave pays the player's ROY, and purchases at the stations are paid with
the ROY of the signed-in member. Without `ROY_API_KEY` (a key made by the casino
admins, sign-in required) nothing can be bought or earned. A player the casino
does not know yet cannot pay.

| Variable           | Default | Value                                                   |
| ------------------ | ------- | ------------------------------------------------------- |
| `ROY_API_KEY`      | none    | key of the bank                                         |
| `ROY_API_BASE_URL` | `roy`   | `roy`, `dev-roy`, or another address, for tests         |
| `ROY_DAILY_REWARD` | 5000    | most ROY a player earns per UTC day                     |
| `ROY_BANK_SHARE`   | 0.02    | share of the bank all players together can earn per day |

The bank has two addresses, one per kind of key: `roy` is the real one and
`dev-roy` its twin for development. Set `ROY_API_BASE_URL=dev-roy` when the key
comes from there; the key decides which address the server must talk to. Both
environments run the same economy, only the bank changes.

- **Spending**: three stations stand near each player during the break after a
  wave: supplies, workbench and armoury. The server sets the prices
  (`src/game/data/pricing.ts`); they rise with the wave and the rarity. Weapon
  skins are sold for the same ROY ([skins.md](skins.md)).
- **Earning**: a cleared wave pays `100 + wave - 1` ROY, 500 at most, one payout a
  minute per player. The zombies of that wave drop ROY on top of it: 1 (70 %),
  5 (25 %) or 10 (5 %) for each one, and 500 for the gilded body that stands
  once every 10 waves.

The server keeps the caps and the counted waves in the same database as the saved
games: a restart forgets nothing. It counts the waves of each run itself, one new
wave at a time: a wave a client claims out of thin air is neither paid nor priced,
and a run may only resume at a wave its player already reached. What players buy is
in that database too and never purged: back that volume up.

## The Discord bot

With `BOT_TOKEN`, the same server runs a Discord bot: the slash commands arrive
at `/bot/interactions`, and the gateway keeps the bot online. It answers the
public statistics — the zombies each player killed, the runs played and won, the
furthest waves — and says every multiplayer room in the channel the community
gave to the game, built with Components V2: the code, big, and a gallery of the
players in it, kept up to date as they come and go. The announcement goes away
with the room.

The commands, in French: `/stats` for the totals of the game, `/classement` for
the best players by waves, zombies or victories, `/profil` for a player —
yours without a parameter, the named member otherwise — and `/jouer`, which
reserves a room and answers with its code and a `Jouer` button that opens the
game straight into it: the first one who clicks hosts.

| Variable               | Default          | Value                  |
| ---------------------- | ---------------- | ---------------------- |
| `BOT_TOKEN`            | none             | token of the bot       |
| `MAINTENANCE_ADMIN_ID` | owner Discord id | who may close the game |

The `/maintenance on` and `/maintenance off` commands belong to the Discord member
whose id `MAINTENANCE_ADMIN_ID` names. They close the game behind the
maintenance screen and reopen it.

1. Create the application on <https://discord.com/developers/applications>, add a
   bot to it and copy its token.
2. Invite it to your server with the `bot` and `applications.commands` scopes, and
   let it speak in the announcement channel.
3. In the application settings, set the Interactions Endpoint URL to
   `<PUBLIC_URL>/bot/interactions`: the commands arrive there, each one signed
   and verified by the server.

The commands — `/stats`, `/classement`, `/profil` and `/jouer` — are declared
when the server starts and appear on Discord a moment later. Global commands can
take up to an hour to show up the very first time.

## Without Docker

```bash
npm ci
npm run build
npm start            # PORT=8080 npm start for another port
```

The server reads a `.env` file beside the repository when there is one: that is
where `BOT_TOKEN` and the Discord sign-in values go for a local run. The API,
the sessions and the bot work without `npm run build`; only the client pages
need the built `dist/`.

## Online

Put the server behind a proxy that ends TLS and lets WebSocket upgrades through: the client then uses `wss` on its own, and voice chat, which browsers only allow on HTTPS, works. `GET /health` answers `ok`. Sessions live in memory, so run a single instance.

## Player statistics

`/api/stats/:chapter` counts how far each player got (`server/stats-api.ts`), in
the same database as the saved games. It is never purged. A player is their
Discord account, or an anonymous cookie when sign-in is off: without sign-in,
one person on two browsers counts twice. The wave is the one the game reports.
