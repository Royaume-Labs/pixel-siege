/*
 * Weapons lying on the map: scattered from the seed, picked up and dropped by
 * the player. Loot tables and containers belong to the progression tasks.
 */
import { isFacing } from '../../shared/utils/is-facing.ts'
import { hashSeed, SeededRandom } from '../core/rng.ts'
import type { Player } from '../entities/player/player.ts'
import type { WeaponRegistry } from '../weapons/weapon-registry.ts'
import type { WeaponRuntime } from '../weapons/weapon-runtime.ts'

export interface GroundWeapon {
  id: number
  runtime: WeaponRuntime
  x: number
  y: number
  z: number
}

interface GroundWorld {
  spawn: { x: number; z: number }
  chestSpots: readonly { x: number; z: number }[]
  heightAt(x: number, z: number): number
  collideCircle(
    pos: { x: number; z: number },
    radius: number,
    feetY: number,
    bodyHeight: number,
  ): { hit: boolean }
}

/** Horizontal and vertical reach of a pickup, in metres. */
const REACH = 2
const REACH_HEIGHT = 1.5
/** Weapons in a ring around the spawn, and at most elsewhere. */
const SPAWN_WEAPONS = 6
const SPAWN_RING = 5
const MAP_WEAPONS = 150
const DROP_DISTANCE = 1.2

export class GroundWeaponSystem {
  readonly items: GroundWeapon[] = []
  private readonly world: GroundWorld
  private nextId = 0

  constructor(world: GroundWorld) {
    this.world = world
  }

  /** Same seed, same weapons at the same places. */
  scatter(
    seed: string,
    registry: WeaponRegistry,
    ids: readonly string[],
  ): void {
    const rng = new SeededRandom(hashSeed(`loot:${seed}`))
    const place = (x: number, z: number) => {
      const id = ids[Math.floor(rng.next() * ids.length)]
      const y = this.world.heightAt(x, z)
      this.add(registry.createInstance(id), x, y, z)
    }
    const { spawn, chestSpots } = this.world
    for (let i = 0; i < SPAWN_WEAPONS; i++) {
      const angle = (i / SPAWN_WEAPONS) * Math.PI * 2
      const x = spawn.x + Math.cos(angle) * SPAWN_RING
      const z = spawn.z + Math.sin(angle) * SPAWN_RING
      if (this.isClear(x, this.world.heightAt(x, z), z)) place(x, z)
    }
    const step = Math.max(1, Math.ceil(chestSpots.length / MAP_WEAPONS))
    for (let i = 0; i < chestSpots.length; i += step) {
      place(chestSpots[i].x, chestSpots[i].z)
    }
  }

  add(runtime: WeaponRuntime, x: number, y: number, z: number): void {
    this.items.push({ id: this.nextId++, runtime, x, y, z })
  }

  /** Closest weapon within reach of a position. */
  nearest(
    position: { x: number; y: number; z: number },
    yaw?: number,
  ): GroundWeapon | null {
    let best: GroundWeapon | null = null
    let distance = REACH
    for (const item of this.items) {
      if (Math.abs(item.y - position.y) > REACH_HEIGHT) continue
      const d = Math.hypot(item.x - position.x, item.z - position.z)
      const dx = item.x - position.x
      if (d <= distance && isFacing(yaw, dx, item.z - position.z)) {
        best = item
        distance = d
      }
    }
    return best
  }

  /** @returns False when nothing within reach could be taken. */
  pickUp(player: Player): boolean {
    const item = this.nearest(player.position, player.yaw)
    if (!item) return false
    const { taken, dropped } = player.weaponry.take(item.runtime)
    if (!taken) return false
    this.items.splice(this.items.indexOf(item), 1)
    if (dropped) this.add(dropped, item.x, item.y, item.z)
    return true
  }

  /** Put the weapon in hand on the ground, ahead of the player. */
  drop(player: Player): boolean {
    const runtime = player.weaponry.drop()
    if (!runtime) return false
    const { x, y, z } = player.position
    let dropX = x - Math.sin(player.yaw) * DROP_DISTANCE
    let dropZ = z - Math.cos(player.yaw) * DROP_DISTANCE
    if (!this.isClear(dropX, y, dropZ)) {
      dropX = x
      dropZ = z
    }
    this.add(runtime, dropX, y, dropZ)
    return true
  }

  private isClear(x: number, y: number, z: number): boolean {
    return !this.world.collideCircle({ x, z }, 0.3, y, 1).hit
  }
}
