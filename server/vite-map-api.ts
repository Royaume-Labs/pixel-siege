/* Serves the map API and the sessions from the Vite dev and preview servers. */
import type { Connect, Plugin } from 'vite'
import { createDiscordAuth, discordConfig } from './discord-auth.ts'
import {
  handleGameRequest,
  openConfiguredStore,
  serverSecret,
} from './games-api.ts'
import type { GameStore } from './game-store.ts'
import { createRoyApi, royConfig } from './roy.ts'
import { createSkinsApi } from './skins-api.ts'
import { createStatsApi } from './stats-api.ts'
import { handleMapRequest } from './map-api.ts'
import { attachSessionRelay } from './session-relay.ts'

type Auth = ReturnType<typeof createDiscordAuth>

function api(auth: Auth, games: GameStore) {
  const signIn = discordConfig(process.env) !== null
  const roy = royConfig(process.env, signIn)
  const handleRoyRequest = createRoyApi(roy, auth.userOf)
  const skins = createSkinsApi(games, auth.userOf, signIn, roy)
  const handleStatsRequest = createStatsApi(games, auth.userOf, signIn)
  const middleware: Connect.NextHandleFunction = (request, response, next) => {
    if (auth.handle(request, response)) return
    if (handleRoyRequest(request, response)) return
    if (handleStatsRequest(request, response)) return
    if (skins.handle(request, response)) return
    if (handleMapRequest(request, response)) return
    if (!handleGameRequest(games, request, response)) next()
  }
  return { middleware, wornBy: skins.wornBy }
}

const discordAuth = () =>
  createDiscordAuth(discordConfig(process.env), serverSecret())

export function mapApi(): Plugin {
  return {
    name: 'pixel-siege-map-api',
    configureServer: (server) => {
      const auth = discordAuth()
      const games = openConfiguredStore()
      const { middleware, wornBy } = api(auth, games)
      server.middlewares.use(middleware)
      if (server.httpServer) {
        attachSessionRelay(server.httpServer, auth.allows, games, wornBy)
      }
    },
    configurePreviewServer: (server) => {
      const auth = discordAuth()
      const games = openConfiguredStore()
      const { middleware, wornBy } = api(auth, games)
      server.middlewares.use(middleware)
      attachSessionRelay(server.httpServer, auth.allows, games, wornBy)
    },
  }
}
