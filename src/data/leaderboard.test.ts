import { describe, expect, it } from "vitest"
import { CHAPTER, BOARDS, RIVALS, boardOf } from "@/data/leaderboard"
import { playersAtWave, shareOfPlayers, standingLine } from "@/lib/chapter-stats"

const me = { name: "Steellgold", level: 27, value: 312 }

describe("the boards of the kingdom", () => {
  it("rank the highest figure first, and each rank once", () => {
    for (const metric of Object.keys(BOARDS) as (keyof typeof BOARDS)[]) {
      for (const period of ["all", "season", "week"] as const) {
        const rows = boardOf(metric, period, me)
        expect(
          rows.map((row) => row.rank),
          `${metric} ${period}`,
        ).toEqual(rows.map((_row, at) => at + 1))
        const values = rows.map((row) => row.value)
        expect(values, `${metric} ${period}`).toEqual([...values].sort((one, other) => other - one))
        expect(new Set(rows.map((row) => row.name)).size, `${metric} ${period}`).toBe(rows.length)
      }
    }
  })

  it("show the player of the page once, among rivals drawn the same way every time", () => {
    const rows = boardOf("kills", "all", me)
    expect(rows.filter((row) => row.me)).toHaveLength(1)
    expect(rows.find((row) => row.me)).toMatchObject({ name: "Steellgold", level: 27 })
    expect(rows).toHaveLength(RIVALS.length + 1)
    expect(boardOf("kills", "all", me)).toEqual(rows)
    expect(boardOf("kills", "week", me).find((row) => row.me)?.value).toBeLessThan(me.value)
  })
})

describe("how far the players got in the kingdom", () => {
  it("never count more players than the chapter has, and a wave at the most the chapter counts", () => {
    const counted = CHAPTER.waves.reduce((total, [, count]) => total + count, 0)
    expect(counted).toBeLessThanOrEqual(CHAPTER.players)
    expect(CHAPTER.waves.every(([wave]) => Number.isInteger(wave) && wave >= 1)).toBe(true)
    expect(CHAPTER.waves.length).toBeGreaterThan(50)
  })

  it("count the players at a wave or later, never under zero", () => {
    const early = playersAtWave(CHAPTER, 1)
    const late = playersAtWave(CHAPTER, 120)
    expect(early).toBeLessThanOrEqual(CHAPTER.players)
    expect(late).toBeLessThan(early)
    expect(playersAtWave(CHAPTER, 500)).toBeGreaterThanOrEqual(0)
  })

  it("never show somebody as nobody", () => {
    expect(
      shareOfPlayers(
        {
          players: 48260,
          completed: 0,
          waves: [[1, 1]],
        },
        1,
      ),
    ).toBe(1)
    expect(shareOfPlayers(CHAPTER, 0)).toBe(0)
    expect(shareOfPlayers(CHAPTER, CHAPTER.players)).toBe(100)
  })

  it("say where the player stands", () => {
    expect(standingLine(CHAPTER, 312)).toMatch(/^Vous faites partie des [\d\u00a0]+% de joueurs à avoir atteint cette vague$/)
    expect(standingLine(CHAPTER, 312)).not.toMatch(/0\u00a0%/)
    expect(
      standingLine(
        {
          players: 10,
          completed: 1,
          waves: [[5, 1]],
        },
        1,
      ),
    ).toBe("Vous êtes le seul joueur à avoir atteint cette vague")
    expect(
      standingLine(
        {
          players: 10,
          completed: 1,
          waves: [[5, 1]],
        },
        1,
        true,
      ),
    ).toBe("Vous êtes le seul joueur à avoir terminé ce chapitre")
  })
})
