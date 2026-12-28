/*
 * Weapons lying on the ground, dropped and picked up by the players.
 */
import { isFacing } from '@/shared/utils/is-facing'
import type { Player } from '@/game/entities/player/player'
import type { WeaponRuntime } from '@/game/weapons/weapon-runtime'

export interface GroundWeapon {
  id: number
  runtime: WeaponRuntime
  x: number
  y: number
  z: number
}

interface GroundWorld {
  heightAt(x: number, z: number): number
  collideCircle(
    pos: {
      x: number
      z: number
    },
    radius: number,
    feetY: number,
    bodyHeight: number,
  ): { hit: boolean }
}

/** Horizontal and vertical reach of a pickup, in metres. */
const REACH = 2
const REACH_HEIGHT = 1.5
const DROP_DISTANCE = 1.2

export class GroundWeaponSystem {
  readonly items: GroundWeapon[] = []
  private readonly world: GroundWorld
  private nextId = 0

  constructor(world: GroundWorld) {
    this.world = world
  }

  add(runtime: WeaponRuntime, x: number, y: number, z: number): void {
    this.items.push({ id: this.nextId++, runtime, x, y, z })
  }

  /** Closest weapon within reach of a position. */
  nearest(
    position: {
      x: number
      y: number
      z: number
    },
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

    item.runtime.applyCarrierMods(player.mods)

    const { taken, dropped } = player.weaponry.take(item.runtime, player.mods)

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
