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

describe("WeaponPanel", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const render = (items: (typeof PISTOL | null)[], activeSlot: number) => {
    rendered = renderElement(<WeaponPanel items={items} activeSlot={activeSlot} />)
    return rendered.container.querySelectorAll<HTMLElement>(".weapon")
  }

  it("shows a zero reserve as 0 instead of hiding the counter", () => {
    const [main] = render([null, PISTOL], 1)

    expect(main!.querySelector(".weapon__ammo")!.textContent).toBe("12 / 0")
  })
})
