// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, test } from "vitest"

import { Hud } from "@/ui/screens/hud"
import type { HudSnapshot } from "@/ui/screens/hud-types"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const base: HudSnapshot = {
  heading: 0,
  vitals: { health: { current: 100, max: 100 } },
  weapons: { items: [], activeSlot: 0 },
  minimap: { walls: [], chests: [], enemies: [] },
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

  expect(prompt({ station: { kind: "workbench", weapons: [], tunes: {} } })).toEqual(["U", "ouvrirl’établi"])
  expect(prompt({ pickup: "Fusil", station: null })).toEqual(["F", "ramasserFusil"])
  expect(prompt({ chestInReach: true, station: null })).toEqual(["F", "ouvrirle coffre"])
  expect(prompt({ station: null })).toBe(null)
})

test("says nothing of a second wind under the second chance on offer", () => {
  const host = document.createElement("div")
  const root = createRoot(host)
  const life = { winds: 0, reviveIn: 3.2, out: false, watching: false, offer: null }
  const run = { wave: 1, waveCount: 500, score: 0, kills: 0, ownKills: 0, remaining: 0, breakSeconds: null, difficulty: "NORMAL", seed: "alpha" }

  act(() => root.render(<Hud snapshot={{ ...base, run, life }} />))
  expect(host.textContent).toContain("SECOND SOUFFLE DANS 4")

  act(() => root.render(<Hud snapshot={{ ...base, run, life: { ...life, offer: { seconds: 17, price: 110, paying: false } } }} />))
  expect(host.querySelector(".life-banner")).toBeNull()
})
