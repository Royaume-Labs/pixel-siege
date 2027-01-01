// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { Settings } from "@/shared/types/settings"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import { useGameSettings, usePauseWhenHidden } from "@/engine/game/settings"
import { saveInterface } from "@/engine/game/use-settings"

/** A game that says what it was asked. */
const fakeGame = () => ({
  disposed: false,
  input: { setTouch: vi.fn(), exitPointerLock: vi.fn() },
  pause: vi.fn(),
  applySettings: vi.fn(),
})

type Shown = {
  game: ReturnType<typeof fakeGame>
  settings: Settings
  screen: {
    touch: boolean
    portrait: boolean
  }
  state: GameState
}

const Page = ({ game, settings, screen, state }: Shown) => {
  useGameSettings(game as never, settings, screen as never, state)
  return null
}

afterEach(() => vi.clearAllMocks())

test("the fingers, the settings and the menus reach the game; an upright screen holds the run only while it plays", () => {
  const game = fakeGame()
  const root = createRoot(document.createElement("div"))
  const show = (over: Partial<Shown> = {}) =>
    act(() => {
      root.render(<Page game={game} settings={DEFAULT_SETTINGS} screen={{ touch: false, portrait: false }} state={GAME_STATES.MENU} {...over} />)
    })

  show()
  expect(game.input.setTouch).toHaveBeenLastCalledWith(false)
  expect(game.applySettings).toHaveBeenCalledOnce()

  show({
    screen: { touch: true, portrait: false },
  })
  expect(game.input.setTouch).toHaveBeenLastCalledWith(true)

  // Upright while the run plays: the run waits. Upright on the home: nothing to hold.
  show({
    screen: { touch: true, portrait: true },
    state: GAME_STATES.PLAYING,
  })
  expect(game.pause).toHaveBeenCalledOnce()
  show({ state: GAME_STATES.MENU })
  expect(game.pause).toHaveBeenCalledOnce()

  // A menu over the run takes the mouse back; the run keeps it.
  show({ state: GAME_STATES.PAUSED })
  expect(game.input.exitPointerLock).toHaveBeenCalledOnce()
  show({ state: GAME_STATES.PLAYING })
  expect(game.input.exitPointerLock).toHaveBeenCalledOnce()

  act(() => root.unmount())
})

test("a disposed game is given nothing", () => {
  const game = fakeGame()
  game.disposed = true
  const root = createRoot(document.createElement("div"))

  act(() => root.render(<Page game={game} settings={DEFAULT_SETTINGS} screen={{ touch: false, portrait: false }} state={GAME_STATES.PAUSED} />))

  expect(game.applySettings).not.toHaveBeenCalled()
  act(() => root.unmount())
})

const HIDDEN = "general.pauseHidden"

/** The page of the pause asked on a hidden tab, over the game `game`. */
const Hidden = ({ game }: { game: ReturnType<typeof fakeGame> }) => {
  usePauseWhenHidden(game as never)
  return null
}

const hide = (visibility: string) => {
  Object.defineProperty(document, "visibilityState", { value: visibility, configurable: true })
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"))
  })
}

test("a hidden tab pauses the run under way as the settings ask, and lets it go on when they do not", () => {
  const game = { ...fakeGame(), state: GAME_STATES.PLAYING as GameState }
  const root = createRoot(document.createElement("div"))
  act(() => root.render(<Hidden game={game} />))

  // Asked by default: the run under way waits; a tab still shown, nothing.
  hide("visible")
  expect(game.pause).not.toHaveBeenCalled()
  hide("hidden")
  expect(game.pause).toHaveBeenCalledOnce()

  // Out of a run, there is nothing to hold.
  game.state = GAME_STATES.MENU
  hide("hidden")
  expect(game.pause).toHaveBeenCalledOnce()

  // The player asked that a hidden tab change nothing.
  act(() =>
    saveInterface({
      values: { [HIDDEN]: false },
      hudLayout: {},
      hudChosen: false,
    }),
  )
  game.state = GAME_STATES.PLAYING
  hide("hidden")
  expect(game.pause).toHaveBeenCalledOnce()

  act(() => root.unmount())
})
