FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# A reset connection must not fail the deployment: npm retries each request, the
# whole install is run again if needed, and the cache keeps what was downloaded.
RUN --mount=type=cache,target=/root/.npm \
  for attempt in 1 2 3 4 5; do \
    npm ci --no-audit --no-fund --prefer-offline \
      --fetch-retries=5 --fetch-retry-mintimeout=10000 --fetch-retry-maxtimeout=60000 \
      && exit 0; \
    echo "npm ci failed (attempt $attempt of 5)"; sleep $((attempt * 10)); \
  done; exit 1
COPY . .
RUN npm run build && npm prune --omit=dev

# The front of `compose.yaml`: the built client, the rest passed to the server.
FROM nginx:1.29-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# The default target: one image that serves everything by itself.
FROM node:22-slim AS server
WORKDIR /app
ENV NODE_ENV=production PORT=4173 GAMES_DB=/data/games.sqlite
# Saved games and the key drawn at first start.
RUN mkdir /data && chown node:node /data
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
# The server shares the rules, prices and catalogues of the game.
COPY --from=build /app/src ./src
USER node
VOLUME /data
EXPOSE 4173
HEALTHCHECK CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server/main.ts"]
