/* Serves the map API and the sessions from the Vite dev and preview servers. */
import type { Connect, Plugin } from 'vite'
import { createDiscordAuth, discordConfig } from './discord-auth.ts'
import {
  handleGameRequest,
  openConfiguredStore,
  serverSecret,
} from './games-api.ts'
import { handleMapRequest } from './map-api.ts'
import { attachSessionRelay } from './session-relay.ts'

type Auth = ReturnType<typeof createDiscordAuth>

function middleware(auth: Auth): Connect.NextHandleFunction {
  const games = openConfiguredStore()
  return (request, response, next) => {
    if (auth.handle(request, response)) return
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
      server.middlewares.use(middleware(auth))
      if (server.httpServer) attachSessionRelay(server.httpServer, auth.allows)
    },
    configurePreviewServer: (server) => {
      const auth = discordAuth()
      server.middlewares.use(middleware(auth))
      attachSessionRelay(server.httpServer, auth.allows)
    },
  }
}
