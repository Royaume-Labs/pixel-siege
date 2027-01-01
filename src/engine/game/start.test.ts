import { describe, expect, it } from "vitest"
import { isPlayed, startRefusal } from "@/engine/game/start"
import { DEFAULT_MODE } from "@/game/world/maps"
import { MODES } from "@/data/modes"

describe("what the game starts", () => {
  it("holds the kingdom alone, under the id the interface knows it: the other modes of the interface are its own", () => {
    expect(isPlayed("kingdom")).toBe(true)
    expect(DEFAULT_MODE).toBe("operation-royaume")

    const others = Object.keys(MODES).filter((mode) => !isPlayed(mode))

    expect(others).toEqual(["rapid", "duel"])
    expect(isPlayed("operation-royaume")).toBe(false)
    expect(isPlayed("constructor")).toBe(false)
  })
})

describe("why a run would not start", () => {
  it("refuses nothing to a browser the server lets play, nor while it says who the browser is", () => {
    expect(startRefusal(false, "allowed")).toBeNull()
    expect(startRefusal(false, "checking")).toBeNull()
  })

  it("refuses a run under maintenance, to a browser not signed in where sign-in is required, and without a server", () => {
    expect(startRefusal(true, "allowed")).toBe("maintenance")
    expect(startRefusal(false, "signed-out")).toBe("signed-out")
    expect(startRefusal(false, "offline")).toBe("offline")
    // The game closed comes first: nothing else is looked at.
    expect(startRefusal(true, "offline")).toBe("maintenance")
  })
})
