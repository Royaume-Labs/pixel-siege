// @vitest-environment jsdom
import { act, useEffect } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { GAME_STATES } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { MAP_SEED } from "@/engine/game/seed"
import type { ClassKit } from "@/engine/game/profile-run"
import type { RunSaves } from "@/engine/game/saves"
import { RoyWallet } from "@/game/net/roy-wallet"
import { useRunFlow, type RunFlowParts } from "@/engine/game/run-flow"

const { loadGame, loadDropTrack, sockets } = vi.hoisted(() => ({
  loadGame: vi.fn(),
  loadDropTrack: vi.fn(async () => {}),
  sockets: { join: vi.fn<(code: string) => Promise<void>>() },
}))

vi.mock("@/engine/server/saved-games", () => ({ loadGame }))
vi.mock("@/engine/game/use-drop-music", () => ({ loadDropTrack }))

/** The room of the server, as the browser reaches it: what joining answers is decided by the test. */
vi.mock("@/game/net/socket-session", () => ({
  SocketSession: class {
    code: string | null = "ABC12"
    readonly id = 1
    readonly isHost = false
    receive() {
      return () => {}
    }
    join(code: string) {
      return sockets.join(code)
    }
    host() {
      return Promise.resolve("ABC12")
    }
    leave() {}
    skinsOf() {
      return {}
    }
    takeUnderway() {
      return false
    }
    takeCheckpoint() {
      return undefined
    }
  },
}))

/** A game that says what it was asked, state by state. */
const fakeGame = (state: string = GAME_STATES.PLAYING) => {
  return {
    state,
    input: { requestPointerLock: vi.fn(), exitPointerLock: vi.fn() },
    setLook: vi.fn(),
    setSkins: vi.fn(),
    setFinish: vi.fn(),
    setProgression: vi.fn(),
    startRun: vi.fn(),
    views: { characterReady: Promise.resolve(), weaponReady: Promise.resolve(), worldReady: Promise.resolve(), worldLoadError: null },
    sound: { prepare: vi.fn(async () => {}) },
    startWaves: vi.fn(),
    pause: vi.fn(),
    abandonRun: vi.fn(),
    returnToMenu: vi.fn(),
    closeMods: vi.fn(),
    closeShop: vi.fn(),
    resume: vi.fn(),
    raiseDifficulty: vi.fn(),
  }
}

type Fake = ReturnType<typeof fakeGame>

const parts = (over: Partial<RunFlowParts> = {}): RunFlowParts => ({
  game: fakeGame() as unknown as Game,
  state: GAME_STATES.PLAYING,
  map: { load: vi.fn() } as unknown as RunFlowParts["map"],
  saves: { forget: vi.fn(), whenHeld: vi.fn(), start: vi.fn() } as unknown as RunSaves,
  wallet: new RoyWallet(vi.fn(async () => new Response("{}"))),
  screen: { touch: false, portrait: false },
  player: { failed: false, refresh: vi.fn(async () => null) } as unknown as RunFlowParts["player"],
  worn: {
    look: { helmet: "helmet" },
  },
  owned: new Set(["helmet"]),
  skins: {
    account: {
      equipped: { rifle: "sakura" },
    },
    refresh: vi.fn(),
    buy: vi.fn(),
    wear: vi.fn(),
  } as unknown as RunFlowParts["skins"],
  clearLive: vi.fn(),
  ...over,
})

let held: ReturnType<typeof useRunFlow> | null = null

const Page = ({ parts }: { parts: RunFlowParts }) => {
  const flow = useRunFlow(parts)
  useEffect(() => {
    held = flow
  }, [flow])
  return null
}

/** The run as the page holds it. */
const flow = () => held!

/** The page holding the flow, its game at hand. */
const mount = (over: Partial<RunFlowParts> = {}) => {
  const p = parts(over)
  const root = createRoot(document.createElement("div"))
  act(() => root.render(<Page parts={p} />))
  return {
    p,
    game: p.game as unknown as Fake,
    show: (state: string) =>
      act(() => {
        root.render(<Page parts={{ ...p, state: state as RunFlowParts["state"] }} />)
      }),
    unmount: () => act(() => root.unmount()),
  }
}

