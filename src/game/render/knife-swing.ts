/*
 * The knife moves the clips of the model do not have: an overhand stab and
 * wild slashes, as offsets of the arms around the camera.
 */

export interface SwingPose {
  x: number
  y: number
  z: number
  pitch: number
  yaw: number
  roll: number
}

export type KnifeAttack = 'stab' | 'slash'

export const SWING_SECONDS: Readonly<Record<KnifeAttack, number>> = {
  stab: 0.14,
  slash: 0.11,
}

/** Share of a stab spent raising the arm. */
const RAISE = 0.4

/** From and to of each slash of a burst: across, up and roll. */
const SLASHES = [
  { from: [0.35, 0.05], to: [-0.35, -0.08], roll: 1.1 },
  { from: [-0.3, -0.22], to: [0.3, 0.18], roll: -0.8 },
  { from: [0, 0], to: [0, 0], roll: 0 },
  { from: [-0.35, 0.16], to: [0.35, -0.16], roll: -1.3 },
] as const

/** Offsets of the arms at `progress`, 0 to 1, of the hit of rank `step`. */
export function swingPose(
  attack: KnifeAttack,
  step: number,
  progress: number,
  out: SwingPose,
): SwingPose {
  const t = Math.min(1, Math.max(0, progress))
  const bell = Math.sin(t * Math.PI)
  if (attack === 'stab') {
    const up = t < RAISE ? t / RAISE : 1 - ((t - RAISE) / (1 - RAISE)) * 2
    // The end of the strike comes back to rest.
    const back = t > 0.85 ? (1 - t) / 0.15 : 1
    out.x = 0
    out.y = 0.14 * up * back
    out.z = t < RAISE ? 0.1 * up : -0.34 * bell
    out.pitch = 0.75 * up * back
    out.yaw = 0
    out.roll = 0
    return out
  }
  const { from, to, roll } = SLASHES[step % SLASHES.length]
  out.x = (from[0] + (to[0] - from[0]) * t) * bell
  out.y = (from[1] + (to[1] - from[1]) * t) * bell
  // The straight thrust of a burst reaches further.
  out.z = -(roll === 0 ? 0.45 : 0.18) * bell
  out.pitch = out.y
  out.yaw = -out.x
  out.roll = roll * bell
  return out
}
