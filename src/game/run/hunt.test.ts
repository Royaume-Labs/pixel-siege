import { describe, expect, it } from "vitest"

import { WAVES } from "@/game/data/waves"
import type { Game } from "@/game/core/game"
import { HUNT_GRACE, HUNT_MAX, HUNT_RAMP, Hunt } from "@/game/run/hunt"

interface Stage {
  phase: string
  wave: number
  pending: number
}

/** Only what `Hunt` reads of the game. */
const game = (enemies: { alive: boolean }[], progression: Stage = { phase: "fighting", wave: 1, pending: 0 }) =>
  ({
    progression,
    enemySystem: { enemies },
  }) as unknown as Game

const zombies = (...alive: boolean[]) => alive.map((stands) => ({ alive: stands }))

/** Seconds the squad is left to look by itself, and more. */
const PAST_GRACE = HUNT_GRACE * 2

describe("Hunt", () => {
  it("shows the last zombies after a while, more and more", () => {
    const hunt = new Hunt(game(zombies(true, false, true)))

    for (let second = 0; second < HUNT_GRACE; second++) hunt.update(1)

    expect(hunt.glow).toBe(0)

    hunt.update(HUNT_RAMP / 4)
    expect(hunt.glow).toBeCloseTo(0.25)

    for (let second = 0; second < HUNT_RAMP; second++) hunt.update(1)

    expect(hunt.glow).toBe(1)
  })

  it("leaves the squad alone while too many zombies stand, or none", () => {
    const many = new Hunt(game(zombies(...Array.from({ length: HUNT_MAX + 1 }, () => true))))
    const none = new Hunt(game(zombies(false, false)))
    const few = new Hunt(game(zombies(...Array.from({ length: HUNT_MAX }, () => true))))

    for (let second = 0; second < PAST_GRACE; second++) {
      many.update(1)
      none.update(1)
      few.update(1)
    }

    expect(many.glow).toBe(0)
    expect(none.glow).toBe(0)
    expect(few.glow).toBeGreaterThan(0)
  })

  it("stops, and starts over from the grace, once the hunt is off", () => {
    const enemies = zombies(true)
    const stage: Stage = { phase: "fighting", wave: 1, pending: 0 }
    const hunt = new Hunt(game(enemies, stage))

    const show = () => {
      for (let second = 0; second < PAST_GRACE; second++) hunt.update(1)

      expect(hunt.glow).toBeGreaterThan(0)
    }
    const stops = () => {
      hunt.update(1)
      expect(hunt.glow).toBe(0)
    }

    // The break, zombies still due, the king, or a wave that grew again.
    show()
    stage.phase = "break"
    stops()

    stage.phase = "fighting"
    show()
    stage.pending = 3
    stops()

    stage.pending = 0
    show()
    stage.wave = WAVES.total
    stops()

    stage.wave = 1
    show()
    enemies.push(...zombies(...Array.from({ length: HUNT_MAX }, () => true)))
    stops()

    // Off, the clock of the grace starts again: one second is not the ramp.
    enemies.pop()
    hunt.update(1)
    expect(hunt.glow).toBe(0)
  })
})
