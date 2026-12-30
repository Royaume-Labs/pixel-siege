// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { EndScreen } from "@/ui/screens/end-screen"

const result = { victory: false, wave: 4, waveCount: 500, score: 120, kills: 30, time: 95 }

const click = (container: HTMLElement, text: string) =>
  act(() => [...container.querySelectorAll("button")].find((button) => button.textContent === text)!.click())

describe("the class at the end of a run", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("asks once, with the weapon and what is lost", () => {
    const answer = vi.fn()
    rendered = renderElement(
      <EndScreen result={result} classOffer={{ weapon: "M4A1", className: "Classe 1" }} onClassOffer={answer} onReplay={() => {}} onMenu={() => {}} />,
    )

    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("REMPLACER L’ARME DE LA CLASSE ?")
    expect(dialog.textContent).toContain("M4A1 prend la place de l’arme principale de « Classe 1 ». Les niveaux de l’arme actuelle sont perdus.")

    click(dialog as HTMLElement, "REMPLACER")
    expect(answer).toHaveBeenLastCalledWith(true)
    click(dialog as HTMLElement, "ANNULER")
    expect(answer).toHaveBeenLastCalledWith(false)
  })

  it("asks nothing without a weapon to take", () => {
    rendered = renderElement(<EndScreen result={result} onReplay={() => {}} onMenu={() => {}} />)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
})
