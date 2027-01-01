import { describe, expect, it } from "vitest"
import { keyLabel } from "@/lib/key-label"

describe("the name of a key", () => {
  it("is a letter in capitals", () => {
    expect(keyLabel("z")).toBe("Z")
    expect(keyLabel("5")).toBe("5")
  })

  it("is the French name of a key that has one", () => {
    expect(keyLabel(" ")).toBe("Espace")
    expect(keyLabel("Shift")).toBe("Maj")
    expect(keyLabel("ArrowUp")).toBe("↑")
  })

  it("is the key itself when nothing else is known of it", () => {
    expect(keyLabel("F13")).toBe("F13")
  })
})
