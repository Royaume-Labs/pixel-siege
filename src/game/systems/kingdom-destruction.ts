/*
 * What explosions break in the kingdom. Its buildings are plain boxes: the
 * hole of a blast is cut out of the ones that stop a body, and announced for
 * the view to cut the same way. Shots break nothing there.
 */
import { SAVED_BLASTS, type SavedBlast } from '../../shared/types/saved-game.ts'
import { Collider } from '../world/collision/collider.ts'
import { carve, holeOf, isSpared, type Aabb } from '../world/royaume/carve.ts'
import { DESTRUCTION_EVENTS, type Destruction } from './destruction-system.ts'

/** Blasts closer to the ground than half their radius mark it. */
const CRATER = { minBlast: 3, maxRadius: 12 }
/** Places a blown wall throws its pieces from, at most. */
const BURSTS = 8

interface World {
  colliders: readonly Collider[]
  addCollider(collider: Collider): boolean
  removeCollider(collider: Collider): boolean
}

const centre = ({ minx, maxx, minz, maxz }: Aabb) =>
  [(minx + maxx) / 2, (minz + maxz) / 2] as const

export class KingdomDestruction implements Destruction {
  readonly history: SavedBlast[] = []
  private readonly world: World
  private readonly events: { emit(name: string, payload: unknown): void }

  constructor({
    world,
    events,
  }: {
    world: World
    events: { emit(name: string, payload: unknown): void }
  }) {
    this.world = world
    this.events = events
  }

  // What the other maps do each frame and on a shot.
  update() {}
  fire() {}

  blast(
    x: number,
    y: number,
    z: number,
    radius: number,
    levelRadius = 0,
  ): void {
    if (levelRadius > 0 || radius >= CRATER.minBlast) {
      this.history.push([x, y, z, radius, levelRadius])
      if (this.history.length > SAVED_BLASTS) this.history.shift()
    }
    this.events.emit(DESTRUCTION_EVENTS.BLAST, { x, z, radius })
    const hole = holeOf(x, y, z, radius, levelRadius)
    if (hole) this.cut(hole)
    if (radius >= CRATER.minBlast && y <= radius / 2) {
      this.events.emit(DESTRUCTION_EVENTS.GROUND_CRATERED, {
        x,
        z,
        radius: Math.min(CRATER.maxRadius, radius * 0.8),
        surface: 'asphalt',
        dug: false,
      })
    }
  }

  private cut(hole: Aabb): void {
    const points: { x: number; y: number; z: number }[] = []
    for (const collider of [...this.world.colliders]) {
      // Walls alone: not the border, the hill, the launcher or the train.
      if (collider.kind !== 'wall' || isSpared(...centre(collider))) continue
      const pieces = carve(collider, hole)
      if (!pieces) continue
      this.world.removeCollider(collider)
      for (const piece of pieces) this.world.addCollider(new Collider(piece))
      if (points.length < BURSTS) {
        const [px, pz] = centre(collider)
        points.push({ x: px, y: Math.max(hole.miny, 1), z: pz })
      }
    }
    this.events.emit(DESTRUCTION_EVENTS.KINGDOM_CARVED, { hole, points })
  }
}
