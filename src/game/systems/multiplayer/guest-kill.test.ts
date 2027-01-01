import { describe, expect, it } from "vitest"
import { CORE_EVENTS } from "@/game/core/constants"
import { EventBus } from "@/game/core/event-bus"
import { killBy, reportPlayerKill } from "@/game/core/player-kill"
import { Zombie } from "@/game/entities/enemy/zombies/zombie"
import { createDamageSource } from "@/game/weapons/damage"
import { createGuestLink } from "@/game/systems/multiplayer/guest-link"
import { createHostLink } from "@/game/systems/multiplayer/host-link"
import { linkContext, machine, relay } from "@/game/systems/multiplayer/session-test-helper"
import type { PlayerKill } from "@/shared/types/telemetry"

/** Every kill of the local player a bus is told of. */
const killsToldOn = (events: EventBus) => {
  const kills: PlayerKill[] = []
  const weapons: string[] = []
  events.on(CORE_EVENTS.PLAYER_KILL, (kill: PlayerKill) => kills.push(kill))
  events.on(CORE_EVENTS.WEAPON_KILL, ({ weaponId }: { weaponId: string }) => weapons.push(weaponId))
  return { kills, weapons }
}

describe("a kill of the local player in a session", () => {
  it("is told the same way by a host, from the death, and by a guest, from the hit that should kill: the weapon, the quarter, the critical", () => {
    const seat = relay()
    const hostEvents = new EventBus()
    const guestEvents = new EventBus()
    const hostRun = machine(hostEvents)
    const guestRun = machine(guestEvents)
    const host = createHostLink(linkContext(seat(0, true), hostEvents, hostRun))
    const guest = createGuestLink(linkContext(seat(1, false), guestEvents, guestRun))
    const enemy = hostRun.enemies.spawn("zombie-standard", { x: 12, z: -3 })
    enemy.spawnT = 0
    const source = createDamageSource({ attacker: guestRun.player, weaponId: "rifle", critical: true })
    const told = killsToldOn(guestEvents)

    // The guest is known to the host, the zombie to the guest.
    guest.update(0.1)
    host.update(0.1)
    guest.update(0.1)

    const standIn = guestRun.enemies.enemies[0]

    expect(standIn).toBeInstanceOf(Zombie)

    if (!(standIn instanceof Zombie)) return

    // A whole zombie survives any one hit, capped as the host caps it: the hit that should kill is no kill.
    standIn.isAttacked(1e6, source)
    expect(told.kills).toEqual([])
    host.update(0.2)
    guest.update(0.1)
    expect(standIn.hp).toBe(enemy.hp)
    expect(standIn.hp).toBeGreaterThan(0)

    // The next one finishes it: told once, however many hits follow.
    standIn.isAttacked(1e6, source)
    standIn.isAttacked(1e6, source)

    expect(told.weapons).toEqual(["rifle"])
    expect(told.kills).toEqual([killBy(enemy, source, guestRun.world)])

    // What the host tells of a death itself.
    const hostTold = killsToldOn(hostEvents)
    reportPlayerKill(hostEvents, killBy(enemy, source, hostRun.world))

    expect(hostTold).toEqual(told)

    host.dispose()
    guest.dispose()
  })
})
