import { describe, expect, it } from "vitest"
import { GAME_STATES } from "@/game/core/constants"
import { liveRunOf, type LiveRunSource } from "@/engine/game/port"

/** A game that only says its state and its difficulty. */
const gameOf = (state: string) => ({ state, difficulty: "hard" })

describe("the run under way as the game holds it", () => {
  const live: NonNullable<LiveRunSource["live"]> = {
    run: { wave: 12, waveCount: 500, score: 3400, kills: 150, difficulty: "normal" },
    players: [
      {
        seat: 0,
        name: "Joueur essai",
        health: { current: 100, max: 100 },
        state: "up",
      },
    ],
  }

  it("stands from the first second of a run, before any wave and any save", () => {
    expect(liveRunOf({ game: gameOf(GAME_STATES.PLAYING), live: null, startedAt: 900 })).toEqual({
      wave: 1,
      waveCount: 500,
      score: 0,
      kills: 0,
      difficulty: "hard",
      startedAt: 900,
      players: [],
    })

    // A run taken up again from a save of the third wave, the gate still holding it: the third is the one to come.
    expect(liveRunOf({ game: gameOf(GAME_STATES.PAUSED), live: null, startedAt: 900, startingWave: 3 })).toMatchObject({ wave: 3, waveCount: 500 })
    expect(liveRunOf({ game: gameOf(GAME_STATES.PLAYING), live, startedAt: 900, startingWave: 3 })).toMatchObject({ wave: 12 })
  })

  it("follows what the game publishes, through the pause and the stations", () => {
    for (const state of [GAME_STATES.PLAYING, GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP]) {
      expect(liveRunOf({ game: gameOf(state), live, startedAt: 900 })).toMatchObject({
        wave: 12,
        score: 3400,
        kills: 150,
        difficulty: "normal",
        players: [
          {
            seat: 0,
            name: "Joueur essai",
            health: { current: 100, max: 100 },
            state: "up",
          },
        ],
      })
    }
  })

  it("is nobody's out of a run, over too, and before the game exists", () => {
    for (const state of [GAME_STATES.MENU, GAME_STATES.END]) expect(liveRunOf({ game: gameOf(state), live, startedAt: 900 })).toBeNull()
    expect(liveRunOf({ game: null, live, startedAt: 900 })).toBeNull()
  })
})
