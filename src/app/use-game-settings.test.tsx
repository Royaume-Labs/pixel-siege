// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { Settings } from "@/shared/types/settings"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import { useGameSettings } from "@/app/use-game-settings"

vi.mock("@/app/use-fullscreen", () => ({ useFullscreen: vi.fn() }))
vi.mock("@/ui/hooks/use-interface-sounds", () => ({ useInterfaceSounds: vi.fn() }))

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
