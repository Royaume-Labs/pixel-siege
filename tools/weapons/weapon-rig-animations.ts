/**
 * Character-rig weapon animations.
 *
 * Every clip of a weapon asset is driven by the character rig (rigVersion 1):
 * the arms and hands of `character-base` hold, carry and manipulate the weapon
 * instead of a weapon-only motion. The weapon is rigidly attached to
 * `hand_right`; a clip therefore only has to move the character's arm and
 * finger bones, and the weapon follows the right hand.
 *
 * The right hand always keeps the pistol grip: its IK target is derived from
 * the weapon hold transform. The left hand has its own target schedule in
 * weapon space so it can leave the handguard to grab the magazine, pull the
 * charging handle or return, like a real manipulation.
 *
 * States follow `docs/weapons-catalogue.md` (character-based animations):
 * idle, run, sprint, crouch, ads, fire, reload, inspect, equip, unequip,
 * jump, fall, in first person (`fp_*`) and third person (`tp_*`).
 */

import type { Quat, Vec3 } from '../character/glb-common.ts'
import type { CharacterRig, HandPose } from './character-rig-source.ts'

/** Weapon-space anchor points (metres) and part node names. */
export interface Anchors {
  grip: Vec3
  handguard: Vec3
  magazine: Vec3
  chargingHandle: Vec3
  sightHeight: number
  magazineNode: string
  chargingHandleNode: string
}

export interface PartKey {
  time: number
  value: number[]
}

export type PartTrack = Partial<Record<'position' | 'rotation', PartKey[]>>

/** Weapon part animations, keyed by state then node name. */
export type PartClips = Record<
  string,
  { length?: number; tracks: Record<string, PartTrack> }
>

export interface Channel {
  node: string
  path: 'rotation' | 'translation'
  times: Float32Array
  values: Float32Array
  relative?: boolean
}

export interface Clip {
  name: string
  length: number
  loop: boolean
  channels: Channel[]
}

type Side = 'right' | 'left'
type Perspective = 'fp' | 'tp'
type Basis = [Vec3, Vec3, Vec3]

/** Position and Euler rotation (degrees) of a hold or an additive motion. */
interface Motion {
  pos: Vec3
  rot: Vec3
}

type MotionKey = Motion & { t: number }

interface StateContext {
  partDelta: (node: string, time: number) => Vec3
}

type FingerPreset = 'handguard' | 'fist'

/** Left-hand key: either free in character space or `at` a weapon point. */
type LeftKey = { t: number; fingers: FingerPreset } & (
  | { free: Vec3; at?: undefined }
  | { free?: undefined; at: (ctx: StateContext) => Vec3 }
)

interface State {
  duration: number
  loop: boolean
  attack?: boolean
  absolute?: Record<Perspective, Motion>
  delta?: Motion
  sway?: Motion & { cycles: number }
  warp?: (time: number, u: number) => Motion
  left: LeftKey[]
  trigger?: { t: number; pull: number }[]
}

type States = Record<string, State>

const DEG = Math.PI / 180

// ---------------------------------------------------------------------------
// Quaternions and vectors
// ---------------------------------------------------------------------------

export const v3 = {
  add: (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  length: (a: Vec3) => Math.hypot(a[0], a[1], a[2]),
  normalize: (a: Vec3): Vec3 => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  },
  lerp: (a: Vec3, b: Vec3, k: number): Vec3 => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ],
}

const q = {
  identity: (): Quat => [0, 0, 0, 1],
  mul: (a: Quat, b: Quat): Quat => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  conjugate: (a: Quat): Quat => [-a[0], -a[1], -a[2], a[3]],
  normalize: (a: Quat): Quat => {
    const l = Math.hypot(a[0], a[1], a[2], a[3]) || 1
    return [a[0] / l, a[1] / l, a[2] / l, a[3] / l]
  },
  /** Rotate a vector by a quaternion. */
  rotate: (a: Quat, v: Vec3): Vec3 => {
    const [x, y, z, w] = a
    const ix = w * v[0] + y * v[2] - z * v[1]
    const iy = w * v[1] + z * v[0] - x * v[2]
    const iz = w * v[2] + x * v[1] - y * v[0]
    const iw = -x * v[0] - y * v[1] - z * v[2]
    return [
      ix * w + iw * -x + iy * -z - iz * -y,
      iy * w + iw * -y + iz * -x - ix * -z,
      iz * w + iw * -z + ix * -y - iy * -x,
    ]
  },
  /** Quaternion from Euler degrees in Blockbench order: roll (Z), yaw (Y), pitch (X). */
  fromEulerDeg: ([rx, ry, rz]: Vec3): Quat => {
    const cx = Math.cos(rx * DEG * 0.5)
    const sx = Math.sin(rx * DEG * 0.5)
    const cy = Math.cos(ry * DEG * 0.5)
    const sy = Math.sin(ry * DEG * 0.5)
    const cz = Math.cos(rz * DEG * 0.5)
    const sz = Math.sin(rz * DEG * 0.5)
    return [
      cz * cy * sx - sz * sy * cx,
      cz * sy * cx + sz * cy * sx,
      sz * cy * cx - cz * sy * sx,
      cz * cy * cx + sz * sy * sx,
    ]
  },
  slerp: (a: Quat, b: Quat, t: number): Quat => {
    let cos = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
    let bb = b
    if (cos < 0) {
      cos = -cos
      bb = [-b[0], -b[1], -b[2], -b[3]]
    }
    if (cos > 0.9995) {
      return q.normalize([
        a[0] + (bb[0] - a[0]) * t,
        a[1] + (bb[1] - a[1]) * t,
        a[2] + (bb[2] - a[2]) * t,
        a[3] + (bb[3] - a[3]) * t,
      ])
    }
    const theta = Math.acos(cos)
    const sin = Math.sin(theta)
    const wa = Math.sin((1 - t) * theta) / sin
    const wb = Math.sin(t * theta) / sin
    return [
      a[0] * wa + bb[0] * wb,
      a[1] * wa + bb[1] * wb,
      a[2] * wa + bb[2] * wb,
      a[3] * wa + bb[3] * wb,
    ]
  },
}

