// @vitest-environment jsdom
import { act, useEffect, useRef, type RefObject } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { useGame, PROFILE_WAIT_MS, type GameParts } from "@/app/use-game"
import { games } from "@/app/test-helpers/fake-game"
import { RunSaves } from "@/app/run-saves"
import { CORE_EVENTS } from "@/game/core/constants"
import { createHeroPreview } from "@/game/core/game-previews"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"

// The real game needs a canvas and its models: the fake one refuses its methods once disposed, as it does.
vi.mock("@/game/core/game", async () => ({ Game: (await import("@/app/test-helpers/fake-game")).FakeGame }))
vi.mock("@/game/world/world", () => ({ World: class {} }))
// The soldier of the home is drawn by the models of the game, which the fake one has none of.
vi.mock("@/game/core/game-previews", () => ({
  createWardrobePreview: () => Promise.resolve(null),
  createHeroPreview: () => Promise.resolve(null),
}))

const made = new Map<boolean, GameParts>()
/** The parts of the page, stable from one render to the next as `App` holds them. */
const parts = (known: boolean): GameParts => {
  let held = made.get(known)

  if (!held) {
    held = {
      maps: {} as GameParts["maps"],
      wallet: {} as GameParts["wallet"],
      saves: {
        keep: () => {},
        leave: () => {},
        forget: () => {},
        start: () => {},
      } as unknown as GameParts["saves"],
      profileKnown: known,
      progression: known
        ? {
            profile: {
              unlocks: { level: 6 },
            } as never,
            classKit: null,
          }
        : undefined,
    }
    made.set(known, held)
  }

  return held
}

/** The page as `App` uses it: the settings applied to the game of the render, and the soldier of the home asked of it. */
const Page = ({ known }: { known: boolean }) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { game } = useGame(canvas as RefObject<HTMLCanvasElement | null>, parts(known))

  useEffect(() => {
    if (game && !game.disposed) game.applySettings({} as never, 1)
  }, [game])

  useEffect(() => {
    if (game && !game.disposed) void createHeroPreview(game, canvas.current!)
  }, [game])

  return <canvas ref={canvas} />
}

const errors: unknown[] = []

beforeEach(() => {
  games.length = 0
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.spyOn(console, "error").mockImplementation((error) => errors.push(error))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const mount = async (known: boolean) => {
  const root = createRoot(document.createElement("div"))
  const show = (known: boolean) =>
    act(async () => {
      root.render(<Page known={known} />)
    })
  await show(known)
  return {
    show,
    unmount: () => act(() => root.unmount()),
  }
}

test("the game is created once the profile is known, with it, and never swapped for it", async () => {
  const page = await mount(false)
  // Nothing before the profile: no game to throw away afterwards.
  expect(games).toHaveLength(0)

  await page.show(true)
  expect(games).toHaveLength(1)
  expect(games[0]!.options.profile).toEqual({
    unlocks: { level: 6 },
  })
  expect(games[0]!.disposed).toBe(false)

  // The profile read again, a level gained: the game stays the one created.
  await page.show(true)
  await page.show(true)
  expect(games).toHaveLength(1)
  expect(errors).toEqual([])
  page.unmount()
  expect(games[0]!.disposed).toBe(true)
})

test("a profile that never comes keeps the page waiting a short while only", async () => {
  vi.useFakeTimers()
  const page = await mount(false)
  expect(games).toHaveLength(0)

  await act(async () => vi.advanceTimersByTime(PROFILE_WAIT_MS))
  expect(games).toHaveLength(1)
  expect(games[0]!.options.profile).toBeUndefined()
  expect(errors).toEqual([])
  page.unmount()
})

test("a class changed or a level gained is given to the same game, never a new one", async () => {
  const made = new Map<boolean, GameParts>()
  made.set(false, parts(false))
  made.set(true, {
    ...parts(true),
    progression: {
      profile: {
        unlocks: { level: 7 },
      } as never,
      classKit: {
        main: { id: "rifle", rarity: 1 },
        side: { id: "pistol", rarity: 0 },
      },
    },
  } as GameParts)
  const root = createRoot(document.createElement("div"))
  const Probe = ({ known }: { known: boolean }) => {
    const canvas = useRef<HTMLCanvasElement>(null)
    useGame(canvas as RefObject<HTMLCanvasElement | null>, made.get(known)!)
    return null
  }
  await act(async () => root.render(<Probe known={false} />))
  await act(async () => root.render(<Probe known={true} />))
  expect(games).toHaveLength(1)
  expect(games[0]!.sets).toHaveLength(0)

  made.set(true, {
    ...made.get(true)!,
    progression: {
      profile: {
        unlocks: { level: 8 },
      } as never,
      classKit: null,
    },
  })
  await act(async () => root.render(<Probe known={true} />))
  expect(games).toHaveLength(1)
  expect(games[0]!.sets).toEqual([
    [
      {
        unlocks: { level: 8 },
      },
      null,
    ],
  ])
  expect(errors).toEqual([])
  act(() => root.unmount())
})

test("the end of a run tells the fall of the king with the last wave; the game counts the run only when the server did not", async () => {
  const urls: string[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url)
      return new Response(null, { status: 204 })
    }),
  )
  let told: (() => void) | null = null
  const reported: [number, string, number, { mode: "solo" | "multiplayer" } | undefined][] = []
  const page: GameParts = {
    ...parts(true),
    reportXp: (wave, difficulty, kills, king) => {
      reported.push([wave, difficulty, kills, king])
      return new Promise((resolve) => {
        // The server counts the run of a king's fall it pays; a lost run is the game's to count.
        told = () =>
          resolve({
            gained: 0,
            standing: null as never,
            levelUps: [],
            ...(king ? { counted: true as const } : {}),
          })
      })
    },
  }
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    const canvas = useRef<HTMLCanvasElement>(null)
    useGame(canvas as RefObject<HTMLCanvasElement | null>, page)
    return null
  }
  await act(async () => root.render(<Probe />))
  const game = games.at(-1)!
  game.progression = { wave: 500 }

  // The king fell: the run is won, told with its mode.
  await act(async () => {
    game.events.emit("run-ended", { victory: true })
  })
  expect(reported).toEqual([[500, "normal", 0, { mode: "solo" }]])
  expect(urls).not.toContain("/api/telemetry/runs")

  // The server counted it: the game does not count it twice.
  await act(async () => {
    told!()
  })
  await act(async () => {})
  expect(urls).not.toContain("/api/telemetry/runs")

  // Lost: the last wave is told all the same, no king, and the game counts the run.
  await act(async () => {
    game.events.emit("run-ended", { victory: false })
  })
  expect(reported.at(-1)).toEqual([500, "normal", 0, undefined])
  expect(urls).not.toContain("/api/telemetry/runs")
  await act(async () => {
    told!()
  })
  await act(async () => {})
  expect(urls).toContain("/api/telemetry/runs")

  // No profile to tell: the run is counted at once.
  await act(async () => {
    game.events.emit("run-ended", { victory: false })
  })
  await act(async () => {
    told!()
  })
  vi.unstubAllGlobals()
  act(() => root.unmount())
})

