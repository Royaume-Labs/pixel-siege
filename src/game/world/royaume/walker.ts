/* A body with the measures of the game, to try the map on foot. */
import type { ColliderBox } from "@/game/world/royaume/colliders"
import { heightAt } from "@/game/world/royaume/grid"

const RADIUS = 0.4
const TALL = 1.8
const SPEED = 6.4
const JUMP = 8.6
const GRAVITY = 24
const BUCKET = 16
/** What the feet climb without a jump: a kerb, a sill of rubble. */
const STEP = 0.4

type Solid = ColliderBox & { alive?: boolean }

export class Walker {
  x = 0
  y = 0
  z = 0
  /** On the ground, or on top of something. */
  standing = true
  #fall = 0
  readonly #grid = new Map<string, Solid[]>()

  constructor(colliders: readonly Solid[]) {
    for (const c of colliders) {
      for (let x = Math.floor((c.minx - 1) / BUCKET); x <= Math.floor((c.maxx + 1) / BUCKET); x++) {
        for (let z = Math.floor((c.minz - 1) / BUCKET); z <= Math.floor((c.maxz + 1) / BUCKET); z++) {
          const key = `${x},${z}`
          const list = this.#grid.get(key)
          if (list) list.push(c)
          else this.#grid.set(key, [c])
        }
      }
    }
  }

  place(x: number, z: number) {
    Object.assign(this, { x, z, y: heightAt(x, z) })
    this.#fall = 0
  }

  #touching(x: number, z: number) {
    const near = this.#grid.get(`${Math.floor(x / BUCKET)},${Math.floor(z / BUCKET)}`) ?? []

    return near.filter((c) => c.alive !== false && x > c.minx - RADIUS && x < c.maxx + RADIUS && z > c.minz - RADIUS && z < c.maxz + RADIUS)
  }

  #blocked(x: number, z: number) {
    return this.#touching(x, z).some((c) => this.y + TALL > c.miny && this.y + STEP < c.maxy)
  }

  /** The highest thing under the feet: the ground, or the top of a box. */
  #support(x: number, z: number) {
    return this.#touching(x, z).reduce((top, c) => (c.maxy <= this.y + STEP && c.maxy > top ? c.maxy : top), heightAt(x, z))
  }

  /** Leaves a box that closed on the body or that it was dropped into: goes to the nearest free place around. */
  #free() {
    for (let far = 0.05; far < 6; far += 0.1) {
      for (let a = 0; a < 16; a++) {
        const [x, z] = [this.x + Math.cos((a * Math.PI) / 8) * far, this.z + Math.sin((a * Math.PI) / 8) * far]
        if (!this.#blocked(x, z)) return void Object.assign(this, { x, z })
      }
    }
  }

  /** `dx`, `dz`: wanted direction, one at most. */
  step(dt: number, dx: number, dz: number, run: boolean, jump: boolean) {
    const d = SPEED * (run ? 1.5 : 1) * dt
    if (!this.#blocked(this.x + dx * d, this.z)) this.x += dx * d
    if (!this.#blocked(this.x, this.z + dz * d)) this.z += dz * d
    if (this.#blocked(this.x, this.z)) this.#free()
    const before = this.#support(this.x, this.z)
    const standing = this.y <= before + 0.02
    if (standing && jump) this.#fall = JUMP
    else if (standing) this.#fall = Math.max(0, this.#fall)
    this.#fall -= GRAVITY * dt
    const up = this.#fall * dt
    // A ceiling stops a jump.
    const roof = this.#touching(this.x, this.z).reduce((low, c) => (c.miny >= this.y + TALL - 0.05 ? Math.min(low, c.miny) : low), Infinity)
    if (up > 0 && this.y + TALL + up > roof) this.#fall = 0
    else this.y = Math.max(before, this.y + up)
    // Going down a flight, the feet follow it.
    if (standing && !jump && this.y - before < 0.5) this.y = before
    this.standing = this.y <= before + 0.02
  }
}
