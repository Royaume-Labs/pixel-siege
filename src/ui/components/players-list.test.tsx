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
const down = {
  seat: 1,
  name: "Joueur 2",
  health: { current: 0, max: 100 },
  state: "down" as const,
}
const out = {
  seat: 2,
  name: "Joueur 3",
  health: { current: 0, max: 100 },
  state: "out" as const,
}

describe("PlayersList", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("says the wave, then a line a player: their name, their level and their kills when known, their health, and what ails them", () => {
    rendered = renderElement(<PlayersList players={[up, down, out]} wave={3} waveCount={500} />)
    const list = rendered.container.querySelector('[aria-label="Joueurs de la partie"]')!

    expect(list.textContent).toContain("Vague 3")
    expect(list.textContent).toContain("500")
    const lines = [...list.querySelectorAll("li")]
    expect(lines).toHaveLength(3)

    expect(lines[0]!.textContent).toContain("Gaëtan H")
    expect(lines[0]!.textContent).toContain("27")
    expect(lines[0]!.textContent).toContain("12 élim.")
    expect(lines[0]!.querySelector('[role="meter"]')!.getAttribute("aria-valuenow")).toBe("80")
    expect(lines[0]!.textContent).not.toContain("À terre")

    expect(lines[1]!.textContent).toContain("Joueur 2")
    expect(lines[1]!.textContent).toContain("À terre, attend une réanimation")
    expect(lines[1]!.textContent).not.toContain("élim.")

    expect(lines[2]!.textContent).toContain("Hors de la partie")
  })

  it("names a player once, and seats apart two of the same name", () => {
    rendered = renderElement(<PlayersList players={[up, { ...up, seat: 1 }]} wave={1} waveCount={500} />)

    expect(rendered.container.querySelectorAll("li")).toHaveLength(2)
  })
})
