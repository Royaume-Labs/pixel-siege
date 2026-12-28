// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { BrandScene } from "@/ui/components/brand-scene"

describe("BrandScene", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("is kept from what is read", () => {
    rendered = renderElement(<BrandScene />)

    expect(rendered.container.querySelector(".brand-scene")!.getAttribute("aria-hidden")).toBe("true")
    expect(rendered.container.textContent).toBe("")
  })

  it("stops the walk of a shot zombie where it stands, and lets it go on once the brand is left", () => {
    rendered = renderElement(<BrandScene />)
    const zombie = rendered.container.querySelector(".brand-zombie--top-right")!
    const patrol = { pause: vi.fn(), play: vi.fn() }
    // jsdom runs no animation: the patrol is a stand-in.
    Object.defineProperty(zombie, "getAnimations", {
      value: () => [patrol],
      configurable: true,
    })
    const body = zombie.querySelector(".brand-zombie__body")!

    const animation = (type: string, animationName: string) => body.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { animationName }))

    animation("animationstart", "brand-rise")
    expect(patrol.pause).not.toHaveBeenCalled()
    expect(patrol.play).toHaveBeenCalledOnce()

    animation("animationstart", "brand-die")
    expect(patrol.pause).toHaveBeenCalledOnce()

    animation("animationstart", "brand-rise")
    expect(patrol.play).toHaveBeenCalledTimes(2)
  })
})
