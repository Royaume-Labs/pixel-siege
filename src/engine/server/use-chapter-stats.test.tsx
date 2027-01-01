// @vitest-environment jsdom
import { act, useEffect } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { useChapterStats, useProgressReport } from "@/engine/server/use-chapter-stats"

const STATS = {
  players: 1000,
  completed: 3,
  waves: [
    [1, 1000],
    [5, 400],
    [30, 40],
  ],
}

/** What the page says of the statistics once the route answered. */
let held: {
  read: ReturnType<typeof useChapterStats>
  reported: ReturnType<typeof useProgressReport>
} | null = null

const Page = ({ wave = 0 }: { wave?: number }) => {
  const read = useChapterStats()
  const reported = useProgressReport(wave)
  useEffect(() => {
    held = { read, reported }
  })
  return null
}

/** Shows the page under `answer`, and lets the route answer. */
const shown = async (answer: string, wave?: number) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(answer, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    ),
  )
  const root = createRoot(document.createElement("div"))
  await act(async () => {
    root.render(<Page wave={wave} />)
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  const seen = held
  act(() => root.unmount())
  return seen
}

afterEach(() => {
  vi.unstubAllGlobals()
  held = null
})

test("the statistics of the chapter are shown as the route answers them, and an answer of another shape is as no answer", async () => {
  // An object of nothing, as a server of another version or a proxy answers: nothing is shown, and the page stands.
  expect(await shown("{}", 3)).toEqual({ read: null, reported: null })

  // The statistics themselves: read once for the page, and again for the wave under way.
  expect(await shown(JSON.stringify(STATS), 3)).toEqual({ read: STATS, reported: STATS })
  expect(await shown(JSON.stringify(STATS))).toEqual({ read: STATS, reported: null })
})
