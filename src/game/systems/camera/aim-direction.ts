/* Which way the camera looks, for the ray of a shot. */
import type { Vector3Like } from "@/game/entities/entity"

/** A pose of the camera controller. */
export interface AimPose {
  mode: string
  position: Vector3Like
  /** Target of a `lookAt` pose. */
  lookAt: Vector3Like
  /** Camera angles of a `rotation` pose. */
  rotation: {
    x: number
    y: number
  }
}

export const directionOf = ({ mode, position, lookAt, rotation }: AimPose): Vector3Like => {
  if (mode === "lookAt") {
    const x = lookAt.x - position.x
    const y = lookAt.y - position.y
    const z = lookAt.z - position.z
    const length = Math.hypot(x, y, z)
    return {
      x: x / length,
      y: y / length,
      z: z / length,
    }
  }

  const level = Math.cos(rotation.x)
  return {
    x: -Math.sin(rotation.y) * level,
    y: Math.sin(rotation.x),
    z: -Math.cos(rotation.y) * level,
  }
}
