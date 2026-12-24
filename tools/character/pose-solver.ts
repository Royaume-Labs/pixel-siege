/**
 * Pose solver of the `character-base` rig.
 *
 * Clips are authored with animator controls instead of raw bone angles: feet
 * are placed in space and the legs follow (two-bone inverse kinematics), the
 * gaze is kept in the body frame whatever the torso does, and arms can be aimed
 * in the body frame or in the world. A control pose is interpolated first and
 * solved afterwards, so planted feet stay planted between two keys.
 *
 * Controls (degrees and metres, model axes +X right, +Y up, forward -Z):
 * - `root`, `hips`, `spine`, `chest`: Euler rotation of the bone;
 * - `rootPos`, `hipsPos`: offset from the rest position;
 * - `look`: [pitch, yaw, roll] of the head in the character frame;
 * - `footL`/`footR`: [x, y, z, pitch, toe-out, knee-out], position of the ankle
 *   joint, pitch > 0 raising the toes;
 * - `armL`/`armR`: [swing, out, twist, elbow, wrist flex, wrist bend, world,
 *   forearm twist],
 *   `world` 1 aims the upper arm in the world, 0 relative to the chest;
 *   a positive twist turns the forearm inwards;
 * - `curl`: finger curl of the left and right hand;
 * - `fingersR`: extra curl of the right [index, middle, ring, pinky, thumb].
 */

import type { Vec3 } from './glb-common.ts'

/** Row major 3x3 matrix. */
export type Mat3 = number[]

export interface RigBone {
  origin: number[]
  parent: string | null
}

/** A body volume, for ground contact. */
export interface Volume {
  bone: string
  corners: number[][]
}

/** Raw controls of one pose: numbers per control, see the module comment. */
export type Controls = Record<ControlName, number[]>
export type ControlName =
  | 'root'
  | 'rootPos'
  | 'hips'
  | 'hipsPos'
  | 'spine'
  | 'chest'
  | 'look'
  | 'footL'
  | 'footR'
  | 'armL'
  | 'armR'
  | 'curl'
  | 'fingersR'
export type Pose = Partial<Controls>
export type PoseKey = [time: number, pose: Pose]

/** Bone rotations (degrees) and offsets (metres). */
export interface Solved {
  rot: Record<string, number[]>
  pos: Record<string, number[]>
}

export interface Placed {
  matrix: Mat3
  position: number[]
}

export interface PlantOptions {
  pitch?: number
  out?: number
  knee?: number
  lift?: number
  yaw?: number
}

interface Side {
  suffix: string
  key: 'L' | 'R'
  sign: number
  hand: number
}

const DEG = Math.PI / 180
const EPSILON = 1e-6

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v))

// --- 3x3 matrices, row major ----------------------------------------------------

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1]

function multiply(a: Mat3, b: Mat3): Mat3 {
  const out = new Array<number>(9)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      out[row * 3 + col] =
        a[row * 3]! * b[col]! +
        a[row * 3 + 1]! * b[3 + col]! +
        a[row * 3 + 2]! * b[6 + col]!
    }
  }
  return out
}

const transpose = (m: Mat3): Mat3 => [
  m[0]!,
  m[3]!,
  m[6]!,
  m[1]!,
  m[4]!,
  m[7]!,
  m[2]!,
  m[5]!,
  m[8]!,
]

const transform = (m: Mat3, v: number[]): Vec3 => [
  m[0]! * v[0]! + m[1]! * v[1]! + m[2]! * v[2]!,
  m[3]! * v[0]! + m[4]! * v[1]! + m[5]! * v[2]!,
  m[6]! * v[0]! + m[7]! * v[1]! + m[8]! * v[2]!,
]

/** Bone Euler degrees to a matrix, in the ZYX order of Blockbench bones. */
function fromEuler([x, y, z]: number[]): Mat3 {
  const [cx, cy, cz] = [x!, y!, z!].map((v) => Math.cos(v * DEG)) as Vec3
  const [sx, sy, sz] = [x!, y!, z!].map((v) => Math.sin(v * DEG)) as Vec3
  return [
    cz * cy,
    cz * sy * sx - sz * cx,
    cz * sy * cx + sz * sx,
    sz * cy,
    sz * sy * sx + cz * cx,
    sz * sy * cx - cz * sx,
    -sy,
    cy * sx,
    cy * cx,
  ]
}

function toEuler(m: Mat3): Vec3 {
  const y = Math.asin(clamp(-m[6]!, -1, 1))
  if (Math.abs(Math.cos(y)) < EPSILON)
    return [0, y / DEG, Math.atan2(-m[1]!, m[4]!) / DEG]
  return [
    Math.atan2(m[7]!, m[8]!) / DEG,
    y / DEG,
    Math.atan2(m[3]!, m[0]!) / DEG,
  ]
}

