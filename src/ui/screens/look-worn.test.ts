import { describe, expect, it } from "vitest"
import { wornOf } from "@/ui/screens/look-worn"

const LOOKS = [
  { id: "base" },
  { id: "standard" },
  { id: "sakura" },
]

describe("wornOf", () => {
  it("says the look the account names when the page lists it", () => {
    expect(wornOf(LOOKS, "sakura", "base")).toBe("sakura")
    expect(wornOf(LOOKS, "standard", "base")).toBe("standard")
  })

  it("says the look of the base when the account names none of those listed, or nothing", () => {
    // A skin lost, a finish not owned, an account not answered: the base alone is worn, never none nor two.
    expect(wornOf(LOOKS, "ghost", "base")).toBe("base")
    expect(wornOf(LOOKS, null, "base")).toBe("base")
    expect(wornOf(LOOKS, undefined, "base")).toBe("base")
    expect(wornOf([], "base", "none")).toBe("none")
  })
})
