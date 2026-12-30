import { describe, expect, it } from "vitest"
import { parseChapterStats, playersAtWave, shareOfPlayers, type ChapterStats } from "@/shared/types/stats"

const stats: ChapterStats = {
  players: 400,
  completed: 1,
  waves: [
    [3, 300],
    [10, 99],
    [500, 1],
  ],
}

describe("chapter statistics", () => {
  it("are read from what the route answers, and anything else is no answer", () => {
    expect(parseChapterStats(stats)).toEqual(stats)
    expect(
      parseChapterStats({
        players: 0,
        completed: 0,
        waves: [],
      }),
    ).toEqual({
      players: 0,
      completed: 0,
      waves: [],
    })
    // An object of nothing, as a server of another version or a proxy answers: no statistics, and nothing to show.
    expect(parseChapterStats({})).toBeNull()
    expect(parseChapterStats(null)).toBeNull()
    expect(parseChapterStats("all")).toBeNull()
    expect(parseChapterStats({ ...stats, players: -1 })).toBeNull()
    expect(
      parseChapterStats({
        ...stats,
        waves: [
          [3],
          [10, 99],
        ],
      }),
    ).toBeNull()
    expect(
      parseChapterStats({
        ...stats,
        waves: [[3, "many"]],
      }),
    ).toBeNull()
  })

  it("counts the players at or past a wave", () => {
    expect(playersAtWave(stats, 1)).toBe(400)
    expect(playersAtWave(stats, 4)).toBe(100)
    expect(playersAtWave(stats, 11)).toBe(1)
  })

  it("never rounds somebody down to nobody", () => {
    expect(shareOfPlayers(stats, 100)).toBe(25)
    expect(shareOfPlayers(stats, 1)).toBe(1)
    expect(shareOfPlayers(stats, 0)).toBe(0)
    expect(
      shareOfPlayers(
        {
          players: 0,
          completed: 0,
          waves: [],
        },
        0,
      ),
    ).toBe(0)
  })
})
