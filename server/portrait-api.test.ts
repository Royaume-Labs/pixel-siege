import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import type { PortraitStore } from "./game-store.ts"
import { createPortraitApi } from "./portrait-api.ts"

const servers: Server[] = []

afterEach(() => servers.splice(0).forEach((server) => server.close()))

/** A PNG as the browser of a player draws it. */
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])

/** A server that reads the portraits of `portraits`, by the Discord id of their player. */
const start = async (
  portraits: Map<
    string,
    {
      portrait: string
      at: number
    }
  >,
) => {
  const store: PortraitStore = {
    portrait: async (player) => portraits.get(player) ?? null,
    savePortrait: async () => undefined,
  }
  const api = createPortraitApi(store)
  const server = createServer((request, response) => {
    if (!api.handle(request, response)) response.writeHead(404).end()
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  return `http://localhost:${(server.address() as AddressInfo).port}`
}

describe("the portrait of a player", () => {
  it("is read as a PNG by whoever knows the player, or nothing when there is none", async () => {
    const drawn = `data:image/png;base64,${PNG.toString("base64")}`
    const url = await start(new Map([["discord:1", { portrait: drawn, at: 12 }]]))

    const answer = await fetch(`${url}/api/portraits/1.png`)
    expect(answer.status).toBe(200)
    expect(answer.headers.get("content-type")).toBe("image/png")
    expect(Buffer.from(await answer.arrayBuffer())).toEqual(PNG)

    // A player nobody drew, another way of asking, another road: nothing.
    expect((await fetch(`${url}/api/portraits/2.png`)).status).toBe(404)
    expect((await fetch(`${url}/api/portraits/1.png`, { method: "POST" })).status).toBe(405)
    expect((await fetch(`${url}/api/portraits/1`)).status).toBe(404)
    expect((await fetch(`${url}/api/portraits/anonymous.png`)).status).toBe(404)
  })
})
