/* Serves the map API from the Vite dev and preview servers. */
import type { Connect, Plugin } from 'vite'
import { handleMapRequest } from './map-api.ts'

const middleware: Connect.NextHandleFunction = (request, response, next) => {
  if (!handleMapRequest(request, response)) next()
}

export function mapApi(): Plugin {
  return {
    name: 'pixel-siege-map-api',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  }
}
