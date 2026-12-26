/** Two headless games play one run through the relay. */
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Game } from '../src/game/core/game.ts'
import type { GameLoop } from '../src/game/core/game-loop.ts'
import { LOOT_CONTAINERS } from '../src/game/data/loot-containers.ts'
import { SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
import { LootContainer } from '../src/game/systems/progression/loot-container.ts'
import { playerRow } from '../src/game/systems/multiplayer/rows.ts'
import { World } from '../src/game/world/world.ts'
import { attachSessionRelay } from './session-relay.ts'

const server = createServer()
const sessions: SocketSession[] = []
const games: Game[] = []

function createGame(session: SocketSession) {
  const loop = {
    start() {},
    stop() {},
    dispose() {},
  } as unknown as GameLoop
  const game = new Game({ loop, world: new World() })
  game.startRun('CO-OP', { session })
  game.startWaves()
  games.push(game)
  return game
}

/** Runs both games, letting the messages travel, until `done`. */
async function play(done: () => boolean, limit = 400) {
  for (let frame = 0; frame < limit; frame++) {
    for (const game of games) game.update(0.1)
    await new Promise((resolve) => setTimeout(resolve, 2))
    if (done()) return
  }
  throw new Error('The games never got there')
}

let url: string
let host: Game
let guest: Game

beforeAll(async () => {
  attachSessionRelay(server)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  url = `ws://localhost:${port}${SESSION_ENDPOINT}`
  sessions.push(new SocketSession(url), new SocketSession(url))
  const code = await sessions[0].host()
  await sessions[1].join(code)
  host = createGame(sessions[0])
  guest = createGame(sessions[1])
})

afterAll(() => {
  games.forEach((game) => game.dispose())
  sessions.forEach((session) => session.leave())
  server.close()
})

describe('a run shared by two players', () => {
  it('shows each player to the other, and the same enemies', async () => {
    await play(
      () =>
        host.link!.others.length === 1 &&
        guest.link!.others.length === 1 &&
        guest.enemySystem!.enemies.length > 0,
    )

    const ids = new Set(host.enemySystem!.enemies.map(({ id }) => id))
    for (const { id } of guest.enemySystem!.enemies) expect(ids).toContain(id)
    expect(guest.loot!.chests.map(({ id }) => id)).toEqual(
      host.loot!.chests.map(({ id }) => id),
    )
  })

  it('counts on the host what the guest kills', async () => {
    await play(() => guest.enemySystem!.enemies.some((e) => e.spawnT <= 0))
    const enemy = guest.enemySystem!.enemies.find((e) => e.spawnT <= 0)!
    // No single hit drops a zombie: two do.
    enemy.isAttacked(1e6)
    enemy.isAttacked(1e6)

    await play(() => guest.enemySystem!.kills === 1)

    expect(host.enemySystem!.enemies.some(({ id }) => id === enemy.id)).toBe(
      false,
    )
    expect(guest.progression!.score).toBe(host.progression!.score)
  })

  it('opens a container for everybody', async () => {
    // An empty world has no building to put one in.
    host.loot!.chests.push({
      id: 1,
      x: 3,
      z: 3,
      content: { type: 'points' },
      container: new LootContainer(LOOT_CONTAINERS.chest),
    })
    await play(() => guest.loot!.chests.length === 1)
    const chest = guest.loot!.chests[0]
    Object.assign(guest.player!.position, { x: chest.x, z: chest.z })
    const [remote] = host.link!.others
    await play(() => Math.abs(remote.position.x - chest.x) < 0.1)

    guest.loot!.open(chest)

    await play(() => guest.loot!.chests[0].container.state !== 'closed')
    expect(host.loot!.chests[0].container.state).not.toBe('closed')
  })

  it('forgets a player who leaves', async () => {
    const extra = new SocketSession(url)
    sessions.push(extra)
    await extra.join(sessions[0].code!)
    extra.send({
      type: 'input',
      data: { type: 'pose', row: playerRow(guest.player!) },
    })
    await play(() => host.link!.others.length === 2)

    extra.leave()

    await play(
      () => host.link!.others.length === 1 && guest.link!.others.length === 1,
    )
  })

  it('ends for all once everybody has fallen', async () => {
    for (const game of games) {
      const player = game.player!
      player.invuln = 0
      player.shieldT = 0
      player.winds = 0
      player.isAttacked(1e6)
    }

    await play(() => host.state === 'end' && guest.state === 'end')
  })
})