/** Fraction of a rotation, around its own axis. */
function partial(m: Mat3, amount: number): Mat3 {
  const angle = Math.acos(clamp((m[0]! + m[4]! + m[8]! - 1) / 2, -1, 1))
  if (angle < EPSILON) return IDENTITY
  const k = 1 / (2 * Math.sin(angle))
  const [x, y, z] = [
    (m[7]! - m[5]!) * k,
    (m[2]! - m[6]!) * k,
    (m[3]! - m[1]!) * k,
  ]
  const c = Math.cos(angle * amount)
  const s = Math.sin(angle * amount)
  const t = 1 - c
  return [
    t * x * x + c,
    t * x * y - s * z,
    t * x * z + s * y,
    t * x * y + s * z,
    t * y * y + c,
    t * y * z - s * x,
    t * x * z - s * y,
    t * y * z + s * x,
    t * z * z + c,
  ]
}

const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i]!)
const subtract = (a: number[], b: number[]) => a.map((v, i) => v - b[i]!)

// --- Feet -------------------------------------------------------------------------

const ANKLE_HEIGHT = 0.1
const BALL = [0, -ANKLE_HEIGHT, -0.095]
const HEEL = [0, -ANKLE_HEIGHT, 0.085]
const TOE_FLEX_MAX = 42

/**
 * Foot control for a foot standing at (x, z). A negative pitch lifts the heel
 * around the ball of the foot, a positive one lifts the toes around the heel.
 */
export function plant(
  x: number,
  z: number,
  { pitch = 0, out = 6, knee = 4, lift = 0, yaw = 0 }: PlantOptions = {},
) {
  const pivot = pitch < 0 ? BALL : HEEL
  const flat = transform(fromEuler([0, yaw, 0]), pivot)
  const turned = transform(
    multiply(fromEuler([0, yaw, 0]), fromEuler([pitch, 0, 0])),
    pivot,
  )
  const ankle = add([x, ANKLE_HEIGHT + lift, z], subtract(flat, turned))
  return [...ankle, pitch, out, knee, yaw]
}

// --- Solver -------------------------------------------------------------------------

export const DEFAULT_CONTROLS: Readonly<Controls> = Object.freeze({
  root: [0, 0, 0],
  rootPos: [0, 0, 0],
  hips: [0, 0, 0],
  hipsPos: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
  look: [0, 0, 0],
  footL: [-0.095, ANKLE_HEIGHT, 0, 0, 0, 0, 0],
  footR: [0.095, ANKLE_HEIGHT, 0, 0, 0, 0, 0],
  armL: [0, 0, 0, 0, 0, 0, 0],
  armR: [0, 0, 0, 0, 0, 0, 0],
  curl: [18, 18],
  fingersR: [0, 0, 0, 0, 0],
})

const SIDES: Side[] = [
  { suffix: 'left', key: 'L', sign: -1, hand: 0 },
  { suffix: 'right', key: 'R', sign: 1, hand: 1 },
]
const FINGER_JOINTS = [1, 1.35, 0.95]
const FINGER_BIAS = { index: 0.85, middle: 1, ring: 1.08, pinky: 1.15 }

export class PoseSolver {
  declare bones: ReadonlyMap<string, RigBone>
  declare volumes: Volume[]
  declare offsets: Map<string, number[]>
  /**
   * @param {Map<string, {origin: number[], parent: string|null}>} bones rest rig
   * @param {{bone: string, corners: number[][]}[]} volumes body volumes, for ground contact
   */
  constructor(bones: ReadonlyMap<string, RigBone>, volumes: Volume[] = []) {
    this.bones = bones
    this.volumes = volumes
    this.offsets = new Map()
    for (const [name, { origin, parent }] of bones) {
      this.offsets.set(
        name,
        parent ? subtract(origin, bones.get(parent)!.origin) : origin,
      )
    }
  }

  /** World matrix and position of every bone for a solved pose. */
  world(solved: Solved) {
    const placed = new Map<string, Placed>()
    for (const [name, { parent }] of this.bones) {
      const base = parent
        ? placed.get(parent)!
        : { matrix: IDENTITY, position: [0, 0, 0] }
      const local = add(this.offsets.get(name)!, solved.pos[name] ?? [0, 0, 0])
      placed.set(name, {
        matrix: solved.rot[name]
          ? multiply(base.matrix, fromEuler(solved.rot[name]!))
          : base.matrix,
        position: add(base.position, transform(base.matrix, local)),
      })
    }
    return placed
  }