/** Quaternion taking unit vector `from` onto unit vector `to`. */
function quatFromUnitVectors(from: Vec3, to: Vec3): Quat {
  const dot = v3.dot(from, to)
  if (dot > 0.999999) return q.identity()
  if (dot < -0.999999) {
    // Pick any axis orthogonal to `from`.
    const axis: Vec3 = Math.abs(from[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]
    const ortho = v3.normalize(v3.cross(from, axis))
    return [ortho[0], ortho[1], ortho[2], 0]
  }
  const c = v3.cross(from, to)
  return q.normalize([c[0], c[1], c[2], 1 + dot])
}

const smoothstep = (t: number) => t * t * (3 - 2 * t)

// ---------------------------------------------------------------------------
// Weapon hold bases (character space, metres and Euler degrees)
// ---------------------------------------------------------------------------

/**
 * Weapon placement in character space. `pos` is the weapon origin, `rot` is
 * [pitch (+ muzzle up), yaw (+ muzzle left), roll] in degrees.
 *
 * The character has short arms (0.50 m shoulder-to-wrist), so the shouldered
 * holds keep the stock against the right shoulder and angle the muzzle
 * towards the support hand; the left hand stays inside its reach on the
 * handguard.
 */
const HOLDS: Record<Perspective, Motion> = {
  tp: { pos: [0.1, 1.355, -0.26], rot: [0, 16, 0] },
  fp: { pos: [0.085, 1.4, -0.27], rot: [0, 9, 0] },
}

/** Absolute aiming holds, aligned with the character's right eye line. */
const ADS_HOLDS: Record<Perspective, Motion> = {
  tp: { pos: [0.02, 1.505, -0.24], rot: [0, 2, 0] },
  fp: { pos: [0.012, 1.54, -0.25], rot: [0, 0, 0] },
}

/**
 * Absolute Low Ready hold, used by `idle` when the character stands still:
 * the weapon lies diagonally across the chest, stock against the right
 * pectoral, muzzle down-forward (~36 degrees below the horizon) and swung
 * ~30 degrees to the support side, both hands on the weapon.
 */
const LOW_READY_HOLDS: Record<Perspective, Motion> = {
  tp: { pos: [0.12, 1.3, -0.26], rot: [-42, 20, -14] },
  fp: { pos: [0.12, 1.3, -0.26], rot: [-42, 20, -14] },
}

/**
 * First-person viewmodel framing, in character space (the camera sits at
 * height 1.64 looking -Z). The receiver of a long gun lands low and right of
 * the crosshair; the arms start from moved shoulders so that neither shoulder
 * nor elbow crosses the screen at the in-game 78 degree field of view.
 */
const FP_ROT: Vec3 = [4, 9, -4]
const FP_SHOULDERS: Record<Side, Vec3> = {
  right: [0.4, 1.16, -0.08],
  left: [0.0, 1.2, -0.34],
}
/** Aiming centres the weapon, so the shoulders come in for the arms to reach. */
const ADS_SHOULDERS: Record<Side, Vec3> = {
  right: [0.22, 1.3, -0.14],
  left: [-0.08, 1.24, -0.38],
}
/** Camera height, and how far under it the top of the sight sits. */
const EYE_HEIGHT = 1.64
const SIGHT_CLEARANCE = 0.008

/** Where the right palm sits: the assault rifle grip, receiver as reference. */
const FP_GRIP: Vec3 = [0.21, 1.47, -0.32]

/**
 * Curl applied to the right index finger when the trigger is pulled: the
 * trigger-grip pose slerps towards the fist pose by this fraction, so the
 * fingertip presses the trigger blade without closing the whole hand.
 */
const TRIGGER_PULL_CURL = 0.25

// ---------------------------------------------------------------------------
// Melee and thrown weapons
// ---------------------------------------------------------------------------

/** Seconds into a `*_release` clip at which the item leaves the hand. */
const RELEASE_TIME = 0.14

/** Weapons handled unlike a box-fed long gun. */
const PROFILES: Record<string, string> = {
  'baseball-bat': 'two-handed-melee',
  knife: 'melee',
  'fly-swatter': 'melee',
  'magic-wand': 'melee',
  'smoke-grenade': 'grenade',
  flashbang: 'grenade',
  'molotov-cocktail': 'throw',
  'sticky-bomb': 'throw',
  'remote-explosive': 'throw',
  shuriken: 'throw',
  'semi-automatic-shotgun': 'shell-by-shell',
}

/** One-handed holds: the weapon stays in the right hand, ahead of the hip. */
const ONE_HAND_HOLD: Motion = { pos: [0.2, 1.2, -0.28], rot: [20, 8, 0] }
const ONE_HAND_AIM: Motion = { pos: [0.15, 1.36, -0.3], rot: [28, 2, 0] }

/** Closer to the chest, where the left hand can reach the weapon to work it. */
const ONE_HAND_WORK: Motion = { pos: [0.04, 1.25, -0.25], rot: [20, 25, 0] }
const BAT_HOLD: Motion = { pos: [0.08, 1.2, -0.24], rot: [35, 20, 0] }

/** Character-space wrist position of the left hand at the ammunition pouch. */
const POUCH_WRIST: Vec3 = [-0.2, 1.06, -0.12]

/** Start of each shell insertion, matching the carrier keys of the source. */
const SHELL_TIMES = [0.5, 0.84, 1.18, 1.52]

/** Character-space wrist position of the left hand when it holds nothing. */
const FREE_LEFT_WRIST: Vec3 = [-0.24, 1.08, -0.16]

const STILL: Motion = { pos: [0, 0, 0], rot: [0, 0, 0] }

/** Attack motions added to the hold: wind up, strike, recover. */
const SWING: MotionKey[] = [
  { t: 0, ...STILL },
  { t: 0.1, pos: [0.05, 0.14, 0.06], rot: [55, -30, -10] },
  { t: 0.22, pos: [-0.14, -0.04, -0.1], rot: [-55, 45, 25] },
  { t: 0.5, ...STILL },
]
const THROW: MotionKey[] = [
  { t: 0, ...STILL },
  { t: 0.14, pos: [0.03, 0.2, 0.14], rot: [65, -10, 0] },
  { t: 0.26, pos: [-0.04, 0.08, -0.14], rot: [-45, 12, 0] },
  { t: 0.5, ...STILL },
]

/** Arm cocked for an overhand throw, and held low for a short lob. */
const COCKED: Motion = { pos: [0.08, 0.16, 0.08], rot: [60, -15, -10] }
const LOW_COCKED: Motion = { pos: [0.02, -0.1, 0.04], rot: [-25, 0, 0] }

/**
 * Charged throw, split so that gameplay can hold it as long as the button is
 * down: `*_ready` (pin and wind up, once), `*_hold` (loop), `*_release` (once,
 * the item leaves the hand at `RELEASE_TIME`). `throw_*` is the long throw,
 * `lob_*` the short one.
 */
function chargedThrowStates(anchors: Anchors, hasPin: boolean) {
  const hold = { fp: ONE_HAND_HOLD, tp: ONE_HAND_HOLD }
  const free = { free: FREE_LEFT_WRIST, fingers: 'handguard' as const }
  const pin = { at: () => anchors.chargingHandle, fingers: 'fist' as const }
  const ready = [
    { t: 0, ...free },
    ...(hasPin
      ? [
          { t: 0.14, ...pin },
          { t: 0.24, ...pin },
        ]
      : []),
    { t: 0.4, ...free },
  ]
  const state = (
    duration: number,
    keys: MotionKey[],
    left: LeftKey[],
    loop = false,
  ): State => ({
    duration,
    loop,
    attack: true,
    absolute: hold,
    warp: keyedWarp(keys),
    left,
  })
  const still = [{ t: 0, ...free }]
  const stages = (cocked: Motion, release: Motion): [State, State, State] => [
    state(
      0.6,
      [
        { t: 0, ...STILL },
        { t: 0.3, ...STILL },
        { t: 0.6, ...cocked },
      ],
      ready,
    ),
    state(
      1,
      [
        { t: 0, ...cocked },
        { t: 1, ...cocked },
      ],
      still,
      true,
    ),
    state(
      0.45,
      [
        { t: 0, ...cocked },
        { t: RELEASE_TIME, ...release },
        { t: 0.45, ...STILL },
      ],
      still,
    ),
  ]
  const [throwReady, throwHold, throwRelease] = stages(COCKED, {
    pos: [-0.06, 0.08, -0.16],
    rot: [-45, 12, 0],
  })
  const [lobReady, lobHold, lobRelease] = stages(LOW_COCKED, {
    pos: [-0.04, 0.02, -0.14],
    rot: [25, 5, 0],
  })
  return {
    throw_ready: throwReady,
    throw_hold: throwHold,
    throw_release: throwRelease,
    lob_ready: lobReady,
    lob_hold: lobHold,
    lob_release: lobRelease,
  }
}

/** Time-dependent additive motion going through `keys`, eased between them. */
function keyedWarp(keys: MotionKey[]) {
  return (time: number): Motion => {
    const index = keys.findIndex((key) => time <= key.t)
    if (index <= 0) return index === 0 ? keys[0]! : keys[keys.length - 1]!
    const from = keys[index - 1]!
    const to = keys[index]!
    const k = smoothstep((time - from.t) / (to.t - from.t))
    return {
      pos: v3.lerp(from.pos, to.pos, k),
      rot: v3.lerp(from.rot, to.rot, k),
    }
  }
}

/** Adapt the shouldered long-gun state table to the weapon profile. */
function applyProfile(
  states: States,
  profile: string,
  anchors: Anchors,
  partDelta: (state: string, node: string, time: number) => Vec3,
) {
  if (profile === 'shell-by-shell') {
    const port = (t: number): LeftKey => ({
      t,
      at: () =>
        v3.add(anchors.magazine, partDelta('reload', anchors.magazineNode, t)),
      fingers: 'fist',
    })
    const reload = states.reload!
    const { left } = reload
    reload.left = [
      ...left.filter((key) => key.t <= 0.3),
      ...SHELL_TIMES.flatMap((t): LeftKey[] => [
        { t, free: POUCH_WRIST, fingers: 'fist' },
        port(t + 0.17),
      ]),
      ...left.filter((key) => key.t >= 2.2),
    ]
    return states
  }
  const oneHanded = profile !== 'two-handed-melee'
  const thrown = profile === 'grenade' || profile === 'throw'
  for (const [name, state] of Object.entries(states)) {
    let hold = name === 'ads' ? ONE_HAND_AIM : ONE_HAND_HOLD
    if (['reload', 'inspect', 'equip'].includes(name)) hold = ONE_HAND_WORK
    if (!oneHanded) hold = BAT_HOLD
    state.absolute = { fp: hold, tp: hold }
    delete state.trigger
    if (!oneHanded) {
      // Both fists stay stacked on the handle.
      const handle = v3.add(anchors.grip, [0, 0, -0.08])
      state.left = [{ t: 0, at: () => handle, fingers: 'fist' }]
      continue
    }
    // Where a long gun rests its support hand, this hand is simply free.
    state.left = state.left.map((key): LeftKey =>
      key.fingers === 'handguard'
        ? { t: key.t, free: FREE_LEFT_WRIST, fingers: 'handguard' }
        : key,
    )
  }
  const attack = thrown ? THROW : SWING
  // Two hands on the bat: a shorter travel keeps both wrists within reach.
  const fire = states.fire!
  fire.warp = keyedWarp(
    oneHanded
      ? attack
      : attack.map((key) => ({ ...key, pos: v3.scale(key.pos, 0.3) })),
  )
  fire.attack = true
  if (thrown) {
    Object.assign(states, chargedThrowStates(anchors, profile === 'grenade'))
  }
  if (profile === 'grenade') {
    // The left hand pulls the pin before the arm winds up.
    const free = { free: FREE_LEFT_WRIST, fingers: 'handguard' as const }
    const pin = { at: () => anchors.chargingHandle, fingers: 'fist' as const }
    fire.left = [
      { t: 0, ...free },
      { t: 0.05, ...pin },
      { t: 0.11, ...pin },
      { t: 0.24, ...free },
      { t: 0.5, ...free },
    ]
  }
  return states
}

/**
 * State table. `delta` is added to the perspective hold, `sway` is a periodic
 * additive motion for loops, `warp` a time-dependent additive motion for
 * transitions, `left` the left-hand schedule in weapon space and `trigger` the
 * right index pull schedule (0 = trigger-grip pose, 1 = pressed).
 */
function stateTable({ anchors }: { anchors: Anchors }): States {
  const handguard = anchors.handguard
  return {
    idle: {
      duration: 2,
      loop: true,
      absolute: LOW_READY_HOLDS,
      sway: { pos: [0, 0.004, 0], rot: [0.7, 0, 0], cycles: 1 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    run: {
      duration: 0.8,
      loop: true,
      delta: { pos: [0, -0.025, -0.01], rot: [-7, 17, 6] },
      sway: { pos: [0, 0.012, 0], rot: [2.2, 0, 0], cycles: 2 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    sprint: {
      duration: 0.7,
      loop: true,
      delta: { pos: [-0.015, -0.07, -0.02], rot: [-16, 28, 12] },
      sway: { pos: [0, 0.016, 0], rot: [3, 0, 2.5], cycles: 2 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    crouch: {
      duration: 2,
      loop: true,
      delta: { pos: [0, -0.06, -0.015], rot: [4, 17, 0] },
      sway: { pos: [0, 0.005, 0], rot: [0.6, 0, 0], cycles: 1 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    ads: {
      duration: 2,
      loop: true,
      absolute: ADS_HOLDS,
      sway: { pos: [0, 0.0015, 0], rot: [0.3, 0, 0], cycles: 1 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    fire: {
      duration: 0.5,
      loop: false,
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
      // The index follows the trigger blade: press at 0.02, release by 0.18.
      trigger: [
        { t: 0, pull: 0 },
        { t: 0.02, pull: 1 },
        { t: 0.18, pull: 0 },
      ],
    },
    reload: {
      duration: 2.8,
      loop: false,
      warp: (t) => {
        // The weapon tilts and dips while the left hand works the magazine.
        const k =
          t < 0.3
            ? smoothstep(t / 0.3)
            : t > 2.3
              ? 1 - smoothstep((t - 2.3) / 0.5)
              : 1
        return {
          pos: [-0.02 * k, -0.06 * k, 0.02 * k],
          rot: [-6 * k, 26 * k, -20 * k],
        }
      },
      left: [
        { t: 0, at: () => handguard, fingers: 'handguard' },
        { t: 0.3, at: () => handguard, fingers: 'handguard' },
        {
          t: 0.62,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 0.62)),
          fingers: 'fist',
        },
        {
          t: 0.78,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 0.78)),
          fingers: 'fist',
        },
        {
          t: 1.15,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 1.15)),
          fingers: 'fist',
        },
        {
          t: 1.52,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 1.52)),
          fingers: 'fist',
        },
        {
          t: 1.86,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 1.86)),
          fingers: 'fist',
        },
        {
          t: 2.02,
          at: (ctx) =>
            v3.add(anchors.magazine, ctx.partDelta(anchors.magazineNode, 2.02)),
          fingers: 'fist',
        },
        {
          t: 2.2,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 2.2),
            ),
          fingers: 'fist',
        },
        {
          t: 2.3,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 2.3),
            ),
          fingers: 'fist',
        },
        { t: 2.55, at: () => handguard, fingers: 'handguard' },
        { t: 2.8, at: () => handguard, fingers: 'handguard' },
      ],
      // The trigger blade turns at 2.42-2.6: the index presses then releases.
      trigger: [
        { t: 0, pull: 0 },
        { t: 2.42, pull: 0 },
        { t: 2.5, pull: 1 },
        { t: 2.6, pull: 0 },
      ],
    },
    inspect: {
      duration: 2.4,
      loop: false,
      warp: (t) => {
        const k =
          t < 0.6
            ? smoothstep(t / 0.6)
            : t > 1.8
              ? 1 - smoothstep((t - 1.8) / 0.6)
              : 1
        return {
          pos: [-0.03 * k, 0.05 * k, 0.02 * k],
          rot: [10 * k, 22 * k, 26 * k],
        }
      },
      // The left hand leaves the handguard to rack the charging handle during
      // the 1.85-2.14 window, then returns to the handguard before the end.
      left: [
        { t: 0, at: () => handguard, fingers: 'handguard' },
        { t: 1.55, at: () => handguard, fingers: 'handguard' },
        {
          t: 1.85,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 1.85),
            ),
          fingers: 'fist',
        },
        {
          t: 1.97,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 1.97),
            ),
          fingers: 'fist',
        },
        {
          t: 2.1,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 2.1),
            ),
          fingers: 'fist',
        },
        {
          t: 2.14,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 2.14),
            ),
          fingers: 'fist',
        },
        { t: 2.4, at: () => handguard, fingers: 'handguard' },
      ],
    },
    equip: {
      duration: 0.6,
      loop: false,
      // The left hand grabs the charging handle at 0.22, pulls it with the
      // lever to 0.36, follows it back to 0.44 and returns to the handguard.
      left: [
        { t: 0, at: () => handguard, fingers: 'handguard' },
        {
          t: 0.22,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 0.22),
            ),
          fingers: 'fist',
        },
        {
          t: 0.36,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 0.36),
            ),
          fingers: 'fist',
        },
        {
          t: 0.44,
          at: (ctx) =>
            v3.add(
              anchors.chargingHandle,
              ctx.partDelta(anchors.chargingHandleNode, 0.44),
            ),
          fingers: 'fist',
        },
        { t: 0.6, at: () => handguard, fingers: 'handguard' },
      ],
    },
    unequip: {
      duration: 0.5,
      loop: false,
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    jump: {
      duration: 0.6,
      loop: false,
      delta: { pos: [0, 0.015, -0.01], rot: [3, 15, 0] },
      sway: { pos: [0, 0.008, 0], rot: [1.5, 0, 0], cycles: 1 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
    fall: {
      duration: 0.6,
      loop: false,
      delta: { pos: [0, -0.02, -0.01], rot: [-4, 18, 3] },
      sway: { pos: [0, 0.008, 0], rot: [1.5, 0, 0], cycles: 1 },
      left: [{ t: 0, at: () => handguard, fingers: 'handguard' }],
    },
  }
}

export const WEAPON_RIG_STATES = [
  'idle',
  'run',
  'sprint',
  'crouch',
  'ads',
  'fire',
  'reload',
  'inspect',
  'equip',
  'unequip',
  'jump',
  'fall',
]

// ---------------------------------------------------------------------------
// Hand attachment bases
// ---------------------------------------------------------------------------

/**
 * Palm mounts declared on `character-base` (hand local space). The weapon
 * anchor points land on them, exactly like an equipment item mounted on the
 * rig's `weapon_grip_*` bones.
 */
const PALM_MOUNT: Vec3 = [0, -0.062, -0.005]

/**
 * Hand (local) basis vectors expressed in weapon space.
 *
 * Right hand, pistol grip: weapon up (+Y) runs along the thumb side (-Z hand),
 * the muzzle (-Z weapon) along the fingers (-Y hand) and the weapon's right
 * (+X) along the back of the hand (+X hand).
 * Left hand, handguard support: palm (+X hand) faces up (+Y weapon), fingers
 * (-Y hand) wrap towards the weapon's right (+X weapon) and the knuckle line
 * (-Z hand, index) points to the muzzle (-Z weapon).
 */
const HAND_BASIS: Record<Side, Basis> = {
  right: [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
  left: [
    [0, 1, 0],
    [-1, 0, 0],
    [0, 0, 1],
  ],
}

function basisQuat(columns: Basis) {
  const [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]] = columns
  const m00 = x0
  const m10 = y0
  const m20 = z0
  const m01 = x1
  const m11 = y1
  const m21 = z1
  const m02 = x2
  const m12 = y2
  const m22 = z2
  const trace = m00 + m11 + m22
  let qq: Quat
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2
    qq = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s]
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2
    qq = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2
    qq = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2
    qq = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]
  }
  return q.normalize(qq)
}

