// @vitest-environment jsdom
import { act } from "react"
import { afterEach, expect, test, vi } from "vitest"
import { standingFromXp } from "@/game/data/progression"
import { renderElement } from "@/ui/test-helpers/render-element"
import { INVENTORY_RUN } from "@/ui/screens/dev-inventory-fixture"
import DevToolsScreen, { type DevToolsScreenProps } from "@/ui/screens/dev-tools-screen"

type Dev = Omit<DevToolsScreenProps, "onBack">

import { MenuScreen } from "@/ui/screens/menu-screen"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"

const standing = standingFromXp(12_500)

/** A server answering each route by its status and body. */
function serve(
  routes: Record<
    string,
    {
      status: number
      body?: object
    }
  >,
) {
  const calls: {
    url: string
    init?: RequestInit
    body: unknown
  }[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init, body: init?.body ? JSON.parse(String(init.body)) : undefined })
      const route = Object.entries(routes).find(([path]) => url === path)

      return route
        ? route[1].status === 204
          ? new Response(null, { status: 204 })
          : Response.json(route[1].body ?? {}, { status: route[1].status })
        : new Response("", { status: 404 })
    }),
  )
  return calls
}

afterEach(() => vi.unstubAllGlobals())

const mount = (over: Partial<DevToolsScreenProps> = {}) => {
  const refresh = vi.fn(async () => null)
  const rendered = renderElement(<DevToolsScreen standing={standing} refresh={refresh} onBack={() => {}} {...over} />)
  const fields = () => [...rendered.container.querySelectorAll<HTMLInputElement>("input")].slice(-2)
  const button = (text: string) => [...rendered.container.querySelectorAll<HTMLButtonElement>("button")].find((entry) => entry.textContent === text)!
  /** Types in a controlled field the way the browser does, so React hears it. */
  const type = (input: HTMLInputElement, value: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  return { ...rendered, refresh, button, type, fields }
}

test("the panel says the standing and warns that it is not in the online game", () => {
  vi.stubGlobal("fetch", vi.fn())
  const view = mount()
  const text = view.container.textContent

  expect(text).toContain("OUTILS DE DÉVELOPPEMENT")
  expect(text).toContain(`Niveau ${standing.level} ·`)
  expect(text).toContain("Prestige 0")
  expect(text).toContain("banque de développement")
  expect(text).toContain("Outils de développement : n’existent pas dans le jeu en ligne.")
  expect(view.fields()).toHaveLength(2)
  view.unmount()
})

test("sets the level, adds XP and receives ROY: the bodies sent, the profile read again", async () => {
  const calls = serve({
    "/api/dev/level": {
      status: 200,
      body: {},
    },
    "/api/dev/xp": {
      status: 200,
      body: {},
    },
    "/api/dev/roy": {
      status: 200,
      body: {},
    },
  })
  const view = mount()

  await act(async () => view.button("SE METTRE À CE NIVEAU").click())
  await act(async () => {
    view.type(view.fields()[0]!, "500")
  })
  await act(async () => view.button("AJOUTER").click())
  await act(async () => {
    view.type(view.fields()[1]!, "-200")
  })
  await act(async () => view.button("RECEVOIR").click())

  expect(calls.map(({ url, body }) => [url, body])).toEqual([
    ["/api/dev/level", { level: standing.level, prestige: 0 }],
    ["/api/dev/xp", { xp: 500 }],
    ["/api/dev/roy", { amount: -200 }],
  ])
  expect(view.refresh).toHaveBeenCalledTimes(3)
  expect(view.container.querySelectorAll('[role="alert"]')).toHaveLength(1)
  view.unmount()
})

test("says a refusal in French, and reads nothing again", async () => {
  serve({
    "/api/dev/roy": {
      status: 403,
      body: { error: "not-dev" },
    },
    "/api/dev/xp": {
      status: 503,
      body: {},
    },
  })
  const view = mount()

  await act(async () => {
    view.type(view.fields()[1]!, "10")
  })
  await act(async () => view.button("RECEVOIR").click())
  expect(view.container.textContent).toContain("La vraie banque n’est pas touchée par les outils de développement.")

  await act(async () => {
    view.type(view.fields()[0]!, "10")
  })
  await act(async () => view.button("AJOUTER").click())
  expect(view.container.textContent).toContain("ROY n’est pas configuré sur ce serveur.")
  expect(view.refresh).not.toHaveBeenCalled()
  view.unmount()
})
test("shows the inventory of a run from its button, as from the pause of a run, and comes back on Escape", () => {
  vi.stubGlobal("fetch", vi.fn())
  const view = mount()
  expect(view.container.querySelector(".inventory__carried")).toBeNull()

  act(() => view.button("VOIR L'INVENTAIRE EN PARTIE").click())

  expect(document.querySelector(".ui-heading__title")!.textContent).toBe(INVENTORY_RUN.weapons.items[0]!.name)
  expect(document.querySelectorAll(".inventory__carried > button")).toHaveLength(INVENTORY_RUN.weapons.items.length)
  expect(document.querySelectorAll(".inventory__supply")).toHaveLength(2)
  expect(view.container.textContent).not.toContain("OUTILS DE DÉVELOPPEMENT")

  act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })))

  expect(view.container.textContent).toContain("OUTILS DE DÉVELOPPEMENT")
  expect(document.querySelector(".inventory__carried")).toBeNull()
  view.unmount()
})

