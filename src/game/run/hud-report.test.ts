import { describe, expect, it, vi } from "vitest"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { Game } from "@/game/core/game"
import { RARITIES } from "@/game/data/rarities"
import { COMMON_SKIN } from "@/game/data/skins"
import { tuneCap } from "@/game/data/stations"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { hudReport } from "@/game/run/hud-report"
import { KNIFE_ID } from "@/game/run/kit"

/** A run under way, a rifle in hand and the knife beside it. */
function startedRun() {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    loadout: ["rifle", KNIFE_ID],
  })
  game.startRun("alpha", { difficulty: "easy" })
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
