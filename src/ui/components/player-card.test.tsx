// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { PlayerCard } from "@/ui/components/player-card"
import { XpLine } from "@/ui/components/xp-line"
import { PRESTIGE_READY } from "@/ui/components/vitals"
import { formatNumber } from "@/ui/screens/hud-format"

const standing = { level: 27, prestige: 0, into: 1200, needed: 1700, ready: false }

describe("the player's card", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("has its places: the portrait, the name, the experience's line, the ROY and the level, in a column of a fixed width", () => {
    rendered = renderElement(<PlayerCard name="Gaëtan" avatarUrl="/a.png" roy={293703} standing={standing} />)
    const card = rendered.container.querySelector(".top-nav__profile")!
    const column = card.querySelector("div")!

    expect(card.querySelector("img")!.getAttribute("src")).toBe("/a.png")
    expect(column.className).toContain("w-200")
    expect(column.querySelector("p")!.textContent).toBe("Gaëtan")
    expect(card.textContent).toContain(`${formatNumber(293703)} ROY`)
    expect(card.textContent).toContain("Niveau 27")
    // No native element, no frame on the line: the accent on a dark line.
    const line = card.querySelector('[role="progressbar"]')!
    expect(line.tagName).toBe("SPAN")
    expect(line.className).not.toContain("border")
    expect(line.getAttribute("aria-valuenow")).toBe("1200")
    expect(line.firstElementChild!.getAttribute("style")).toContain("70.58")
  })

  it("keeps its shape without a standing, and says the prestige is ready at the last level", () => {
    rendered = renderElement(<PlayerCard name="Gaëtan" avatarUrl="/a.png" roy={null} />)
    expect(rendered.container.querySelector('[role="progressbar"]')).toBeNull()
    expect(rendered.container.textContent).not.toContain("Niveau")
    rendered.unmount()

    rendered = renderElement(<XpLine standing={{ ...standing, level: 50, needed: 0, ready: true }} />)
    expect(rendered.container.textContent).toBe(PRESTIGE_READY)
  })
})
