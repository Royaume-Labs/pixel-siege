import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { LOOT, PLACE_LOOT } from "@/game/data/loot"
import { Player } from "@/game/entities/player/player"
import { rollChestContent } from "@/game/systems/progression/loot-rolls"
import { CHEST_REWARDS, type RewardContext } from "@/game/systems/progression/rewards"

describe("the supplies of a chest of the army", () => {
  it("count grenades and medkits, besides ammunition, care and a shield", () => {
    const types = new Set<string>()

    for (let draw = 0; draw < 1000; draw++) types.add(rollChestContent(() => draw / 1000, { loot: 1, wave: 1, style: "military" }).type)

    expect(types).toEqual(new Set(Object.keys(PLACE_LOOT.military)))
    expect(types.has("grenade")).toBe(true)
    expect(types.has("medkit")).toBe(true)
  })

  it("are handed over to the player who opens the chest", () => {
    const player = new Player({ id: 1, events: new EventBus() })
    const context = { player } as RewardContext

    CHEST_REWARDS.grenade!(context, { type: "grenade" })
    CHEST_REWARDS.medkit!(context, { type: "medkit" })

    expect(player.supplies).toEqual({ grenade: LOOT.chest.grenade, medkit: LOOT.chest.medkit })
  })
})
