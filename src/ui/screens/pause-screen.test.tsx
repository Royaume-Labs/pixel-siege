// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { PauseScreen, type PauseScreenProps } from "@/ui/screens/pause-screen"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"

describe("PauseScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function render(multiplayer = false, extra: Partial<PauseScreenProps> = {}) {
    const handlers = { onResume: vi.fn(), onQuit: vi.fn(), onChangeView: vi.fn() }
    rendered = renderElement(
      <PauseScreen
        run={{ wave: 2, waveCount: 10, difficulty: "NORMAL", score: 0, kills: 0, ownKills: 0 }}
        multiplayer={multiplayer}
        weapons={{
          items: [],
          activeSlot: 0,
        }}
        mods={[]}
        trophies={[{ id: "pistol", name: "PIOCHE-9", kills: 7500 }]}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
        {...handlers}
        {...extra}
      />,
    )
    return handlers
  }

  const button = (text: string) => [...document.querySelectorAll("button")].find((element) => element.textContent === text)
  const click = (text: string) => act(() => button(text)!.click())
  const confirm = () => act(() => document.querySelector('[role="dialog"] .ui-button--primary')!.dispatchEvent(new MouseEvent("click", { bubbles: true })))
  const escape = () =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
  const release = () =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape", bubbles: true }))
    })

  it("resumes once Escape is released", () => {
    const { onResume } = render()

    escape()
    expect(onResume).not.toHaveBeenCalled()
    release()

    expect(onResume).toHaveBeenCalledOnce()
  })

  it("ignores the release of the press that opened it", () => {
    const { onResume } = render()

    release()

    expect(onResume).not.toHaveBeenCalled()
  })

  it("leaves a page on Escape without resuming", () => {
    const { onResume } = render()

    act(() => (document.querySelector('[aria-label="Paramètres"]') as HTMLElement).click())
    escape()
    release()

    expect(document.body.textContent).toContain("QUITTER")
    expect(onResume).not.toHaveBeenCalled()
  })

  it("offers neither to give the run up nor to start it over, alone or in a squad", () => {
    for (const multiplayer of [false, true]) {
      render(multiplayer)

      expect(button("ABANDONNER")).toBeUndefined()
      expect(button("RECOMMENCER")).toBeUndefined()
      expect(button("QUITTER")).toBeDefined()

      rendered!.unmount()
      rendered = null
    }
  })

  it("closes the confirmation on Escape without resuming or quitting", () => {
    const { onResume, onQuit } = render()

    click("QUITTER")
    escape()
    release()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(onResume).not.toHaveBeenCalled()
    expect(onQuit).not.toHaveBeenCalled()
  })

  it("quits once confirmed, saying that the run stays saved", () => {
    const { onQuit } = render()

    click("QUITTER")
    expect(document.querySelector('[role="dialog"]')!.textContent).toContain("La partie reste enregistrée là où vous la laissez")
    expect(onQuit).not.toHaveBeenCalled()

    confirm()

    expect(onQuit).toHaveBeenCalledOnce()
  })

  it("opens the trophies from its own entry, which the inventory no longer holds", () => {
    const { onResume } = render()

    // The inventory: weapons and mods, and no way to the trophies.
    click("INVENTAIRE")
    expect([...document.querySelectorAll("button")].some((element) => element.textContent === "TROPHÉES")).toBe(false)
    escape()
    release()

    // The trophies: one a weapon, as their page shows them.
    expect(document.body.textContent).toContain("TROPHÉES")
    click("TROPHÉES")
    expect(document.body.textContent).toContain("Une coupe par arme, à force d’éliminations")
    expect(document.querySelector(".trophy")!.textContent).toContain("PIOCHE-9")

    escape()
    release()

    expect(document.querySelector(".trophy")).toBeNull()
    expect(onResume).not.toHaveBeenCalled()
  })

  it("offers to raise the difficulty, from the one under way to the next the level opens, and asks first", () => {
    const onRaiseDifficulty = vi.fn()
    render(false, { raise: DIFFICULTIES.hard, onRaiseDifficulty })

    // Its briefing says the step: the difficulty under way, then the next one.
    act(() => button("AUGMENTER LA DIFFICULTÉ")!.focus())
    expect(document.querySelector('[aria-label="Briefing"]')!.textContent).toContain("NORMAL → DIFFICILE")

    click("AUGMENTER LA DIFFICULTÉ")
    expect(onRaiseDifficulty).not.toHaveBeenCalled()

    // The player who raises takes the risk: said before, and the difficulty never comes down.
    const question = document.querySelector('[role="dialog"]')!
    expect(question.textContent).toContain("AUGMENTER LA DIFFICULTÉ ?")
    expect(question.textContent).toContain("Les ennemis à venir seront ceux de la difficulté DIFFICILE.")
    expect(question.textContent).toContain("La difficulté ne pourra plus être baissée.")

    click("ANNULER")
    expect(onRaiseDifficulty).not.toHaveBeenCalled()
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    click("AUGMENTER LA DIFFICULTÉ")
    confirm()
    expect(onRaiseDifficulty).toHaveBeenCalledOnce()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })

  it("offers nothing to raise without a next difficulty the level opens, nor in a session", () => {
    render()
    expect(button("AUGMENTER LA DIFFICULTÉ")).toBeUndefined()
    rendered!.unmount()
    rendered = null

    // In a session, the size of the squad sets the difficulty.
    render(true, { raise: DIFFICULTIES.hard, onRaiseDifficulty: vi.fn() })
    expect(button("AUGMENTER LA DIFFICULTÉ")).toBeUndefined()
  })
})