  lowestPoint(solved: Solved) {
    const placed = this.world(solved)
    let lowest = Infinity
    for (const { bone, corners } of this.volumes) {
      const { matrix, position } = placed.get(bone)!
      const { origin } = this.bones.get(bone)!
      for (const corner of corners) {
        const local = subtract(corner, origin)
        const y =
          position[1]! +
          matrix[3]! * local[0]! +
          matrix[4]! * local[1]! +
          matrix[5]! * local[2]!
        if (y < lowest) lowest = y
      }
    }
    return lowest
  }

  /** Solve one control pose into bone rotations (degrees) and offsets (metres). */
  solve(controls: Pose): Solved {
    const c = { ...DEFAULT_CONTROLS, ...controls }
    const rot: Solved['rot'] = {
      root: c.root,
      hips: c.hips,
      spine: c.spine,
      chest: c.chest,
    }
    const pos = { root: c.rootPos, hips: c.hipsPos }

    const root = fromEuler(c.root)
    const hips = multiply(root, fromEuler(c.hips))
    const hipsPosition = add(
      add(this.offsets.get('root')!, c.rootPos),
      transform(root, add(this.offsets.get('hips')!, c.hipsPos)),
    )
    const chest = multiply(
      multiply(hips, fromEuler(c.spine)),
      fromEuler(c.chest),
    )

    // The neck takes a little less than half of the way to the gaze direction.
    const gaze = multiply(
      transpose(chest),
      fromEuler([c.look[0]!, c.look[1]!, c.look[2]!]),
    )
    const neck = partial(gaze, 0.45)
    rot.neck = toEuler(neck)
    rot.head = toEuler(multiply(transpose(neck), gaze))

    for (const side of SIDES) {
      this.solveLeg(rot, c[`foot${side.key}`], side, hips, hipsPosition)
      this.solveArm(rot, c[`arm${side.key}`], side, chest)
      curlFingers(
        rot,
        c.curl[side.hand]!,
        side,
        side.key === 'R' ? c.fingersR : [],
      )
    }
    return { rot, pos }
  }

  solveLeg(
    rot: Solved['rot'],
    foot_: number[],
    { suffix, sign }: Side,
    hips: Mat3,
    hipsPosition: number[],
  ) {
    const [x, y, z, pitch, out, kneeOut, yaw = 0] = foot_ as [
      number,
      number,
      number,
      number,
      number,
      number,
      number?,
    ]
    const upperOffset = this.offsets.get(`leg_upper_${suffix}`)!
    const thigh = Math.abs(this.offsets.get(`leg_lower_${suffix}`)![1]!)
    const shin = Math.abs(this.offsets.get(`foot_${suffix}`)![1]!)
    const joint = add(hipsPosition, transform(hips, upperOffset))
    let target: number[] = transform(
      transpose(hips),
      subtract([x, y, z], joint),
    )
    const reach = Math.hypot(...target)
    const distance = clamp(
      reach,
      Math.abs(thigh - shin) + 0.05,
      (thigh + shin) * 0.9985,
    )
    target = target.map((v) => (v * distance) / reach)

    // The knee points forward, turned outwards by `kneeOut`.
    const psi = -sign * kneeOut * DEG
    const forward = clamp(
      target[2]! / Math.cos(psi),
      -distance * 0.999,
      distance * 0.999,
    )
    const down = -Math.sqrt(distance ** 2 - forward ** 2)
    const lateral = forward * Math.sin(psi)
    const roll = Math.atan2(target[1]!, target[0]!) - Math.atan2(down, lateral)
    const direction = Math.atan2(-forward, -down)
    const lead = Math.acos(
      clamp(
        (thigh ** 2 + distance ** 2 - shin ** 2) / (2 * thigh * distance),
        -1,
        1,
      ),
    )
    const fold =
      Math.PI -
      Math.acos(
        clamp(
          (thigh ** 2 + shin ** 2 - distance ** 2) / (2 * thigh * shin),
          -1,
          1,
        ),
      )
    const upper = [
      (direction + lead) / DEG,
      psi / DEG,
      normaliseAngle(roll) / DEG,
    ]
    const lower = [-fold / DEG, 0, 0]

    const shinWorld = multiply(
      multiply(hips, fromEuler(upper)),
      fromEuler(lower),
    )
    const foot = multiply(
      fromEuler([0, yaw - sign * out, 0]),
      fromEuler([pitch, 0, 0]),
    )
    rot[`leg_upper_${suffix}`] = upper
    rot[`leg_lower_${suffix}`] = lower
    rot[`foot_${suffix}`] = toEuler(multiply(transpose(shinWorld), foot))
    // Toes stay flat on the ground while the heel rises.
    const ballHeight = y + transform(foot, BALL)[1]
    const contact = 1 - clamp((ballHeight - 0.01) / 0.04, 0, 1)
    rot[`toe_${suffix}`] = [clamp(-pitch, 0, TOE_FLEX_MAX) * contact, 0, 0]
  }