test("in development, the home has a DEV entry with the tools, and none without them nor without a player", () => {
  vi.stubGlobal("fetch", vi.fn())
  const home = (dev?: Dev, profile?: object) =>
    renderElement(
      <MenuScreen
        profile={profile as never}
        difficulties={[]}
        onPlay={() => {}}
        settings={DEFAULT_SETTINGS}
        onSettingsChange={() => {}}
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
        dev={dev}
        savedWardrobe={
          {
            look: {},
          } as never
        }
        onWardrobeChange={() => {}}
      />,
    )
  const entry = (page: HTMLElement) => [...page.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent === "DEV")

  const signed = home(
    {
      standing,
      refresh: async () => null,
    },
    { name: "Soldat", avatarUrl: "", roy: null },
  )
  expect(entry(signed.container)).toBeDefined()
  signed.unmount()

  // Not signed in: nothing of the tools is shown.
  const anonymous = home({
    standing,
    refresh: async () => null,
  })
  expect(entry(anonymous.container)).toBeUndefined()
  anonymous.unmount()
})

test("starts a run from here with the attachments chosen on a weapon redone with its parts, and asks the page to play it", async () => {
  vi.stubGlobal("fetch", vi.fn())
  const onPlay = vi.fn(async () => {})
  const view = mount({
    weapon: "smg",
    weapons: ["smg", "pistol"],
    onPlay,
  })
  const panel = view.container.querySelector('[aria-label="Essai en partie"]')!

  expect(panel.textContent).toContain("sans sauvegarde")
  // A select for the weapon, then one a mount of the weapon picked, each at its default: the nine mounts of the MP5 in the order of the owner's list; a comb and a buttplate are not among them.
  expect(panel.textContent).toContain("MP5")
  expect([...panel.querySelectorAll("[aria-label]")].map((trigger) => trigger.getAttribute("aria-label"))).toEqual([
    "Arme",
    "OPTIQUE",
    "BOUCHE",
    "CANON",
    "SOUS-CANON",
    "CHARGEUR",
    "POIGNÉE ARRIÈRE",
    "CROSSE",
    "LASER",
    "MODS DE TIR",
  ])
  expect(panel.textContent!.match(/Standard/g)).toHaveLength(9)

  await act(async () => view.button("LANCER LA PARTIE AVEC CES ACCESSOIRES").click())
  expect(onPlay).toHaveBeenCalledWith({
    weapon: "smg",
    attachments: {},
  })
})

test("says of a weapon without attachments, one no folder was made for, that it has none yet, and starts nothing with it", () => {
  vi.stubGlobal("fetch", vi.fn())
  const onPlay = vi.fn(async () => {})
  // The RPG-7 takes no attachment: its folder was never made, and its model is whole.
  const view = mount({ weapon: "rocket", onPlay })
  const panel = view.container.querySelector('[aria-label="Essai en partie"]')!

  expect(panel.textContent).toContain("Cette arme n'a pas encore d'accessoires.")
  expect(view.button("LANCER LA PARTIE AVEC CES ACCESSOIRES").disabled).toBe(true)
})
