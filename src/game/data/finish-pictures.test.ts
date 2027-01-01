import { existsSync, readdirSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { SHOT_FINISHES } from "@/game/data/shot-finishes"
import { finishPicture } from "@/game/data/finish-pictures"

describe("the pictures of the finishes", () => {
  it("serves the picture of a finish from the folder of the finishes, and nothing for another name", () => {
    expect(finishPicture("ember")).toBe("/assets/pictures/finishes/ember.png")
    expect(finishPicture("nowhere")).toBeUndefined()
    expect(finishPicture("")).toBeUndefined()
  })

  it("has under `public/` the picture of every finish it serves, and no other", () => {
    const served = SHOT_FINISHES.filter(({ id }) => finishPicture(id))

    const files = readdirSync("public/assets/pictures/finishes").sort()

    expect(files).toEqual(served.map(({ id }) => `${id}.png`).sort())

    for (const { id } of served) {
      expect(existsSync(`public${finishPicture(id)}`)).toBe(true)
    }
  })
})
