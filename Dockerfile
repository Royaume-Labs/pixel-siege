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
COPY public ./public
COPY server ./server
COPY src ./src
RUN npm run build

# The server itself, small enough to keep only what its imports reach.
FROM node:22-slim AS server
WORKDIR /app
ENV NODE_ENV=production PORT=4173 GAMES_DB=/data/games.sqlite
RUN mkdir /data && chown node:node /data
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
USER node
VOLUME /data
EXPOSE 4173
HEALTHCHECK CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# The server reaches `src/` through the `@/` alias, which only the loader knows (server/alias.mjs).
CMD ["node", "--import", "./server/alias.mjs", "server/main.ts"]