/** Rotate a vector expressed in hand local space into weapon space. */
function handToWeapon(side: Side, vec: Vec3): Vec3 {
  const basis = HAND_BASIS[side]
  return [
    vec[0] * basis[0][0] + vec[1] * basis[1][0] + vec[2] * basis[2][0],
    vec[0] * basis[0][1] + vec[1] * basis[1][1] + vec[2] * basis[2][1],
    vec[0] * basis[0][2] + vec[1] * basis[1][2] + vec[2] * basis[2][2],
  ]
}

const HAND_QUAT = {
  right: basisQuat(HAND_BASIS.right),
  left: basisQuat(HAND_BASIS.left),
}

/**
 * Wrist position in weapon space when the palm mount sits on `palmPoint`.
 * The hand origin (wrist) is `-PALM_MOUNT` away from the palm mount.
 */
function wristInWeaponSpace(side: Side, palmPoint: Vec3) {
  return v3.add(palmPoint, handToWeapon(side, v3.scale(PALM_MOUNT, -1)))
}

// ---------------------------------------------------------------------------
// Two-bone arm IK
// ---------------------------------------------------------------------------

/**
 * Solve one arm so the wrist reaches `target` with the hand oriented like
 * `handQuat`, bending the elbow towards `pole`.
 */
export function solveArm({
  root,
  elbow,
  wrist,
  target,
  handQuat,
  pole,
  warnings,
  label,
}: {
  root: Vec3
  elbow: Vec3
  wrist: Vec3
  target: Vec3
  handQuat: Quat
  pole: Vec3
  warnings?: Set<string>
  label?: string
}) {
  const a = root
  const l1 = v3.length(v3.sub(elbow, root))
  const l2 = v3.length(v3.sub(wrist, elbow))
  const restDir = v3.normalize(v3.sub(elbow, root))
  const toTarget = v3.sub(target, a)
  const distance = v3.length(toTarget)
  const reach = l1 + l2
  let clamped = Math.min(Math.max(distance, Math.abs(l1 - l2) + 0.01), reach)
  if (distance > reach + 0.002 && warnings) {
    warnings.add(
      `${label}: target ${distance.toFixed(3)} m beyond reach ${reach.toFixed(3)} m`,
    )
  }
  const dir = v3.normalize(toTarget)
  const clampedTarget = v3.add(a, v3.scale(dir, clamped))

  // Elbow position from the law of cosines, in the plane defined by the pole.
  const along = (l1 * l1 - l2 * l2 + clamped * clamped) / (2 * clamped)
  const height = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  const poleDir = v3.normalize(
    v3.sub(v3.sub(pole, a), v3.scale(dir, v3.dot(v3.sub(pole, a), dir))),
  )
  const elbowPos = v3.add(
    v3.add(a, v3.scale(dir, along)),
    v3.scale(poleDir, height),
  )

  const upperDir = v3.normalize(v3.sub(elbowPos, a))
  const lowerDir = v3.normalize(v3.sub(clampedTarget, elbowPos))

  const upperQuat = quatFromUnitVectors(restDir, upperDir)
  const lowerLocal = q.rotate(q.conjugate(upperQuat), lowerDir)
  const lowerQuat = quatFromUnitVectors(restDir, lowerLocal)
  const handLocal = q.mul(q.conjugate(q.mul(upperQuat, lowerQuat)), handQuat)

  return {
    arm_upper: upperQuat,
    arm_lower: lowerQuat,
    hand: handLocal,
    reached: distance <= reach,
  }
}

