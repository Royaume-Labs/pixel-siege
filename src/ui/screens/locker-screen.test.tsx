// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { LockerScreen } from "@/ui/screens/locker-screen"
import { button, classes, click, dialog, mount, settle, tiles, title, way } from "@/ui/screens/locker-fixture"

describe("LockerScreen", () => {
  const tab = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="radio"]')].find((radio) => radio.textContent === label)!
  const names = () =>
    [...document.querySelectorAll<HTMLElement>('[aria-label="Apparences"] button')].map((line) => line.querySelector(".attachment-choice__name")!.textContent)

  it("offers no finish of a shot on a blade: the skins alone under their heading", async () => {
    const { container } = await mount(
      {},
      {
        classes: [
          {
            ...classes()[0]!,
            main: {
              id: "axe",
              rarity: 0,
              tunes: {},
            },
          },
          null,
          null,
        ],
      },
    )
    click(way(tiles(container)[0]!))
    await settle()
    click(way(tiles()[0]!))
    await settle()
    click(tab("APPARENCES"))

    expect([...document.querySelectorAll<HTMLElement>('[aria-label="Apparences"] p')].map((heading) => heading.textContent)).toEqual(["Skin"])
    expect(names()).not.toContain("Aucune")
  })

  it("offers the prestige on the classes once the last level is reached, asking first, and saying what comes back and what stays", async () => {
    const { prestige, container } = await mount({}, { level: 50, ready: true })

    expect(button("PRESTIGE", container)).toBeDefined()
    click(button("PRESTIGE", container))
    expect(dialog().textContent).toContain("les armes, les mods et les difficultés sont à débloquer de nouveau")
    expect(dialog().textContent).toContain("Votre rang, vos skins, vos classes et vos cosmétiques restent")
    click(button("PRESTIGE", dialog()))
    expect(prestige).toHaveBeenCalledTimes(1)
  })

  it("says that there is no profile rather than showing a class", () => {
    const shown = renderElement(<LockerScreen account={null} onWear={() => {}} onBack={() => {}} />)

    expect(title()).toBe("CASIER")
    expect(shown.container.querySelector('[role="status"]')!.textContent).toBe("Profil indisponible.")
  })
})
