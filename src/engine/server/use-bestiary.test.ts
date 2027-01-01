import { beforeEach, describe, expect, it, vi } from "vitest"

import { parseBestiary, saveZombieKill, saveZombieSeen } from "@/engine/server/use-bestiary"

describe("bestiary save", () => {
  const store = new Map<string, string>()
  const saved = () => parseBestiary(store.get("pixel-siege:bestiary") ?? "{}")

  beforeEach(() => {
    store.clear()
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
      },
    })
  })

  it("announces a zombie once, and counts its kills", () => {
    expect(saveZombieSeen("zombie-runner", 2)).toBe(true)
    expect(saveZombieSeen("zombie-runner", 5)).toBe(false)
    saveZombieKill("zombie-runner")
    expect(saved()).toEqual({
      kills: { "zombie-runner": 1 },
      bestWave: 5,
    })
  })

  it("starts empty on a broken save", () => {
    expect(parseBestiary("nope")).toEqual({
      kills: {},
      bestWave: 1,
    })
  })
})
