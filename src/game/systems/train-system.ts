import type { Collider } from '../world/collision/collider.ts'
import { railHeight } from '../world/scenario/lake.ts'
import { CAR_FLOOR, CAR_HALF_WIDTH } from '../world/scenario/rail.ts'
import { CAR_LENGTH, trainState } from '../world/scenario/train.ts'
import type { WorldLayout } from '../world/scenario/types.ts'

interface Rider {
  position: { x: number; y: number; z: number }
}

export interface TrainLine {
  from: number
  to: number
  /** Track centre and bed height. */
  z: number
  height: number
  /** True when the line dips under a lake. */
  lake: boolean
}

export interface TrainRun {
  line: TrainLine
  cars: readonly { offset: number; colliders: readonly Collider[] }[]
}

/** The line and the car colliders of whichever map has a train. */
export function trainOf(world: {
  layout: WorldLayout | null
  kingdom?: { train: TrainLine & Pick<TrainRun, 'cars'> } | null
  getStructure(id: string): { colliders: readonly Collider[] } | null
}): TrainRun | null {
  const { layout, kingdom } = world
  if (kingdom) return { line: kingdom.train, cars: kingdom.train.cars }
  if (!layout) return null
  return {
    line: layout.train,
    cars: layout.train.cars.map((car) => ({
      offset: car.offset,
      colliders: world.getStructure(car.structureId)!.colliders,
    })),
  }
}

interface Car {
  offset: number
  /** Centre the colliders currently stand on. */
  x: number
  y: number
  colliders: readonly Collider[]
}

/**
 * Moves the car colliders along the line, opens the doors at stations and
 * carries whoever is inside or on top of a car. Runs before the movement
 * system, so walking happens in the car's new position. A body hit from
 * outside is pushed away by the normal collision query; trains deal no damage.
 */
export class TrainSystem {
  private readonly cars: Car[]
  private readonly line: TrainLine
  private readonly player: Rider

  constructor({ line, cars, player }: TrainRun & { player: Rider }) {
    this.line = line
    this.player = player
    this.cars = cars.map(({ offset, colliders }) => ({
      offset,
      x: line.from + offset,
      y: line.height,
      colliders,
    }))
  }

  /** @param time Run time in seconds. */
  update(time: number): void {
    const { from, to, z, lake, height } = this.line
    const state = trainState(time, from, to)
    const { position } = this.player
    const onTrack = Math.abs(position.z - z) <= CAR_HALF_WIDTH
    let carried = false
    for (const car of this.cars) {
      const x = state.x + car.offset
      const y = lake ? railHeight(x, true) : height
      const dx = x - car.x
      const dy = y - car.y
      if (
        onTrack &&
        !carried &&
        position.y >= car.y + CAR_FLOOR - 0.1 &&
        Math.abs(position.x - car.x) <= CAR_LENGTH / 2
      ) {
        position.x += dx
        position.y += dy
        carried = true
      }
      for (const collider of car.colliders) {
        collider.minx += dx
        collider.maxx += dx
        collider.miny += dy
        collider.maxy += dy
        if (collider.kind === 'train-door') collider.setAlive(!state.stopped)
      }
      car.x = x
      car.y = y
    }
  }
}
