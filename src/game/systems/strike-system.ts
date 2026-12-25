/*
 * Air strikes: a craft crosses the sky, its bombs fall where the caller aimed,
 * and whatever stands there is hurt, thrown back or levelled. Every machine
 * of a session plays the same strike from the same order; each hurts its own
 * player, and the host alone hurts the enemies.
 */
import { STRIKES, type StrikeKind } from '../data/strikes.ts'

export const STRIKE_EVENTS = Object.freeze({
  /** `{ kind, position }`: a bomb hit the ground. */
  EXPLODED: 'strike-exploded',
  /** `{ distance }`: the local player was caught by a blast. */
  CAUGHT: 'strike-caught',
})

interface Vector {
  x: number
  y: number
  z: number
}

export interface StrikeOrder {
  kind: StrikeKind
  /** Target on the ground. */
  x: number
  z: number
  /** Direction of flight, a unit vector. */
  dx: number
  dz: number
}

export interface Bomb {
  /** Where it lands. */
  target: Vector
  releaseAt: number
  landsAt: number
  done: boolean
}

export interface Strike extends StrikeOrder {
  age: number
  bombs: Bomb[]
}

export interface Zone {
  x: number
  z: number
  radius: number
  left: number
  damagePerSecond: number
}

interface Body {
  position: Vector
  height: number
  alive: boolean
  isAttacked(damage: number): number
}

export interface StrikePlayer extends Body {
  hp: number
  guard: number
  shieldT: number
  vy: number
  knock: { x: number; z: number; t: number } | null
}

export interface StrikeOptions {
  heightAt(x: number, z: number): number
  /** Height of whatever stands there: drone bombs burst on roofs. */
  surfaceAt?(x: number, z: number): number
  events: { emit(name: string, payload: unknown): void }
  /** The player of this machine. */
  player: () => StrikePlayer
  /** Enemies this machine decides for, none on a guest. */
  enemies: () => readonly Body[]
  destruction?: {
    blast(
      x: number,
      y: number,
      z: number,
      radius: number,
      levelRadius: number,
    ): void
  } | null
}

/** Seconds a blast wave pushes. */
const KNOCK_SECONDS = 0.45
/** Seconds between two bites of an irradiated zone. */
const ZONE_TICK = 0.5

const flat = (a: Vector, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)

export class StrikeSystem {
  strikes: Strike[] = []
  zones: Zone[] = []
  #options: StrikeOptions
  #tick = 0

  constructor(options: StrikeOptions) {
    this.#options = options
  }

  call(order: StrikeOrder) {
    const { heightAt } = this.#options
    const { speed, approach, bombs, spacing, fallSeconds } = STRIKES[order.kind]
    this.strikes.push({
      ...order,
      age: 0,
      bombs: Array.from({ length: bombs }, (_, index) => {
        const along = (index - (bombs - 1) / 2) * spacing
        const x = order.x + order.dx * along
        const z = order.z + order.dz * along
        // The craft is over the middle of the line when it is half dropped.
        const landsAt = (approach + along) / speed + fallSeconds
        const top = order.kind === 'drone' ? this.#options.surfaceAt : undefined
        return {
          target: { x, y: (top ?? heightAt)(x, z), z },
          releaseAt: landsAt - fallSeconds,
          landsAt,
          done: false,
        }
      }),
    })
  }

  /** Where the craft of a strike flies right now. */
  craftAt(strike: Strike, out: Vector): Vector {
    const { speed, approach, height } = STRIKES[strike.kind]
    const along = strike.age * speed - approach
    out.x = strike.x + strike.dx * along
    out.z = strike.z + strike.dz * along
    out.y = this.#options.heightAt(strike.x, strike.z) + height
    return out
  }

  /** Where a falling bomb is, or `null` before its release and after. */
  bombAt(strike: Strike, bomb: Bomb, out: Vector): Vector | null {
    if (strike.age < bomb.releaseAt || bomb.done) return null
    const { speed, height, fallSeconds } = STRIKES[strike.kind]
    const share = Math.min(1, (strike.age - bomb.releaseAt) / fallSeconds)
    // It keeps the speed of the craft at first, and loses it on the way down.
    const behind = speed * fallSeconds * 0.5 * (1 - share) ** 2
    out.x = bomb.target.x - strike.dx * behind
    out.z = bomb.target.z - strike.dz * behind
    const top = this.#options.heightAt(strike.x, strike.z) + height
    out.y = top + (bomb.target.y - top) * share * share
    return out
  }

  update(dt: number) {
    for (const strike of this.strikes) {
      strike.age += dt
      for (const bomb of strike.bombs) {
        if (bomb.done || strike.age < bomb.landsAt) continue
        bomb.done = true
        this.#explode(strike.kind, bomb.target)
      }
    }
    // The craft flies on until it is out of sight.
    this.strikes = this.strikes.filter(({ kind, age }) => {
      const { speed, approach } = STRIKES[kind]
      return age * speed < approach * 2
    })
    this.#updateZones(dt)
  }

  #explode(kind: StrikeKind, at: Vector) {
    const { events, destruction, enemies } = this.#options
    const rules = STRIKES[kind]
    for (const enemy of enemies()) {
      const distance = flat(enemy.position, at)
      if (!enemy.alive || distance >= rules.blastRadius) continue
      enemy.isAttacked(rules.damage * (1 - distance / rules.blastRadius))
    }
    this.#blow(rules, at)
    destruction?.blast(at.x, at.y, at.z, rules.blastRadius, rules.levelRadius)
    if (rules.zone) {
      const { radius, seconds, damagePerSecond } = rules.zone
      this.zones.push({
        x: at.x,
        z: at.z,
        radius,
        left: seconds,
        damagePerSecond,
      })
    }
    events.emit(STRIKE_EVENTS.EXPLODED, { kind, position: at })
  }

  /** The blast wave on the player: death close by, a shove further out. */
  #blow(rules: (typeof STRIKES)[StrikeKind], at: Vector) {
    const player = this.#options.player()
    const { x, y, z } = player.position
    const dx = x - at.x
    const dz = z - at.z
    const distance = Math.hypot(dx, y - at.y, dz)
    if (!player.alive || distance >= rules.knockRadius) return
    this.#options.events.emit(STRIKE_EVENTS.CAUGHT, { distance })
    if (distance <= rules.lethalRadius) {
      // No shield saves anybody this close.
      player.shieldT = 0
      player.isAttacked(player.hp + player.guard)
      return
    }
    const share =
      1 -
      (distance - rules.lethalRadius) / (rules.knockRadius - rules.lethalRadius)
    const speed = rules.knockSpeed * share
    const away = Math.hypot(dx, dz) || 1
    player.knock = {
      x: (dx / away) * speed,
      z: (dz / away) * speed,
      t: KNOCK_SECONDS,
    }
    player.vy = Math.max(player.vy, speed * 0.4)
  }

  #updateZones(dt: number) {
    for (const zone of this.zones) zone.left -= dt
    this.zones = this.zones.filter((zone) => zone.left > 0)
    this.#tick += dt
    if (this.#tick < ZONE_TICK) return
    this.#tick -= ZONE_TICK
    const { player, enemies } = this.#options
    for (const zone of this.zones) {
      for (const body of [player(), ...enemies()]) {
        if (!body.alive || flat(body.position, zone) >= zone.radius) {
          continue
        }
        body.isAttacked(zone.damagePerSecond * ZONE_TICK)
      }
    }
  }
}
