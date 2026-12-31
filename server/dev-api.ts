/* The API and the sessions of the Vite dev and preview servers. `vite-game-api.ts` opens them for a server once it runs. */
import type { Connect, HttpServer } from "vite"
import { composeApi } from "./compose.ts"

/** Answers the requests of a Vite server once its store answers, and attaches the sessions to its HTTP server. */
export const open = (server: { httpServer?: HttpServer | null }): Promise<{ middleware: Connect.NextHandleFunction }> => {
  // Vitest goes through the dev hooks too: it must neither load secrets, nor call Discord, nor open a store.
  if (process.env.VITEST)
    return Promise.resolve({
      middleware: (_request, _response, next) => next(),
    })

  return composeApi({ dev: true, connectAttempts: 1 }).then((api) => {
    if (server.httpServer) api.attach(server.httpServer)

    return {
      middleware: (request, response, next) => {
        if (api.handle(request, response)) return
        next()
      },
    }
  })
}
