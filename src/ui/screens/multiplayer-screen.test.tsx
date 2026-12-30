// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderElement } from "@/ui/test-helpers/render-element"
import { MultiplayerScreen, type MultiplayerScreenProps } from "@/ui/screens/multiplayer-screen"

const room = (id: string, open: boolean, players: number, code: string | null = id) => ({
  id,
  code,
  mine: false,
  open,
  players,
  max: 12,
  wave: 3,
  underway: true,
  paused: false,
  since: Date.now() - 25 * 60_000,
})

describe("MultiplayerScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    vi.unstubAllGlobals()
  })

  /** The server answers with these games, or cannot be reached. */
  const games = (rooms: object[] | null) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        if (rooms === null) throw new Error("offline")

        return {
          ok: true,
          json: async () => ({ rooms }),
        } as Response
      }),
    )
  }

  const settle = () => act(async () => {})

  function render(props: Partial<MultiplayerScreenProps> = {}) {
    rendered = renderElement(<MultiplayerScreen onBack={() => {}} {...props} />)
    return rendered.container
  }

  const click = (element: Element) => act(() => (element as HTMLElement).click())
  const button = (container: HTMLElement, text: string) => [...container.querySelectorAll("button")].find((element) => element.textContent === text)
  const press = (key: string) =>
    act(() => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    })
  const tile = (container: HTMLElement, title: string) =>
    [...container.querySelectorAll<HTMLElement>(".ui-home-tile")].find((element) => element.querySelector(".ui-home-tile__title")!.textContent === title)!
  const type = (input: HTMLInputElement, value: string) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    act(() => {
      setValue.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }
  /** What Enter on the field does: the form is sent. */
  const submit = (input: HTMLInputElement) =>
    act(() => {
      input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
    })

  it("shows a row of two tiles and the zone of the games: a title, one line, the control and the button", async () => {
    games([])
    const container = render({
      onHost: () => {},
    })

    await settle()
    expect(container.querySelector("h1")!.textContent).toContain("MULTIJOUEUR")
    expect(container.textContent).toContain("Opération en escouade")
    expect(container.textContent).toContain("Échap Retour")
    expect(container.querySelectorAll(".multiplayer__sections > .ui-home-tile")).toHaveLength(3)

    const host = tile(container, "HÉBERGER")
    expect(host.textContent).toContain("Votre salon, vos règles.")
    expect(host.textContent).not.toContain("invitation")
    expect(host.querySelector(".ui-options__legend")!.textContent).toBe("Visibilité de la partie")
    expect([...host.querySelectorAll('[role="radio"]')].map((element) => element.textContent)).toEqual(["Privé", "Public"])
    // The primary button is the only button of the tile.
    expect([...host.querySelectorAll("button")].map((element) => element.textContent)).toEqual(["CRÉER LE SALON"])

    const join = tile(container, "REJOINDRE")
    expect(join.textContent).toContain("Entrez le code donné par l’hôte.")
    expect(join.textContent).not.toContain("Cinq caractères")
    expect(join.querySelector("input")!.placeholder).toBe("CODE")

    const list = tile(container, "LES PARTIES")
    expect(list.textContent).toContain("Aucun salon public")
    expect(list.querySelector(".multiplayer__empty")).not.toBeNull()
    expect(button(list, "CRÉER UN SALON PUBLIC")).toBeDefined()
  })

  it("tags a way in as still to come, and shuts its buttons, until a session layer is given", async () => {
    games([])
    const container = render()

    await settle()
    expect(button(container, "CRÉER LE SALON")!.disabled).toBe(true)
    expect(button(container, "REJOINDRE")!.disabled).toBe(true)
    expect(button(container, "CRÉER UN SALON PUBLIC")!.disabled).toBe(true)
    expect([...container.querySelectorAll(".ui-home-tile__tag")].map((element) => element.textContent)).toEqual(["Bientôt", "Bientôt"])
  })

  it("hosts, private then public, through the supplied callback", () => {
    games([])
    const onHost = vi.fn()
    const container = render({ onHost })
    const options = [...container.querySelectorAll('[role="radio"]')]

    const checked = () => options.map((element) => element.getAttribute("aria-checked"))
    expect(checked()).toEqual(["true", "false"])
    click(button(container, "CRÉER LE SALON")!)
    expect(onHost).toHaveBeenLastCalledWith(false)

    click(options[1]!)
    expect(checked()).toEqual(["false", "true"])
    click(button(container, "CRÉER LE SALON")!)
    expect(onHost).toHaveBeenLastCalledWith(true)
    expect(onHost).toHaveBeenCalledTimes(2)
  })

  it("opens a public game from the empty zone, whoever the privacy picked", () => {
    games([])
    const onHost = vi.fn()
    const container = render({ onHost })

    click(button(container, "CRÉER UN SALON PUBLIC")!)
    expect(onHost).toHaveBeenCalledWith(true)
  })

  it("joins by the code typed, with Enter or with the button, offering the last game to resume", () => {
    games([])
    const onJoin = vi.fn()
    const container = render({ onJoin, previousCode: "ABC123" })
    const input = container.querySelector<HTMLInputElement>("input.ui-field__input")!

    expect(input.value).toBe("ABC123")
    click(button(container, "REPRENDRE LE SALON")!)
    expect(onJoin).toHaveBeenLastCalledWith("ABC123")

    type(input, " xyz789 ")
    submit(input)
    expect(onJoin).toHaveBeenLastCalledWith("XYZ789")

    click(button(container, "REJOINDRE")!)
    expect(onJoin).toHaveBeenCalledTimes(3)
    expect(onJoin).toHaveBeenLastCalledWith("XYZ789")

    // No code, no join.
    type(input, "   ")
    expect(button(container, "REJOINDRE")!.disabled).toBe(true)
  })

  it("goes back to the home of the menu with Escape", () => {
    games([])
    const onBack = vi.fn()
    const container = render({ onBack })

    press("Escape")
    expect(onBack).toHaveBeenCalledOnce()
    expect(container.querySelector("h1")!.textContent).toContain("MULTIJOUEUR")
  })

  it("says the games cannot be read", async () => {
    games(null)
    const container = render({
      onHost: () => {},
    })

    await settle()
    const list = tile(container, "LES PARTIES")
    expect(list.textContent).toContain("Impossible de lire la liste des parties.")
    expect(button(list, "CRÉER UN SALON PUBLIC")).toBeUndefined()
  })

  it("lists the public games alone, without their code, and joins one with a click", async () => {
    games([
      room("LMNOP", true, 3),
      room("STUVW", true, 5),
      { ...room("", false, 2), id: "hidden-1", code: null },
    ])
    const onJoin = vi.fn()
    const container = render({ onJoin })

    await settle()
    const list = tile(container, "LES PARTIES")
    expect(list.textContent).toContain("2 salons publics")
    expect(list.querySelector(".multiplayer__empty")).toBeNull()

    const rooms = [...list.querySelectorAll(".rooms__room")]
    expect(rooms.map((element) => element.textContent)).toEqual(["3 / 12 · vague 3REJOINDRE", "5 / 12 · vague 3REJOINDRE"])

    click(rooms[1]!.querySelector("button")!)
    expect(onJoin).toHaveBeenCalledOnce()
    expect(onJoin).toHaveBeenCalledWith("STUVW")
  })
})
