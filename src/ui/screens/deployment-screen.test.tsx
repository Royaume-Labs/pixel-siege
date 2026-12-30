// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { MENU_DIFFICULTIES } from "@/app/menu-data"
import { renderElement } from "@/ui/test-helpers/render-element"
import { DeploymentScreen } from "@/ui/screens/deployment-screen"

describe("DeploymentScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const mount = (openDifficulties?: readonly string[], difficulty = "normal") => {
    const deploy = vi.fn()
    const change = vi.fn()
    rendered = renderElement(
      <DeploymentScreen
        difficulties={MENU_DIFFICULTIES}
        difficulty={difficulty}
        onDifficultyChange={change}
        bestScores={[]}
        onBack={() => {}}
        onDeploy={deploy}
        openDifficulties={openDifficulties}
      />,
    )
    return { ...rendered, deploy, change }
  }

  it("keeps the four difficulties open without a profile", () => {
    const screen = mount()
    const radios = [...screen.container.querySelectorAll<HTMLElement>('[role="radio"]')]

    expect(radios).toHaveLength(4)
    expect(radios.every((radio) => !radio.hasAttribute("disabled"))).toBe(true)
    act(() => screen.container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })))
    expect(screen.deploy).toHaveBeenCalledTimes(1)
  })

  it("shuts Hard and Nightmare behind their level and refuses to deploy on them", () => {
    const screen = mount(["easy", "normal"])
    const radios = [...screen.container.querySelectorAll<HTMLElement>('[role="radio"]')]

    expect(radios[2]!.getAttribute("aria-label")).toBe("DIFFICILE, Niveau 10")
    expect(radios[3]!.getAttribute("aria-label")).toBe("CAUCHEMAR, Niveau 20")
    expect(radios[2]!.hasAttribute("disabled") || radios[2]!.getAttribute("aria-disabled") === "true").toBe(true)
    expect(radios[0]!.hasAttribute("disabled")).toBe(false)
    expect(radios[0]!.getAttribute("aria-disabled")).not.toBe("true")

    // Picked all the same, the deploy is refused: the server decides, not the tile.
    screen.unmount()
    const shut = mount(["easy", "normal"], "hard")
    act(() => [...shut.container.querySelectorAll("button")].find((button) => button.textContent === "DÉPLOYER")!.click())
    expect(shut.deploy).not.toHaveBeenCalled()
    act(() => shut.container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })))
    expect(shut.deploy).not.toHaveBeenCalled()
    expect(shut.container.textContent).toContain("Niveau 10 requis")
  })
})
