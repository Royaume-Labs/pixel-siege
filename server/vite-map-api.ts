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
import { createStatsApi } from './stats-api.ts'
import { handleMapRequest } from './map-api.ts'
import { attachSessionRelay } from './session-relay.ts'

type Auth = ReturnType<typeof createDiscordAuth>

function middleware(auth: Auth, games: GameStore): Connect.NextHandleFunction {
  const signIn = discordConfig(process.env) !== null
  const handleRoyRequest = createRoyApi(
    royConfig(process.env, signIn),
    auth.userOf,
  )
  const handleStatsRequest = createStatsApi(games, auth.userOf, signIn)
  return (request, response, next) => {
    if (auth.handle(request, response)) return
    if (handleRoyRequest(request, response)) return
    if (handleStatsRequest(request, response)) return
    if (handleMapRequest(request, response)) return
    if (!handleGameRequest(games, request, response)) next()
  }
}

const discordAuth = () =>
  createDiscordAuth(discordConfig(process.env), serverSecret())

export function mapApi(): Plugin {
  return {
    name: 'pixel-siege-map-api',
    configureServer: (server) => {
      const auth = discordAuth()
      const games = openConfiguredStore()
      server.middlewares.use(middleware(auth, games))
      if (server.httpServer) {
        attachSessionRelay(server.httpServer, auth.allows, games)
      }
    },
    configurePreviewServer: (server) => {
      const auth = discordAuth()
      const games = openConfiguredStore()
      server.middlewares.use(middleware(auth, games))
      attachSessionRelay(server.httpServer, auth.allows, games)
    },
  }
}
