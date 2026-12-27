# Hosting

One Node server (`server/main.ts`) serves the built client, the saved games (`/api/games`) and the multiplayer sessions (`/api/session`, WebSocket). It needs Node 22.18 or later, and `npm start` runs it as `node --import ./server/alias.mjs server/main.ts`: the loader resolves the `@/` alias of `src/` ([architecture.md](architecture.md#imports)). `npm run dev` and `npm run preview` load the API the same way.

## With Docker

```bash
docker compose up -d --build     # http://localhost:4173
```

`compose.yaml` runs three services: the Node server, the PostgreSQL it keeps its data in, and the voice relay (TURN). The server serves the built client, the saved games, the sessions, sign-in, ROY and the bot. `WEB_PORT` changes the published port, `POSTGRES_PASSWORD` the password of the database.

The image can also be built and run alone. PostgreSQL 17 then runs inside the same container ([below](#the-postgresql-of-the-image)) and keeps its data in the `/data` volume:

```bash
docker build -t pixel-siege .
docker run -p 4173:4173 -v pixel-siege-data:/data pixel-siege
```

There is nothing to configure: the database, its password and the copy of an older SQLite file are handled by the entry script (`server/entrypoint.sh`). The voice relay still needs the compose file, or another TURN server ([below](#voice-relay-turn)).

## Saved games

Each run is saved at the start of every wave, and can be resumed from the menu of the browser that played it. Without `DATABASE_URL`, the server writes a SQLite file (`GAMES_DB`, `.data/games.sqlite` by default); with it, PostgreSQL ([below](#postgresql)). The image always sets `DATABASE_URL`: to the PostgreSQL it carries, or to the one Compose gives it. A game unused for `GAME_TTL_DAYS` days (365) is deleted, and a store full of them makes room by dropping the least recently used one: a save is never refused.

The id that opens a game is only stored as a keyed hash. The key is drawn at the first start and kept in a `secret` file beside the SQLite file, whatever the store; `GAMES_SECRET` overrides it. There is nothing to configure.

## Online games

A player who leaves an online game can join it again with the same code, and finds their kit and their place. If the host leaves, another player takes over. Once nobody is left the run is frozen, saved in the same store as the games and kept for `ROOM_TTL_DAYS` days (365); the first player back becomes the host.

## PostgreSQL

With `DATABASE_URL` set, such as `postgres://user:password@host:5432/database`, the server keeps everything in that database instead of the SQLite file: saved games, rooms, skins bought with ROY, the caps and counted waves of ROY, progress, kills and runs. It creates its tables at the first start, and asks again for a minute while the database is still starting. It talks to PostgreSQL through [Drizzle](https://orm.drizzle.team): the tables are declared in `server/schema.ts`, and nothing else is to be installed or run.

At that first start, if the SQLite file is there and the database does not hold its data yet, the server copies every table of the file into the database, in one transaction, and writes down in the database (`meta`) that it did: the copy never runs again. It logs what it copied, table by table. The file is never written again, and it is not deleted: it stays in the volume as a backup, with a dated copy beside it (`/data/games.backup-2026-12-27T10-00-00.sqlite`). A copy that fails changes nothing: its transaction is rolled back, the server stops with a message that names the cause, and the next start tries again. Back the `/data` volume up: it holds the store from then on.

### The PostgreSQL of the image

Built from the `Dockerfile` alone, the image carries PostgreSQL 17 (the same major as the `postgres:17-alpine` of `compose.yaml`), and `server/entrypoint.sh` runs it beside the server as the same `node` user, without root:

- The cluster lives in `/data/postgres`; nothing is kept elsewhere. The volume stays owned by uid 1000, and the files of the old version are left untouched.
- At the first start the script initialises the cluster, draws the password of the role `pixel_siege` into `/data/postgres/password` (mode `0600`, never printed), starts PostgreSQL on `127.0.0.1:5432` only (no port is exposed), creates the role and the database `pixel_siege` when they are missing, sets `DATABASE_URL`, then starts the server. An interrupted first start is completed at the next one.
- On `SIGTERM` it stops the server first, then PostgreSQL; if the server or PostgreSQL dies, the container stops so that Docker starts it again.
- `/data` then holds `games.sqlite` (kept as the backup) and its dated copies, `secret`, `turn-users.db`, `postgres/` and `postgres.lock`. The first start takes a few seconds more for the initialisation: give the health check in Coolify a start period of a minute.
- **One container at a time on `/data/postgres`.** The script takes an exclusive lock on `/data/postgres.lock` and stops at once (exit code 78) when another container holds it. Coolify's rolling update starts the new container while the old one still runs: in the application, under **Advanced > Container > Container naming**, choose **Consistent name (no rolling updates)**, then deploy.
- The very first deployment of this image runs while the previous one (on SQLite) may still be writing `games.sqlite`: the copy is a consistent snapshot, but what the old server writes after it stays in the file. Deploy at a quiet moment, or stop the old container first.

### With Compose, or another database

In Coolify, the compose file is enough: it declares the `postgres` service, the server waits for it, and `DATABASE_URL` points at it by default; the embedded PostgreSQL then stays off. Set `POSTGRES_PASSWORD` before the first deployment. To use another database instead, a PostgreSQL service of Coolify for instance:

1. Create the PostgreSQL service in the same project, and make sure the game can reach it (same Docker network).
2. Copy its internal connection string on its page.
3. Paste it as `DATABASE_URL` in **Environment variables** of the game, then redeploy.

Keep the `data` volume mounted: the migration reads the SQLite file from it, and the backup stays there.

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
| `ROY_DAILY_REWARD` | 12000   | most ROY a player earns per UTC day                     |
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

The boards and `/profil` name Discord players only: a player is their Discord
account when sign-in is configured, and an anonymous cookie otherwise, whom
nobody can name. Without sign-in, `/classement` stays empty while `/stats`
counts the games.

| Variable               | Default          | Value                   |
| ---------------------- | ---------------- | ----------------------- |
| `BOT_TOKEN`            | none             | token of the bot        |
| `MAINTENANCE_ADMIN_ID` | owner Discord id | who may close the game  |
| `CHANGELOG_CHANNEL_ID` | none             | channel of the releases |

### New versions on Discord

At each start of the server, the bot reads `CHANGELOG.md` and announces on
`CHANGELOG_CHANNEL_ID` the latest version that was not announced yet: one
message with the version and its date, then one message per bullet of that
version, as they are written in the file. A version is announced when its
heading `## [x.y.z] - YYYY-MM-DD` is in the file: add the heading when the
version goes live, never before. Each version is announced once and remembered
in the database. Without the channel, or without the token, nothing is sent and
nothing is remembered: the version waits for the first start that has both.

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

## Voice relay (TURN)

Voices go from one browser to the other; a server only helps them find each other. Two players behind strict networks (double NAT, some offices and mobile carriers) cannot reach each other directly and stay silent: a TURN server relays their voice.

`compose.yaml` deploys one, [coturn](https://github.com/coturn/coturn), as a third service, and there is nothing to configure:

- It is reached at the address of the game: `PUBLIC_URL` gives its public address. The domain must point at the server itself, not at a proxy or a CDN: the relay speaks UDP and TCP, which neither of them carries. Set `PUBLIC_URL` before the first deployment, or redeploy once it is set.
- It publishes `3478` (UDP and TCP) and the relay endpoints `49160` to `49200` (UDP): let them through the firewall of the host.
- Its credentials are drawn by the game server at its first start, kept in the database and written into the `data` volume, where the relay reads them. `GET /api/webrtc` hands them to the browsers with the two addresses `turn:<host>:3478?transport=udp` and `turn:<host>:3478?transport=tcp`, `<host>` being the one the browser reached the game at.

At the first deployment, the server starts, draws the pair and writes `/data/turn-users.db`; the relay waits for that file and starts a few seconds later. Nothing else is to be done. The image run alone (`docker run`, [above](#with-docker)) has no relay: the server then logs the pair it drew, once, for a relay you run yourself.

To use another relay, a hosted one for instance, name it with these variables, in Coolify under **Environment variables**, then redeploy:

| Variable           | Default | Value                                                                                                           |
| ------------------ | ------- | --------------------------------------------------------------------------------------------------------------- |
| `TURN_URLS`        | none    | TURN addresses, comma-separated, such as `turn:turn.example.com:3478?transport=udp,turns:turn.example.com:5349` |
| `TURN_USERNAME`    | none    | user the TURN server accepts                                                                                    |
| `TURN_CREDENTIALS` | none    | its password                                                                                                    |

With `TURN_URLS` set, the game gives the browsers that relay with that pair, and the shipped one is left alone. `GET /api/webrtc` answers the list the browsers are given, which tells you what the server read. A TURN server needs its own TLS certificate for `turns:` on port 5349; the shipped one serves `turn:` only.
