import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { PROGRESSION_EVENTS, type Storm } from "@/game/systems/progression/progression-system"
import { createGuestLink } from "@/game/systems/multiplayer/guest-link"
import { createHostLink } from "@/game/systems/multiplayer/host-link"
import { linkContext, machine, relay } from "@/game/systems/multiplayer/session-test-helper"

describe("the beacon in a session", () => {
  it("carries the call of a guest to the host, and the storm back to every machine", () => {
    const seat = relay()
    const hostEvents = new EventBus()
    const guestEvents = new EventBus()
    const hostRun = machine(hostEvents)
    const guestRun = machine(guestEvents)
    const host = createHostLink(linkContext(seat(0, true), hostEvents, hostRun))
    const guest = createGuestLink(linkContext(seat(1, false), guestEvents, guestRun))
    hostRun.progression.phase = "break"
    hostRun.progression.wave = 4
    const storms: {
      host: Storm[]
      guest: Storm[]
    } = {
      host: [],
      guest: [],
    }
    hostEvents.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => storms.host.push(storm))
    guestEvents.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => storms.guest.push(storm))

    // A guest the host knows nothing of is not listened to.
    guest.call({ x: 3, y: 0, z: -4 })
    expect(storms.host).toHaveLength(0)

    // Known once it told where it stands.
    guest.update(0.1)
    guest.call({ x: 3, y: 0, z: -4 })

    expect(hostRun.progression.phase).toBe("fighting")
    expect(hostRun.progression.wave).toBe(5)
    expect(storms.host).toHaveLength(1)
    expect(storms.host[0]!.at).toEqual({ x: 3, y: 0, z: -4 })
    // The storm is the same on both machines: the host alone decided where the lightning strikes.
    expect(storms.guest).toEqual(storms.host)
    // The wave of the host is the guest's at its next update.
    guest.update(0.1)
    expect(guestRun.progression.phase).toBe("fighting")
    expect(guestRun.progression.wave).toBe(5)

    // Nothing more to call: the wave is on.
    host.call({ x: 0, y: 0, z: -4.5 })
    guest.call({ x: 3, y: 0, z: -4 })
    expect(storms.host).toHaveLength(1)

    // A call from nowhere is dropped.
    hostRun.progression.phase = "break"
    guest.call({ x: Number.NaN, y: 0, z: -4 })
    expect(storms.host).toHaveLength(1)

    host.dispose()
    guest.dispose()
  })
})
