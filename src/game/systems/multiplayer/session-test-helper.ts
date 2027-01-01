/*
 * A session of the tests: two seats or more joined by a wire, each running
 * what a machine runs, and the context a link is wired into.
 */
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { Player } from "@/game/entities/player/player"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { LootSystem } from "@/game/systems/progression/loot-system"
import { ProgressionSystem } from "@/game/systems/progression/progression-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import type { LinkContext } from "@/game/systems/multiplayer/context"
import type { PlayerMessage, Session, SessionMessage } from "@/game/net/session"
import type { World } from "@/game/world/world"

const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.next()
}

/** Seats joined by a wire: what a player sends goes to the host, what the host sends to the others. */
export const relay = () => {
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
export const machine = (events: EventBus) => {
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
  return { world, player, weapons, enemies, progression, loot }
}

/** What a link may touch of a machine of the tests. */
export const linkContext = (session: Session, events: EventBus, run: ReturnType<typeof machine>, world: World = run.world): LinkContext =>
  ({
    session,
    events,
    player: run.player,
    world,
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
