import * as THREE from 'three'
import type { Collider } from '../world/collision/collider.js'
import { isSwitchedOn } from '../world/scenario/occupancy.ts'

/*
 * Point lights of a map: the switched on sources nearest to the viewer, and
 * the flash of a shot. A fixed pool keeps the shaders from recompiling.
 */

const POOL = 12
const REFRESH_SECONDS = 0.5
const FLASH_COLOR = 0xffa645
const FLASH_INTENSITY = 60
const FLASH_RANGE = 22
/** Shots per second of the flash, and how long each one glows. */
const SHOT_INTERVAL = 0.12
const FLASH_SECONDS = 0.06

export interface Position {
  x: number
  y: number
  z: number
}

export interface Emitter extends Position {
  color: number
  intensity: number
  range: number
  /** When it switches on and off: see `switchPhase`. */
  phase: number
  /** It stops emitting once all of these are destroyed. */
  colliders: readonly Collider[]
}

const working = ({ colliders }: Emitter) =>
  colliders.length === 0 || colliders.some((c) => c.alive)

export class LightsView {
  readonly group = new THREE.Group()
  private readonly pool = Array.from(
    { length: POOL },
    () => new THREE.PointLight(0xffffff, 0),
  )
  private readonly chosen: Emitter[] = []
  private readonly flash = new THREE.PointLight(FLASH_COLOR, 0, FLASH_RANGE)
  private refresh = 0
  private cooldown = 0
  private glow = 0

  private readonly emitters: readonly Emitter[]

  /** @param emitters Every source of the map; it may still grow. */
  constructor(emitters: readonly Emitter[]) {
    this.emitters = emitters
    this.group.add(...this.pool, this.flash)
  }

  /**
   * @param hour Time of day, 0 to 24.
   * @param muzzle Where the held trigger fires from, or null.
   */
  update(
    hour: number,
    viewer: Position,
    muzzle: Position | null,
    dt: number,
  ): void {
    this.refresh -= dt
    if (this.refresh <= 0) {
      this.refresh = REFRESH_SECONDS
      // ponytail: full sort twice a second; a grid if maps outgrow it.
      // A wide source matters from farther than a small one.
      const away = (at: Emitter) =>
        Math.hypot(at.x - viewer.x, at.z - viewer.z) - at.range
      this.chosen.length = 0
      this.chosen.push(
        ...this.emitters
          .filter((at) => isSwitchedOn(hour, at.phase) && working(at))
          .sort((a, b) => away(a) - away(b))
          .slice(0, POOL),
      )
    }
    for (let index = 0; index < POOL; index++) {
      const light = this.pool[index]
      const source = this.chosen[index]
      if (!source || !working(source) || !isSwitchedOn(hour, source.phase)) {
        light.intensity = 0
        continue
      }
      light.position.set(source.x, source.y, source.z)
      light.color.setHex(source.color)
      light.distance = source.range
      light.intensity = source.intensity
    }

    this.cooldown -= dt
    this.glow -= dt
    if (muzzle && this.cooldown <= 0) {
      this.cooldown = SHOT_INTERVAL
      this.glow = FLASH_SECONDS
      this.flash.position.set(muzzle.x, muzzle.y, muzzle.z)
    }
    this.flash.intensity = this.glow > 0 ? FLASH_INTENSITY : 0
  }

  dispose(): void {
    this.group.removeFromParent()
    for (const light of [...this.pool, this.flash]) light.dispose()
  }
}
