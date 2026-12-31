import { expect } from "vitest"

/** Asserts that a value, and everything it contains, is frozen. */
export const expectDeeplyFrozen = (value: unknown, seen = new Set()) => {
  if (value === null || typeof value !== "object" || seen.has(value)) {
    return
  }

  seen.add(value)
  expect(Object.isFrozen(value)).toBe(true)

  for (const key of Object.keys(value)) {
    expectDeeplyFrozen((value as Record<string, unknown>)[key], seen)
  }
}
