// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { PRESTIGE_READY, Vitals } from "@/ui/components/vitals"
import { formatNumber } from "@/ui/screens/hud-format"

type Standing = NonNullable<Parameters<typeof Vitals>[0]["standing"]>

const mount = (standing?: Standing, portrait?: string) =>
  renderElement(<Vitals name="Soldat" health={{ current: 100, max: 100 }} standing={standing} portrait={portrait} />)

describe("the player card", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("shows the soldier of the game without a portrait, and the one of the player in the look they wear", () => {
    rendered = mount()
    expect(rendered.container.querySelector(".vitals__head")!.getAttribute("src")).toBe("/assets/ui/hud/soldier.webp")
    rendered.unmount()

    rendered = mount(undefined, "/api/portraits/42.png?v=1")
    const head = rendered.container.querySelector<HTMLImageElement>(".vitals__head")!
    expect(head.getAttribute("src")).toBe("/api/portraits/42.png?v=1")

    // A portrait that cannot be read gives the soldier back.
    act(() => head.dispatchEvent(new Event("error")))
    expect(rendered.container.querySelector(".vitals__head")!.getAttribute("src")).toBe("/assets/ui/hud/soldier.webp")
  })

  it("shows nothing of the standing without a profile", () => {
    rendered = mount()
    expect(rendered.container.querySelector(".vitals__standing")).toBeNull()
  })

  it("puts the level on the frame of the card and the XP of the level beside it, read as one line", () => {
    rendered = mount({ level: 7, prestige: 1, into: 1200, needed: 1700, ready: false })
    const row = rendered.container.querySelector('[role="progressbar"]')!

    expect(row.getAttribute("aria-label")).toBe("Niveau 7, expérience du niveau")
    expect(row.getAttribute("aria-valuenow")).toBe("1200")
    expect(row.getAttribute("aria-valuemax")).toBe("1700")

    // The badge sits on the frame: out of the plate by the straddle, not in the flow of the row.
    const level = row.querySelector(".vitals__level")!
    expect(level.textContent).toBe("7")
    expect(level.className).toContain("hud-figure")
    expect(level.getAttribute("aria-hidden")).toBe("true")
    expect(row.querySelector(".vitals__xp-fill")!.getAttribute("style")).toContain("70.58")
    expect(row.textContent).toBe(`7${row.querySelector(".hud-figure:not(.vitals__level)")!.textContent}`)
    expect(row.textContent).toContain(`${formatNumber(1200)} / ${formatNumber(1700)}`)
    expect(row.textContent).toContain("XP")
  })

  it("says « PRESTIGE PRÊT » at the last level, the level still on the frame", () => {
    rendered = mount({ level: 50, prestige: 0, into: 900, needed: 0, ready: true })

    const row = rendered.container.querySelector(".vitals__standing")!
    expect(row.textContent).toContain(PRESTIGE_READY)
    expect(row.querySelector(".vitals__level")!.textContent).toBe("50")
    expect(rendered.container.querySelector('[role="progressbar"]')).toBeNull()
  })
})
