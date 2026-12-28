/*
 * The portrait of a player, as their browser drew it while they dressed the
 * soldier: anyone may read it at `/api/portraits/<discord id>.png`, the
 * Discord bot above all, for the profile of the player. The Discord id is the
 * name of the file: the portrait of a player is public as their outfit is,
 * visible to whoever plays with them.
 */
import type { IncomingMessage, ServerResponse } from "node:http"

const ROUTE = /^\/api\/portraits\/(\d+)\.png$/
/** A day: the address carries the version of the picture, so it may be kept that long. */
const CACHE_SECONDS = 24 * 60 * 60

/** What the portraits need from the store. */
export interface PortraitStore {
  portrait(player: string): Promise<{
    portrait: string
    at: number
  } | null>
}

export function createPortraitApi(store: PortraitStore) {
  async function answer(request: IncomingMessage, response: ServerResponse, id: string) {
    const found = await store.portrait(`discord:${id}`)

    if (!found) return void response.writeHead(404).end()

    // The data URL the browser sent: its bytes are the picture.
    const bytes = Buffer.from(found.portrait.slice(found.portrait.indexOf(",") + 1), "base64")
    response.writeHead(200, { "Content-Type": "image/png", "Cache-Control": `public, max-age=${CACHE_SECONDS}` }).end(bytes)
  }

  /** @returns False when the request is not about a portrait. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")
    const route = ROUTE.exec(pathname)

    if (!route) return false

    if (request.method !== "GET") {
      response.writeHead(405).end()
      return true
    }

    answer(request, response, route[1]!).catch((error: unknown) => {
      console.error("Portrait request failed", error)
      response.writeHead(500).end()
    })
    return true
  }

  return { handle }
}