  solveArm(
    rot: Solved['rot'],
    arm: number[],
    { suffix, sign }: Side,
    chest: Mat3,
  ) {
    const [swing, out, twist, elbow, flex, bend, world, forearm = 0] = arm as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number?,
    ]
    const aim = fromEuler([swing, 0, sign * out])
    const turned = multiply(aim, fromEuler([0, sign * twist, 0]))
    let upper = turned
    if (world > 0) {
      const absolute = multiply(transpose(chest), turned)
      upper = multiply(
        turned,
        partial(multiply(transpose(turned), absolute), world),
      )
    }
    rot[`arm_upper_${suffix}`] = toEuler(upper)
    rot[`arm_lower_${suffix}`] = [elbow, 0, 0]
    rot[`hand_${suffix}`] = [flex, -sign * forearm, -sign * bend]
  }
}

function normaliseAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

/** Natural finger curl: towards the palm, a little more on the outer fingers. */
function curlFingers(
  rot: Solved['rot'],
  curl: number,
  { suffix, sign }: Side,
  extra: number[],
) {
  Object.entries(FINGER_BIAS).forEach(([finger, bias], order) => {
    const bent = curl * bias + (extra[order] ?? 0)
    FINGER_JOINTS.forEach((scale, index) => {
      rot[`f_${finger}_${index + 1}_${suffix}`] = [0, 0, -sign * bent * scale]
    })
  })
  const thumb = curl + (extra[4] ?? 0)
  rot[`thumb_1_${suffix}`] = [-thumb * 0.4, 0, -sign * thumb * 0.5]
  rot[`thumb_2_${suffix}`] = [-thumb * 0.35, 0, -sign * thumb * 0.45]
  rot[`thumb_3_${suffix}`] = [-thumb * 0.25, 0, -sign * thumb * 0.35]
}

// --- Interpolation --------------------------------------------------------------------

/** Monotone cubic through `[time, value]` points: smooth, without overshoot. */
export function curve(points: [number, number][], time: number) {
  if (time <= points[0]![0]) return points[0]![1]
  const last = points.length - 1
  if (time >= points[last]![0]) return points[last]![1]
  let i = 0
  while (time > points[i + 1]![0]) i++
  const slope = (k: number) =>
    (points[k + 1]![1] - points[k]![1]) / (points[k + 1]![0] - points[k]![0])
  const tangent = (k: number) => {
    if (k === 0 || k === last) return 0
    const [a, b] = [slope(k - 1), slope(k)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const [t0, v0] = points[i]!
  const [t1, v1] = points[i + 1]!
  const span = t1 - t0
  const t = (time - t0) / span
  return (
    v0 * (1 + 2 * t) * (1 - t) ** 2 +
    tangent(i) * span * t * (1 - t) ** 2 +
    v1 * t * t * (3 - 2 * t) +
    tangent(i + 1) * span * t * t * (t - 1)
  )
}

/** Merge partial controls over a pose; plain numbers are never merged. */
export function vary(pose: Pose | undefined, changes: Pose): Controls {
  return { ...DEFAULT_CONTROLS, ...pose, ...changes }
}

/** Interpolate control poses given as `[time, pose]`. */
export function interpolate(keys: PoseKey[], time: number): Controls {
  const out = {} as Controls
  for (const control of Object.keys(DEFAULT_CONTROLS) as ControlName[]) {
    const values = keys.map(([t, pose]): [number, number[]] => [
      t,
      pose[control] ?? DEFAULT_CONTROLS[control],
    ])
    const width = Math.max(...values.map(([, v]) => v.length))
    out[control] = Array.from({ length: width }, (_, axis) =>
      curve(
        values.map(([t, v]): [number, number] => [t, v[axis] ?? 0]),
        time,
      ),
    )
  }
  return out
}

/** Linear mix of two control poses. */
export function mix(a: Pose, b: Pose, amount: number): Controls {
  const out = {} as Controls
  for (const control of Object.keys(DEFAULT_CONTROLS) as ControlName[]) {
    const from = a[control] ?? DEFAULT_CONTROLS[control]
    const to = b[control] ?? DEFAULT_CONTROLS[control]
    out[control] = from.map((v, i) => v + ((to[i] ?? 0) - v) * amount)
  }
  return out
}
