import type { Collider } from '../world/collision/collider.js'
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
      colliders: world.getStructure(car.structureId)!.colliders,
    }))
  }

  /** @param time Run time in seconds. */
  update(time: number): void {
    const { from, to, z, height } = this.train
    const state = trainState(time, from, to)
    const { position } = this.player
    const aboard =
      Math.abs(position.z - z) <= CAR_HALF_WIDTH &&
      position.y >= height + CAR_FLOOR - 0.1
    let carried = false
    for (const car of this.cars) {
      const x = state.x + car.offset
      const delta = x - car.x
      if (
        aboard &&
        !carried &&
        Math.abs(position.x - car.x) <= CAR_LENGTH / 2
      ) {
        position.x += delta
        carried = true
      }
      for (const collider of car.colliders) {
        collider.minx += delta
        collider.maxx += delta
        if (collider.kind === 'train-door') collider.setAlive(!state.stopped)
      }
      car.x = x
    }
  }
}
