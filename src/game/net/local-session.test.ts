import { describe, expect, it, vi } from "vitest"
import { LocalSession } from "@/game/net/local-session"
import type { SessionMessage } from "@/game/net/session"

const START: SessionMessage = { type: "start-run", seed: "ABC", difficulty: "normal" }

describe("LocalSession", () => {
  it("hosts or joins under a code", async () => {
    const session = new LocalSession()
    expect(session.code).toBeNull()
    await expect(session.host()).resolves.toBe(session.code)
    await session.join("XYZ")
    expect(session.code).toBe("XYZ")
  })

  it("hands every message back until the listener stops", () => {
    const session = new LocalSession()
    const listener = vi.fn()
    session.host()
    const stop = session.receive(listener)

    session.send(START)
    stop()
    session.send(START)

    expect(listener).toHaveBeenCalledExactlyOnceWith(START)
  })

  it("cannot send once left", () => {
    const session = new LocalSession()
    session.host()
    session.leave()
    expect(() => session.send(START)).toThrow("Not in a session")
  })
})
