import { describe, expect, it } from "vitest"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import { CONTROL_GROUPS } from "@/ui/controls-labels"

/** `pause` is fixed on Escape; `shield` is read by nothing in the game. */
const UNLISTED = ["pause", "shield"]

describe("CONTROL_GROUPS", () => {
  it("lists every key the player may rebind, once, with its own name", () => {
    const listed = CONTROL_GROUPS.flatMap(({ actions }) => actions.map(([action]) => action))

    expect([...listed].sort()).toEqual(
      Object.keys(DEFAULT_BINDINGS)
        .filter((action) => !UNLISTED.includes(action))
        .sort(),
    )
    expect(new Set(listed).size).toBe(listed.length)

    for (const { title, actions } of CONTROL_GROUPS) {
      expect(title).not.toBe("")

      for (const [, label] of actions) expect(label.trim()).not.toBe("")
    }
  })
})