beforeEach(() => {
  localStorage.clear()
  loadGame.mockReset()
  loadDropTrack.mockClear()
  sockets.join.mockReset()
  sockets.join.mockRejectedValue(new Error("Unknown room"))
})

afterEach(() => {
  vi.clearAllMocks()
})

test("forgets the save when the run ends, and gives way when the server already holds one", () => {
  const { p, game, show, unmount } = mount()
  const whenHeld = vi.mocked(p.saves.whenHeld)

  show(GAME_STATES.PLAYING)
  expect(p.saves.forget).not.toHaveBeenCalled()

  // What the server refuses to keep: the run under way pauses and leaves.
  act(() => (whenHeld.mock.calls[0]![0] as () => void)())
  expect(game.pause).toHaveBeenCalledOnce()
  expect(game.abandonRun).toHaveBeenCalledOnce()

  show(GAME_STATES.END)
  expect(p.saves.forget).toHaveBeenCalledOnce()

  unmount()
  expect(whenHeld).toHaveBeenLastCalledWith(null)
})

test("plays a run of the tools of development on foot, untracked before it starts, the weapon and its attachments in the main slot for the run alone", async () => {
  const untracked = vi.fn()
  const { p, game, unmount } = mount({ saves: { forget: vi.fn(), whenHeld: vi.fn(), start: vi.fn(), untracked } as unknown as RunSaves })
  const own = {
    main: {
      id: "smg",
      rarity: 0,
      tunes: {},
      attachments: {},
    },
    side: {
      id: "pistol",
      rarity: 0,
      tunes: {},
      attachments: {},
    },
  } as unknown as ClassKit
  /** What was asked of the game and of the saves, in order. */
  const asked: string[] = []
  Object.assign(game, { classKit: own })
  untracked.mockImplementation(() => asked.push("untracked"))
  game.startRun.mockImplementation(() => asked.push("startRun"))

  await act(async () =>
    flow().playDev({
      weapon: "heavy-assault-rifle",
      attachments: { muzzle: "suppressor", barrel: "long-barrel" },
    }),
  )

  // Untracked before the run starts: nothing of its first state is kept, as that of a run of the game would be.
  expect(asked).toEqual(["untracked", "startRun"])
  expect(game.startRun).toHaveBeenCalledWith(MAP_SEED, { drop: null, difficulty: "normal", session: flow().session })
  // On foot: no track to load.
  expect(loadDropTrack).not.toHaveBeenCalled()
  expect(game.setProgression).toHaveBeenNthCalledWith(1, undefined, {
    ...own,
    main: {
      ...own.main,
      id: "heavy-assault-rifle",
      attachments: { muzzle: "suppressor", barrel: "long-barrel" },
    },
  })
  // The class of the player is given back at once, and no save is started.
  expect(game.setProgression).toHaveBeenLastCalledWith(undefined, own)
  expect(p.saves.start).not.toHaveBeenCalled()
  unmount()
})

test("a run of the tools of development earns and buys nothing: the wallet is shut with it, and opens again once the run is over", async () => {
  const send = vi.fn(async () => new Response(JSON.stringify({ enabled: true, balance: 500 })))
  const wallet = new RoyWallet(send)
  await wallet.refresh()
  const { game, show, unmount } = mount({ wallet })
  Object.assign(game, {
    classKit: {},
  })

  await act(async () =>
    flow().playDev({
      weapon: "smg",
      attachments: {},
    }),
  )
  expect(wallet.enabled).toBe(false)
  expect(await wallet.pay("second-chance", 1)).toBe("unavailable")

  // The run ends, or is left for the menu: open again.
  show(GAME_STATES.END)
  expect(wallet.enabled).toBe(true)
  wallet.close()
  await act(async () =>
    flow().playDev({
      weapon: "smg",
      attachments: {},
    }),
  )
  show(GAME_STATES.MENU)
  expect(wallet.enabled).toBe(true)
  unmount()

  // A run that does not start shuts the wallet for nobody.
  const idle = mount({ wallet, game: fakeGame(GAME_STATES.MENU) as unknown as Game })
  Object.assign(idle.game, {
    classKit: {},
  })
  idle.game.startRun.mockImplementation(() => {
    throw new Error("no map")
  })
  await act(async () =>
    flow().playDev({
      weapon: "smg",
      attachments: {},
    }),
  )
  expect(flow().mapError).toBe(true)
  expect(wallet.enabled).toBe(true)
  idle.unmount()
})

