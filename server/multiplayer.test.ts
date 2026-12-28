/** Two headless games play one run through the relay. */
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Game } from '../src/game/core/game.ts'
import type { GameLoop } from '../src/game/core/game-loop.ts'
import { MAX_HIT_SHARE } from '../src/game/data/zombies/spawn-rules.ts'
import { SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import { SocketSession } from '../src/game/net/socket-session.ts'
import { playerRow } from '../src/game/systems/multiplayer/rows.ts'
import { World } from '../src/game/world/world.ts'
import { attachSessionRelay } from './session-relay.ts'

const server = createServer()
const sessions: SocketSession[] = []
const games: Game[] = []
let relay: ReturnType<typeof attachSessionRelay>

function createGame(session: SocketSession) {
  const loop = { start() {}, stop() {}, dispose() {} } as unknown as GameLoop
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
  relay = attachSessionRelay(server)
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
    await play(() => host.link!.others.length === 1 && guest.link!.others.length === 1 && guest.enemySystem!.enemies.length > 0)

    const ids = new Set(host.enemySystem!.enemies.map(({ id }) => id))

    for (const { id } of guest.enemySystem!.enemies) expect(ids).toContain(id)

    expect(guest.loot!.chests.map(({ id }) => id)).toEqual(host.loot!.chests.map(({ id }) => id))
  })

  it('counts on the host what the guest kills', async () => {
    await play(() => guest.enemySystem!.enemies.some((e) => e.spawnT <= 0))
    const enemy = guest.enemySystem!.enemies.find((e) => e.spawnT <= 0)!
    // No single hit drops a zombie: two do.
    enemy.isAttacked(1e6)
    enemy.isAttacked(1e6)

    await play(() => guest.enemySystem!.kills === 1)

    expect(host.enemySystem!.enemies.some(({ id }) => id === enemy.id)).toBe(false)
    expect(guest.progression!.score).toBe(host.progression!.score)
  })

  it('opens a container for everybody', async () => {
    await play(() => guest.loot!.chests.length > 0)
    const chest = guest.loot!.chests[0]
    Object.assign(guest.player!.position, { x: chest.x, z: chest.z })
    const [remote] = host.link!.others
    await play(() => Math.abs(remote.position.x - chest.x) < 0.1)

    guest.loot!.open(chest)

    await play(() => guest.loot!.chests[0].container.state !== 'closed')
    expect(host.loot!.chests[0].container.state).not.toBe('closed')
  })

  it('says in the list of the games that the squad paused, then that it went on', async () => {
    // The one game of this server: it is private, so its code is nobody's here.
    const game = () => relay.list()[0]!

    // The host alone in their menu freezes nothing: the guest plays on, and the run goes on being reported.
    host.pause()
    await play(() => game().wave > 0)
    expect(game().paused).toBe(false)

    guest.pause()
    await play(() => game().paused === true)
    expect(game()).toMatchObject({ players: 2, underway: true })

    guest.resume()
    await play(() => game().paused === false)
    host.resume()
    await play(() => host.state === 'playing' && guest.state === 'playing')
  })

  it('tears on the host what a guest shot, never past the share of one hit, and says it back', async () => {
    await play(() => guest.enemySystem!.enemies.some((enemy) => enemy.spawnT <= 0 && enemy.hp === enemy.maxHp))
    const seen = guest.enemySystem!.enemies.find((enemy) => enemy.spawnT <= 0 && enemy.hp === enemy.maxHp)!
    const real = host.enemySystem!.enemies.find(({ id }) => id === seen.id)!

    // The arm of a guest's bullet, as the guest's own shot located it.
    seen.wound({ zone: 'armLeft', x: -0.3, y: 0.8, z: 0 }, 1e6, 'shot-of-the-guest')

    await play(() => real.wounds.armLeft === true)
    expect(real.wounds.taken.armLeft).toBe(real.maxHp * MAX_HIT_SHARE)
    await play(() => seen.wounds.armLeft === true)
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

    await play(() => host.link!.others.length === 1 && guest.link!.others.length === 1)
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
