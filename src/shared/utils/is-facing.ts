/** Widest angle, in radians, between the aim and a thing it designates. */
const HALF_CONE = 1.2
/** Under this distance a thing is designated whatever the aim. */
const AT_FEET = 1

/**
 * Whether a player looking along `yaw` (forward = `(-sin, -cos)`) designates
 * the thing at `(dx, dz)` from them. Without a yaw, anything counts.
 */
export const isFacing = (yaw: number | undefined, dx: number, dz: number) => {
  if (yaw === undefined) return true

  const distance = Math.hypot(dx, dz)

  if (distance <= AT_FEET) return true

  const cos = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / distance
  return cos >= Math.cos(HALF_CONE)
}
