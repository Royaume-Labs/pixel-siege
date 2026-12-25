FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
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
# The server generates the maps with the code of the game.
COPY --from=build /app/src ./src
USER node
VOLUME /data
EXPOSE 4173
HEALTHCHECK CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server/main.ts"]
