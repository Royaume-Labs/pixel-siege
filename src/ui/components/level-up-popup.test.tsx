// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { LevelUpPopup } from "@/ui/components/level-up-popup"
import { levelUpLines, NOTHING_OPENED, unlocksOfLevel } from "@/ui/screens/level-up-wording"

describe("a level passed", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  it("says the level, and what it opens, weapon for weapon", () => {
    const lines = levelUpLines(unlocksOfLevel(10))
    expect(lines).toEqual([
      "Armes : VECTOR",
      "Mods : NOYAU DE BOUCLIER",
      "Réglages : CADENCE DE TIR",
      "Accessoires : Canon renforcé",
      "Difficultés : DIFFICILE",
      "Ouvre le deuxième slot de classe",
    ])
    expect(levelUpLines(unlocksOfLevel(14))).toEqual(["Armes : AK-47", "Mods : RÉGÉNÉRATION", "Ouvre la forge"])
    expect(levelUpLines(unlocksOfLevel(31))).toEqual([])
    expect(levelUpLines(unlocksOfLevel(10))).toContain("Ouvre le deuxième slot de classe")
    expect(levelUpLines(unlocksOfLevel(20))).toContain("Ouvre le troisième slot de classe")

    // A feature the game does not hold is passed over in silence: nothing is promised.
    expect(levelUpLines(unlocksOfLevel(1))).toEqual(["Armes : REMINGTON 870, P226"])
    expect(levelUpLines(unlocksOfLevel(25))).toEqual([])
    expect(levelUpLines(unlocksOfLevel(30))).toEqual(["Armes : M95"])
    expect(levelUpLines(unlocksOfLevel(35))).toEqual(["Armes : M82"])
    expect(levelUpLines(unlocksOfLevel(40))).toEqual([])
    expect(levelUpLines(unlocksOfLevel(45))).toEqual([])
    expect(levelUpLines(unlocksOfLevel(5))).toEqual(["Armes : SCAR-H", "Accessoires : Canon court"])

    // The attachments a level opens are said with the rest.
    expect(levelUpLines(unlocksOfLevel(2))).toEqual(["Armes : USP-S", "Accessoires : Laser", "Ouvre les trousses de soin à la station"])
    expect(levelUpLines(unlocksOfLevel(4))).toEqual(["Armes : MACHETTE", "Accessoires : Lampe tactique", "Ouvre le renouvellement de l’armurerie"])

    rendered = renderElement(<LevelUpPopup level={7} onClose={() => {}} />)
    expect(rendered.container.textContent).toContain("NIVEAU 7")
    expect(rendered.container.textContent).toContain("Armes : SPAS-12")
    expect(rendered.container.textContent).toContain("Réglages : PRÉCISION")
  })

  it("says that a level opens nothing, and leaves by itself or when closed", () => {
    vi.useFakeTimers()
    const close = vi.fn()
    rendered = renderElement(<LevelUpPopup level={31} onClose={close} />)

    expect(rendered.container.textContent).toContain(NOTHING_OPENED)
    act(() => vi.advanceTimersByTime(5000))
    expect(close).toHaveBeenCalledTimes(1)

    act(() => [...rendered!.container.querySelectorAll("button")].find((button) => button.getAttribute("aria-label") === "Fermer")!.click())
    expect(close).toHaveBeenCalledTimes(2)
  })
})
