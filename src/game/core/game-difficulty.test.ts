import { describe, expect, it, vi } from "vitest"
import { CORE_EVENTS } from "@/game/core/constants"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { Game } from "@/game/core/game"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import type { HudUpdate } from "@/shared/types/hud"

/** A run under way at a difficulty, every HUD it publishes kept. */
const startedRun = (difficulty: keyof typeof DIFFICULTIES = "normal") => {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    loadout: ["rifle", "pistol"],
  })
  const huds: HudUpdate[] = []
  game.events.on<HudUpdate>(CORE_EVENTS.HUD_UPDATED, (hud) => huds.push(hud))
  game.startRun("alpha", { difficulty })
  game.startWaves()
  return { game, huds }
}

describe("the difficulty of a run", () => {
  it("only goes up, one step at a time, and is told to the interface at once", () => {
    const { game, huds } = startedRun("easy")

    expect(game.raiseDifficulty()).toBe(DIFFICULTIES.normal)
    expect(game.raiseDifficulty()).toBe(DIFFICULTIES.hard)
    expect(game.difficulty.id).toBe("hard")
    expect(huds.at(-1)!.run!.difficulty).toBe(DIFFICULTIES.hard.label)

    expect(game.raiseDifficulty()).toBe(DIFFICULTIES.nightmare)
    // Nothing above the last one: the run stays there.
    expect(game.raiseDifficulty()).toBeUndefined()
    expect(game.difficulty.id).toBe("nightmare")
  })

  it("gives the enemies to come those of the new difficulty, and leaves those standing as they were made", () => {
    const { game } = startedRun("normal")
    const enemies = game.enemySystem!
    const standing = enemies.spawn("zombie-standard", { x: 0, z: 0 })
    const before = standing.maxHp

    game.raiseDifficulty()

    expect(standing.maxHp).toBe(before)
    const toCome = enemies.spawn("zombie-standard", { x: 0, z: 0 })
    expect(toCome.maxHp / before).toBeCloseTo(DIFFICULTIES.hard.hp / DIFFICULTIES.normal.hp)
  })

  it("is kept by the run as its own: the checkpoint of the squad says the new difficulty", () => {
    const { game } = startedRun("normal")

    game.raiseDifficulty()

    expect(game.difficulty.id).toBe("hard")
    expect(game.squad.save()?.difficulty).toBe("hard")
  })
})
