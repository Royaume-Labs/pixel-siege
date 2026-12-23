/*
 * One launcher, one missile at a time: liftoff, flight to the chosen
 * coordinates, blast on actors and scenery, then rearming. Facts only; the
 * render layer shows them.
 */
import { MISSILE } from '../data/missile.ts'

export const MISSILE_EVENTS = Object.freeze({
  /** `{ target }`: the missile left its rest. */
  LAUNCHED: 'missile-launched',
  /** `{ position }`: it hit the ground. */
  EXPLODED: 'missile-exploded',
})

export type MissilePhase = 'ready' | 'liftoff' | 'flight' | 'rearming'

interface Vector {
  x: number
  y: number
  z: number
}

interface Target {
  position: Vector
  height: number
  isAttacked(damage: number): number
}

export interface MissileOptions {
  launcher: Vector
  halfExtent: number
  heightAt: (x: number, z: number) => number
  events: { emit(name: string, payload: unknown): void }
  actors: () => readonly Target[]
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

export class MissileSystem {
  phase: MissilePhase = 'ready'
  /** Seconds spent in the current phase. */
  elapsed = 0
  readonly target: Vector = { x: 0, y: 0, z: 0 }
  flightSeconds = 0
  private readonly options: MissileOptions

  constructor(options: MissileOptions) {
    this.options = options
  }

  get launcher(): Vector {
    return this.options.launcher
  }

  /** Seconds before the next launch, 0 unless rearming. */
  get rearmLeft(): number {
    return this.phase === 'rearming' ? MISSILE.rearmSeconds - this.elapsed : 0
  }

  isNear({ x, z }: Vector): boolean {
    const { launcher } = this.options
    return Math.hypot(x - launcher.x, z - launcher.z) <= MISSILE.useRadius
  }

  /** @returns False when not ready or the coordinates are off the map. */
  launch(x: number, z: number): boolean {
    const { halfExtent, heightAt, launcher, events } = this.options
    if (this.phase !== 'ready') return false
    if (!(Math.abs(x) <= halfExtent && Math.abs(z) <= halfExtent)) return false
    Object.assign(this.target, { x, y: heightAt(x, z), z })
    this.flightSeconds =
      MISSILE.flightBaseSeconds +
      Math.hypot(x - launcher.x, z - launcher.z) / MISSILE.flightSpeed
    this.enter('liftoff')
    events.emit(MISSILE_EVENTS.LAUNCHED, { target: this.target })
    return true
  }

  update(dt: number): void {
    if (this.phase === 'ready') return
    this.elapsed += dt
    if (this.phase === 'liftoff') {
      if (this.elapsed >= MISSILE.liftoffSeconds) this.enter('flight')
    } else if (this.phase === 'flight') {
      if (this.elapsed >= this.flightSeconds) this.explode()
    } else if (this.elapsed >= MISSILE.rearmSeconds) {
      this.enter('ready')
    }
  }

  /**
   * Position of the missile `time` seconds into the current phase: straight up,
   * then a high arc that comes down on the target.
   */
  positionAt(time: number, out: Vector): Vector {
    const { launcher } = this.options
    const top = launcher.y + MISSILE.liftoffHeight
    if (this.phase !== 'flight') {
      const rise = Math.min(1, time / MISSILE.liftoffSeconds)
      out.x = launcher.x
      out.y = launcher.y + MISSILE.liftoffHeight * rise * rise
      out.z = launcher.z
      return out
    }
    const { target, flightSeconds } = this
    const s = Math.min(1, Math.max(0, time / flightSeconds))
    const climb = Math.min(
      260,
      90 + Math.hypot(target.x - launcher.x, target.z - launcher.z) * 0.15,
    )
    const a = (1 - s) ** 3
    const b = 3 * (1 - s) ** 2 * s
    const c = 3 * (1 - s) * s ** 2
    const d = s ** 3
    out.x = (a + b) * launcher.x + (c + d) * target.x
    out.z = (a + b) * launcher.z + (c + d) * target.z
    out.y = a * top + b * (top + climb) + c * (target.y + climb) + d * target.y
    return out
  }

  private enter(phase: MissilePhase): void {
    this.phase = phase
    this.elapsed = 0
  }

  private explode(): void {
    const { actors, destruction, events } = this.options
    const { x, y, z } = this.target
    this.enter('rearming')
    for (const actor of actors()) {
      const { position, height } = actor
      const distance = Math.hypot(
        position.x - x,
        position.y + height / 2 - y,
        position.z - z,
      )
      if (distance >= MISSILE.blastRadius) continue
      actor.isAttacked(MISSILE.damage * (1 - distance / MISSILE.blastRadius))
    }
    destruction?.blast(x, y, z, MISSILE.blastRadius, MISSILE.levelRadius)
    events.emit(MISSILE_EVENTS.EXPLODED, { position: this.target })
  }
}
