# One image serves everything: the built client, the API, the sessions, the bot
# and the static assets. Each dependency stage is cached on its own, so a source
# change reruns neither `npm ci` nor the client build.

# The client build needs the dev dependencies: Vite, React types and the game API plugin.
FROM node:22-slim AS build-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --no-audit --no-fund --prefer-offline

# The server runs with production dependencies only.
FROM node:22-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --omit=dev --no-audit --no-fund --prefer-offline

FROM build-deps AS build
WORKDIR /app
# Only the files of the build are copied: changing the docs or the art does not
# invalidate the client build.
COPY index.html tsconfig.json vite.config.ts ./
# The updates page embeds the journal at build time.
COPY CHANGELOG.md ./
COPY public ./public
COPY server ./server
COPY src ./src
RUN npm run build

# The server itself, small enough to keep only what its imports reach.
FROM node:22-slim AS server
WORKDIR /app
ENV NODE_ENV=production PORT=4173 DATA_DIR=/data
# PostgreSQL 17 lives in the image (docs/hosting.md): one container, no second
# service, no external database. Same major as the postgres:17-alpine of
# compose.yaml, from the PGDG repository of this Debian release. The cluster is
# created on the volume at the first start; the one Debian makes here is dropped.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl gnupg \
  && install -d /usr/share/postgresql-common/pgdg \
  && curl -fsSL https://www.postgresql.org/media/keys/ACCC4CF8.asc -o /usr/share/postgresql-common/pgdg/apt.postgresql.org.asc \
  && . /etc/os-release \
  && echo "deb [signed-by=/usr/share/postgresql-common/pgdg/apt.postgresql.org.asc] https://apt.postgresql.org/pub/repos/apt ${VERSION_CODENAME}-pgdg main" > /etc/apt/sources.list.d/pgdg.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends postgresql-common \
  && sed -ri 's/#?create_main_cluster = .*/create_main_cluster = false/' /etc/postgresql-common/createcluster.conf \
  && apt-get install -y --no-install-recommends postgresql-17 \
  && rm -rf /var/lib/postgresql /var/log/postgresql \
  && apt-get purge -y curl gnupg \
  && apt-get autoremove -y \
  && rm -rf /var/lib/apt/lists/* \
  && mkdir /data \
  && chown node:node /data
COPY --from=prod-deps /app/package.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
# The bot says a new version from it (docs/hosting.md): copied here so that a release does not rebuild the client.
COPY CHANGELOG.md ./CHANGELOG.md
COPY --from=build /app/src/game/data ./src/game/data
COPY --from=build /app/src/game/net ./src/game/net
COPY --from=build /app/src/shared ./src/shared
# The WebRTC addresses the server hands out at /api/webrtc.
COPY --from=build /app/src/ui/voice/ice-servers.ts ./src/ui/voice/ice-servers.ts
# The server must link before the image is kept: a name imported that nothing
# exports, or a file of `src/` the lines above left out, stops the build here
# rather than the server at each start of its container. `main.ts` is loaded as
# its imports alone, so that nothing starts.
RUN node --import ./server/alias.mjs --input-type=module -e "\
import { readFileSync } from 'node:fs';\
import { registerHooks } from 'node:module';\
import { pathToFileURL } from 'node:url';\
const main = pathToFileURL('server/main.ts').href;\
const imports = /^import\s+(?:type\s+)?(?:[^\x27\x22]*?\sfrom\s+)?[\x27\x22][^\x27\x22]+[\x27\x22]/gm;\
registerHooks({ load: (url, context, next) => url === main ? { format: 'module', shortCircuit: true, source: readFileSync(new URL(url), 'utf8').match(imports)?.join('\n') ?? '' } : next(url, context) });\
await import(main);\
console.log('server/main.ts linked')"
USER node
VOLUME /data
EXPOSE 4173
HEALTHCHECK CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# The entry starts the PostgreSQL of the image (or leaves it off when DATABASE_URL is given), then this command.
# The server reaches `src/` through the `@/` alias, which only the loader knows (server/alias.mjs).
ENTRYPOINT ["bash", "/app/server/entrypoint.sh"]
CMD ["node", "--import", "./server/alias.mjs", "server/main.ts"]
