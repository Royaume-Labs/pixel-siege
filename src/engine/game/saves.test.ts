// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { RunSaves } from "@/engine/game/saves"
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

const answer = (status: number, body: unknown = null) =>
  ({
    status,
    ok: status < 400,
    json: async () => body,
  }) as Response

type Asked = {
  url: string
  method: string
  keepalive: boolean
  body: string
}

/** A server answering `reply` to each request, which keeps what it was asked. */
const server = (reply: (url: string, init: RequestInit) => Promise<Response> | Response = () => answer(204)) => {
  const asked: Asked[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init: RequestInit) => {
      asked.push({ url, method: init.method ?? "GET", keepalive: init.keepalive === true, body: String(init.body ?? "") })
      return Promise.resolve(reply(url, init))
    }),
  )
  return asked
}

const settles = (length: number) => vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(length))
/** The writes asked so far have started: a turn of the event loop. */
const started = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

describe("the save of a run on the server", () => {
  beforeEach(() => {
    window.localStorage.setItem(LIST, "[]")
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("gives way to the save the player holds when the server refuses this run", async () => {
    const held = { id: "held-1", difficulty: "hard", wave: 30, score: 12_000 }
    const asked = server((url) => (url === "/api/games" ? answer(409, { error: "already-held", game: held }) : answer(204)))
    const saves = new RunSaves()
    const onHeld = vi.fn()
    saves.whenHeld(onHeld)

    saves.keep(game)
    await settles(1)
    await started()

    // The save held is listed in the browser: the home offers to resume it.
    expect(JSON.parse(window.localStorage.getItem(LIST)!)[0]).toMatchObject({ ...held, savedAt: expect.any(Number) })
    expect(onHeld).toHaveBeenCalledWith(expect.objectContaining(held))

    // The run is kept no more: nothing else is asked of the server.
    saves.keep({ ...game, wave: 3 })
    saves.keep({ ...game, wave: 4 })
    await started()
    expect(asked).toHaveLength(1)

    // The next run starts clean.
    saves.start(null)
    await started()
    saves.keep(game)
    await settles(2)
    expect(asked.map(({ method }) => method)).toEqual(["POST", "POST"])
  })

  it("is kept over one game, listed in the browser, and sent whole", async () => {
    const asked = server((url) => (url === "/api/games" ? answer(201, { id: "game-1" }) : answer(204)))
    const saves = new RunSaves()

    saves.keep(game)
    await settles(1)
    saves.keep({ ...game, wave: 3 })
    await settles(2)

    expect(asked.map(({ url, method, keepalive }) => [method, url, keepalive])).toEqual([
      ["POST", "/api/games", false],
      ["PUT", "/api/games/game-1", false],
    ])
    expect(JSON.parse(asked[0]!.body)).toMatchObject({ seed: "ROYAUME", wave: 2 })
    const listed = JSON.parse(window.localStorage.getItem(LIST)!) as {
      id: string
      wave: number
      score: number
    }[]
    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({ id: "game-1", difficulty: "normal", wave: 3, score: 900 })
  })

  it("goes on over the game a run was resumed from", async () => {
    const asked = server()
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.keep(game)
    await settles(1)

    expect(asked).toEqual([expect.objectContaining({ method: "PUT", url: "/api/games/game-1" })])
  })

  it("starts a new game once the server has lost the old one", async () => {
    const asked = server((url) => (url === "/api/games" ? answer(201, { id: "game-2" }) : answer(url.endsWith("game-1") ? 404 : 204)))
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.keep(game)
    await settles(2)
    saves.keep(game)
    await settles(3)

    expect(asked.map(({ method, url }) => [method, url])).toEqual([
      ["PUT", "/api/games/game-1"],
      ["POST", "/api/games"],
      ["PUT", "/api/games/game-2"],
    ])
  })

  it("is sent as the page is left, to outlive it, and nothing more is written to the browser", async () => {
    const asked = server()
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.leave(game)
    await settles(1)

    expect(asked).toEqual([expect.objectContaining({ method: "PUT", url: "/api/games/game-1", keepalive: true })])
    expect(JSON.parse(asked[0]!.body)).toEqual(game)
    expect(window.localStorage.getItem(LIST)).toBe("[]")
  })

  it("waits for no server answer as the page is left, and never sends nothing", async () => {
    let released: () => void = () => undefined
    const asked = server(() => new Promise<Response>((resolve) => (released = () => resolve(answer(204)))))
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.leave(null)
    await started()
    expect(asked).toHaveLength(0)

    saves.keep(game)
    await settles(1)
    // A save is on its way: it is a moment old at most, and the page may not wait.
    saves.leave(game)
    expect(asked).toHaveLength(1)

    released()
    await started()
    saves.leave(game)
    await settles(2)
    expect(asked[1]).toMatchObject({ method: "PUT", keepalive: true })
  })

  it("is forgotten with a run that is over, and goes on as a new game after it", async () => {
    const asked = server()
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.forget()
    await settles(1)
    saves.keep(game)
    await settles(2)

    expect(asked.map(({ method, url }) => [method, url])).toEqual([
      ["DELETE", "/api/games/game-1"],
      ["POST", "/api/games"],
    ])
  })

  it("goes on after a server that failed, over the same game", async () => {
    let failed = false
    const asked = server(() => (failed ? answer(204) : ((failed = true), answer(500))))
    const saves = new RunSaves()

    saves.start("game-1")
    await started()
    saves.keep(game)
    await settles(1)
    saves.keep(game)
    await settles(2)

    expect(console.error).toHaveBeenCalledTimes(1)
    expect(asked.map(({ method, url }) => [method, url])).toEqual([
      ["PUT", "/api/games/game-1"],
      ["PUT", "/api/games/game-1"],
    ])
  })

  it("hears nothing of a run of the tools of development, and of the next one again", async () => {
    const asked = server()
    const saves = new RunSaves()

    expect(saves.silent).toBe(false)
    saves.untracked()
    // Said at once, before the run starts: nothing of it is kept, and nothing of it is told.
    expect(saves.silent).toBe(true)
    saves.keep(game)
    saves.leave(game)
    await started()
    expect(asked).toHaveLength(0)

    // The run after is a run of the game again.
    saves.start("game-2")
    expect(saves.silent).toBe(false)
    saves.keep(game)
    await settles(1)
    expect(asked.map(({ method, url }) => [method, url])).toEqual([["PUT", "/api/games/game-2"]])
  })
})
