// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { blockZoom } from "@/ui/hooks/use-touch-screen"

const touch = (target: Element, type: string, fingers = 1) => {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, "touches", {
    value: { length: fingers },
  })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

describe("blockZoom", () => {
  it("stops taps on the controls and pinches, leaves the menus usable", () => {
    document.body.innerHTML = '<div class="touch-controls"><button></button></div><a></a>'
    const fire = document.querySelector("button")!
    const link = document.querySelector("a")!
    const stop = blockZoom(document)

    expect(touch(fire, "touchstart")).toBe(true)
    // A menu needs its taps to click.
    expect(touch(link, "touchstart")).toBe(false)
    expect(touch(link, "touchmove")).toBe(false)
    expect(touch(link, "touchmove", 2)).toBe(true)
    expect(touch(link, "gesturestart")).toBe(true)

    stop()
    expect(touch(fire, "touchstart")).toBe(false)
  })
})
