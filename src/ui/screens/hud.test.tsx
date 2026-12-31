// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"

import { Hud } from "@/ui/screens/hud"
import type { HudSnapshot } from "@/ui/screens/hud-types"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const base: HudSnapshot = {
  heading: 0,
  vitals: {
    health: { current: 100, max: 100 },
  },
  weapons: {
    items: [],
    activeSlot: 0,
  },
  players: null,
  playersShown: false,
  minimap: {
    walls: [],
    chests: [],
    enemies: [],
  },
  crosshair: { spread: 0 },
}

test("names the key of each thing in reach: the station has its own", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  /** The key and the words of the prompt, or `null` without one. */
  const prompt = (patch: Partial<HudSnapshot>) => {
    act(() => root.render(<Hud snapshot={{ ...base, ...patch }} interactKey="F" stationKey="U" />))
    const shown = host.querySelector(".interact-prompt")
    return shown && [shown.querySelector("kbd")?.textContent, shown.querySelector("span")?.textContent]
  }

  expect(
    prompt({
      station: {
        kind: "workbench",
        weapons: [],
        tunes: {},
      },
    }),
  ).toEqual(["U", "ouvrirl’établi"])
  expect(prompt({ pickup: "Fusil", station: null })).toEqual(["F", "ramasserFusil"])
  expect(prompt({ chestInReach: true, station: null })).toEqual(["F", "ouvrirle coffre"])
  // The beacon is activated, not opened.
  expect(
    prompt({
      station: { kind: "beacon", next: 2 },
    }),
  ).toEqual(["U", "activerla balise d’appel"])
  expect(prompt({ station: null })).toBe(null)
})

test("says nothing of a second wind under the second chance on offer", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  const life = { winds: 0, reviveIn: 3.2, out: false, watching: false, offer: null }
  const run = { wave: 1, waveCount: 500, score: 0, kills: 0, ownKills: 0, remaining: 0, breakSeconds: null, difficulty: "NORMAL", seed: "alpha" }

  act(() => root.render(<Hud snapshot={{ ...base, run, life }} />))
  expect(host.textContent).toContain("SECOND SOUFFLE DANS 4")

  act(() =>
    root.render(
      <Hud
        snapshot={{
          ...base,
          run,
          life: {
            ...life,
            offer: { seconds: 17, price: 110, paying: false },
          },
        }}
      />,
    ),
  )
  expect(host.querySelector(".life-banner")).toBeNull()
})

test("shows the players while their key is held: the local player by their profile, the others by their seat or the name the session gave", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  const run = { wave: 2, waveCount: 500, score: 0, kills: 30, ownKills: 12, remaining: 0, breakSeconds: null, difficulty: "NORMAL", seed: "alpha" }
  const players = [
    {
      seat: 1,
      name: null as string | null,
      health: { current: 80, max: 100 },
      state: "up" as const,
    },
    {
      seat: 0,
      name: "Camille",
      health: { current: 0, max: 100 },
      state: "down" as const,
    },
  ]
  const show = (playersShown: boolean) =>
    act(() =>
      root.render(
        <Hud
          snapshot={{ ...base, run, players, playersShown }}
          playerName="Gaëtan H"
          standing={{ level: 27, prestige: 0, into: 0, needed: 5900, ready: false }}
        />,
      ),
    )

  show(false)
  expect(host.querySelector('[aria-label="Joueurs de la partie"]')).toBeNull()

  show(true)
  const list = host.querySelector('[aria-label="Joueurs de la partie"]')!
  const lines = [...list.querySelectorAll("li")]
  expect(lines).toHaveLength(2)
  // The local player, first: named by the profile, with its level and the kills the game counts for them.
  expect(lines[0]!.textContent).toContain("Gaëtan H")
  expect(lines[0]!.textContent).toContain("27")
  expect(lines[0]!.textContent).toContain("12 élim.")
  // The other: the name the session gave them, and their state; no level and no kills the game would not know.
  expect(lines[1]!.textContent).toContain("Camille")
  expect(lines[1]!.textContent).toContain("À terre")
  expect(lines[1]!.textContent).not.toContain("élim.")
  expect(list.textContent).toContain("Vague 2")

  // A player the session did not name is called by their seat, as the chat calls them.
  act(() =>
    root.render(
      <Hud
        snapshot={{
          ...base,
          run,
          players: [players[0]!, { ...players[1]!, seat: 1, name: null }],
          playersShown: true,
        }}
        playerName="Gaëtan H"
      />,
    ),
  )
  const named = [...host.querySelectorAll('[aria-label="Joueurs de la partie"] li')]
  expect(named[1]!.textContent).toContain("Joueur 2")

  show(false)
  expect(host.querySelector('[aria-label="Joueurs de la partie"]')).toBeNull()
})
