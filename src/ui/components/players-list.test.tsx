// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { PlayersList } from "@/ui/components/players-list"

const up = {
  seat: 0,
  name: "Gaëtan H",
  level: 27,
  kills: 12,
  health: { current: 80, max: 100 },
  state: "up" as const,
}

describe("PlayersList", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("names a player once, and seats apart two of the same name", () => {
    rendered = renderElement(<PlayersList players={[up, { ...up, seat: 1 }]} wave={1} waveCount={500} />)

    expect(rendered.container.querySelectorAll("li")).toHaveLength(2)
  })
})
