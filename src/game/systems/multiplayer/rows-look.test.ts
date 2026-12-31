import { describe, expect, it } from "vitest"

import { EventBus } from "@/game/core/event-bus"
import { DEFAULT_LOOK, encodeLook, fullLook, WARDROBE_COLLECTIONS, WARDROBE_SLOTS, type SoldierLook } from "@/game/data/wardrobe"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { sentKit } from "@/game/systems/multiplayer/kit"
import { applyRow, playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"

const [KINGDOM, GENDARMERIE, BOTS] = WARDROBE_COLLECTIONS

/** The first outfit of a collection, each piece in its slot. */
const outfitOf = (collection: (typeof WARDROBE_COLLECTIONS)[number]) =>
  Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, collection.pieces.find(({ slot: of }) => of === slot)!.id]))

/** One piece of each of three collections: a look mixed as the wardrobe allows. */
const MIXED: SoldierLook = { ...outfitOf(GENDARMERIE!), top: outfitOf(BOTS)!.top!, helmet: outfitOf(KINGDOM)!.helmet! }

const local = () => {
  const registry = createWeaponRegistry()
  const player = new Player({ id: 1, events: new EventBus() })
  player.weaponry.giveWeapon(registry, "rifle")
  return { player, registry }
}

describe("the look of a player, sent to the others", () => {
  it("is written in their row with every piece of it", () => {
    const { player, registry } = local()
    player.look = MIXED

    expect(playerRow(player).look).toBe(encodeLook(MIXED))
    expect(String(playerRow(player).look).split(",")).toEqual(WARDROBE_SLOTS.map((slot) => MIXED[slot]))

    registry.dispose()
  })

  it("dresses a stand-in with it as soon as it arrives", () => {
    const { player, registry } = local()
    player.look = MIXED

    const standIn = remotePlayer(1, playerRow(player))

    expect(standIn.id).toBe(2)
    expect(standIn.look).toEqual(fullLook(MIXED))
    expect(sentKit(standIn)?.weapons.map(({ id }) => id)).toContain("rifle")

    registry.dispose()
  })

  it("changes the stand-in when the player changed, and only then", () => {
    const { player, registry } = local()
    const standIn = remotePlayer(1, playerRow(player))
    const before = standIn.look

    // The same look sent again is not a new one.
    applyRow(standIn, playerRow(player))
    expect(standIn.look).toBe(before)

    player.look = { ...MIXED, helmet: outfitOf(KINGDOM!).helmet, gloves: "" }
    applyRow(standIn, playerRow(player))
    expect(standIn.look).not.toBe(before)
    expect(standIn.look).toEqual(fullLook(player.look))

    // Back to the first one: a new object again, for those who compare identities.
    player.look = MIXED
    applyRow(standIn, playerRow(player))
    expect(standIn.look).toEqual(fullLook(MIXED))

    registry.dispose()
  })

  it("falls back on the first soldier when the row says nothing of it", () => {
    const { player, registry } = local()
    player.look = MIXED
    const standIn = remotePlayer(1, playerRow(player))

    applyRow(standIn, { ...playerRow(player), look: "" })
    // An empty look: the first soldier of the kingdom.
    expect(standIn.look).toEqual({})
    expect(fullLook(standIn.look)).toEqual(DEFAULT_LOOK)

    registry.dispose()
  })
})
