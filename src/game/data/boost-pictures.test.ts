import { existsSync, readdirSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { BOOSTS } from "@/game/data/boosts"
import { boostPicture } from "@/game/data/boost-pictures"

describe("the pictures of the boosts", () => {
  it("serves the picture of a boost from the folder of the boosts, and nothing for another name", () => {
    expect(boostPicture("xp-30")).toBe("/assets/pictures/boosts/xp-30.png")
    expect(boostPicture("xp-600")).toBeUndefined()
    expect(boostPicture("")).toBeUndefined()
  })

  it("has under `public/` the picture of every boost it serves, and no other", () => {
    const served = Object.values(BOOSTS).filter(({ id }) => boostPicture(id))

    const files = readdirSync("public/assets/pictures/boosts").sort()

    expect(files).toEqual(served.map(({ id }) => `${id}.png`).sort())

    for (const { id } of served) {
      expect(existsSync(`public${boostPicture(id)}`)).toBe(true)
    }
  })
})