test("a run of the tools of development tells the server nothing, nor the records of the browser; the run after is heard again", async () => {
  const urls: string[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url)
      return new Response(null, { status: 204 })
    }),
  )
  window.localStorage.removeItem("pixel-siege:bestiary")
  window.localStorage.removeItem("pixel-siege:weapon-kills")
  const reported: number[] = []
  const saves = new RunSaves()
  const page: GameParts = {
    ...parts(true),
    saves,
    wallet: { refresh: vi.fn() } as unknown as GameParts["wallet"],
    reportXp: (wave) => (reported.push(wave), new Promise(() => {})),
  }
  const root = createRoot(document.createElement("div"))
  const Probe = () => {
    const canvas = useRef<HTMLCanvasElement>(null)
    useGame(canvas as RefObject<HTMLCanvasElement | null>, page)
    return null
  }
  await act(async () => root.render(<Probe />))
  const game = games.at(-1)!
  game.progression = { wave: 3 }

  // A kill, a wave started and cleared, the run lost: nothing of it goes out.
  saves.untracked()
  await act(async () => {
    game.events.emit(CORE_EVENTS.PLAYER_KILL, { kind: "zombie-standard", weaponId: "mp5" })
    game.events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId: "mp5" })
    game.events.emit(CORE_EVENTS.ZOMBIE_SEEN, { kind: "zombie-runner", wave: 3 })
    game.events.emit(CORE_EVENTS.ZOMBIE_KILLED, { kind: "zombie-runner" })
    game.events.emit(PROGRESSION_EVENTS.WAVE_STARTED, {})
    game.events.emit(PROGRESSION_EVENTS.WAVE_CLEARED, {})
    game.events.emit("run-ended", { victory: false })
  })
  expect(reported).toEqual([])
  expect(urls).toEqual([])
  expect(window.localStorage.getItem("pixel-siege:bestiary")).toBeNull()
  expect(window.localStorage.getItem("pixel-siege:weapon-kills")).toBeNull()

  // The run after is a run of the game again: its wave is told, its dead are kept.
  saves.start(null)
  await act(async () => {
    game.events.emit(CORE_EVENTS.ZOMBIE_KILLED, { kind: "zombie-runner" })
    game.events.emit(PROGRESSION_EVENTS.WAVE_STARTED, {})
    game.events.emit("run-ended", { victory: false })
  })
  expect(urls).toEqual(["/api/telemetry/waves"])
  expect(reported).toEqual([3])
  expect(window.localStorage.getItem("pixel-siege:bestiary")).not.toBeNull()
  vi.unstubAllGlobals()
  act(() => root.unmount())
})
