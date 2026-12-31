import { describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { SHOT_EFFECTS } from "@/game/data/shot-effects"
import { finishOf, finishedEffects } from "@/game/data/shot-finishes"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"

/** A run under way with a rifle in hand, its shots caught before any view draws them. */
const startedRun = () => {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    loadout: ["rifle"],
  })
  game.startRun("alpha", { difficulty: "easy" })
  game.startWaves()
  game.update(0.05)
  const fire = vi.fn()
  game.views.shots = { fire, update: vi.fn(), dispose: vi.fn() } as never
  return { game, fire }
}

const shoot = (game: Game) =>
  game.events.emit(WEAPON_EVENTS.FIRED, {
    weaponId: "rifle",
    fx: {
      beams: [
        {
          from: { x: 0, y: 1, z: 0 },
          to: { x: 0, y: 1, z: -20 },
          color: 0xffffff,
          life: 0.05,
          thickness: 0.02,
        },
      ],
      particles: [],
    },
  })

describe("the finish of a shot in a run", () => {
  it("gives the shots of the player the colours of the finish worn, flash and tracer, and the look of the base without one", () => {
    const { game, fire } = startedRun()
    const base = SHOT_EFFECTS.rifle!

    game.setFinish("blood")
    shoot(game)
    const blood = finishOf("blood")!
    expect(fire).toHaveBeenLastCalledWith(expect.objectContaining({ effects: finishedEffects(base, blood) }))
    expect(fire.mock.lastCall![0].effects.flash?.outer).toBe(blood.flashOuter)
    expect(fire.mock.lastCall![0].effects.tracer?.colour).toBe(blood.tracer)

    game.setFinish(null)
    shoot(game)
    expect(fire).toHaveBeenLastCalledWith(expect.objectContaining({ effects: base }))

    // A name the game has no finish for is the look of the base, never a shot without its effects.
    game.setFinish("nowhere")
    shoot(game)
    expect(fire).toHaveBeenLastCalledWith(expect.objectContaining({ effects: base }))
    game.dispose()
  })
})
