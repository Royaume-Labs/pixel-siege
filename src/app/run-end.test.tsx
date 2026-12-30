// @vitest-environment jsdom
import { act } from "react"
import { afterEach, expect, test, vi } from "vitest"
import type { HudProgress } from "@/shared/types/hud"
import { renderElement } from "@/ui/test-helpers/render-element"
import { formatNumber, formatTime } from "@/ui/screens/hud-format"
import { MAP_SEED } from "@/app/menu-data"
import { RunEnd, type RunEndProps } from "@/app/run-end"

const RUN: HudProgress = {
  wave: 3,
  waveCount: 500,
  score: 1200,
  kills: 40,
  ownKills: 12,
  remaining: 60,
  difficulty: "NORMAL",
  seed: "graine",
  victory: false,
  mods: [],
  offer: [],
  notice: null,
  announcement: null,
  boss: null,
  breakSeconds: null,
  chests: [],
  enemies: [],
}

let rendered: ReturnType<typeof renderElement> | null = null

afterEach(() => {
  rendered?.unmount()
  rendered = null
})

function end(over: Partial<RunEndProps> = {}) {
  const game = { time: 42, returnToMenu: vi.fn() } as unknown as RunEndProps["game"]
  const props: RunEndProps = {
    game,
    run: RUN,
    inSession: false,
    standing: undefined,
    classOffer: null,
    onClassOffer: vi.fn(),
    replay: vi.fn(),
    leave: vi.fn(),
    ...over,
  }
  rendered = renderElement(<RunEnd {...props} />)
  const click = (text: string) => act(() => [...document.querySelectorAll("button")].find((button) => button.textContent === text)!.click())
  return { ...rendered, game, props, click }
}

test("says the result of a run alone: its wave, its kills, its score, its time", () => {
  const { container } = end()

  expect(container.textContent).toContain("DÉFAITE")
  expect(container.textContent).toContain(`3 / ${formatNumber(500)}`)
  expect(container.textContent).toContain(formatNumber(40))
  expect(container.textContent).not.toContain("Éliminations de l’escouade")
  expect(container.textContent).toContain(formatTime(42))
})

test("says the kills of the player apart from the squad's in a session", () => {
  const { container } = end({ inSession: true })

  expect(container.textContent).toContain(formatNumber(12))
  expect(container.textContent).toContain("Éliminations de l’escouade")
})

test("playing again starts over on foot alone, and a session goes back to its lobby", () => {
  const alone = end()
  alone.click("REJOUER")
  expect(alone.props.replay).toHaveBeenCalledWith(false, MAP_SEED)
  alone.unmount()

  const squad = end({ inSession: true })
  squad.click("REJOUER")
  expect(squad.props.replay).toHaveBeenCalledWith(true, MAP_SEED)
})

test("the way to the home leaves a session with the run, and nothing alone", () => {
  const alone = end()
  alone.click("MENU PRINCIPAL")
  expect(alone.game.returnToMenu).toHaveBeenCalledOnce()
  expect(alone.props.leave).not.toHaveBeenCalled()
  alone.unmount()

  const squad = end({ inSession: true })
  squad.click("MENU PRINCIPAL")
  expect(squad.game.returnToMenu).toHaveBeenCalledOnce()
  expect(squad.props.leave).toHaveBeenCalledOnce()
})

test("a run the game published nothing of ends at no wave, lost", () => {
  const { container } = end({ run: undefined })

  expect(container.textContent).toContain("DÉFAITE")
  expect(container.textContent).toContain("0 / 0")
})
