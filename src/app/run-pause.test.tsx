// @vitest-environment jsdom
import { act } from "react"
import { afterEach, expect, test, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { renderElement } from "@/ui/test-helpers/render-element"
import { RunPause, type RunPauseProps } from "@/app/run-pause"

const fingers = vi.hoisted(() => ({ touch: false }))

vi.mock("@/ui/hooks/use-touch-screen", async (original) => ({
  ...(await original<typeof import("@/ui/hooks/use-touch-screen")>()),
  useIsTouch: () => fingers.touch,
}))

let rendered: ReturnType<typeof renderElement> | null = null

afterEach(() => {
  rendered?.unmount()
  rendered = null
  fingers.touch = false
})

const pause = (over: Partial<RunPauseProps> = {}) => {
  const game = { flushCheckpoint: vi.fn(), abandonRun: vi.fn(), toggleView: vi.fn() } as unknown as RunPauseProps["game"]
  const props: RunPauseProps = {
    game,
    snapshot: null,
    live: null,
    inSession: false,
    level: undefined,
    trophies: [],
    settings: DEFAULT_SETTINGS,
    onSettingsChange: vi.fn(),
    profile: undefined,
    boosts: undefined,
    bestiary: [],
    focusZombie: undefined,
    resume: vi.fn(),
    leave: vi.fn(),
    onRaiseDifficulty: vi.fn(),
    ...over,
  }
  rendered = renderElement(<RunPause {...props} />)
  const click = (text: string) => act(() => [...document.querySelectorAll("button")].find((button) => button.textContent === text)!.click())
  const confirm = () => act(() => document.querySelector('[role="dialog"] .ui-button--primary')!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
  return { ...rendered, game, props, click, confirm }
}

test("quitting keeps the run saved where it stands: the checkpoint flushed, then the run left", () => {
  const { game, props, click, confirm } = pause()

  click("QUITTER")
  expect(document.querySelector('[role="dialog"]')!.textContent).toContain("La partie reste enregistrée là où vous la laissez")
  expect(game.flushCheckpoint).not.toHaveBeenCalled()

  confirm()
  expect(game.flushCheckpoint).toHaveBeenCalledOnce()
  expect(game.abandonRun).toHaveBeenCalledOnce()
  // Alone: there is no session to leave.
  expect(props.leave).not.toHaveBeenCalled()
})

test("raising the difficulty, confirmed, is the run's: said to it once, and the run is neither left nor resumed", () => {
  const { game, props, click, confirm } = pause({ raise: DIFFICULTIES.hard })

  click("AUGMENTER LA DIFFICULTÉ")
  expect(props.onRaiseDifficulty).not.toHaveBeenCalled()

  confirm()
  expect(props.onRaiseDifficulty).toHaveBeenCalledOnce()
  expect(game.abandonRun).not.toHaveBeenCalled()
  expect(props.resume).not.toHaveBeenCalled()
})

test("quitting a session's run leaves the session with it, and its pause says the run goes on", () => {
  const { game, props, click, confirm } = pause({ inSession: true })

  expect(document.body.textContent).toContain("La partie continue")

  click("QUITTER")
  confirm()
  expect(game.abandonRun).toHaveBeenCalledOnce()
  expect(props.leave).toHaveBeenCalledOnce()
})

test("on a touch screen, changing the view goes back to the run at once", () => {
  fingers.touch = true
  const { game, props, click } = pause()

  click("CHANGER DE VUE")
  expect(game.toggleView).toHaveBeenCalledOnce()
  expect(props.resume).toHaveBeenCalledOnce()
})
