import { afterEach, describe, expect, it } from "vitest"

import { SocketSession } from "@/game/net/socket-session"

type Listener = (event: { data?: unknown }) => void

/** The socket of a browser, fed by hand. */
class FakeSocket {
  static opened: FakeSocket[] = []
  readonly sent: string[] = []
  readonly listeners = new Map<string, Listener[]>()
  readyState = 0

  constructor(readonly url: string) {
    FakeSocket.opened.push(this)
  }

  addEventListener(type: string, listener: Listener) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }

  send(text: string) {
    this.sent.push(text)
  }

  close() {
    this.readyState = 3
    this.emit("close", {})
  }

  emit(type: string, event: { data?: unknown }) {
    for (const listener of this.listeners.get(type) ?? []) listener(event)
  }

  /** What the relay sends down this socket. */
  hear(message: object) {
    this.emit("message", { data: JSON.stringify(message) })
  }

  /** The socket is open, and the relay answered the hello. */
  hosted(id: number, host = false) {
    this.readyState = 1
    this.emit("open", {})
    this.hear({ type: "welcome", code: "ABCDE", id, host, underway: false })
  }
}

const browser = { WebSocket: FakeSocket }

afterEach(() => {
  FakeSocket.opened = []
})

describe("SocketSession", () => {
  it("gives the skins the server says each seat wears", async () => {
    Object.assign(globalThis, browser)
    const session = new SocketSession("ws://localhost/api/session", "someone")
    const connecting = session.host()
    const socket = FakeSocket.opened[0]!
    expect(session.skinsOf(0)).toEqual({})

    socket.readyState = 1
    socket.emit("open", {})
    expect(JSON.parse(socket.sent[0]!)).toEqual({ type: "host", player: "someone", public: false })

    socket.hear({ type: "welcome", code: "ABCDE", id: 2, host: true, underway: false })
    await connecting

    socket.hear({
      type: "peer-skins",
      id: 0,
      skins: { rifle: "desert-royal", "*": "neon" },
    })
    socket.hear({
      type: "peer-skins",
      id: 1,
      skins: {},
    })
    expect(session.skinsOf(0)).toEqual({ rifle: "desert-royal", "*": "neon" })
    expect(session.skinsOf(1)).toEqual({})
    expect(session.skinsOf(2)).toEqual({})
    expect(session.skinsOf(7)).toEqual({})

    // What the server says again replaces what it said before.
    socket.hear({
      type: "peer-skins",
      id: 1,
      skins: { pistol: "classique" },
    })
    expect(session.skinsOf(1)).toEqual({ pistol: "classique" })

    session.leave()
    expect(session.skinsOf(0)).toEqual({})
    delete (globalThis as { WebSocket?: unknown }).WebSocket
  })

  it("forgets a socket it left, whatever that socket still says", async () => {
    Object.assign(globalThis, browser)
    const session = new SocketSession("ws://localhost/api/session")
    const first = session.host()
    const old = FakeSocket.opened[0]!
    old.hosted(0, true)
    await first
    old.hear({
      type: "peer-skins",
      id: 1,
      skins: { rifle: "rubis" },
    })
    expect(session.skinsOf(1)).toEqual({ rifle: "rubis" })

    const second = session.join("abcde")
    const fresh = FakeSocket.opened[1]!
    fresh.hosted(1)
    await second

    expect(JSON.parse(fresh.sent[0]!)).toEqual({ type: "join", code: "abcde", player: undefined })
    expect(session.id).toBe(1)
    expect(session.skinsOf(1)).toEqual({})
    old.hear({
      type: "peer-skins",
      id: 0,
      skins: { rifle: "rubis" },
    })
    expect(session.skinsOf(0)).toEqual({})

    fresh.hear({
      type: "peer-skins",
      id: 0,
      skins: { rifle: "emeraude" },
    })
    expect(session.skinsOf(0)).toEqual({ rifle: "emeraude" })

    session.leave()
    delete (globalThis as { WebSocket?: unknown }).WebSocket
  })
})
