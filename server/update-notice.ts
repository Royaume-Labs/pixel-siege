/*
 * Tells the players already in the game that a deployment is under way. A
 * deployment hook calls the running server before the new image replaces it;
 * the clients poll the notice and show a banner.
 */
import { timingSafeEqual } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"

export const UPDATE_NOTICE_PATH = "/api/update-notice"
export const DEFAULT_NOTICE_MINUTES = 15
export const MAX_NOTICE_MINUTES = 120

const sameSecret = (given: string, expected: string) => {
  const left = Buffer.from(given)
  const right = Buffer.from(expected)

  return left.length === right.length && timingSafeEqual(left, right)
}

export const createUpdateNotice = (secret: string | undefined = process.env.UPDATE_NOTICE_SECRET, now = Date.now) => {
  let until = 0
  const active = () => now() < until
  const send = (response: ServerResponse, status: number, body: object) =>
    void response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(body))

  const handle = (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? "/", "http://localhost")

    if (url.pathname !== UPDATE_NOTICE_PATH) return false

    if (request.method === "GET") {
      send(response, 200, { active: active(), until: active() ? until : null })
      return true
    }
    if (request.method !== "POST") {
      response.writeHead(405).end()
      return true
    }
    if (!secret) {
      send(response, 503, { error: "Update notice is not configured" })
      return true
    }

    const header = request.headers.authorization ?? ""
    const given = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : ""

    if (!sameSecret(given, secret)) {
      response.writeHead(401).end()
      return true
    }

    const asked = Number(url.searchParams.get("minutes") ?? DEFAULT_NOTICE_MINUTES)
    const minutes = Number.isFinite(asked) && asked > 0 ? Math.min(MAX_NOTICE_MINUTES, asked) : DEFAULT_NOTICE_MINUTES
    until = now() + Math.round(minutes * 60_000)
    send(response, 200, { active: true, until })
    return true
  }

  return { handle, active }
}
