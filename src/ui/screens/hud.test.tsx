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