// ---------------------------------------------------------------------------
// Clip building
// ---------------------------------------------------------------------------

function sampleTrack(
  track: PartKey[] | null | undefined,
  time: number,
  fallback: number[],
) {
  if (!track || track.length === 0) return fallback
  const keys = track
  if (time <= keys[0]!.time) return keys[0]!.value
  if (time >= keys[keys.length - 1]!.time) return keys[keys.length - 1]!.value
  for (let i = 0; i < keys.length - 1; i += 1) {
    const k0 = keys[i]!
    const k1 = keys[i + 1]!
    if (time >= k0.time && time <= k1.time) {
      const k = (time - k0.time) / (k1.time - k0.time || 1)
      return k0.value.map((v, index) => v + (k1.value[index]! - v) * k)
    }
  }
  return fallback
}

/** Mirror a right-hand finger pose onto the left-hand bones. */
function mirrorRightToLeft(pose: HandPose) {
  const mirrored: HandPose = {}
  for (const [bone, quat] of Object.entries(pose)) {
    if (!bone.endsWith('_right')) continue
    const left = `${bone.slice(0, -'_right'.length)}_left`
    mirrored[left] = [quat[0], -quat[1], -quat[2], quat[3]]
  }
  return mirrored
}

function fingerPose(
  source: string,
  side: Side,
  poseClips: Record<string, HandPose>,
) {
  if (side === 'right') {
    const pose = poseClips['pose_hand_trigger_grip_right']!
    const out: HandPose = {}
    for (const [bone, quat] of Object.entries(pose)) {
      if (bone.endsWith('_right')) out[bone] = quat
    }
    return out
  }
  if (source === 'fist') {
    return mirrorRightToLeft(poseClips['pose_hand_fist_right']!)
  }
  const pose = poseClips['pose_hand_handguard_grip_left']!
  const out: HandPose = {}
  for (const [bone, quat] of Object.entries(pose)) {
    if (bone.endsWith('_left')) out[bone] = quat
  }
  return out
}

