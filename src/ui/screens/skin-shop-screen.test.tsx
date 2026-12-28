// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { SkinShopScreen } from "@/ui/screens/skin-shop-screen"

describe("SkinShopScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("tries a universal skin on another weapon, and buys on a second click", async () => {
    const show = vi.fn(async () => {})
    const buy = vi.fn(async () => "paid" as const)
    rendered = renderElement(
      <SkinShopScreen
        account={{
          currency: "roy",
          balance: 9000,
          owned: [],
          equipped: {},
        }}
        createPreview={() => ({
          show,
          dispose: () => {},
        })}
        onBuy={buy}
        onWear={() => {}}
        onRefresh={async () => {}}
        onBack={() => {}}
      />,
    )
    const click = (text: string) => act(() => [...document.querySelectorAll("button")].find((button) => button.textContent!.startsWith(text))!.click())

    click("Sakura")
    expect(document.body.textContent).toContain("Toutes les armes")
    expect(show).toHaveBeenLastCalledWith("rifle", "sakura")
    click("CHANGER")
    expect(show).toHaveBeenLastCalledWith("heavy-assault-rifle", "sakura")
    click("ACHETER")
    expect(buy).not.toHaveBeenCalled()
    await act(async () => {
      ;[...document.querySelectorAll('[role="dialog"] button')]
        .find((button) => button.textContent === "ACHETER")!
        .dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })
    expect(buy).toHaveBeenCalledWith("rifle", "sakura")
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Achat réussi")
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Sakura")
  })
})
