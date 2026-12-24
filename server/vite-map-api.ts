/* Serves the map API and the sessions from the Vite dev and preview servers. */
import type { Connect, Plugin } from 'vite'
import { handleMapRequest } from './map-api.ts'
import { attachSessionRelay } from './session-relay.ts'

const middleware: Connect.NextHandleFunction = (request, response, next) => {
  if (!handleMapRequest(request, response)) next()
}

export function mapApi(): Plugin {
  return {
    name: 'pixel-siege-map-api',
    configureServer: (server) => {
      server.middlewares.use(middleware)
      if (server.httpServer) attachSessionRelay(server.httpServer)
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(middleware)
      attachSessionRelay(server.httpServer)
    },
  }
}
