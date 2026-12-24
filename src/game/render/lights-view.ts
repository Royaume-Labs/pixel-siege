import * as THREE from 'three'
import type { Collider } from '../world/collision/collider.ts'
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

/** A light about to fail: mostly on, with short dips. */
const flickering = (time: number) =>
  Math.sin(time * 37) * Math.sin(time * 13) > -0.2 ? 1 : 0.1

const SWEEP_SPEED = 0.9

/** A flame never holds still. */
const burning = (time: number, phase: number) =>
  0.8 + 0.2 * Math.sin(time * 11 + phase * 40) * Math.sin(time * 7 + phase * 13)

/** Glass this close to a source is its bulb or screen. */
const BULB_REACH = 0.6

export interface Emitter extends Position {
  color: number
  intensity: number
  range: number
  /** When it switches on and off: see `switchPhase`. */
  phase: number
  /** Fire: burns day and night, and its light wavers. */
  flame?: boolean
  /** Kind of its light source, unset for scenery lamps. */
  kind?: string
  /** Ground the light of a moving spot travels, both ways from `x, z`. */
  sweep?: readonly [number, number]
  /** It stops emitting once all of these are destroyed. */
  colliders: readonly Collider[]
}

const ownerOf = ({ colliders }: Emitter) => colliders[0]?.structureId ?? ''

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
  private readonly broken = new Set<string>()
  private readonly smashed: (readonly number[])[] = []
  private readonly failing = new Set<string>()
  private time = 0

  /** @param emitters Every source of the map; it may still grow. */
  constructor(emitters: readonly Emitter[]) {
    this.emitters = emitters
    this.group.add(...this.pool, this.flash)
  }

  /** The structure is destroyed: its light goes out for good. */
  remove(id: string): void {
    this.broken.add(id)
    this.refresh = 0
  }

  /** The structure is damaged: its light flickers from now on. */
  flicker(id: string): void {
    this.failing.add(id)
  }

  /** Glass broke: a source right behind it goes dark. */
  shatter(box: readonly number[]): void {
    this.smashed.push(box)
    this.refresh = 0
  }

  private on(hour: number, { flame, phase }: Emitter): boolean {
    return flame || isSwitchedOn(hour, phase)
  }

  private working(source: Emitter): boolean {
    const { x, y, z, colliders } = source
    if (colliders.length > 0 && !colliders.some((c) => c.alive)) return false
    if (this.broken.has(ownerOf(source))) return false
    return !this.smashed.some(
      ([minx, miny, minz, maxx, maxy, maxz]) =>
        Math.hypot(
          Math.max(minx - x, 0, x - maxx),
          Math.max(miny - y, 0, y - maxy),
          Math.max(minz - z, 0, z - maxz),
        ) <= BULB_REACH,
    )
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
          .filter((at) => this.on(hour, at) && this.working(at))
          .sort((a, b) => away(a) - away(b))
          .slice(0, POOL),
      )
    }
    this.time += dt
    for (let index = 0; index < POOL; index++) {
      const light = this.pool[index]
      const source = this.chosen[index]
      if (!source || !this.working(source) || !this.on(hour, source)) {
        light.intensity = 0
        continue
      }
      const [dx, dz] = source.sweep ?? [0, 0]
      const swing = Math.sin(this.time * SWEEP_SPEED)
      light.position.set(source.x + dx * swing, source.y, source.z + dz * swing)
      light.color.setHex(source.color)
      light.distance = source.range
      light.intensity =
        source.intensity *
        (source.flame ? burning(this.time, source.phase) : 1) *
        (this.failing.has(ownerOf(source)) ? flickering(this.time) : 1)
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
