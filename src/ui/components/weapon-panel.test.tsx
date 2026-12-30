// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WeaponPanel } from "@/ui/components/weapon-panel"

const PISTOL = {
  id: "pistol",
  name: "PIOCHE-9",
  type: "PISTOLET",
  model: "pistol",
  rarity: { name: "COMMUN", color: "#cfc7e6" },
  magazine: 12,
  reserve: 0,
  skin: "base",
  tunes: {},
  tuneLevels: 1,
}

const RIFLE = { ...PISTOL, name: "PULSE-R", model: "m4a1", magazine: 30, reserve: 120 }

describe("WeaponPanel", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(items: (typeof PISTOL | null)[], activeSlot: number) {
    rendered = renderElement(<WeaponPanel items={items} activeSlot={activeSlot} />)
    return rendered.container.querySelectorAll<HTMLElement>(".weapon")
  }

  it("puts the weapon in hand in the big frame on the left, the other slot small on its right", () => {
    const [main, side] = render([null, PISTOL], 1)

    expect(main!.getAttribute("aria-label")).toBe("PIOCHE-9")
    expect(main!.getAttribute("aria-current")).toBe("true")
    expect(main!.querySelector(".weapon__key")!.textContent).toBe("2")
    expect(side!.getAttribute("aria-label")).toBe("vide")
    expect(side!.querySelector(".weapon__key")!.textContent).toBe("1")
  })

  it("keeps the first slot in the big frame when it is the one in hand", () => {
    const [main, side] = render([RIFLE, PISTOL], 0)

    expect(main!.getAttribute("aria-label")).toBe("PULSE-R")
    expect(main!.querySelector(".weapon__key")!.textContent).toBe("1")
    expect(side!.getAttribute("aria-label")).toBe("PIOCHE-9")
    expect(side!.querySelector(".weapon__key")!.textContent).toBe("2")
  })

  it("swaps the frames when the player changes weapon", () => {
    const [rifle] = render([RIFLE, PISTOL], 0)
    expect(rifle!.getAttribute("aria-label")).toBe("PULSE-R")

    rendered!.unmount()
    const [pistol] = render([RIFLE, PISTOL], 1)
    expect(pistol!.getAttribute("aria-label")).toBe("PIOCHE-9")
  })

  it("shows a zero reserve as 0 instead of hiding the counter", () => {
    const [main] = render([null, PISTOL], 1)

    expect(main!.querySelector(".weapon__ammo")!.textContent).toBe("12 / 0")
  })
})
