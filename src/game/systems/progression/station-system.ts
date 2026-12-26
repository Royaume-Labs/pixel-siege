/*
 * Where the stations of the kingdom stand: around the player of this machine
 * for the length of a break, nowhere while a wave is on.
 */
import { STATION, STATIONS, type StationKind } from '../../data/stations.ts'
import { isFacing } from '../../../shared/utils/is-facing.ts'

export interface Station {
  kind: StationKind
  x: number
  y: number
  z: number
  /** The model turned so that its front faces where the player stood. */
  yaw: number
}

export interface StationWorld {
  heightAt(x: number, z: number): number
  spawnManager: {
    isFreeSpot(x: number, z: number, radius: number): boolean
  }
}

/** Angles from where the player looks, one side then the other. */
const ANGLES = [0, 45, -45, 90, -90, 135, -135, 180, 22, -22, 67, -67, 112]

export class StationSystem {
  stations: Station[] = []

  deploy(
    world: StationWorld,
    {
      x,
      z,
    }: {
      x: number
      z: number
    },
    yaw: number,
  ) {
    this.stations = []

    for (const kind of Object.keys(STATIONS) as StationKind[]) {
      const spot = this.#spot(world, x, z, yaw, STATIONS[kind].width / 2)
      if (spot) this.stations.push({ kind, ...spot })
    }
  }

  clear() {
    this.stations = []
  }

  /** The station within reach that the player designates. */
  near(
    {
      x,
      z,
    }: {
      x: number
      z: number
    },
    yaw?: number,
  ): Station | null {
    let best: Station | null = null
    let distance: number = STATION.reach

    for (const station of this.stations) {
      const dx = station.x - x
      const dz = station.z - z
      const away = Math.hypot(dx, dz)

      if (away < distance && isFacing(yaw, dx, dz)) {
        best = station
        distance = away
      }
    }

    return best
  }

  #spot(world: StationWorld, x: number, z: number, yaw: number, radius: number) {
    for (const reach of STATION.distances) {
      for (const degrees of ANGLES) {
        const angle = yaw + (degrees * Math.PI) / 180
        const at = { x: x - Math.sin(angle) * reach, z: z - Math.cos(angle) * reach }
        const apart = this.stations.every((other) => Math.hypot(other.x - at.x, other.z - at.z) > 5)

        if (!apart || !world.spawnManager.isFreeSpot(at.x, at.z, radius)) {
          continue
        }

        return {
          ...at,
          y: world.heightAt(at.x, at.z),
          yaw: Math.atan2(at.x - x, at.z - z),
        }
      }
    }

    return null
  }
}
