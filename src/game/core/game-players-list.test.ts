import { describe, expect, it, vi } from "vitest"
import { CORE_EVENTS, GAME_STATES } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { Player } from "@/game/entities/player/player"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { hudReport } from "@/game/run/hud-report"
import type { HudUpdate } from "@/shared/types/hud"

/** A run under way whose key of the players' list is driven by the test, every HUD it publishes kept. */
const startedRun = () => {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    loadout: ["rifle", "pistol"],
  })
  const huds: HudUpdate[] = []
  game.events.on<HudUpdate>(CORE_EVENTS.HUD_UPDATED, (hud) => huds.push(hud))
  const key = { held: false }
  game.input.isDown = (action: string) => action === INPUT_ACTIONS.SHOW_PLAYERS && key.held
  game.startRun("alpha")
  game.startWaves()
  // The first snapshot of the HUD is published; the next stands a while.
  for (let i = 0; i < 10; i++) game.update(0.016)
  return { game, huds, key }
}

describe("the list of the players", () => {
  it("shows and hides with its key at once, without waiting for the next snapshot of the HUD", () => {
    const { game, huds, key } = startedRun()
    const before = huds.length

    key.held = true
    game.update(0.016)
    // One publication in the frame of the press, and the list in it.
    expect(huds.slice(before)).toHaveLength(1)
    expect(huds.at(-1)!.playersShown).toBe(true)

    // Held from one frame to the next: nothing is published again for it.
    game.update(0.016)
    game.update(0.016)
    expect(huds).toHaveLength(before + 1)

    key.held = false
    game.update(0.016)
    expect(huds).toHaveLength(before + 2)
    expect(huds.at(-1)!.playersShown).toBe(false)
  })

  it("leaves with the pause, though the key stays held", () => {
    const { game, huds, key } = startedRun()

    key.held = true
    game.update(0.016)
    expect(huds.at(-1)!.playersShown).toBe(true)

    game.pause()
    expect(game.state).toBe(GAME_STATES.PAUSED)
    expect(huds.at(-1)!.playersShown).toBe(false)
  })

  it("counts the local player and the others on the host, seated as the session seats them", () => {
    const { game } = startedRun()
    const guest = new Player({
      id: 2,
      events: game.events,
      position: { x: 0, y: 0, z: 0 },
    })
    ;(game as unknown as { link: unknown }).link = {
      others: [guest],
    }

    // The host at seat 0, the guest one above their id as an entity.
    expect(hudReport(game).players!.map(({ seat }) => seat)).toEqual([0, 1])
  })
})
