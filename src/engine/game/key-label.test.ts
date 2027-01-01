import { describe, expect, it } from "vitest"
import { keyLabel } from "@/engine/game/key-label"

/** What an AZERTY keyboard prints on three of its keys, by their physical code. */
const AZERTY = new Map([
  ["KeyW", "z"],
  ["KeyA", "q"],
  ["KeyZ", "w"],
])

describe("keyLabel", () => {
  it("names a letter key as the keyboard prints it, and by its code where nothing else is known", () => {
    expect(keyLabel("KeyW", AZERTY)).toBe("Z")
    expect(keyLabel("KeyA", AZERTY)).toBe("Q")
    expect(keyLabel("KeyQ")).toBe("Q")
    expect(keyLabel("KeyZ")).toBe("Z")
  })

  it("names the keys without a letter, and the figures by their number", () => {
    expect(keyLabel("Space")).toBe("Espace")
    expect(keyLabel("Mouse0")).toBe("Clic gauche")
    expect(keyLabel("ShiftLeft")).toBe("Maj")
    expect(keyLabel("Digit1", AZERTY)).toBe("1")
    expect(keyLabel("Numpad5")).toBe("Pavé 5")
  })
})