/**
 * Build every clip of a weapon asset on the character rig.
 *
 * @param options.slug weapon slug
 * @param options.rig output of `loadCharacterRig`
 * @param options.anchors weapon-space anchor points and node names
 * @param options.partClips weapon part animations, keyed by state
 */
export function buildWeaponRigClips({
  slug,
  rig,
  anchors,
  partClips,
  fps = 15,
}: {
  slug: string
  rig: CharacterRig
  anchors: Anchors
  partClips: PartClips
  fps?: number
}) {
  const profile = PROFILES[slug]
  const statePartDelta = (
    state: string,
    nodeName: string,
    time: number,
  ): Vec3 =>
    sampleTrack(
      partClips[state]?.tracks?.[nodeName]?.position,
      time,
      [0, 0, 0],
    ) as Vec3
  const states = profile
    ? applyProfile(stateTable({ anchors }), profile, anchors, statePartDelta)
    : stateTable({ anchors })
  const warnings = new Set<string>()
  const clips: Clip[] = []

  const arm = (side: Side, root = rig.restWorld[`arm_upper_${side}`]!) => {
    const moved = v3.sub(root, rig.restWorld[`arm_upper_${side}`]!)
    return {
      root,
      elbow: v3.add(rig.restWorld[`arm_lower_${side}`]!, moved),
      wrist: v3.add(rig.restWorld[`hand_${side}`]!, moved),
    }
  }
  const armsBy = {
    tp: { right: arm('right'), left: arm('left') },
    fp: {
      right: arm('right', FP_SHOULDERS.right),
      left: arm('left', FP_SHOULDERS.left),
    },
    ads: {
      right: arm('right', ADS_SHOULDERS.right),
      left: arm('left', ADS_SHOULDERS.left),
    },
  }
  // Elbows drop below the viewmodel in first person, so they stay off screen.
  const poles: Record<Perspective, Record<Side, Vec3>> = {
    tp: { right: [0.46, 1.02, 0.24], left: [-0.42, 1.08, 0.1] },
    fp: { right: [0.6, 0.6, -0.2], left: [-0.25, 0.5, -0.45] },
  }

  const rightFingers = fingerPose('trigger', 'right', rig.poseClips)
  const rightFist: HandPose = {}
  for (const [bone, quat] of Object.entries(
    rig.poseClips.pose_hand_fist_right ?? {},
  )) {
    if (bone.endsWith('_right')) rightFist[bone] = quat
  }
  // Trigger pulled: only the index curls, towards the fist pose.
  const rightIndexPressed: HandPose = {}
  for (const bone of Object.keys(rightFingers)) {
    if (!bone.startsWith('f_index_') || !rightFist[bone]) continue
    rightIndexPressed[bone] = q.slerp(
      rightFingers[bone]!,
      rightFist[bone],
      TRIGGER_PULL_CURL,
    )
  }

  for (const stateName of Object.keys(states)) {
    const state = states[stateName]!
    const partClip = partClips[stateName] ?? null
    const tracks = partClip?.tracks ?? {}
    const rootTrack = tracks[`${slug}-weapon`] ?? null
    const partDelta = (nodeName: string, time: number): Vec3 =>
      sampleTrack(tracks[nodeName]?.position, time, [0, 0, 0]) as Vec3

    for (const perspective of ['fp', 'tp'] as const) {
      const aiming = perspective === 'fp' && stateName === 'ads'
      const shoulders = aiming ? ADS_SHOULDERS : FP_SHOULDERS
      const arms = armsBy[aiming ? 'ads' : perspective]
      let hold = state.absolute?.[perspective] ?? HOLDS[perspective]
      // Aiming in first person puts the sight line on the camera axis.
      if (perspective === 'fp' && stateName === 'ads' && !profile) {
        const y = EYE_HEIGHT - anchors.sightHeight - SIGHT_CLEARANCE
        hold = { pos: [0, y, hold.pos[2] + 0.08], rot: [0, 0, 0] }
      }
      // In first person every state but aiming shares the viewmodel framing:
      // the right palm stays at one spot on screen, whatever the weapon.
      if (perspective === 'fp' && stateName !== 'ads') {
        // Swung and thrown weapons keep their own angle, long guns share one.
        const isLongGun = !profile || profile === 'shell-by-shell'
        const rot = isLongGun ? FP_ROT : hold.rot
        const gripOffset = q.rotate(q.fromEulerDeg(rot), anchors.grip)
        hold = { pos: v3.sub(FP_GRIP, gripOffset), rot }
      }
      const delta: Motion = state.delta ?? { pos: [0, 0, 0], rot: [0, 0, 0] }
      const basePos = v3.add(hold.pos, delta.pos)
      const baseRot = v3.add(hold.rot, delta.rot)
      const duration = state.duration

      const weaponAt = (time: number) => {
        const u = duration > 0 ? time / duration : 0
        let warp: Motion = { pos: [0, 0, 0], rot: [0, 0, 0] }
        if (state.warp) warp = state.warp(time, u)

        // The viewmodel arm is already extended: an attack travels less far.
        if (profile && perspective === 'fp' && state.attack) {
          warp = { ...warp, pos: v3.scale(warp.pos, 0.3) }
        }
        let sway: Motion = { pos: [0, 0, 0], rot: [0, 0, 0] }
        if (state.sway) {
          const phase = Math.sin(2 * Math.PI * state.sway.cycles * u)
          sway = {
            pos: v3.scale(state.sway.pos, phase),
            rot: v3.scale(state.sway.rot, phase),
          }
        }
        const worldQuat = q.fromEulerDeg(
          v3.add(v3.add(baseRot, warp.rot), sway.rot),
        )
        const rootPos = sampleTrack(
          rootTrack?.position,
          time,
          [0, 0, 0],
        ) as Vec3
        const rootRot = sampleTrack(
          rootTrack?.rotation,
          time,
          [0, 0, 0],
        ) as Vec3
        const quat = q.mul(worldQuat, q.fromEulerDeg(rootRot))
        let pos = v3.add(
          v3.add(v3.add(basePos, warp.pos), sway.pos),
          q.rotate(worldQuat, rootPos),
        )
        // A viewmodel attack swings around the palm, not the weapon origin, so
        // that a long weapon does not drag the wrist out of reach.
        if (profile && perspective === 'fp' && state.attack) {
          const palm = (rotation: Quat) => q.rotate(rotation, anchors.grip)
          const rest = q.fromEulerDeg(baseRot)
          pos = v3.add(pos, v3.sub(palm(rest), palm(quat)))
        }
        return { pos, quat }
      }

      /** Left wrist target, orientation and finger pose in character space. */
      const leftAt = (time: number) => {
        const keys = state.left
        let index = 0
        while (index < keys.length - 1 && time > keys[index + 1]!.t) index += 1
        const current = keys[index]!
        const next = keys[Math.min(index + 1, keys.length - 1)]!
        const ctx: StateContext = {
          partDelta: (node, t) => partDelta(node, t),
        }
        const W = weaponAt(time)
        const onWeapon = q.mul(W.quat, HAND_QUAT.left)
        const targetOf = (key: LeftKey) =>
          key.free ??
          v3.add(
            W.pos,
            q.rotate(W.quat, wristInWeaponSpace('left', key.at(ctx))),
          )
        const quatOf = (key: LeftKey) => (key.free ? HAND_QUAT.left : onWeapon)
        if (next === current || time <= current.t) {
          return {
            target: targetOf(current),
            quat: quatOf(current),
            fingers: current.fingers,
            blend: 0,
            from: current.fingers,
          }
        }
        const span = next.t - current.t || 1
        const k = smoothstep(
          Math.min(1, Math.max(0, (time - current.t) / span)),
        )
        // Finger pose switches over 0.12 s around the keyframe boundary.
        const switchWindow = 0.12
        const intoNext = time - (next.t - switchWindow)
        const blend =
          next.fingers === current.fingers
            ? 0
            : Math.min(1, Math.max(0, intoNext / switchWindow))
        return {
          target: v3.lerp(targetOf(current), targetOf(next), k),
          quat:
            current.free || next.free
              ? q.slerp(quatOf(current), quatOf(next), k)
              : onWeapon,
          fingers: next.fingers,
          from: current.fingers,
          blend,
        }
      }

      // Sample times: the regular grid, every keyframe of the weapon tracks
      // and the left-hand schedule, plus the clip bounds.
      const timeSet = new Set([0, duration])
      const step = 1 / fps
      for (let t = 0; t <= duration + 1e-6; t += step) {
        timeSet.add(Math.min(duration, Number(t.toFixed(4))))
      }
      for (const track of Object.values(tracks)) {
        for (const key of track.position ?? []) timeSet.add(key.time)
        for (const key of track.rotation ?? []) timeSet.add(key.time)
      }
      for (const key of state.left) timeSet.add(key.t)
      for (const key of state.trigger ?? []) timeSet.add(key.t)
      const times = [...timeSet].sort((a, b) => a - b)

      const channels: Channel[] = []
      const boneTracks: Record<string, Quat[]> = {
        arm_upper_right: [],
        arm_lower_right: [],
        hand_right: [],
        arm_upper_left: [],
        arm_lower_left: [],
        hand_left: [],
      }
      const leftFingerNames = Object.keys(
        fingerPose('handguard', 'left', rig.poseClips),
      )
      const leftFingerValues = new Map(
        leftFingerNames.map((n): [string, Quat[]] => [n, []]),
      )
      const leftFist = fingerPose('fist', 'left', rig.poseClips)
      const leftGuard = fingerPose('handguard', 'left', rig.poseClips)

      for (const time of times) {
        const W = weaponAt(time)
        const rightWrist = wristInWeaponSpace('right', anchors.grip)
        const rightTarget = v3.add(W.pos, q.rotate(W.quat, rightWrist))
        const rightQuat = q.mul(W.quat, HAND_QUAT.right)
        const solvedRight = solveArm({
          ...arms.right,
          target: rightTarget,
          handQuat: rightQuat,
          pole: poles[perspective].right,
          warnings,
          label: `${perspective}_${stateName} right`,
        })

        const left = leftAt(time)
        const solvedLeft = solveArm({
          ...arms.left,
          target: left.target,
          handQuat: left.quat,
          pole: poles[perspective].left,
          warnings,
          label: `${perspective}_${stateName} left`,
        })

        boneTracks.arm_upper_right!.push(solvedRight.arm_upper)
        boneTracks.arm_lower_right!.push(solvedRight.arm_lower)
        boneTracks.hand_right!.push(solvedRight.hand)
        boneTracks.arm_upper_left!.push(solvedLeft.arm_upper)
        boneTracks.arm_lower_left!.push(solvedLeft.arm_lower)
        boneTracks.hand_left!.push(solvedLeft.hand)

        for (const name of leftFingerNames) {
          const pose =
            left.blend > 0
              ? q.slerp(leftGuard[name]!, leftFist[name]!, left.blend)
              : leftGuard[name]!
          leftFingerValues.get(name)!.push(pose)
        }
      }

      const timeArray = new Float32Array(times)
      if (perspective === 'fp') {
        for (const side of ['right', 'left'] as const) {
          // Shoulder bones carry no rest rotation: the local translation is
          // the offset from the shoulder.
          const local = v3.sub(
            shoulders[side],
            rig.restWorld[`shoulder_${side}`]!,
          )
          channels.push({
            node: `arm_upper_${side}`,
            path: 'translation',
            times: new Float32Array([0, duration]),
            values: new Float32Array([...local, ...local]),
          })
        }
      }
      for (const [bone, values] of Object.entries(boneTracks)) {
        const flattened = new Float32Array(values.length * 4)
        values.forEach((quat, index) => flattened.set(quat, index * 4))
        channels.push({
          node: bone,
          path: 'rotation',
          times: timeArray,
          values: flattened,
        })
      }
      const triggerKeys = state.trigger ?? null
      const pullAt = (time: number) => {
        if (!triggerKeys) return 0
        if (time <= triggerKeys[0]!.t) return triggerKeys[0]!.pull
        const lastKey = triggerKeys[triggerKeys.length - 1]!
        if (time >= lastKey.t) return lastKey.pull
        for (let i = 0; i < triggerKeys.length - 1; i += 1) {
          const k0 = triggerKeys[i]!
          const k1 = triggerKeys[i + 1]!
          if (time >= k0.t && time <= k1.t) {
            const k = (time - k0.t) / (k1.t - k0.t || 1)
            return k0.pull + (k1.pull - k0.pull) * k
          }
        }
        return lastKey.pull
      }
      for (const [bone, quat] of Object.entries(rightFingers)) {
        const pressed = rightIndexPressed[bone]
        if (!triggerKeys || !pressed) {
          channels.push({
            node: bone,
            path: 'rotation',
            times: new Float32Array([0, duration]),
            values: new Float32Array([...quat, ...quat]),
          })
          continue
        }
        const values = []
        for (const time of times) {
          const pull = pullAt(time)
          values.push(pull > 0 ? q.slerp(quat, pressed, pull) : quat)
        }
        const flattened = new Float32Array(values.length * 4)
        values.forEach((value, index) => flattened.set(value, index * 4))
        channels.push({
          node: bone,
          path: 'rotation',
          times: timeArray,
          values: flattened,
        })
      }
      for (const [bone, values] of leftFingerValues) {
        const flattened = new Float32Array(values.length * 4)
        values.forEach((quat, index) => flattened.set(quat, index * 4))
        channels.push({
          node: bone,
          path: 'rotation',
          times: timeArray,
          values: flattened,
        })
      }

      // Weapon part tracks (bolt, magazine, charging handle, trigger, sights).
      // Positions are offsets from the node rest translation: the exporter
      // adds the rest translation when writing the clip.
      for (const [nodeName, track] of Object.entries(tracks)) {
        if (nodeName === `${slug}-weapon`) continue
        for (const [channelName, path] of [
          ['rotation', 'rotation'],
          ['position', 'translation'],
        ] as const) {
          const keys = track[channelName]
          if (!keys || keys.length === 0) continue
          const localTimes = new Float32Array(keys.map((key) => key.time))
          if (path === 'rotation') {
            const values = new Float32Array(keys.length * 4)
            keys.forEach((key, index) =>
              values.set(q.fromEulerDeg(key.value as Vec3), index * 4),
            )
            channels.push({
              node: nodeName,
              path,
              times: localTimes,
              values,
              relative: true,
            })
          } else {
            const values = new Float32Array(keys.length * 3)
            keys.forEach((key, index) => values.set(key.value, index * 3))
            channels.push({
              node: nodeName,
              path,
              times: localTimes,
              values,
              relative: true,
            })
          }
        }
      }

      clips.push({
        name: `${perspective}_${stateName}`,
        length: duration,
        loop: Boolean(state.loop),
        channels,
      })
    }
  }

  return { clips, warnings: [...warnings] }
}
