// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { StationScreen } from "@/ui/screens/station-screen"

describe("StationScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const button = (text: string) => [...document.querySelectorAll("button")].find((entry) => entry.textContent === text) as HTMLButtonElement

  it("offers the next wave at the beacon, and nothing to buy", () => {
    const onCall = vi.fn()
    const onClose = vi.fn()
    const onBuy = vi.fn()
    rendered = renderElement(
      <StationScreen station={{ kind: "beacon", next: 12 }} credits={300} seconds={42} onBuy={onBuy} onCall={onCall} onClose={onClose} />,
    )

    expect(document.body.textContent).toContain("BALISE D’APPEL")
    expect(document.body.textContent).toContain("Vague 12 à l’appel, sinon dans 42 s")
    expect(document.body.textContent).not.toContain("ACHETER")
    expect(button("APPELER LA VAGUE")).toBeDefined()

    act(() => button("APPELER LA VAGUE").click())
    expect(onCall).toHaveBeenCalledOnce()
    expect(onBuy).not.toHaveBeenCalled()

    act(() => button("Fermer").click())
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("says the whole squad moves on when others play", () => {
    rendered = renderElement(
      <StationScreen station={{ kind: "beacon", next: 3 }} credits={null} seconds={null} multiplayer onBuy={() => {}} onCall={() => {}} onClose={() => {}} />,
    )

    expect(document.body.textContent).toContain("L’escouade entière passe à la vague suivante")
    expect(document.body.textContent).toContain("Vague 3 à l’appel")
  })

  it("still sells at the supply", () => {
    rendered = renderElement(
      <StationScreen
        station={{
          kind: "supply",
          offers: [{ id: "ammo", name: "MUNITIONS", detail: "", price: 40, image: "/assets/ui/stations/ammo.png", sold: null }],
        }}
        credits={300}
        seconds={10}
        onBuy={() => {}}
        onCall={() => {}}
        onClose={() => {}}
      />,
    )

    expect(document.body.textContent).toContain("RAVITAILLEMENT")
    expect(button("ACHETER")).toBeDefined()
    expect(button("APPELER LA VAGUE")).toBeUndefined()
  })
})
