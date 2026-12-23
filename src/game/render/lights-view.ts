import * as THREE from 'three'

/*
 * Small lights of a map: the street lamps nearest to the viewer at night, and
 * the flash of a shot. A fixed pool keeps the shaders from recompiling.
 */

const LAMP_POOL = 8
const LAMP_COLOR = 0xffc877
const LAMP_INTENSITY = 90
const LAMP_RANGE = 28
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

/** A lamp about to fail: mostly on, with short dips. */
const flickering = (time: number) =>
  Math.sin(time * 37) * Math.sin(time * 13) > -0.2 ? 1 : 0.1

export interface Post extends Position {
  id?: string
}

export class LightsView {
  readonly group = new THREE.Group()
  private readonly lamps = Array.from(
    { length: LAMP_POOL },
    () => new THREE.PointLight(LAMP_COLOR, 0, LAMP_RANGE),
  )
  private readonly flash = new THREE.PointLight(FLASH_COLOR, 0, FLASH_RANGE)
  private refresh = 0
  private cooldown = 0
  private glow = 0

  private posts: readonly Post[]
  private near: readonly Post[] = []
  private readonly failing = new Set<string>()
  private time = 0

  /** @param posts Bulb position of every street lamp of the map. */
  constructor(posts: readonly Post[]) {
    this.posts = posts
    this.group.add(...this.lamps, this.flash)
  }

  /** The lamp is broken: its light goes out for good. */
  remove(id: string): void {
    this.posts = this.posts.filter((post) => post.id !== id)
    this.refresh = 0
  }

  /** The lamp is damaged: its light flickers from now on. */
  flicker(id: string): void {
    this.failing.add(id)
  }

  /**
   * @param night 0 by day, 1 at night.
   * @param muzzle Where the held trigger fires from, or null.
   */
  update(
    night: number,
    viewer: Position,
    muzzle: Position | null,
    dt: number,
  ): void {
    this.refresh -= dt
    if (this.refresh <= 0) {
      this.refresh = REFRESH_SECONDS
      const away = (post: Position) =>
        (post.x - viewer.x) ** 2 + (post.z - viewer.z) ** 2
      this.near = [...this.posts].sort((a, b) => away(a) - away(b))
      this.lamps.forEach((lamp, index) => {
        const post = this.near[index]
        if (post) lamp.position.set(post.x, post.y, post.z)
      })
    }
    this.time += dt
    this.lamps.forEach((lamp, index) => {
      const post = this.near[index]
      const failing = post?.id !== undefined && this.failing.has(post.id)
      lamp.intensity = post
        ? LAMP_INTENSITY * night * (failing ? flickering(this.time) : 1)
        : 0
    })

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
    for (const light of [...this.lamps, this.flash]) light.dispose()
  }
}
