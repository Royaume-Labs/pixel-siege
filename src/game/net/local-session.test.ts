import { describe, expect, it } from "vitest"
import { LocalSession } from "@/game/net/local-session"
import type { SessionMessage } from "@/game/net/session"

const START: SessionMessage = { type: "start-run", seed: "ABC", difficulty: "normal" }

describe("LocalSession", () => {
  it("cannot send once left", () => {
    const session = new LocalSession()
    session.host()
    session.leave()
    expect(() => session.send(START)).toThrow("Not in a session")
  })
})
