/*
 * Serves the API and the sessions from the Vite dev and preview servers.
 *
 * Vite bundles this file into its configuration, where nothing resolves the
 * `@/` alias the API meets in `src/`: Node loads the API, the alias registered,
 * once a server runs (docs/architecture.md). Node reads TypeScript from 22.18.
 */
import { register } from "node:module"
import type { Connect, HttpServer, Plugin } from "vite"

const API = new URL("./dev-api.ts", import.meta.url).href

type Api = typeof import("./dev-api.ts")

/** Serves the API and the sessions of a Vite server, once its store answers. */
const attach = (server: { middlewares: Connect.Server; httpServer?: HttpServer | null }) => {
  if (!process.features.typescript) throw new Error("The API of the Vite servers needs Node 22.18 or later")

  register("./alias-hooks.ts", import.meta.url)
  const opened: Promise<{ middleware: Connect.NextHandleFunction }> = import(API).then((api: Api) => api.open(server))

  // A request waits for the API rather than falls through to the pages.
  server.middlewares.use((request, response, next) => {
    void opened.then(
      ({ middleware }) => middleware(request, response, next),
      (error: unknown) => {
        console.error("The API cannot be opened", error)
        response.writeHead(500).end()
      },
    )
  })
}

export const gameApi = (): Plugin => {
  return { name: "pixel-siege-api", configureServer: attach, configurePreviewServer: attach }
}
