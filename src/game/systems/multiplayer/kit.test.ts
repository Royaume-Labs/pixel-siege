import { describe, expect, it } from "vitest"
import { parseSavedGame, parseSavedKit } from "@/shared/types/saved-game"
import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { kitOf, sentKit } from "@/game/systems/multiplayer/kit"
import { parkedPlayer } from "@/game/systems/multiplayer/checkpoint"
import { playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"

describe("the kit of another player", () => {
  it("travels with their pose", () => {
    const registry = createWeaponRegistry()
    const player = new Player({ id: 1, events: new EventBus() })
    player.weaponry.giveWeapon(registry, "rifle")
    player.addGuard(30)

    const kit = sentKit(remotePlayer(1, playerRow(player)))

    expect(kit).toEqual(kitOf(player))
    expect(kit!.weapons.map(({ id }) => id)).toContain("rifle")
    registry.dispose()
  })

  it("is parked whole: a stand-in from what its machine sent, the player of this machine from what they carry", () => {
    const registry = createWeaponRegistry()
    const player = new Player({ id: 1, events: new EventBus() })
    player.weaponry.giveWeapon(registry, "rifle")

    // A checkpoint keeps the kit of each to give it back when the run is taken up again.
    expect(parkedPlayer(player).kit).toEqual(kitOf(player))
    expect(parkedPlayer(remotePlayer(2, playerRow(player))).kit).toEqual(kitOf(player))
    registry.dispose()
  })

  it("travels with a shield that kept its fraction", () => {
    const registry = createWeaponRegistry()
    const player = new Player({ id: 1, events: new EventBus() })
    player.weaponry.giveWeapon(registry, "rifle")
    player.addGuard(30.5)

    const kit = sentKit(remotePlayer(1, playerRow(player)))

    expect(kit).toEqual(kitOf(player))
    expect(kit!.guard).toBe(30.5)
    registry.dispose()
  })

  it("is kept by a save with its guests", () => {
    const game = {
      seed: "A",
      difficulty: "normal",
      wave: 2,
      score: 10,
      weapons: [],
      mods: [],
      guard: 0,
      guests: [
        {
          weapons: [],
          mods: [],
          guard: 5,
        },
      ],
    }

    expect(parseSavedGame(game)).toEqual(game)
  })

  it("refuses a bad code and accepts a good one", () => {
    const game = {
      seed: "A",
      difficulty: "normal",
      wave: 2,
      score: 10,
      weapons: [],
      mods: [],
      guard: 0,
    }

    expect(parseSavedGame({ ...game, code: "BCDFG" })).toEqual({ ...game, code: "BCDFG" })
    expect(parseSavedGame({ ...game, code: "bcd" })).toBeNull()
    expect(parseSavedGame({ ...game, code: "ABC1F" })).toBeNull()
    expect(parseSavedGame({ ...game, code: "ABC0F" })).toBeNull()
    expect(parseSavedGame({ ...game, code: "ABC-F" })).toBeNull()
    expect(parseSavedGame({ ...game, code: 12345 })).toBeNull()
  })

  it("keeps the tags and the tunes of a weapon, and refuses what is neither", () => {
    const kit = (weapons: unknown[]) =>
      parseSavedKit({
        weapons,
        mods: [],
        guard: 0,
      })

    const weapon = {
      id: "rifle",
      rarity: 1,
      mag: 30,
      ammo: 120,
      tunes: { damage: 2 },
      tags: { forged: 3, note: "king" },
    }
    expect(kit([weapon])).toEqual({
      weapons: [weapon],
      mods: [],
      guard: 0,
    })
    expect(
      kit([
        {
          ...weapon,
          tags: {
            broken: {},
          },
        },
      ]),
    ).toBeNull()
    expect(
      kit([
        {
          ...weapon,
          tags: { broken: Infinity },
        },
      ]),
    ).toBeNull()
  })
})
