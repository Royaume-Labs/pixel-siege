import { describe, expect, it, vi } from "vitest"
import { unlocksAt, weaponsAt } from "@/game/data/progression"
import type { HudStation } from "@/shared/types/hud"
import { MAIN_SLOT } from "@/game/components/player/weaponry"
import { Game } from "@/game/core/game"
import type { Player } from "@/game/entities/player/player"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { stationHud } from "@/game/run/station-hud"

const KIT = {
  main: { id: "heavy-assault-rifle", rarity: 1 },
  side: { id: "magnum-revolver", rarity: 1 },
}

/** What a station of `kind` holds; the armoury and the supply share a shape, with fields of their own. */
type OfKind<K extends HudStation["kind"]> = K extends "workbench"
  ? Extract<HudStation, { kind: "workbench" }>
  : Extract<HudStation, { kind: "supply" | "armory" }>

/** Puts one station within reach of the player and reads its screen, as what that station holds. */
const screen = <K extends HudStation["kind"]>(game: Game, player: Player, kind: K): OfKind<K> => {
  const { x, y, z } = player.position
  game.shop.stations.stations = [{ kind, x, y, z, yaw: 0 }]
  const hud = stationHud(game, player)

  if (hud?.kind !== kind) throw new Error(`No ${kind} within reach`)

  return hud as OfKind<K>
}

/** A run under way at wave 12, with the class; without a level, everything is open. */
const setup = (level?: number) => {
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: createBoxWorld(),
    ...(level === undefined ? {} : { profile: { unlocks: unlocksAt(level) } }),
    classKit: KIT,
  })
  game.startRun()
  game.progression!.wave = 12
  const player = game.player!
  const at = <K extends HudStation["kind"]>(kind: K) => screen(game, player, kind)

  return { game, player, at }
}

describe("a station and the unlocks of the player", () => {
  it("refuses what the level has not opened, and shows nothing to buy", () => {
    const { game, player, at } = setup(0)

    expect(at("supply").offers.map(({ id }) => id)).toEqual(["ammo"])
    expect(game.shop.deal(player, { type: "medkit" })).toBeNull()
    expect(game.shop.deal(player, { type: "grenade" })).toBeNull()

    const armory = at("armory")
    expect(game.shop.deal(player, { type: "reroll" })).toBeNull()
    expect(armory.reroll).toBeUndefined()
    expect(armory.offers).toHaveLength(2)
    expect(
      game.shop
        .armoryOffers(player)
        .map(({ id }) => id)
        .toSorted(),
    ).toEqual(weaponsAt(0).toSorted())

    const workbench = at("workbench")
    expect(game.shop.deal(player, { type: "rarity", slot: MAIN_SLOT })).toBeNull()
    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "damage" })).toBeNull()
    expect(workbench.weapons.map(({ upgrade }) => upgrade)).toEqual([null, null])
    expect(workbench.tunes[MAIN_SLOT]).toEqual([])
    expect(workbench.tunes[1]).toEqual([])
  })

  it("sells the tunes that are open, on open weapons alone", () => {
    const { game, player, at } = setup(6)
    const open = player.weaponry.weapons[MAIN_SLOT]!

    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "damage" })?.item).toBe("tune-damage")
    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "rate" })).toBeNull()
    expect(game.shop.deal(player, { type: "rarity", slot: MAIN_SLOT })).toBeNull()
    expect(at("workbench").tunes[MAIN_SLOT]!.map(({ stat }) => stat)).toEqual(["damage"])

    // A weapon carried that is not open is left alone.
    player.weaponry.weapons[MAIN_SLOT] = game.weaponRegistry.createInstance("railgun", { rarityIdx: 2 })
    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "damage" })).toBeNull()
    expect(at("workbench").weapons.map(({ slot }) => slot)).toEqual([1])

    player.weaponry.weapons[MAIN_SLOT] = open
    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "damage" })?.item).toBe("tune-damage")
  })

  it("goes on selling by the unlocks the run started with when the profile changes meanwhile: the new ones are for the next run", () => {
    const { game, player, at } = setup(14)

    game.setProgression({ unlocks: unlocksAt(0) })

    expect(at("supply").offers.map(({ id }) => id)).toEqual(["ammo", "medkit", "grenade"])
    expect(at("workbench").tunes[MAIN_SLOT]!.map(({ stat }) => stat)).toContain("damage")
    expect(game.shop.deal(player, { type: "medkit" })).not.toBeNull()
  })

  it("sells everything to a player without a profile", () => {
    const { game, player, at } = setup()

    expect(game.shop.deal(player, { type: "medkit" })).not.toBeNull()
    expect(game.shop.deal(player, { type: "grenade" })).not.toBeNull()
    expect(game.shop.deal(player, { type: "reroll" })).not.toBeNull()
    expect(game.shop.deal(player, { type: "rarity", slot: MAIN_SLOT })).not.toBeNull()
    expect(game.shop.deal(player, { type: "tune", slot: MAIN_SLOT, stat: "rate" })).not.toBeNull()

    expect(at("supply").offers.map(({ id }) => id)).toEqual(["ammo", "medkit", "grenade"])
    expect(typeof at("armory").reroll).toBe("number")
    expect(at("armory").offers).toHaveLength(3)
    const workbench = at("workbench")
    expect(workbench.weapons.map(({ upgrade }) => upgrade !== null)).toEqual([true, true])
    expect(workbench.tunes[MAIN_SLOT]!.map(({ stat }) => stat)).toContain("rate")
  })
})