test("plays a run from the plane the first time, and on foot after a replay", async () => {
  const { p, game, unmount } = mount()

  await act(async () => flow().play("graine"))
  expect(p.clearLive).toHaveBeenCalledOnce()
  expect(loadDropTrack).toHaveBeenCalledOnce()
  expect(p.map.load).toHaveBeenCalledOnce()
  expect(game.setLook).toHaveBeenCalledWith({ helmet: "helmet" }, p.owned)
  expect(game.setSkins).toHaveBeenCalledWith({ rifle: "sakura" })
  // The finish worn on the profile reaches the run; none is the look of the base.
  expect(game.setFinish).toHaveBeenCalledWith(null)
  expect(game.startRun).toHaveBeenCalledWith("graine", {
    drop: { skippable: false },
    difficulty: "normal",
    session: flow().session,
  })
  expect(p.saves.start).toHaveBeenCalledWith(null)
  expect(game.startWaves).toHaveBeenCalledWith(undefined)
  expect(flow().loading).toBe(false)

  // Played again, alone: back to the menu, on foot, and the session starts the run.
  act(() => flow().replay(false, "graine-2"))
  await act(async () => {})
  expect(game.returnToMenu).toHaveBeenCalledOnce()
  expect(game.startRun).toHaveBeenLastCalledWith("graine-2", { drop: null, difficulty: "normal", session: flow().session })
  expect(loadDropTrack).toHaveBeenCalledOnce()

  // A session goes back to its lobby: the host restarts.
  game.returnToMenu.mockClear()
  act(() => flow().replay(true, "graine-3"))
  await act(async () => {})
  expect(game.returnToMenu).toHaveBeenCalledOnce()
  expect(game.startRun).toHaveBeenCalledTimes(2)

  unmount()
})

test("a run that cannot start says so and gives the mouse back", async () => {
  const { p, game, unmount } = mount()
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  game.startRun.mockImplementation(() => {
    throw new Error("No map")
  })

  await act(async () => flow().play("graine"))

  expect(flow().mapError).toBe(true)
  expect(game.input.exitPointerLock).toHaveBeenCalled()
  expect(p.saves.start).not.toHaveBeenCalled()
  expect(flow().loading).toBe(false)
  error.mockRestore()
  unmount()
})

test("waits for the map behind the loading screen: the first wave comes once it is drawn", async () => {
  const { game, unmount } = mount()
  let drawn: () => void = () => {}
  Object.assign(game.views, { worldReady: new Promise<void>((resolve) => (drawn = resolve)) })

  const playing = flow().play("graine")
  await act(async () => {})

  // The sounds of the map are computed there too.
  expect(game.sound.prepare).toHaveBeenCalledOnce()
  expect(game.startWaves).not.toHaveBeenCalled()
  expect(flow().loading).toBe(true)

  await act(async () => {
    drawn()
    await playing
  })

  expect(game.startWaves).toHaveBeenCalledOnce()
  expect(flow().loading).toBe(false)
  unmount()
})

test("a run whose map cannot be drawn goes back to the menu, where the refusal is read", async () => {
  const { game, unmount } = mount()
  const error = vi.spyOn(console, "error").mockImplementation(() => {})
  Object.assign(game.views, { worldLoadError: new Error("The map cannot be loaded") })
  game.startRun.mockImplementation(() => {
    game.state = GAME_STATES.PLAYING
  })
  game.pause.mockImplementation(() => {
    game.state = GAME_STATES.PAUSED
  })

  await act(async () => flow().play("graine"))

  // No wave behind a map that never came.
  expect(game.startWaves).not.toHaveBeenCalled()
  expect(game.pause).toHaveBeenCalledOnce()
  expect(game.abandonRun).toHaveBeenCalledOnce()
  expect(flow().mapError).toBe(true)
  expect(flow().loading).toBe(false)
  error.mockRestore()
  unmount()
})

