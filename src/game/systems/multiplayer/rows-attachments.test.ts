import { describe, expect, it } from "vitest"

import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { attachmentsBack, attachmentsKey } from "@/game/weapons/attachments"
import { applyRow, playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"

const MOUNTED = { muzzle: "suppressor", side: "laser" }

const local = () => {
  const registry = createWeaponRegistry()
  const player = new Player({ id: 1, events: new EventBus() })
  player.weaponry.giveWeapon(registry, "rifle")
  return { player, registry }
}

describe("the attachments of the weapon in hand, sent to the others", () => {
  it("are written in the row of the player as one short line, in the order of the mounts", () => {
    const { player, registry } = local()
    player.weaponry.current!.attachments = { side: "laser", muzzle: "suppressor" }

    expect(playerRow(player).attachments).toBe("muzzle:suppressor,side:laser")
    expect(attachmentsBack("muzzle:suppressor,side:laser")).toEqual(MOUNTED)
    registry.dispose()
  })

  it("dress a stand-in with them, and follow a change of them as a change of weapon", () => {
    const { player, registry } = local()
    const row = { ...playerRow(player), weapon: "rifle", attachments: attachmentsKey(MOUNTED) }
    const standIn = remotePlayer(1, row, registry)

    expect(standIn.weaponry.current!.id).toBe("rifle")
    expect(standIn.weaponry.current!.attachments).toEqual(MOUNTED)
    expect(standIn.weaponry.current!.effective).toMatchObject({ accuracy: 1, damage: -2, rate: 1 })

    // The same weapon, another attachment: the stand-in wears it.
    applyRow(standIn, { ...row, attachments: "muzzle:suppressor" }, registry)
    expect(standIn.weaponry.current!.attachments).toEqual({ muzzle: "suppressor" })

    // A line that is not one mounts nothing: what another machine sends is not trusted.
    applyRow(standIn, { ...row, attachments: "muzzle:gone" }, registry)
    expect(standIn.weaponry.current!.attachments).toEqual({})

    standIn.weaponry.current!.attachments = MOUNTED
    applyRow(standIn, { ...row, attachments: "" }, registry)
    expect(standIn.weaponry.current!.attachments).toEqual({})
    registry.dispose()
  })
})
