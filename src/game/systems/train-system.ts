import type { Collider } from '../world/collision/collider.js'
import { railHeight } from '../world/scenario/lake.ts'
import { CAR_FLOOR, CAR_HALF_WIDTH } from '../world/scenario/rail.ts'
import { CAR_LENGTH, trainState } from '../world/scenario/train.ts'
import type { WorldLayout } from '../world/scenario/types.ts'

interface Rider {
  position: { x: number; y: number; z: number }
}

interface TrainWorld {
  layout: WorldLayout | null
  getStructure(id: string): { colliders: readonly Collider[] } | null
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
  private readonly train: WorldLayout['train']
  private readonly player: Rider

  constructor({ world, player }: { world: TrainWorld; player: Rider }) {
    const train = world.layout!.train
    this.train = train
    this.player = player
    this.cars = train.cars.map((car) => ({
      offset: car.offset,
      x: train.from + car.offset,
      y: train.height,
      colliders: world.getStructure(car.structureId)!.colliders,
    }))
  }

  /** @param time Run time in seconds. */
  update(time: number): void {
    const { from, to, z, lake } = this.train
    const state = trainState(time, from, to)
    const { position } = this.player
    const onTrack = Math.abs(position.z - z) <= CAR_HALF_WIDTH
    let carried = false
    for (const car of this.cars) {
      const x = state.x + car.offset
      const y = railHeight(x, lake)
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
