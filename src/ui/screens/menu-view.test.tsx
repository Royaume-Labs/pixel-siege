// @vitest-environment jsdom
import { act } from "react"
import { expect, test, vi } from "vitest"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { renderElement } from "@/ui/test-helpers/render-element"
import { MenuScreen } from "@/ui/screens/menu-screen"

const views: string[] = []

test("the menu tells the page it opens: the panorama of the page knows when the casier is open", () => {
  const rendered = renderElement(
    <MenuScreen
      profile={{ name: "Soldat", avatarUrl: "", roy: null } as never}
      difficulties={[]}
      onPlay={() => {}}
      settings={DEFAULT_SETTINGS}
      onSettingsChange={() => {}}
      onViewChange={(view) => views.push(view)}
      shop={
        {
          weapons: { account: null },
          character: { account: null },
        } as never
      }
      locker={{
        account: null,
        onWear: () => {},
      }}
      wardrobe={{ account: null } as never}
      savedWardrobe={
        {
          look: {},
        } as never
      }
      onWardrobeChange={() => {}}
    />,
  )
  const casier = [...rendered.container.querySelectorAll("button")].find((button) => button.textContent === "CASIER")!

  expect(views).toEqual(["home"])
  act(() => casier.click())
  expect(views.at(-1)).toBe("locker")
  expect(rendered.container.textContent).toContain("Vos classes")

  const back = rendered.container.querySelector<HTMLButtonElement>('[aria-label="Accueil"]')!
  act(() => back.click())
  expect(views.at(-1)).toBe("home")
  rendered.unmount()
})
