import { describe, expect, it } from "vitest"
import { deepFreeze } from "@/shared/utils/deep-freeze"

describe("deepFreeze", () => {
  it("freezes nested objects and arrays", () => {
    const value = deepFreeze({
      list: [
        {
          nested: [1, 2, 3],
        },
      ],
      tab: {
        inner: { deep: "x" },
      },
    })

    expect(Object.isFrozen(value)).toBe(true)
    expect(Object.isFrozen(value.list)).toBe(true)
    expect(Object.isFrozen(value.list[0])).toBe(true)
    expect(Object.isFrozen(value.list[0].nested)).toBe(true)
    expect(Object.isFrozen(value.tab)).toBe(true)
    expect(Object.isFrozen(value.tab.inner)).toBe(true)
  })

  it("throws on nested mutation in strict mode", () => {
    const value = deepFreeze({
      nested: {
        list: [1],
      },
    })

    expect(() => {
      value.nested.list.push(2)
    }).toThrow(TypeError)
  })
})
