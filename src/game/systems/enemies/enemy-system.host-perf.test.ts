import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { Player } from "@/game/entities/player/player"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { ENEMY_EVENTS, EnemySystem } from "@/game/systems/enemies/enemy-system"

const DT = 0.05

/** A run with the local player and a stand-in, as a host of a session knows them. */
const setup = (remote: Player) => {
  const events = new EventBus()
  const player = new Player({
    events,
    position: { x: 0, y: 0, z: 0 },
  })
  const rng = new SeededRandom(hashSeed("enemy:host"))
  const system = new EnemySystem({
    events,
    world: createBoxWorld({ box: null }),
    getPlayer: () => player,
    getPlayers: () => [player, remote],
    random: () => rng.next(),
  })
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += DT) system.update(DT)
  }
  return { events, player, system, run }
}

describe("a host of a session", () => {
  it("does not take the feedback of the blows a stand-in takes", () => {
    const remote = new Player({
      events: new EventBus(),
      position: { x: 30, y: 0, z: 0 },
    })
    const { events, system, run } = setup(remote)
    const hurts: number[] = []
    events.on(ENEMY_EVENTS.PLAYER_HURT, ({ damage }: { damage: number }) => hurts.push(damage))

    system.spawn("zombie-standard", { x: 31, z: 0 })
    run(3.3)

    expect(remote.maxHp - remote.hp).toBe(10)
    expect(hurts).toEqual([])
  })

  it("still feels the blows that reach its own player", () => {
    const remote = new Player({
      events: new EventBus(),
      position: { x: 30, y: 0, z: 0 },
    })
    const { events, system, player, run } = setup(remote)
    const hurts: number[] = []
    events.on(ENEMY_EVENTS.PLAYER_HURT, (payload: unknown) => {
      hurts.push((payload as { damage: number }).damage)
    })

    system.spawn("zombie-standard", { x: 1, z: 0 })
    run(3.3)

    expect(player.maxHp - player.hp).toBe(10)
    expect(hurts).toEqual([10])
  })
})