test("resumes a saved run alone once its room is gone, without the error of the room left over it", async () => {
  const { p, game, unmount } = mount()
  loadGame.mockResolvedValue({ seed: "seule", difficulty: "hard", code: "ABC12" })

  await act(async () => flow().resumeGame("id-1"))
  await act(async () => {})

  expect(sockets.join).toHaveBeenCalledWith("ABC12")
  expect(flow().error).toBeNull()
  expect(flow().lostGame).toBe(false)
  // Alone: the session starts the run from its save, and it is not flown in.
  expect(game.startRun).toHaveBeenCalledOnce()
  expect(game.startRun).toHaveBeenCalledWith("seule", { drop: null, difficulty: "hard", session: flow().session })
  expect(p.saves.start).toHaveBeenCalledWith("id-1")
  expect(game.startWaves).toHaveBeenCalledWith({ seed: "seule", difficulty: "hard", code: "ABC12" })
  expect(loadDropTrack).not.toHaveBeenCalled()
  unmount()
})

test("resumes a saved run in its room while it stands", async () => {
  const { game, unmount } = mount()
  loadGame.mockResolvedValue({ seed: "salle", difficulty: "normal", code: "ABC12" })
  sockets.join.mockResolvedValue()

  await act(async () => flow().resumeGame("id-2"))
  await act(async () => {})

  expect(flow().lobby).toEqual({ code: "ABC12", host: false, players: 1 })
  expect(game.startRun).not.toHaveBeenCalled()
  unmount()
})

test("says a save the server has no more, and starts nothing", async () => {
  const { game, unmount } = mount()
  loadGame.mockResolvedValue(null)

  await act(async () => flow().resumeGame("id-3"))

  expect(flow().lostGame).toBe(true)
  expect(game.startRun).not.toHaveBeenCalled()
  unmount()
})

test("leaves a session's run from wherever it stands, its save forgotten each time", () => {
  const { p, game, unmount } = mount()

  game.state = GAME_STATES.MODS
  flow().quitRun()
  expect(game.closeMods).toHaveBeenCalledOnce()

  game.state = GAME_STATES.SHOP
  flow().quitRun()
  expect(game.closeShop).toHaveBeenCalledOnce()

  game.state = GAME_STATES.PLAYING
  flow().quitRun()
  expect(game.pause).toHaveBeenCalledOnce()

  game.state = GAME_STATES.PAUSED
  flow().quitRun()
  expect(game.abandonRun).toHaveBeenCalledOnce()

  game.state = GAME_STATES.END
  flow().quitRun()
  expect(game.returnToMenu).toHaveBeenCalledOnce()

  // At a station or at the gate no end comes to forget the save: leaving it does.
  expect(p.saves.forget).toHaveBeenCalledTimes(5)

  unmount()
})

test("resuming the run asks the pointer lock back, unless the caller asks on another moment", () => {
  const { game, unmount } = mount()

  flow().resume()

  expect(game.resume).toHaveBeenCalledOnce()
  expect(game.input.requestPointerLock).toHaveBeenCalledOnce()

  // A lock asked while Escape is still down is taken away by its very press: the caller asks once it is up.
  act(() => flow().resume(false))
  expect(game.resume).toHaveBeenCalledTimes(2)
  expect(game.input.requestPointerLock).toHaveBeenCalledOnce()
  unmount()
})

test("raising the difficulty is the run's from then on: asked of the game, and kept by all the flow says of the run", async () => {
  const { game, unmount } = mount()
  game.raiseDifficulty.mockReturnValue({ id: "hard", label: "DIFFICILE" })

  act(() => flow().raiseDifficulty())
  expect(game.raiseDifficulty).toHaveBeenCalledOnce()
  expect(flow().difficulty).toBe("hard")

  // Played again from here: the run starts under the difficulty it was raised to.
  act(() => flow().replay(false, "graine"))
  await act(async () => {})
  expect(game.startRun).toHaveBeenLastCalledWith("graine", expect.objectContaining({ difficulty: "hard" }))

  // Nothing above the last one: the run keeps its difficulty.
  game.raiseDifficulty.mockReturnValue(undefined)
  act(() => flow().raiseDifficulty())
  expect(flow().difficulty).toBe("hard")
  unmount()
})
