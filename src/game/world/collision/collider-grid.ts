import type { Collider } from './collider.js'

/** Side of a bucket in metres. */
const BUCKET = 16

const key = (i: number, j: number) => j * 4096 + i

/**
 * Buckets the static colliders on the ground plane so that a query only reads
 * the ones around it: a 1 km map holds thousands. Moving colliders are listed
 * apart and returned by every query.
 */
export class ColliderGrid {
  private readonly buckets = new Map<number, Collider[]>()
  private readonly moving: Collider[]
  private readonly found: Collider[] = []
  private readonly seen = new Set<Collider>()

  constructor(
    colliders: readonly Collider[],
    isMoving: (c: Collider) => boolean,
  ) {
    this.moving = colliders.filter(isMoving)
    for (const collider of colliders) {
      if (isMoving(collider)) continue
      const { minx, maxx, minz, maxz } = collider
      for (let i = cell(minx); i <= cell(maxx); i++) {
        for (let j = cell(minz); j <= cell(maxz); j++) {
          const bucket = this.buckets.get(key(i, j))
          if (bucket) bucket.push(collider)
          else this.buckets.set(key(i, j), [collider])
        }
      }
    }
  }

  /** Candidates near a circle. The list is reused by the next query. */
  near(x: number, z: number, radius: number): readonly Collider[] {
    this.reset()
    // A resolved circle can be pushed a little: look one radius further.
    const reach = radius * 2
    for (let i = cell(x - reach); i <= cell(x + reach); i++) {
      for (let j = cell(z - reach); j <= cell(z + reach); j++) this.add(i, j)
    }
    return this.found
  }

  /** Candidates in the buckets a ground segment runs through. */
  along(
    x: number,
    z: number,
    dx: number,
    dz: number,
    length: number,
  ): readonly Collider[] {
    this.reset()
    let i = cell(x)
    let j = cell(z)
    const stepI = dx > 0 ? 1 : -1
    const stepJ = dz > 0 ? 1 : -1
    const deltaI = dx === 0 ? Infinity : BUCKET / Math.abs(dx)
    const deltaJ = dz === 0 ? Infinity : BUCKET / Math.abs(dz)
    let nextI = dx === 0 ? Infinity : ((i + (dx > 0 ? 1 : 0)) * BUCKET - x) / dx
    let nextJ = dz === 0 ? Infinity : ((j + (dz > 0 ? 1 : 0)) * BUCKET - z) / dz
    this.add(i, j)
    while (Math.min(nextI, nextJ) <= length) {
      if (nextI < nextJ) {
        i += stepI
        nextI += deltaI
      } else {
        j += stepJ
        nextJ += deltaJ
      }
      this.add(i, j)
    }
    return this.found
  }

  private reset(): void {
    this.found.length = 0
    this.seen.clear()
    for (const collider of this.moving) this.found.push(collider)
  }

  private add(i: number, j: number): void {
    for (const collider of this.buckets.get(key(i, j)) ?? []) {
      if (this.seen.has(collider)) continue
      this.seen.add(collider)
      this.found.push(collider)
    }
  }
}

const cell = (value: number) => Math.floor(value / BUCKET)
