// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { PRESTIGE_READY, Vitals } from "@/ui/components/vitals"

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

  it("says « PRESTIGE PRÊT » at the last level, the level still on the frame", () => {
    rendered = mount({ level: 50, prestige: 0, into: 900, needed: 0, ready: true })

    const row = rendered.container.querySelector(".vitals__standing")!
    expect(row.textContent).toContain(PRESTIGE_READY)
    expect(row.querySelector(".vitals__level")!.textContent).toBe("50")
    expect(rendered.container.querySelector('[role="progressbar"]')).toBeNull()
  })
})
