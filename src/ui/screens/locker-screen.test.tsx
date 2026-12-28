// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { renderElement } from "@/ui/test-helpers/render-element"
import { LockerScreen, SHOWN_MS } from "@/ui/screens/locker-screen"

describe("LockerScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.useRealTimers()
  })

  it("dresses every weapon, showing one after the other", () => {
    vi.useFakeTimers()
    const show = vi.fn(async () => {})
    const wear = vi.fn()
    rendered = renderElement(
      <LockerScreen
        account={{
          currency: "test",
          balance: 0,
          owned: ["*:sakura", "rifle:roi-debene"],
          equipped: {},
        }}
        createPreview={() => ({
          show,
          dispose: () => {},
        })}
        onWear={wear}
        onBack={() => {}}
      />,
    )
    const click = (text: string) =>
      act(() => [...rendered!.container.querySelectorAll("button")].find((button) => button.textContent!.startsWith(text))!.click())

    click("APPLIQUER À TOUTES")
    // A skin of one weapon cannot go on all of them.
    expect(rendered.container.textContent).not.toContain("Roi d'Ébène")
    click("Sakura")
    expect(wear).toHaveBeenCalledWith("*", "sakura")
    expect(show).toHaveBeenLastCalledWith("rifle", "sakura")
    act(() => vi.advanceTimersByTime(SHOWN_MS))
    expect(show).toHaveBeenLastCalledWith("heavy-assault-rifle", "sakura")
  })

  it("goes from one weapon to the next without going back to the list", () => {
    const show = vi.fn(async () => {})
    rendered = renderElement(
      <LockerScreen
        account={{
          currency: "test",
          balance: 0,
          owned: [],
          equipped: {},
        }}
        createPreview={() => ({
          show,
          dispose: () => {},
        })}
        onWear={() => {}}
        onBack={() => {}}
      />,
    )
    const click = (element: Element) => act(() => (element as HTMLElement).click())
    const weapons = Object.keys(KINGDOM_ARMS)
    const cards = [...rendered.container.querySelectorAll(".skin-shop__weapons .ui-card")]

    click(cards[1]!)
    expect(show).toHaveBeenLastCalledWith(weapons[0], "base")
    click([...rendered.container.querySelectorAll("button")].find((button) => button.textContent === "SUIVANT")!)
    expect(show).toHaveBeenLastCalledWith(weapons[1], "base")
    click([...rendered.container.querySelectorAll("button")].find((button) => button.textContent === "PRÉCÉDENT")!)
    expect(show).toHaveBeenLastCalledWith(weapons[0], "base")
  })
})
