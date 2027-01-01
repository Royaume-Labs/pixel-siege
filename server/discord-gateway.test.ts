import type { AddressInfo } from "node:net"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WebSocketServer, type WebSocket } from "ws"
import { createDiscordGateway } from "./discord-gateway.ts"

const stops: (() => void)[] = []

afterEach(() => {
  vi.restoreAllMocks()
  stops.splice(0).forEach((stop) => stop())
})

interface Received {
  op: number
  d?: Record<string, unknown>
  t?: string
}

/** A gateway that speaks just enough: hello, then READY once identified. */
const fakeGateway = async ({ rejectToken = false } = {}) => {
  const server = new WebSocketServer({ port: 0 })
  const sockets: WebSocket[] = []
  const received: Received[][] = []
  let connections = 0

  server.on("connection", (socket) => {
    connections++
    sockets.push(socket)

    if (rejectToken) {
      socket.close(4004, "Authentication failed")
      return
    }

    const list: Received[] = []

    received.push(list)
    socket.on("message", (data) => {
      const payload = JSON.parse(String(data)) as Received

      list.push(payload)
      if (payload.op === 2) socket.send(
        JSON.stringify({
          op: 0,
          t: "READY",
          s: 1,
          d: {
            user: { id: "1" },
          },
        }),
      )
    })
    socket.send(
      JSON.stringify({
        op: 10,
        d: { heartbeat_interval: 45_000 },
      }),
    )
  })
  await new Promise<void>((resolve) => server.on("listening", resolve))
  stops.push(() => {
    sockets.forEach((socket) => socket.terminate())
    server.close()
  })
  const { port } = server.address() as AddressInfo

  return {
    url: `ws://localhost:${port}`,
    received,
    send(payload: object) {
      sockets.at(-1)?.send(JSON.stringify(payload))
    },
    cut() {
      sockets.at(-1)?.terminate()
    },
    get connections() {
      return connections
    },
  }
}

describe("the Discord gateway", () => {
  it("identifies, shows the bot do not disturb, and carries the commands", async () => {
    const gateway = await fakeGateway()

    const onInteraction = vi.fn()

    vi.spyOn(console, "log").mockImplementation(() => {})
    const link = createDiscordGateway("bot-token", { url: gateway.url, onInteraction })

    await vi.waitFor(() => expect(gateway.received[0]?.map(({ op }) => op)).toEqual([2, 3]))

    const [identify, update] = gateway.received[0]!
    expect(identify!.d).toMatchObject({
      token: "bot-token",
      intents: 0,
      presence: {
        status: "dnd",
        since: 0,
        activities: [],
        afk: false,
      },
    })
    expect(update).toEqual({
      op: 3,
      d: {
        since: 0,
        activities: [],
        status: "dnd",
        afk: false,
      },
    })

    const interaction = {
      id: "i1",
      token: "t1",
      type: 2,
      data: { name: "stats" },
    }
    gateway.send({ op: 0, t: "INTERACTION_CREATE", s: 2, d: interaction })
    await vi.waitFor(() => expect(onInteraction).toHaveBeenCalledWith(interaction))
    link?.stop()
  })

  it("comes back after a cut, and stops on a refused token", async () => {
    const gateway = await fakeGateway()

    vi.spyOn(console, "log").mockImplementation(() => {})
    const link = createDiscordGateway("bot-token", { url: gateway.url, retryMs: 20 })
    await vi.waitFor(() => expect(gateway.received.length).toBe(1))

    gateway.cut()
    await vi.waitFor(() => expect(gateway.connections).toBe(2))
    link?.stop()

    const refused = await fakeGateway({ rejectToken: true })

    const error = vi.spyOn(console, "error").mockImplementation(() => {})

    createDiscordGateway("bad-token", { url: refused.url, retryMs: 20 })
    await vi.waitFor(() => expect(refused.connections).toBe(1))
    await new Promise((resolve) => setTimeout(resolve, 80))
    // A token Discord refuses will be refused again: no point trying forever.
    expect(refused.connections).toBe(1)
    expect(error).toHaveBeenCalledWith("The Discord gateway refused the token")
  })
})
