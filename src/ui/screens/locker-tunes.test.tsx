// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest"
import { tunePrice } from "@/game/data/pricing"
import { tuneCeiling, tunesOfWeapon } from "@/ui/screens/locker-wording"
import { button, classes, click, dialog, mount, openWeapon, settle, tiles, unmountLocker, way } from "@/ui/screens/locker-fixture"

describe("LockerScreen, the workbench", () => {
  it("shows the weapon on the stage, still, and the workbench in three columns: the characteristics on the left, the card of the one chosen on the right", async () => {
    const { weapon, turn, container } = await mount()
    click(way(tiles(container)[0]!))
    await settle()
    click(way(tiles()[0]!))
    await settle()

    expect(container.querySelector(".wardrobe__canvas")!.getAttribute("aria-label")).toBe("Aperçu de l’arme, à faire tourner en glissant")
    // Still: nothing turns by itself, only the drag does; one canvas for the page.
    expect(weapon).toHaveBeenLastCalledWith("smg", "base", {})
    expect(turn).not.toHaveBeenCalled()
    expect(container.querySelectorAll("canvas")).toHaveLength(1)
    expect(document.querySelector(".wardrobe__stage img")).toBeNull()

    // The three columns of the attachments, on the workbench too.
    expect(document.querySelector(".weapon-page--columns")).not.toBeNull()
    const card = document.querySelector<HTMLElement>('[aria-label="Arme"]')!
    expect(card.textContent).toContain("MITRAILLETTE")
    expect(card.querySelector(".skin-shop__rarity")!.textContent).toBe("RARE")
    expect(card.textContent).toContain("DÉGÂTS 2 / 3")
    expect(card.textContent).toContain("Cadence et mobilité : 13 dégâts par tir, 882 tirs par minute, 32 balles.")

    // A line a characteristic: its four pips, its name, the price of the next level or the level that opens it.
    const lines = [...document.querySelectorAll<HTMLElement>(".attachment-choice--tune")]
    const names = lines.map((line) => line.querySelector(".attachment-choice__name")!.textContent)

    expect(names).toEqual(["DÉGÂTS", "PRÉCISION", "CHARGEUR", "CADENCE DE TIR", "RECHARGEMENT", "PERÇANT"])
    expect(tunesOfWeapon("smg")).toHaveLength(names.length)
    expect(lines.every((line) => line.querySelector('[role="img"]')!.getAttribute("aria-label")!.endsWith("sur 4"))).toBe(true)
    expect(lines[0]!.querySelector('[role="img"]')!.getAttribute("aria-label")).toBe("Niveau 2 sur 4")
    expect(lines[0]!.querySelector(".attachment-choice__state")!.textContent).toBe(String(tunePrice("damage", { id: "smg", rarity: 2 }, 1)) + " ROY")
    // Piercing opens at 19: shut, with the padlock and its level.
    expect(lines[5]!.querySelector(".wardrobe__lock")).not.toBeNull()
    expect(lines[5]!.textContent).toContain("Niveau 19")
    expect(lines[5]!.dataset.locked).toBe("true")

    // The first is chosen by default; its card says what the next level changes.
    expect(lines[0]!.getAttribute("aria-pressed")).toBe("true")
    const chosen = document.querySelector<HTMLElement>('[aria-label="Réglage"]')!
    expect(chosen.textContent).toContain("DÉGÂTS")
    expect(chosen.textContent).toContain("Niveau 2 sur 3")
    expect(chosen.textContent).toContain("Maintenant16 dégâts")
    expect(chosen.textContent).toContain("Suivant18 dégâts")
    expect(chosen.querySelector(".attachment-card__buy .buy-for__amount")!.textContent).toBe(String(tunePrice("damage", { id: "smg", rarity: 2 }, 1)))
    expect(document.querySelector(".weapon-page__stats")).toBeNull()
  })

  it("chooses a characteristic on the list, and its card says what waits for it: the lock and its level, no way to buy", async () => {
    await openWeapon()
    const lines = [...document.querySelectorAll<HTMLElement>(".attachment-choice--tune")]
    click(lines[5]!)

    expect(lines[5]!.getAttribute("aria-pressed")).toBe("true")
    expect(lines[0]!.getAttribute("aria-pressed")).toBe("false")
    const chosen = document.querySelector<HTMLElement>('[aria-label="Réglage"]')!
    expect(chosen.textContent).toContain("PERÇANT")
    expect(chosen.querySelector(".wardrobe__lock")).not.toBeNull()
    expect(chosen.textContent).toContain("Niveau 19")
    expect(chosen.querySelector(".attachment-card__buy")).toBeNull()
  })

  it("buys one level through the dialog, and sends the class, the weapon and the characteristic", async () => {
    const buy = vi.fn(async () => "paid" as const)
    await openWeapon("main", { onBuyTune: buy })
    click(document.querySelector<HTMLButtonElement>(".attachment-card__buy")!)

    expect(buy).not.toHaveBeenCalled()
    expect(dialog().textContent).toContain("Acheter ce réglage ?")
    expect(dialog().textContent).toContain("DÉGÂTS · niveau 3 · MP5")
    click(button("ACHETER", dialog()))
    await settle()

    expect(buy).toHaveBeenCalledWith({ slot: 1, weapon: "main", stat: "damage" })
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Achat réussi")
  })

  it("says a refusal of the workbench in French", async () => {
    const buy = vi.fn(async () => "maxed" as const)
    await openWeapon("main", { onBuyTune: buy })
    click(document.querySelector<HTMLButtonElement>(".attachment-card__buy")!)
    click(button("ACHETER", dialog()))
    await settle()

    expect(document.querySelector(".weapon-page [role='status']")!.textContent).toContain("Cette arme a atteint son niveau maximum sur ce réglage.")
    unmountLocker()

    const short = vi.fn(async () => "insufficient" as const)
    await openWeapon("main", { onBuyTune: short })
    click(document.querySelector<HTMLButtonElement>(".attachment-card__buy")!)
    click(button("ACHETER", dialog()))
    await settle()

    expect(document.querySelector(".weapon-page [role='status']")!.textContent).toContain("Pas assez de ROY.")
  })

  it("says on the card what a level bought changed: the level and the figures to come", async () => {
    const buy = vi.fn(async () => "paid" as const)
    await openWeapon("main", { onBuyTune: buy })
    const chosen = () => document.querySelector<HTMLElement>('[aria-label="Réglage"]')!
    expect(chosen().textContent).toContain("Niveau 2 sur 3")
    expect(chosen().textContent).toContain("Suivant18 dégâts")

    // The profile is read again after the purchase: the level is on the weapon.
    unmountLocker()
    await openWeapon("main", {}, { classes: classes({ damage: 3 }) })

    expect(chosen().textContent).toContain("Niveau 3 sur 3")
    // The last level its rarity opens: nothing more to show, the ceiling said as the station says it.
    expect(chosen().textContent).toContain(tuneCeiling(2))
    expect(chosen().textContent).not.toContain("Suivant")
    expect(chosen().querySelector(".attachment-card__buy")).toBeNull()
  })
})
