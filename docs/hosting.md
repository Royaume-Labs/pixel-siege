# Hosting

One Node server (`server/main.ts`) serves the built client, the map API (`/api/map`) and the multiplayer sessions (`/api/session`, WebSocket). It needs Node 22.18 or later and keeps nothing on disk.

## With Docker

```bash
docker build -t pixel-siege .
docker run -p 4173:4173 pixel-siege
```

## Without Docker

```bash
npm ci
npm run build
npm start            # PORT=8080 npm start for another port
```

## Online

Put the server behind a proxy that ends TLS and lets WebSocket upgrades through: the client then uses `wss` on its own, and voice chat, which browsers only allow on HTTPS, works. `GET /health` answers `ok`. Sessions and cached maps live in memory, so run a single instance.
