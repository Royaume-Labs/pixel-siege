import { describe, expect, it } from "vitest"
import type { GameLoop } from "@/game/core/game-loop"
import { Game } from "@/game/core/game"
import { ACTOR_EVENTS } from "@/game/entities/actor"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { Player } from "@/game/entities/player/player"
import type { PlayerMessage, Session, SessionMessage } from "@/game/net/session"
import { World } from "@/game/world/world"
import { ENEMY_EVENTS } from "@/game/systems/enemies/enemy-system"
import { enemyRow, playerRow } from "@/game/systems/multiplayer/rows"
import { createWounds } from "@/game/entities/enemy/wounds"
import { EventBus } from "@/game/core/event-bus"
import { createEnemyRegistry } from "@/game/systems/enemies/enemy-registry"

/** A host whose one guest is driven by the test. */
class FakeSession implements Session {
  code: string | null = "TEST"
  readonly id = 0
  readonly isHost = true
  readonly sent: PlayerMessage[] = []
  #listeners = new Set<(message: SessionMessage) => void>()

  skinsOf() {
    return {}
  }
  nameOf() {
    return null
  }
  takeUnderway() {
    return false
  }
  takeCheckpoint() {
    return undefined
  }
  host() {
    return Promise.resolve(this.code!)
  }
  join() {
    return Promise.resolve()
  }
  send(message: PlayerMessage) {
    this.sent.push(message)
  }
  receive(listener: (message: SessionMessage) => void) {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }
  leave() {
    this.code = null
  }
  /** What the guest tells the host. */
  say(data: unknown) {
    for (const listener of this.#listeners) listener({ type: "input", from: 1, data })
  }
}

const host = (session: Session) => {
  const game = new Game({ loop: { start() {}, stop() {} } as unknown as GameLoop, world: new World() })
  game.startRun("HOST", { session })
  game.startWaves()
  return game
}

describe("the host of a session", () => {
  it("shows its own hits and feels its own blows, not those of its guest", () => {
    const session = new FakeSession()
    const game = host(session)
    const events = new EventBus()
    const guest = new Player({
      id: 2,
      events,
      position: { x: 30, y: 0, z: 0 },
    })
    session.say({ type: "pose", row: playerRow(guest) })
    const remote = game.link!.others[0]!

    const numbers: number[] = []
    const hurts: number[] = []
    game.events.on(ACTOR_EVENTS.HIT, (payload: unknown) => {
      const { actor, damage } = payload as {
        actor: { type: string }
        damage: number
      }
      if (actor !== game.player && actor.type === "enemy") numbers.push(damage)
    })
    game.events.on(ENEMY_EVENTS.PLAYER_HURT, (payload: unknown) => {
      hurts.push((payload as { damage: number }).damage)
    })

    // A zombie strikes the guest: the host neither bleeds nor flinches.
    const zombie = game.enemySystem!.spawn("zombie-standard", { x: 31, z: 0 })
    zombie.spawnT = 0
    remote.invuln = 0

    for (let frame = 0; frame < 70; frame++) game.update(0.05)

    expect(hurts).toEqual([])
    expect(game.hurtCount).toBe(0)
    const told = session.sent.flatMap((message) =>
      message.type === "snapshot"
        ? (
            message.data as {
              events: {
                type: string
                to: number
                damage: number
              }[]
            }
          ).events
        : [],
    )
    expect(told).toContainEqual({ type: "hurt", to: 1, damage: 10 })

    // The host shoots: the number shows, wherever the zombie stands.
    const target = game.enemySystem!.enemies.find((enemy) => enemy.alive)!
    game.combatSystem!.collectEnemyViews()
    target.isAttacked(5, { attacker: game.player })

    expect(numbers).toEqual([5])

    game.dispose()
  })

  it("carries whole wounds without writing them again", () => {
    const registry = createEnemyRegistry()
    const enemy = registry.create("zombie-standard", {
      id: 7,
      position: { x: 0, y: 0, z: 0 },
      difficulty: DIFFICULTIES.normal,
      wave: 1,
      events: new EventBus(),
      random: () => 0,
    })

    expect(enemyRow(enemy).wounds).toBe(JSON.stringify({ ...createWounds(), burst: undefined }))

    enemy.wound({ zone: "legs", x: 0, y: 0, z: 0 }, 1e6, "shot")
    expect(enemyRow(enemy).wounds).not.toBe(JSON.stringify({ ...createWounds(), burst: undefined }))
    expect(JSON.parse(enemyRow(enemy).wounds as string)).toMatchObject({ legs: true })
  })
})
