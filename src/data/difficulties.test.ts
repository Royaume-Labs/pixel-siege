import { describe, expect, it } from "vitest"
import { DIFFICULTIES as GAME_DIFFICULTIES } from "@/game/data/difficulties"
import { LEVEL_UNLOCKS } from "@/game/data/progression"
import { weaponOf } from "@/game/data/weapons"
import { DIFFICULTIES, DIFFICULTY_LIST } from "@/data/difficulties"

describe("the difficulties", () => {
  it("change what the game changes, hand the arms the game hands, and open where the game opens them", () => {
    expect(DIFFICULTY_LIST.map(({ id }) => id)).toEqual(Object.keys(GAME_DIFFICULTIES))
    for (const [id, ofGame] of Object.entries(GAME_DIFFICULTIES)) {
      const difficulty = DIFFICULTY_LIST.find((entry) => entry.id === id)
      expect(difficulty?.scoreMul, id).toBe(ofGame.scoreMul)
      expect(difficulty?.start, id).toEqual(ofGame.start.map((weapon) => weaponOf(weapon)?.name))
      expect(difficulty?.level, id).toBe(LEVEL_UNLOCKS.find((row) => row.difficulties.includes(ofGame.id))?.level)
    }
  })

  it("are named as a line writes them, and open the hardest two at the tenth and the twentieth level", () => {
    expect(DIFFICULTIES.nightmare.label).toBe("Cauchemar")
    expect(DIFFICULTIES.easy.label).toBe("Facile")
    expect(DIFFICULTIES.easy.start).toEqual(["AK-47", "DESERT EAGLE"])
    expect(DIFFICULTY_LIST.map(({ level }) => level)).toEqual([0, 0, 10, 20])
    expect(DIFFICULTY_LIST.every(({ brief }) => brief.length > 0)).toBe(true)
  })
})
