/*
 * Frame time of a host of an online run: N guests sending their pose and
 * their hits, M zombies. Run with `node --import ./server/alias.mjs scripts/bench-host-link.ts`.
 */
import { performance } from 'node:perf_hooks'
import { Game } from '../src/game/core/game.ts'
import type { GameLoop } from '../src/game/core/game-loop.ts'
import { BASE_ZOMBIE } from '../src/game/data/zombies/spawn-rules.ts'
import type { PlayerMessage, Session, SessionMessage } from '../src/game/net/session.ts'
import { playerRow } from '../src/game/systems/multiplayer/rows.ts'
import { KingdomMap } from '../src/game/world/royaume/kingdom-map.ts'
import { World } from '../src/game/world/world.ts'

const guests = Number(process.argv[2] ?? 1)
const enemies = Number(process.argv[3] ?? 48)
const frames = Number(process.argv[4] ?? 6000)
const FRAME = 1 / 60
/** A guest sends its pose twenty times a second. */
const POSE_EVERY = 3
/** A guest reports a hit ten times a second. */
const HIT_EVERY = 6

/** The host of a session whose guests are driven by the benchmark. */
class FakeSession implements Session {
  code: string | null = 'BENCH'
  readonly id = 0
  readonly isHost = true
  bytes = 0
  snapshots = 0
  checkpoints = 0
  #listeners = new Set<(message: SessionMessage) => void>()
  readonly #standIns = Array.from({ length: guests }, (_, seat) => {
    const game = new Game({ loop: { start() {}, stop() {} } as unknown as GameLoop, world: new World() })
    game.startRun('BENCH')
    return {
      seat: seat + 1,
      game,
      row: playerRow(game.player!),
    }
  })

  skinsOf() {
    return {}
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
    const text = JSON.stringify(message)
    this.bytes += text.length
    if (message.type === 'snapshot') this.snapshots++
    if (message.type === 'checkpoint') this.checkpoints++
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
  /** What the guests send during one frame. */
  input(frame: number, enemiesNow: readonly { id: number }[]) {
    if (frame === 0) {
      for (const { seat } of this.#standIns) this.#deliver(seat, { type: 'ready' })
    }

    for (const { seat, row } of this.#standIns) {
      if (frame % POSE_EVERY === seat % POSE_EVERY) this.#deliver(seat, { type: 'pose', row })

      if (frame % HIT_EVERY === seat % HIT_EVERY && enemiesNow.length) {
        this.#deliver(seat, { type: 'hit', enemy: enemiesNow[(seat + frame) % enemiesNow.length]!.id, damage: 1 })
      }
    }
  }
  #deliver(from: number, data: unknown) {
    for (const listener of this.#listeners) listener({ type: 'input', from, data })
  }
  dispose() {
    for (const { game } of this.#standIns) game.dispose()
  }
}

const session = new FakeSession()
const loop = { start() {}, stop() {} } as unknown as GameLoop
const game = new Game({ loop, world: new World({ generator: new KingdomMap() }) })

game.startRun('BENCH', { session })
game.startWaves()

/** Zombies around the squad, as many as asked, back to that many once some fell. */
function fill() {
  const { x, z } = game.player!.position
  const system = game.enemySystem!

  while (system.enemies.length < enemies) {
    const angle = system.enemies.length * 2.4
    const reach = 14 + (system.enemies.length % 12) * 2
    const enemy = system.spawn(BASE_ZOMBIE, { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach }, 1)
    enemy.spawnT = 0
    // A guest's hit takes at least one point: they are not to fall too fast.
    enemy.maxHp = 1e6
    enemy.hp = 1e6
  }
}

const times: number[] = []
const warmup = 300

for (let frame = 0; frame < warmup + frames; frame++) {
  // Nobody dies while the benchmark looks around.
  game.player!.invuln = 1
  if (game.state === 'mods') game.chooseMod(game.progression!.offer[0]!.id)
  fill()
  session.input(frame, game.enemySystem!.enemies)

  const started = performance.now()
  game.update(FRAME)
  const spent = performance.now() - started
  if (frame >= warmup) times.push(spent)
}

times.sort((a, b) => a - b)

const total = times.reduce((sum, value) => sum + value, 0)
const seconds = frames * FRAME

const ms = (value: number) => `${value.toFixed(3)} ms`

console.log(`host: ${guests} guest(s), ${enemies} zombies, ${frames} frames`)
console.log(
  `state ${game.state}, wave ${game.progression?.wave}, ${game.progression?.phase}, score ${game.progression?.score}, ${game.enemySystem!.enemies.length} zombies at the end, ${game.link?.others.length} stand-in(s)`,
)
console.log(`mean frame ${ms(total / times.length)}, p99 ${ms(times[Math.floor(times.length * 0.99)]!)}, worst ${ms(times.at(-1)!)}`)
console.log(`frames over 16.7 ms: ${times.filter((value) => value > 16.7).length}, over 50 ms: ${times.filter((value) => value > 50).length}`)
console.log(`published ${(session.bytes / seconds / 1024).toFixed(1)} KiB/s (${session.snapshots} snapshots, ${session.checkpoints} checkpoints)`)

game.dispose()
session.dispose()
