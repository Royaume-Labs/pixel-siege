import { describe, expect, it, vi } from "vitest"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { Game } from "@/game/core/game"
import { RARITIES } from "@/game/data/rarities"
import { COMMON_SKIN } from "@/game/data/skins"
import { tuneCap } from "@/game/data/stations"
import { Player } from "@/game/entities/player/player"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import type { Session } from "@/game/net/session"
import { hudReport } from "@/game/run/hud-report"
import { KNIFE_ID } from "@/game/run/kit"

/** A run under way, a rifle in hand and the knife beside it; alone, or through the given session. */
function startedRun(session: Session | null = null) {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    loadout: ["rifle", KNIFE_ID],
  })
  game.startRun("alpha", { difficulty: "easy", session })
  game.startWaves()
  game.update(0.05)
  return game
}

describe("the weapons of the HUD report", () => {
  it("says of each weapon carried its skin, its levels and its attachments, away from any station", () => {
    const game = startedRun()
    game.player!.weaponry.giveWeapon(game.weaponRegistry, "rifle", { rarityIdx: 2 })
    game.player!.weaponry.weapons[MAIN_SLOT]!.tunes = { damage: 2, rate: 1 }
    game.player!.weaponry.weapons[MAIN_SLOT]!.attachments = { muzzle: "suppressor", side: "laser" }
    game.setSkins({ [KNIFE_ID]: "sakura" })

    const hud = hudReport(game)

    expect(hud.station).toBeNull()

    const { items, activeSlot } = hud.weapons
    expect(activeSlot).toBe(MAIN_SLOT)
    expect(items[MAIN_SLOT]).toMatchObject({
      id: "rifle",
      skin: COMMON_SKIN,
      tunes: { damage: 2, rate: 1 },
      attachments: { muzzle: "suppressor", side: "laser" },
      tuneLevels: tuneCap(2),
      rarity: { name: RARITIES[2]!.name, color: RARITIES[2]!.css },
    })

    // The knife too, in its skin, with nothing bought nor mounted on it and no ammunition to count.
    const knife = items.find((item) => item?.id === KNIFE_ID)
    expect(knife).toMatchObject({
      skin: "sakura",
      tunes: {},
      attachments: {},
      tuneLevels: tuneCap(0),
    })
    expect(knife?.magazine).toBeUndefined()
    expect(knife?.reserve).toBeUndefined()
  })

  it("publishes levels and attachments of its own: the next one bought or mounted changes the weapon, not what was read", () => {
    const game = startedRun()
    const read = hudReport(game).weapons.items[MAIN_SLOT]!

    game.player!.weaponry.weapons[MAIN_SLOT]!.tunes = { damage: 1 }
    game.player!.weaponry.weapons[MAIN_SLOT]!.attachments = { muzzle: "compensator" }

    expect(read.tunes).toEqual({})
    expect(read.tunes).not.toBe(game.player!.weaponry.weapons[MAIN_SLOT]!.tunes)
    expect(read.attachments).toEqual({})
    expect(read.attachments).not.toBe(game.player!.weaponry.weapons[MAIN_SLOT]!.attachments)
  })
})

describe("the players of the HUD report", () => {
  const other = (game: Game, id: number, { dead = false, winds = 1 } = {}) => {
    const player = new Player({
      id,
      events: game.events,
      position: { x: 0, y: 0, z: 0 },
    })
    player.winds = winds
    // A player falls once their health is gone.
    if (dead) {
      player.hp = 0
      player.die()
    }
    return player
  }

  it("lists the local player first, then the others as they arrived, seated one above their id, with their health and where they stand", () => {
    // The session seats the local player at 0 and names one of the others, as the sign-in knows them.
    const session = {
      id: 0,
      nameOf: (seat: number) => (seat === 2 ? "Camille" : null),
    } as unknown as Session
    const game = startedRun(session)
    const down = other(game, 2, { dead: true })
    const out = other(game, 3, { dead: true, winds: 0 })
    const up = other(game, 4)
    ;(game as unknown as { link: unknown }).link = {
      others: [down, out, up],
    }

    const hud = hudReport(game)

    expect(hud.playersShown).toBe(false)
    expect(hud.players).toEqual([
      {
        seat: 0,
        name: null,
        health: { current: expect.any(Number), max: expect.any(Number) },
        state: "up",
      },
      {
        seat: 1,
        name: null,
        health: { current: 0, max: expect.any(Number) },
        state: "down",
      },
      {
        seat: 2,
        name: "Camille",
        health: { current: 0, max: expect.any(Number) },
        state: "out",
      },
      {
        seat: 3,
        name: null,
        health: { current: expect.any(Number), max: expect.any(Number) },
        state: "up",
      },
    ])
  })

  it("says the list shown only in a run under way, while the key stands", () => {
    const game = startedRun()
    let held = false
    game.input.isDown = (action: string) => action === INPUT_ACTIONS.SHOW_PLAYERS && held

    expect(hudReport(game).playersShown).toBe(false)
    held = true
    expect(hudReport(game).playersShown).toBe(true)
    game.pause()
    // The pause is no run under way: the key, still held, shows nothing.
    expect(hudReport(game).playersShown).toBe(false)
  })
})
