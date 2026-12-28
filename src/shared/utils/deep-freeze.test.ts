import { describe, expect, it } from "vitest"
import { deepFreeze } from "@/shared/utils/deep-freeze"

describe("deepFreeze", () => {
  it("returns the same reference", () => {
    const value = { a: 1 }

    expect(deepFreeze(value)).toBe(value)
  })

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

  it("leaves primitives untouched", () => {
    expect(deepFreeze(5)).toBe(5)
    expect(deepFreeze("text")).toBe("text")
    expect(deepFreeze(null)).toBeNull()
    expect(deepFreeze(undefined)).toBeUndefined()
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

  it("handles circular references without overflowing the stack", () => {
    const value: {
      name: string
      self?: unknown
    } = { name: "cycle" }
    value.self = value

    expect(deepFreeze(value)).toBe(value)
    expect(Object.isFrozen(value)).toBe(true)
  })
})
