import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { Player } from "@/game/entities/player/player"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { LootSystem } from "@/game/systems/progression/loot-system"
import { PROGRESSION_EVENTS, ProgressionSystem, type Storm } from "@/game/systems/progression/progression-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import type { LinkContext } from "@/game/systems/multiplayer/context"
import { createGuestLink } from "@/game/systems/multiplayer/guest-link"
import { createHostLink } from "@/game/systems/multiplayer/host-link"
import type { PlayerMessage, Session, SessionMessage } from "@/game/net/session"

const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.next()
}

/** Two seats joined by a wire: what a player sends goes to the host, what the host sends to the others. */
const relay = () => {
  const seats = new Map<
    number,
    {
      host: boolean
      listeners: Set<(message: SessionMessage) => void>
    }
  >()
  const deliver = (to: number, message: SessionMessage) => {
    for (const listener of seats.get(to)!.listeners) listener(message)
  }
  const seat = (id: number, host: boolean): Session => {
    seats.set(id, { host, listeners: new Set() })
    return {
      code: "ROOM",
      id,
      isHost: host,
      nameOf: () => null,
      skinsOf: () => ({}),
      takeUnderway: () => false,
      takeCheckpoint: () => undefined,
      host: async () => "ROOM",
      join: async () => {},
      send(message: PlayerMessage) {
        if (message.type === "input") {
          const [hostId] = [...seats].find(([, seat]) => seat.host)!
          deliver(hostId, { ...message, from: id })
        } else if (message.type === "snapshot") {
          for (const [other, seat] of seats) if (!seat.host) deliver(other, message)
        }
      },
      receive(listener) {
        seats.get(id)!.listeners.add(listener)
        return () => seats.get(id)!.listeners.delete(listener)
      },
      leave() {},
    }
  }
  return seat
}

/** What a machine runs: its player, and for the host the waves. */
const machine = (events: EventBus) => {
  const world = createBoxWorld()
  const weapons = createWeaponRegistry()
  const player = new Player({
    id: 1,
    events,
    position: { x: 0, y: 0, z: 0 },
  })
  const enemies = new EnemySystem({
    events,
    world,
    getPlayer: () => player,
    random: stream("enemy"),
  })
  const progression = new ProgressionSystem({
    events,
    world,
    enemies,
    getPlayer: () => player,
    playerCount: () => 2,
    difficulty: DIFFICULTIES.normal,
    random: stream("waves"),
  })
  const loot = new LootSystem({
    events,
    world,
    difficulty: DIFFICULTIES.normal,
    random: stream("loot"),
    wave: () => progression.wave,
    context: () => ({
      player,
      weapons,
      ammoFactor: 1,
      addScore: () => {},
    }),
  })
  return { player, weapons, enemies, progression, loot }
}

const context = (session: Session, events: EventBus, run: ReturnType<typeof machine>): LinkContext =>
  ({
    session,
    events,
    player: run.player,
    world: createBoxWorld(),
    weapons: run.weapons,
    enemies: () => run.enemies,
    progression: () => run.progression,
    loot: () => run.loot,
    ground: () => null,
    gunfire: () => {},
    ghostRound: () => {},
    boom: () => {},
    rejoin: () => null,
    restore: () => {},
    park: () => {},
    checkpoint: () => null,
    end: () => {},
  }) as unknown as LinkContext

describe("the beacon in a session", () => {
  it("carries the call of a guest to the host, and the storm back to every machine", () => {
    const seat = relay()
    const hostEvents = new EventBus()
    const guestEvents = new EventBus()
    const hostRun = machine(hostEvents)
    const guestRun = machine(guestEvents)
    const host = createHostLink(context(seat(0, true), hostEvents, hostRun))
    const guest = createGuestLink(context(seat(1, false), guestEvents, guestRun))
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
