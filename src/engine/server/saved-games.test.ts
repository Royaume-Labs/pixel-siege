// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { deleteGame, loadGame, parseSaveEntries, SaveHeld, saveGame } from "@/engine/server/saved-games"
import type { SavedGame } from "@/shared/types/saved-game"

const LIST = "pixel-siege:saved-games"
const game: SavedGame = {
  seed: "ROYAUME",
  difficulty: "normal",
  wave: 2,
  score: 900,
  kills: 40,
  weapons: [],
  mods: [],
  guard: 0,
}

const entry = (id: string, savedAt: number) => ({ id, difficulty: "normal", wave: 1, score: 0, savedAt })

/** The storage as written, raw: the reader of it would hide an entry it leaves out. */
const stored = () => JSON.parse(window.localStorage.getItem(LIST) ?? "null")

/** A server answering what `reply` says of each route it is asked. */
const serve = (reply: (url: string) => Response = () => new Response(null, { status: 204 })) => {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => Promise.resolve(reply(url))),
  )
}

describe("the save a player holds, as the browser keeps it", () => {
  beforeEach(() => window.localStorage.setItem(LIST, "[]"))
  afterEach(() => vi.unstubAllGlobals())

  it("is one entry: the last save written takes the place of the one before", async () => {
    window.localStorage.setItem(LIST, JSON.stringify([entry("game-1", 1)]))
    serve((url) => {
      // The save of before expired on the server: the run starts a new one.
      if (url === "/api/games") return Response.json({ id: "game-2" }, { status: 201 })
      return url.endsWith("game-1") ? new Response(null, { status: 404 }) : new Response(null, { status: 204 })
    })

    await saveGame("game-1", game)
    await saveGame("game-2", { ...game, wave: 9 })

    expect(stored()).toHaveLength(1)
    expect(stored()[0]).toMatchObject({ id: "game-2", difficulty: "normal", wave: 9, score: 900, kills: 40 })
  })

  it("is emptied by a game forgotten", async () => {
    window.localStorage.setItem(LIST, JSON.stringify([entry("game-1", 1)]))
    serve()

    await deleteGame("game-1")

    expect(stored()).toEqual([])
  })

  it("is emptied by a game the server has no more, and kept by one it still has", async () => {
    window.localStorage.setItem(LIST, JSON.stringify([entry("game-1", 1)]))
    serve(() => new Response(null, { status: 404 }))

    await expect(loadGame("game-1")).resolves.toBeNull()
    expect(stored()).toEqual([])

    window.localStorage.setItem(LIST, JSON.stringify([entry("game-1", 1)]))
    serve(() => Response.json(game))

    await expect(loadGame("game-1")).resolves.toEqual(game)
    expect(stored()).toEqual([entry("game-1", 1)])
  })

  it("is the save the server says is held when it refuses another, in place of what was kept", async () => {
    const held = { id: "held-1", difficulty: "hard", wave: 30, score: 12_000 }
    window.localStorage.setItem(LIST, JSON.stringify([entry("stale-1", 1)]))
    serve(() => Response.json({ error: "already-held", game: held }, { status: 409 }))

    await expect(saveGame(null, game)).rejects.toBeInstanceOf(SaveHeld)
    expect(stored()).toEqual([{ ...held, savedAt: expect.any(Number) }])
  })

  it("is read alone of a storage that kept several: the latest written", () => {
    const latest = entry("latest", 2)

    expect(
      parseSaveEntries(
        JSON.stringify([
          latest,
          entry("older", 1),
          entry("oldest", 0),
        ]),
      ),
    ).toEqual([latest])
  })
})
