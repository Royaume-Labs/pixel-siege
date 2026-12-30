// @vitest-environment jsdom
import { act, useEffect } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import type { HudUpdate } from "@/shared/types/hud"
import { GAME_STATES, type GameState } from "@/game/core/constants"
import { saveBestScore } from "@/ui/hooks/use-best-scores"
import { saveChapterProgress } from "@/ui/hooks/use-chapter-progress"
import { useProgressReport } from "@/ui/hooks/use-chapter-stats"
import { useRunRecords } from "@/app/use-run-records"

vi.mock("@/ui/hooks/use-best-scores", () => ({ saveBestScore: vi.fn() }))
vi.mock("@/ui/hooks/use-chapter-progress", () => ({ saveChapterProgress: vi.fn() }))
vi.mock("@/ui/hooks/use-chapter-stats", () => ({ useProgressReport: vi.fn() }))
vi.mock("@/ui/screens/stats-wording", () => ({ standingLine: vi.fn(() => "Parmi les premiers") }))

const run = { wave: 3, score: 1200, victory: false } as NonNullable<HudUpdate["run"]>

let standing: string | undefined

function Page({ state, live }: { state: GameState; live: HudUpdate | null }) {
  const said = useRunRecords(state, live, "hard")
  useEffect(() => {
    standing = said
  }, [said])
  return null
}

afterEach(() => vi.clearAllMocks())

test("a run writes its best score and its wave once it ends, and says where the player stands", () => {
  vi.mocked(useProgressReport).mockReturnValue({} as never)
  const root = createRoot(document.createElement("div"))
  const show = (state: GameState, victory: boolean) =>
    act(() => {
      root.render(
        <Page
          state={state}
          live={
            {
              run: { ...run, victory },
            } as HudUpdate
          }
        />,
      )
    })

  show(GAME_STATES.PLAYING, false)
  expect(saveBestScore).not.toHaveBeenCalled()

  show(GAME_STATES.END, false)
  expect(saveBestScore).toHaveBeenCalledWith("hard", 1200)
  expect(saveChapterProgress).toHaveBeenCalledWith(3, false)

  show(GAME_STATES.END, true)
  expect(saveChapterProgress).toHaveBeenLastCalledWith(3, true)

  // Said from what the server counted of the wave, once it ended.
  expect(standing).toBe("Parmi les premiers")
  act(() => root.unmount())
})

test("no run, no wave reached: nothing is written and no standing is said", () => {
  vi.mocked(useProgressReport).mockReturnValue(null)
  const root = createRoot(document.createElement("div"))

  act(() => root.render(<Page state={GAME_STATES.MENU} live={null} />))

  expect(saveBestScore).not.toHaveBeenCalled()
  expect(saveChapterProgress).not.toHaveBeenCalled()
  expect(standing).toBeUndefined()
  act(() => root.unmount())
})
