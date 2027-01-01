import { describe, expect, it } from "vitest"
import { isPlayed, saveGivenWay, startRefusal } from "@/engine/game/start"
import { GAME_STATES } from "@/game/core/constants"
import { DEFAULT_MODE } from "@/game/world/maps"
import { MODES } from "@/data/modes"
import type { SaveEntry } from "@/engine/server/saved-games"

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

describe("the save a new run gives way to", () => {
  const held: readonly SaveEntry[] = [{ id: "stub-old", difficulty: "normal", wave: 3, score: 1240, savedAt: 1 }]

  it("is the save the browser lists when the game holds no run, and nothing under a run or without a game", () => {
    expect(saveGivenWay(GAME_STATES.MENU, held)).toEqual(held[0])
    expect(saveGivenWay(GAME_STATES.MENU, [])).toBeNull()
    // A run under way is left by its own way, its save forgotten with it.
    for (const state of [GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.END]) expect(saveGivenWay(state, held)).toBeNull()
    expect(saveGivenWay(null, held)).toBeNull()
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
