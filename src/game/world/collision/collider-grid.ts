import type { Collider } from "@/game/world/collision/collider"

/** Side of a bucket in metres. */
const BUCKET = 16

const key = (i: number, j: number) => j * 4096 + i

type Buckets = Map<number, Collider[]>

/**
 * Buckets the colliders on the ground plane so that a query only reads the ones
 * around it: a 1.5 km map holds thousands. The bodies read every box; the shots
 * read the buckets without the limits nobody sees, which they pass through.
 */
export class ColliderGrid {
  private readonly buckets: Buckets = new Map()
  private readonly shots: Buckets = new Map()
  private readonly found: Collider[] = []
  private readonly seen = new Set<Collider>()

  constructor(colliders: readonly Collider[]) {
    for (const collider of colliders) {
      this.spread(collider, this.buckets)
      if (collider.projectile !== false) this.spread(collider, this.shots)
    }
  }

  private spread(collider: Collider, into: Buckets): void {
    const { minx, maxx, minz, maxz } = collider

    for (let i = cell(minx); i <= cell(maxx); i++) {
      for (let j = cell(minz); j <= cell(maxz); j++) {
        const bucket = into.get(key(i, j))
        if (bucket) bucket.push(collider)
        else into.set(key(i, j), [collider])
      }
    }
  }

  /** Candidates near a circle. The list is reused by the next query. */
  near(x: number, z: number, radius: number): readonly Collider[] {
    this.reset()
    // A resolved circle can be pushed a little: look one radius further.
    const reach = radius * 2

    for (let i = cell(x - reach); i <= cell(x + reach); i++) {
      for (let j = cell(z - reach); j <= cell(z + reach); j++) this.add(this.buckets, i, j)
    }

    return this.found
  }

  /** Candidates in the buckets a ground segment runs through: those a shot may stop at. */
  along(x: number, z: number, dx: number, dz: number, length: number): readonly Collider[] {
    this.reset()
    let i = cell(x)
    let j = cell(z)
    const stepI = dx > 0 ? 1 : -1
    const stepJ = dz > 0 ? 1 : -1
    const deltaI = dx === 0 ? Infinity : BUCKET / Math.abs(dx)
    const deltaJ = dz === 0 ? Infinity : BUCKET / Math.abs(dz)
    let nextI = dx === 0 ? Infinity : ((i + (dx > 0 ? 1 : 0)) * BUCKET - x) / dx
    let nextJ = dz === 0 ? Infinity : ((j + (dz > 0 ? 1 : 0)) * BUCKET - z) / dz
    this.add(this.shots, i, j)

    while (Math.min(nextI, nextJ) <= length) {
      if (nextI < nextJ) {
        i += stepI
        nextI += deltaI
      } else {
        j += stepJ
        nextJ += deltaJ
      }

      this.add(this.shots, i, j)
    }

    return this.found
  }

  private reset(): void {
    this.found.length = 0
    this.seen.clear()
  }

  private add(from: Buckets, i: number, j: number): void {
    const bucket = from.get(key(i, j))
    // Most buckets around a query are empty: a list made for each would be garbage at once.
    if (!bucket) return

    for (const collider of bucket) {
      if (this.seen.has(collider)) continue

      this.seen.add(collider)
      this.found.push(collider)
    }
  }
}

const cell = (value: number) => Math.floor(value / BUCKET)
