/*
 * Where the stations of the kingdom stand: around the player of this machine
 * for the length of a break, nowhere while a wave is on. The three stalls
 * form a triangle around them, the beacon within.
 */
import { STATION, STATIONS, type StationKind } from "@/game/data/stations"
import { isFacing } from "@/shared/utils/is-facing"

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
  spawnManager: { isFreeSpot(x: number, z: number, radius: number): boolean }
}

/** Angles from where the player looks, one side then the other, when the place of a station is taken. */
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
      const { width, angle, reach } = STATIONS[kind]
      const spot = this.#spot(world, x, z, yaw, width / 2, angle, reach)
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

  #spot(world: StationWorld, x: number, z: number, yaw: number, radius: number, angle: number, reach: number) {
    // Where the station belongs; then anywhere free, near first.
    const tried: {
      degrees: number
      reach: number
    }[] = [{ degrees: angle, reach }]

    for (const distance of [reach, ...STATION.distances]) {
      for (const degrees of ANGLES) tried.push({ degrees, reach: distance })
    }

    for (const { degrees, reach } of tried) {
      const at = { x: x - Math.sin(yaw + (degrees * Math.PI) / 180) * reach, z: z - Math.cos(yaw + (degrees * Math.PI) / 180) * reach }

      if (!this.#apart(at, radius) || !world.spawnManager.isFreeSpot(at.x, at.z, radius)) {
        continue
      }

      return {
        ...at,
        y: world.heightAt(at.x, at.z),
        yaw: Math.atan2(at.x - x, at.z - z),
      }
    }

    return null
  }

  /** Whether a station of half `radius` at `at` leaves the ground of `STATION.gap` around those standing. */
  #apart(
    {
      x,
      z,
    }: {
      x: number
      z: number
    },
    radius: number,
  ) {
    return this.stations.every((other) => Math.hypot(other.x - x, other.z - z) > radius + STATIONS[other.kind].width / 2 + STATION.gap)
  }
}
