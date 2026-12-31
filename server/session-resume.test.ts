import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { SESSION_ENDPOINT } from "@/game/net/protocol"
import { SocketSession } from "@/game/net/socket-session"
import { KingdomMap } from "@/game/world/royaume/kingdom-map"
import { World } from "@/game/world/world"
import { attachSessionRelay } from "./session-relay.ts"

const server = createServer()
const relay = attachSessionRelay(server)
let url = ""

beforeAll(async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {})
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  url = `ws://localhost:${port}${SESSION_ENDPOINT}`
})

afterAll(() => {
  vi.restoreAllMocks()
  server.close()
})

const games: Game[] = []

/** A player in a headless run, hosting unless given a code. */
const enter = async (key: string, code?: string) => {
  const session = new SocketSession(url, key.repeat(32))
  if (code) await session.join(code)
  else await session.host()
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    world: new World({ generator: new KingdomMap() }),
  })
  games.push(game)
  game.startRun("SEED", { session })
  game.startWaves()
  return { game, session }
}

/** Let the games and the messages between them go on for `seconds`. */
const play = async (seconds: number, running: Game[]) => {
  for (let frame = 0; frame < seconds * 20; frame++) {
    for (const game of running) {
      // Nobody dies while the test looks around.
      if (game.player) game.player.invuln = 1
      game.update(0.05)
    }

    await new Promise((resolve) => setTimeout(resolve, 2))
  }
}

/** Where the zombies stand, at the precision a checkpoint keeps them: a run taken up again stands exactly there. */
const positions = (game: Game) =>
  game.enemySystem!.enemies.map(({ id, position }) => [id, Math.round(position.x * 100) / 100, Math.round(position.z * 100) / 100])

describe("an online run people leave", { timeout: 120_000 }, () => {
  it("goes to another host, freezes, and is found again", async () => {
    const first = await enter("a")

    const code = first.session.code!
    await play(8, [first.game])
    const second = await enter("b", code)
    await play(3, [first.game, second.game])
    second.game.player!.position.x += 4
    const left = second.game.player!.position.x
    await play(1, [first.game, second.game])
    expect(first.game.progression!.wave).toBe(1)
    expect(first.game.enemySystem!.enemies.length).toBeGreaterThan(0)

    // The guest quits and comes back to its place and its kit.
    second.session.leave()
    await play(1, [first.game])
    const back = await enter("b", code)
    await play(2, [first.game, back.game])
    expect(back.game.player!.position.x).toBeCloseTo(left, 0)
    expect(back.game.player!.weaponry.weapons.filter(Boolean)).not.toHaveLength(0)

    // The host quits: the other one takes the run over.
    first.game.flushCheckpoint()
    const pending = first.game.progression!.pending
    first.session.leave()
    await play(1, [back.game])
    expect(back.session.isHost).toBe(true)
    expect(back.game.progression!.phase).toBe("fighting")
    expect(back.game.progression!.pending).toBeLessThanOrEqual(pending)
    expect(back.game.progression!.pending).toBeGreaterThan(0)

    // Everybody is out: nothing moves until somebody is back.
    back.game.flushCheckpoint()
    const frozen = positions(back.game)
    const left2 = back.game.progression!.pending
    back.session.leave()
    await vi.waitFor(() => expect(relay.size).toBe(0))

    const last = await enter("a", code)
    expect(last.session.isHost).toBe(true)
    // No arrival by air for a run already under way.
    expect(last.game.arrival.drop).toBeNull()
    expect(last.game.progression!.wave).toBe(1)
    expect(last.game.progression!.pending).toBe(left2)
    expect(positions(last.game)).toEqual(frozen)
    await play(3, [last.game])
    expect(positions(last.game)).not.toEqual(frozen)

    last.session.leave()

    for (const game of games) game.dispose()
  })

  it("finishes the arrival when the host leaves aboard the aircraft", async () => {
    const enterKingdom = async (key: string, code?: string) => {
      const session = new SocketSession(url, key.repeat(32))
      if (code) await session.join(code)
      else await session.host()
      const game = new Game({
        loop: { start: vi.fn(), stop: vi.fn() },
        world: new World({ generator: new KingdomMap() }),
      })
      game.startRun("kingdom", {
        session,
        drop: { skippable: true },
      })
      game.startWaves()
      return { game, session }
    }
    const host = await enterKingdom("c")

    const code = host.session.code!
    const guest = await enterKingdom("d", code)
    await play(2, [host.game, guest.game])
    host.session.leave()
    host.game.dispose()
    await play(1, [guest.game])
    expect(guest.session.isHost).toBe(true)
    expect(guest.game.progression!.phase).toBe("idle")
    guest.game.arrival.skip()
    await play(1, [guest.game])
    expect(guest.game.progression!.phase).toBe("fighting")
    guest.session.leave()
    guest.game.dispose()
  })
})
