import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"
import { aimDirection } from "@/game/weapons/capabilities/deliveries"
import type { EnemyView, Vec3, WorldQueries } from "@/game/weapons/types"
import { shoulderPivot } from "@/game/systems/camera/third-person-framing"

/** Horizontal offsets of the default muzzle relative to the eye (first person). */
const FIRST_PERSON_MUZZLE = Object.freeze({ right: 0.34, up: -0.3, forward: 0.62 })
/** Default muzzle relative to the feet in third person. */
const THIRD_PERSON_MUZZLE = Object.freeze({ right: 0.22, up: 1.06, forward: 1.2 })

/** Closest point the third-person aim converges on. */
const MIN_AIM_RANGE = 3

/** Where the shots of a player leave from, and where they head. */
export class ShotOrigin {
  readonly muzzle: Vec3 = { x: 0, y: 0, z: 0 }
  /** Start of the ray that finds what is hit. */
  readonly ray: Vec3 = { x: 0, y: 0, z: 0 }
  readonly #pivot: Vec3 = { x: 0, y: 0, z: 0 }

  /**
   * Finds both for the player as they stand: the ray starts at the eye in
   * first person and at the muzzle in third person.
   */
  place(player: Player) {
    const position = player.position
    const yaw = player.yaw
    const pitch = player.pitch
    const eyeX = position.x
    const eyeY = position.y + PLAYER_DIMENSIONS.eyeHeight
    const eyeZ = position.z
    const sy = Math.sin(yaw)
    const cy = Math.cos(yaw)
    const cp = Math.cos(pitch)
    const forwardX = -sy * cp
    const forwardY = Math.sin(pitch)
    const forwardZ = -cy * cp
    const rightX = cy
    const rightZ = -sy

    const muzzle = this.muzzle

    if (player.isFirstPersonView()) {
      const anchor = FIRST_PERSON_MUZZLE
      muzzle.x = eyeX + rightX * anchor.right + forwardX * anchor.forward
      muzzle.y = eyeY + anchor.up + forwardY * anchor.forward
      muzzle.z = eyeZ + rightZ * anchor.right + forwardZ * anchor.forward
    } else {
      const anchor = THIRD_PERSON_MUZZLE
      const hx = -sy
      const hz = -cy
      muzzle.x = position.x + rightX * anchor.right + hx * anchor.forward
      muzzle.y = position.y + anchor.up
      muzzle.z = position.z + rightZ * anchor.right + hz * anchor.forward
    }

    const origin = this.ray

    if (player.isFirstPersonView()) {
      origin.x = eyeX
      origin.y = eyeY
      origin.z = eyeZ
    } else {
      origin.x = muzzle.x
      origin.y = muzzle.y
      origin.z = muzzle.z
    }
  }

  /**
   * Heading of the shot. Behind the shoulder, the muzzle and the camera are
   * apart: the shot goes from the muzzle to whatever is under the crosshair.
   *
   * @param range How far the shot goes. What is under the crosshair is looked
   *   for that far: converging on a nearer point would leave the line of the
   *   crosshair beyond it, by more the further the target.
   */
  heading(
    player: Player,
    world: WorldQueries | null,
    enemies: readonly EnemyView[],
    range: number,
  ): {
    yaw: number
    pitch: number
  } {
    const { yaw, pitch } = player

    if (player.isFirstPersonView() || !world) return { yaw, pitch }

    const { x, y, z } = shoulderPivot(world, player.position, yaw, player.handling.aiming ? 1 : 0, 0, this.#pivot)
    const forward = aimDirection(yaw, pitch, 0, Math.random)
    const { x: dx, y: dy, z: dz } = forward
    const wall = world.rayWorld(x, y, z, dx, dy, dz, range, null)
    const wallAt = wall ? wall.t : range
    const enemy = world.rayEnemies(enemies, x, y, z, dx, dy, dz, wallAt, null)
    // Closer than this, the muzzle would have to turn back on itself.
    const converge = Math.max(MIN_AIM_RANGE, enemy ? enemy.t : wallAt)
    const toX = x + dx * converge - this.muzzle.x
    const toY = y + dy * converge - this.muzzle.y
    const toZ = z + dz * converge - this.muzzle.z
    return {
      yaw: Math.atan2(-toX, -toZ),
      pitch: Math.atan2(toY, Math.hypot(toX, toZ)),
    }
  }
}
