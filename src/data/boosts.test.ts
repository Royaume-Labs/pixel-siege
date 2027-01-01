import { describe, expect, it } from "vitest"
import { BOOSTS as GAME_BOOSTS } from "@/game/data/boosts"
import { BOOST_LIST, BOOSTS } from "@/data/boosts"

describe("the boosts of XP", () => {
  it("are the game's: what each lasts, costs and multiplies", () => {
    expect(Object.keys(BOOSTS)).toEqual(Object.keys(GAME_BOOSTS))
    for (const [id, ofGame] of Object.entries(GAME_BOOSTS)) {
      const boost = BOOST_LIST.find((entry) => entry.id === id)
      expect(boost, id).toMatchObject({ name: ofGame.name, minutes: ofGame.minutes, price: ofGame.price, multiplier: ofGame.multiplier })
    }
    expect([BOOSTS["xp-30"].price, BOOSTS["xp-60"].price, BOOSTS["xp-180"].price]).toEqual([200, 350, 900])
    expect(BOOSTS["xp-180"].minutes).toBe(180)
  })

  it("say in few words how long they run, which the game does not", () => {
    expect(BOOST_LIST.map(({ short }) => short)).toEqual(["30 min", "1 h", "3 h"])
  })
})
