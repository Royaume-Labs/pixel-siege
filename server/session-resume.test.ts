import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { GATE_HOLD } from "@/game/data/gate"
import { hudReport } from "@/game/run/hud-report"
import { SESSION_ENDPOINT } from "@/game/net/protocol"
import { SocketSession } from "@/game/net/socket-session"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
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
    world: new World({ generator: mapForMode(DEFAULT_MODE) }),
  })
  games.push(game)
  game.startRun("SEED", { session })
  game.startWaves()
  // The squad passes the gate at once: the wave starts, and the run is under way for whoever joins.
  const { resumeInside } = mapForMode(DEFAULT_MODE)
  Object.assign(game.player!.position, { x: resumeInside.x, z: resumeInside.z })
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
        world: new World({ generator: mapForMode(DEFAULT_MODE) }),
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
    // On the ground outside the gate: the wave waits there until the squad has passed.
    expect(guest.game.progression!.phase).toBe("idle")
    Object.assign(guest.game.player!.position, { x: mapForMode(DEFAULT_MODE).resumeInside.x, z: mapForMode(DEFAULT_MODE).resumeInside.z })
    await play(1, [guest.game])
    expect(guest.game.progression!.phase).toBe("fighting")
    guest.session.leave()
    guest.game.dispose()
  })

  it("waits at the gate for a guest outside, tells them the seconds, and sets them inside past the grace", async () => {
    const host = await enter("e")
    const code = host.session.code!
    const guest = await enter("f", code)
    // Both outside, as the arrival leaves them: the wave waits at the gate.
    for (const { game } of [host, guest]) Object.assign(game.player!.position, { x: game.world.spawn.x, z: game.world.spawn.z })
    await play(2, [host.game, guest.game])
    expect(host.game.progression!.phase).toBe("idle")
    expect(guest.game.progression!.phase).toBe("idle")
    expect(hudReport(guest.game).gate).toEqual({ seconds: null })

    // The host passes the gate: it waits for the guest, who is told for how long.
    const { resumeInside } = mapForMode(DEFAULT_MODE)
    Object.assign(host.game.player!.position, { x: resumeInside.x, z: resumeInside.z })
    await play(3, [host.game, guest.game])
    expect(host.game.progression!.phase).toBe("idle")
    expect(host.game.world.map!.fixtures!.entranceOpen).toBe(true)
    const told = hudReport(guest.game).gate!
    expect(told.seconds).not.toBeNull()
    expect(told.seconds!).toBeLessThan(GATE_HOLD.grace)
    expect(told.seconds!).toBeGreaterThan(GATE_HOLD.grace - 10)

    // Past the grace the guest stands inside: the gate shuts, and the wave starts.
    await play(GATE_HOLD.grace, [host.game, guest.game])
    expect(guest.game.player!.position.z).toBeLessThan(mapForMode(DEFAULT_MODE).fixtures!.gateZ)
    expect(host.game.progression!.phase).toBe("fighting")
    expect(guest.game.progression!.phase).toBe("fighting")
    expect(guest.game.world.map!.fixtures!.entranceOpen).toBe(false)

    host.session.leave()
    guest.session.leave()
  })
})
