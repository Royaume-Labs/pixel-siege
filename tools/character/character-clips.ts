/**
 * Character animation clips of the `character-base` rig (section 16 of
 * `docs/character-catalogue.md`), authored as control poses and solved by
 * `pose-solver.ts`. `build-character-base.ts` writes them into the
 * `.bbmodel`, where they can be reviewed and played in Blockbench.
 *
 * Conventions:
 * - clips are in place: the game moves the character, the feet travel under it
 *   at the speed given by each gait;
 * - a loop ends on its first pose; a transition starts and ends exactly on the
 *   poses of the clips it joins;
 * - prone poses keep the feet at the character origin, the body towards -Z.
 */

import {
  curve,
  interpolate,
  mix,
  plant,
  PoseSolver,
  vary,
} from './pose-solver.ts'
import type {
  ControlName,
  Controls,
  Pose,
  PoseKey,
  RigBone,
  Solved,
  Volume,
} from './pose-solver.ts'
import type { Vec3 } from './glb-common.ts'

export type Channel = 'rotation' | 'position'

export interface Keyframe {
  time: number
  value: number[]
}

export interface Track {
  bone: string
  channel: Channel
  keyframes: Keyframe[]
}

export interface Clip {
  name: string
  length: number
  loop: boolean
  tracks: Track[]
}

/** Controls at a given phase (loops) or time (transitions). */
type Curve = [number, number][]
/** Controls at a given phase or time. */
type Sampler = (at: number) => Pose
type ClipEntry = [name: string, length: number, sampler: Sampler]
type LoopEntry = [name: string, length: number, sampler: Sampler, rate: number]

interface ArmSwing {
  centre: number
  swing: number
  out: number
  twist: number
  elbow: number
  pump: number
  curl: number[]
}

interface Gait {
  length: number
  speed: number
  duty: number
  direction?: number
  yaw?: number
  width?: number
  bias?: number
  swingLift: Curve
  pitch: Curve
  drop?: number
  bob?: number
  sway?: number
  lean?: number
  twist?: number
  arms: ArmSwing
  posture?: Pose
  knee?: number
}

const TAU = Math.PI * 2
const FRAME_RATE = 24
const LOOP_FRAME_RATE = 30

const wave = (phase: number, shift = 0) => Math.sin((phase + shift) * TAU)
const breath = (phase: number) => (1 - Math.cos(phase * TAU)) / 2

// --- Postures ------------------------------------------------------------------------

/** Relaxed soldier: weight on both feet, knees unlocked, arms off the body. */
const STAND = vary(
  {},
  {
    hips: [-1, 4, 0],
    hipsPos: [0, -0.014, 0.004],
    spine: [-2, -2, 0],
    chest: [-1, -2, 0],
    footL: plant(-0.118, -0.045, { out: 8 }),
    footR: plant(0.118, 0.04, { out: 12 }),
    armL: [2, 7, 8, 17, 4, 0, 0],
    armR: [0, 7, 8, 19, 4, 0, 0],
    curl: [22, 24],
  },
)

/** Ready after an action: lower, wider, hands up, still on guard. */
const READY = vary(
  {},
  {
    hips: [-5, 9, 0],
    hipsPos: [0, -0.062, 0.01],
    spine: [-7, -3, 0],
    chest: [-5, -4, 0],
    footL: plant(-0.145, -0.13, { out: 6, knee: 8 }),
    footR: plant(0.15, 0.12, { out: 20, knee: 12 }),
    armL: [16, 9, 30, 74, 4, 4, 0],
    armR: [6, 11, 28, 82, 4, 4, 0],
    curl: [38, 40],
  },
)

/** Combat crouch: rear heel up, chest over the front knee. */
const CROUCH = vary(
  {},
  {
    hips: [-14, 10, 0],
    hipsPos: [0, -0.4, 0.07],
    spine: [-14, -4, 0],
    chest: [-8, -5, 0],
    look: [2, 0, 0],
    footL: plant(-0.135, -0.17, { out: 6, knee: 12 }),
    footR: plant(0.14, 0.17, { pitch: -34, out: 12, knee: 16 }),
    armL: [30, 8, 36, 80, 4, 4, 0],
    armR: [18, 11, 34, 92, 4, 4, 0],
    curl: [44, 46],
  },
)

/** Prone on the elbows, legs apart, toes on the ground. */
const PRONE = vary(
  {},
  {
    root: [-90, 0, 0],
    rootPos: [0, 0.125, 0],
    hips: [2, 0, 0],
    spine: [13, 0, 0],
    chest: [17, 0, 0],
    look: [-8, 0, 0],
    footL: [-0.2, 0.135, -0.12, -148, -14, 74, 0],
    footR: [0.22, 0.135, -0.13, -148, -14, 74, 0],
    armL: [14, 6, 24, 78, 0, 0, 1],
    armR: [10, 8, 26, 82, 0, 0, 1],
    curl: [30, 30],
  },
)

/** Half way to the ground: hands planted, hips high, heels up. */
const ALL_FOURS = vary(
  {},
  {
    root: [-34, 0, 0],
    rootPos: [0, 0.03, 0],
    hips: [-44, 0, 0],
    hipsPos: [0, -0.33, 0.16],
    spine: [-18, 0, 0],
    chest: [-10, 0, 0],
    look: [-14, 0, 0],
    footL: plant(-0.14, 0.02, { pitch: -52, knee: 14 }),
    footR: plant(0.15, 0.08, { pitch: -62, knee: 18 }),
    armL: [6, 6, 70, 8, 0, -60, 1],
    armR: [2, 8, 70, 8, 0, -60, 1],
    curl: [12, 12],
  },
)

/** Arms still pushing, body almost flat. */
const LOW_PLANK = vary(
  {},
  {
    root: [-74, 0, 0],
    rootPos: [0, 0.13, 0],
    hips: [2, 0, 0],
    hipsPos: [0, -0.06, 0.02],
    spine: [8, 0, 0],
    chest: [10, 0, 0],
    look: [-10, 0, 0],
    footL: [-0.17, 0.15, -0.05, -110, -8, 26, 0],
    footR: [0.18, 0.15, -0.04, -112, -8, 28, 0],
    armL: [0, 12, 24, 58, 0, -30, 1],
    armR: [-4, 14, 24, 62, 0, -30, 1],
    curl: [14, 14],
  },
)

// --- Gaits ------------------------------------------------------------------------------

/**
 * One gait cycle as a function of phase. The left foot lands at phase 0, the
 * right one half a cycle later. During `duty` the foot is on the ground and
 * moves back at `speed`, so it does not slide when the character moves.
 */
function gait({
  length,
  speed,
  duty,
  direction = 0,
  yaw = 0,
  width = 0.095,
  bias = 0,
  swingLift,
  pitch,
  drop = 0.02,
  bob = 0.014,
  sway = 0.014,
  lean = 0,
  twist = 5,
  arms,
  posture = {},
  knee = 5,
}: Gait) {
  const stride = speed * duty * length
  const [dirX, dirZ] = [
    -Math.sin((direction * Math.PI) / 180),
    -Math.cos((direction * Math.PI) / 180),
  ]
  const foot = (phase: number, sign: number) => {
    const p = ((phase % 1) + 1) % 1
    const onGround = p < duty
    const u = onGround ? p / duty : (p - duty) / (1 - duty)
    const along = onGround
      ? stride * (0.5 - u)
      : stride *
        curve(
          [
            [0, -0.5],
            [0.1, -0.56],
            [0.86, 0.55],
            [1, 0.5],
          ],
          u,
        )
    const angle = curve(pitch, onGround ? u : 1 + u)
    const lift = onGround ? 0 : curve(swingLift, u)
    return plant(sign * width + dirX * (along - bias), dirZ * (along - bias), {
      pitch: angle,
      lift,
      yaw,
      out: 5,
      knee,
    })
  }
  return (phase: number) => {
    const swing = Math.cos(phase * TAU)
    // Lowest just after each landing, highest when the legs pass each other.
    const vertical = Math.cos((phase - duty * 0.42) * TAU * 2)
    const roll = Math.sin((phase - duty * 0.1) * TAU)
    const base = {
      hips: [0, 0, 0],
      spine: [0, 0, 0],
      chest: [0, 0, 0],
      look: [0, 0, 0],
      ...posture,
    }
    const counter = -yaw - swing * -twist * 2.1
    const arm = (forward: number) => [
      arms.centre + arms.swing * forward,
      arms.out + (forward < 0 ? 3 * -forward : 0),
      arms.twist + 10 * Math.max(0, forward),
      arms.elbow + arms.pump * forward,
      4,
      0,
      0,
    ]
    return vary(posture, {
      hips: [base.hips[0] + lean * 0.35, yaw - swing * twist, roll * 2.4],
      hipsPos: [-roll * sway, -drop - vertical * bob, 0],
      spine: [base.spine[0] + lean * 0.4, counter * 0.45, -roll * 1.6],
      chest: [base.chest[0] + lean * 0.25, counter * 0.55, -roll * 1.2],
      look: [base.look[0] + vertical * 0.8, 0, 0],
      footL: foot(phase, -1),
      footR: foot(phase + 0.5, 1),
      armL: arm(-swing),
      armR: arm(swing),
      curl: arms.curl,
    })
  }
}

const WALK_ARMS = {
  centre: 1,
  swing: 21,
  out: 6,
  twist: 6,
  elbow: 20,
  pump: 9,
  curl: [24, 24],
}
const RUN_ARMS = {
  centre: -4,
  swing: 42,
  out: 8,
  twist: 10,
  elbow: 84,
  pump: 14,
  curl: [55, 55],
}
const CROUCH_ARMS = {
  centre: 22,
  swing: 9,
  out: 9,
  twist: 32,
  elbow: 86,
  pump: 5,
  curl: [46, 46],
}

// Pitch tables: 0..1 while the foot is on the ground, 1..2 while it swings.
const HEEL_TO_TOE: Curve = [
  [0, 17],
  [0.16, 0],
  [0.58, 0],
  [1, -42],
  [1.22, -50],
  [1.62, -8],
  [1.88, 17],
  [2, 17],
]
const TOE_TO_HEEL: Curve = [
  [0, -28],
  [0.3, 0],
  [0.75, 0],
  [1, 12],
  [1.3, 2],
  [1.75, -24],
  [2, -28],
]
const FLAT_STEP: Curve = [
  [0, -10],
  [0.2, 0],
  [0.7, 0],
  [1, -24],
  [1.35, -26],
  [1.8, -10],
  [2, -10],
]
const RUN_STEP: Curve = [
  [0, 5],
  [0.2, 0],
  [0.5, -4],
  [1, -52],
  [1.3, -88],
  [1.65, -28],
  [1.9, 5],
  [2, 5],
]

const WALK_LIFT: Curve = [
  [0, 0],
  [0.3, 0.055],
  [0.65, 0.035],
  [0.9, 0.015],
  [1, 0],
]
const RUN_LIFT: Curve = [
  [0, 0],
  [0.3, 0.33],
  [0.55, 0.3],
  [0.82, 0.12],
  [1, 0],
]
const SPRINT_LIFT: Curve = [
  [0, 0],
  [0.32, 0.44],
  [0.58, 0.38],
  [0.84, 0.15],
  [1, 0],
]
const CROUCH_POSTURE = {
  hips: [-12, 0, 0],
  spine: [-14, 0, 0],
  chest: [-8, 0, 0],
  look: [2, 0, 0],
}

const walk: Gait = {
  length: 1.1,
  speed: 1.4,
  duty: 0.6,
  swingLift: WALK_LIFT,
  pitch: HEEL_TO_TOE,
  arms: WALK_ARMS,
  lean: -4,
  drop: 0.032,
  bob: 0.013,
  width: 0.078,
}
const run: Gait = {
  length: 0.72,
  speed: 6.4,
  duty: 0.2,
  swingLift: RUN_LIFT,
  pitch: RUN_STEP,
  arms: RUN_ARMS,
  lean: -17,
  drop: 0.075,
  bob: 0.034,
  sway: 0.01,
  twist: 9,
  width: 0.06,
  bias: 0.07,
}
const crouchWalk: Gait = {
  length: 0.95,
  speed: 1.1,
  duty: 0.6,
  swingLift: WALK_LIFT,
  pitch: FLAT_STEP,
  arms: CROUCH_ARMS,
  posture: CROUCH_POSTURE,
  drop: 0.29,
  bob: 0.01,
  twist: 4,
  width: 0.115,
  knee: 10,
}
const walkStrafe: Gait = {
  ...walk,
  length: 0.95,
  speed: 1,
  pitch: FLAT_STEP,
  lean: -3,
  width: 0.105,
  arms: { ...WALK_ARMS, swing: 10, out: 9 },
}
const runStrafe: Gait = {
  ...run,
  speed: 5.4,
  lean: -12,
  width: 0.085,
  bias: 0.02,
  arms: { ...RUN_ARMS, swing: 26 },
}
const crouchStrafe: Gait = {
  ...crouchWalk,
  speed: 0.95,
  width: 0.13,
  arms: { ...CROUCH_ARMS, swing: 4 },
}

const GAITS: Record<string, Gait> = {
  'anim-walk-forward': walk,
  'anim-walk-backward': {
    ...walk,
    speed: 1.05,
    direction: 180,
    pitch: TOE_TO_HEEL,
    lean: -1,
    twist: 3,
    arms: { ...WALK_ARMS, swing: 13 },
  },
  'anim-walk-strafe-left': { ...walkStrafe, direction: 90, yaw: 32 },
  'anim-walk-strafe-right': { ...walkStrafe, direction: -90, yaw: -32 },
  'anim-run-forward': run,
  'anim-run-strafe-left': { ...runStrafe, direction: 90, yaw: 58 },
  'anim-run-strafe-right': { ...runStrafe, direction: -90, yaw: -58 },
  'anim-sprint': {
    ...run,
    length: 0.58,
    speed: 8.2,
    duty: 0.18,
    swingLift: SPRINT_LIFT,
    lean: -27,
    bob: 0.04,
    twist: 12,
    arms: { ...RUN_ARMS, swing: 56, elbow: 92 },
  },
  'anim-crouch-walk': crouchWalk,
  'anim-crouch-strafe-left': { ...crouchStrafe, direction: 90, yaw: 30 },
  'anim-crouch-strafe-right': { ...crouchStrafe, direction: -90, yaw: -30 },
}
const GAIT_POSES = Object.fromEntries(
  Object.entries(GAITS).map(([name, options]) => [name, gait(options)]),
)
const poseOf = (name: string, phase = 0) => GAIT_POSES[`anim-${name}`]!(phase)

// --- Idles -----------------------------------------------------------------------------------

/** Offset a few controls of a pose. */
function shift(pose: Controls, offsets: Pose): Controls {
  const out = { ...pose }
  for (const [control, delta] of Object.entries(offsets) as [
    ControlName,
    number[],
  ][]) {
    const width = Math.max(pose[control].length, delta.length)
    out[control] = Array.from(
      { length: width },
      (_, i) => (pose[control][i] ?? 0) + (delta[i] ?? 0),
    )
  }
  return out
}

const idle =
  (
    base: Controls,
    { sway = 0.006, chest = 1.4, arms = 1.2, glance = 3 } = {},
  ) =>
  (phase: number) => {
    const b = breath(phase)
    const s = wave(phase)
    return shift(base, {
      hipsPos: [s * sway, -0.004 * b, 0],
      hips: [0, 0, s * 0.9],
      spine: [0.4 * chest * b, 0, -s * 0.5],
      chest: [chest * b, 0, -s * 0.4],
      look: [-0.6 * b, glance * wave(phase, -0.1), 0],
      armL: [-arms * b, arms * b, 0, arms * b],
      armR: [-arms * b, arms * b, 0, arms * b],
    })
  }

const IDLES: Record<string, [number, Sampler]> = {
  'anim-idle-standing': [3.2, idle(STAND)],
  'anim-idle-breathing': [
    3.6,
    idle(STAND, { sway: 0.002, chest: 2.6, arms: 2.4, glance: 0 }),
  ],
  'anim-idle-crouched': [3, idle(CROUCH, { sway: 0.004 })],
  'anim-idle-prone': [3.2, idle(PRONE, { sway: 0, chest: 1, arms: 0.8 })],
  'anim-idle-post-action': [
    1.8,
    idle(READY, { sway: 0.005, chest: 3.2, arms: 2.6, glance: 5 }),
  ],
}

// --- Crawl -----------------------------------------------------------------------------------

/** Elbow crawl: one arm reaches while the opposite knee is drawn up. */
function crawl({ reverse = false, lateral = 0 }) {
  return (phase: number) => {
    const p = reverse ? 1 - phase : phase
    const s = Math.cos(p * TAU)
    const reach = (value: number) => (1 + value) / 2
    const lifted = (shiftPhase: number) => Math.max(0, wave(p, shiftPhase))
    const leg = (sign: number, drawn: number, lift: number) => {
      const base = sign < 0 ? PRONE.footL : PRONE.footR
      return [
        base[0] + sign * 0.06 * drawn + lateral * 0.09 * (drawn - 0.5),
        base[1] + 0.02 * lift,
        base[2] - (lateral ? 0.06 : 0.27) * drawn,
        base[3],
        base[4] - 10 * drawn,
        base[5] + 12 * drawn,
        0,
      ]
    }
    const arm = (
      base: number[],
      forward: number,
      lift: number,
      sign: number,
    ) => [
      base[0] + (lateral ? 4 : 27) * (forward - 0.35) * 1.3 + 8 * lift,
      base[1] + lateral * sign * 15 * (forward - 0.5) + 4 * lift,
      base[2],
      base[3] + (lateral ? 2 : 12) * (forward - 0.5) + 5 * lift,
      0,
      0,
      1,
    ]
    return vary(PRONE, {
      hips: [2, 5 * s, 5 * s],
      hipsPos: [0.012 * s, 0, 0],
      spine: [13, -3 * s, -4 * s],
      chest: [17, -7 * s, -6 * s],
      look: [-8, 0, 0],
      footL: leg(-1, reach(-s), lifted(0.5)),
      footR: leg(1, reach(s), lifted(0)),
      armL: arm(PRONE.armL, reach(s), lifted(0.5), -1),
      armR: arm(PRONE.armR, reach(-s), lifted(0), 1),
    })
  }
}

const CRAWLS: Record<string, [number, Sampler]> = {
  'anim-crawl-forward': [1.5, crawl({})],
  'anim-crawl-backward': [1.5, crawl({ reverse: true })],
  'anim-crawl-strafe': [1.5, crawl({ lateral: 1 })],
}

// --- Jump -----------------------------------------------------------------------------------

const JUMP_DIP = vary(STAND, {
  hips: [-16, 2, 0],
  hipsPos: [0, -0.27, 0.05],
  spine: [-15, 0, 0],
  chest: [-8, 0, 0],
  look: [4, 0, 0],
  footL: plant(-0.118, -0.045, { pitch: -6, out: 8, knee: 8 }),
  footR: plant(0.118, 0.04, { pitch: -14, out: 12, knee: 8 }),
  armL: [-38, 12, 0, 34, 0, 0, 0],
  armR: [-42, 12, 0, 34, 0, 0, 0],
})

const JUMP_PUSH = vary(STAND, {
  hips: [2, 0, 0],
  hipsPos: [0, 0.075, -0.01],
  spine: [3, 0, 0],
  chest: [5, 0, 0],
  look: [6, 0, 0],
  footL: plant(-0.11, -0.03, { pitch: -58, out: 4 }),
  footR: plant(0.11, 0.03, { pitch: -62, out: 4 }),
  armL: [62, 16, 6, 48, 0, 0, 0],
  armR: [70, 14, 6, 52, 0, 0, 0],
  curl: [30, 30],
})

const AIRBORNE = vary(
  {},
  {
    hips: [-6, 4, 0],
    spine: [-8, -2, 0],
    chest: [-4, -2, 0],
    look: [-6, 0, 0],
    footL: [-0.12, 0.36, -0.2, -22, 6, 8, 0],
    footR: [0.12, 0.27, 0.16, -48, 6, 8, 0],
    armL: [26, 30, 8, 58, 0, 0, 0],
    armR: [16, 34, 8, 54, 0, 0, 0],
    curl: [26, 26],
  },
)

const TOUCHDOWN = vary(
  {},
  {
    hips: [-5, 2, 0],
    hipsPos: [0, -0.045, 0.02],
    spine: [-6, 0, 0],
    chest: [-3, 0, 0],
    look: [-12, 0, 0],
    footL: plant(-0.125, -0.07, { pitch: -16, knee: 8 }),
    footR: plant(0.125, 0.02, { pitch: -20, knee: 8 }),
    armL: [8, 40, 4, 40, 0, 0, 0],
    armR: [4, 42, 4, 40, 0, 0, 0],
    curl: [16, 16],
  },
)

const LANDED = vary(
  {},
  {
    hips: [-20, 2, 0],
    hipsPos: [0, -0.33, 0.07],
    spine: [-19, 0, 0],
    chest: [-10, 0, 0],
    look: [-4, 0, 0],
    footL: plant(-0.125, -0.07, { knee: 12 }),
    footR: plant(0.125, 0.02, { knee: 12 }),
    armL: [30, 24, 10, 40, 0, 0, 0],
    armR: [24, 26, 10, 44, 0, 0, 0],
    curl: [28, 28],
  },
)

// --- Slide -----------------------------------------------------------------------------------

/** Body thrown back, one leg reaching out, the other about to fold. */
const SLIDE_ENTRY = vary(
  {},
  {
    hips: [12, 0, -4],
    hipsPos: [0, -0.4, 0.1],
    spine: [-6, 4, 0],
    chest: [-6, 6, 0],
    look: [2, 0, 0],
    footL: plant(-0.1, 0.12, { pitch: -48, knee: 26 }),
    footR: plant(0.09, -0.52, { pitch: 24, knee: 4 }),
    armL: [-34, 24, 0, 40, 0, 0, 0],
    armR: [44, 16, 10, 60, 0, 0, 0],
    curl: [30, 40],
  },
)

/** Low slide on the left thigh, trailing hand brushing the ground. */
const SLIDE = vary(
  {},
  {
    hips: [30, -8, -12],
    hipsPos: [0, -0.77, 0.12],
    spine: [-8, 6, 5],
    chest: [-10, 8, 5],
    look: [2, 0, 0],
    footL: [-0.09, 0.3, -0.2, 14, 34, 62, 0],
    footR: plant(0.12, -0.66, { pitch: 32, knee: 4 }),
    armL: [-38, 22, 0, 6, 22, 0, 1],
    armR: [38, 18, 14, 66, 0, 0, 0],
    curl: [10, 40],
  },
)

const SLIDE_BRAKE = vary(SLIDE, {
  hips: [12, -4, -8],
  hipsPos: [0, -0.7, 0.1],
  spine: [-14, 4, 4],
  chest: [-12, 6, 4],
  footL: [-0.11, 0.14, -0.08, 8, 20, 50, 0],
  footR: plant(0.12, -0.5, { pitch: 8, knee: 6 }),
  armL: [-28, 22, 0, 6, 22, 0, 1],
  armR: [46, 14, 14, 58, 0, 0, 0],
})

const SLIDE_RISE = vary(CROUCH, {
  hips: [-20, 4, 0],
  hipsPos: [0, -0.5, 0.02],
  spine: [-20, 0, 0],
  chest: [-10, 0, 0],
  footL: plant(-0.125, 0.12, { pitch: -50, knee: 18 }),
  footR: plant(0.13, -0.3, { knee: 10 }),
  armL: [10, 14, 14, 44, 0, 0, 0],
  armR: [40, 12, 16, 62, 0, 0, 0],
})

// --- Door breach -------------------------------------------------------------------------------

/** Seconds into `anim-door-breach` when the shoulder reaches the door. */
const DOOR_BREACH_IMPACT = 0.25

/** Body turning side on, the leading arm pinned to the ribs. */
const BREACH_WIND_UP = vary(
  {},
  {
    hips: [-12, 26, 0],
    hipsPos: [0, -0.17, -0.02],
    spine: [-14, 10, 0],
    chest: [-10, 12, 0],
    look: [0, 4, 0],
    footL: plant(-0.11, 0.24, { pitch: -44, knee: 10 }),
    footR: plant(0.12, -0.26, { pitch: 8, knee: 8 }),
    armL: [-22, 20, 10, 70, 0, 0, 0],
    armR: [6, 2, 36, 104, 0, 0, 0],
    curl: [55, 70],
  },
)

/** Right shoulder driven forward and low, all the weight behind it. */
const BREACH_IMPACT = vary(BREACH_WIND_UP, {
  hips: [-18, 46, -6],
  hipsPos: [0, -0.2, -0.14],
  spine: [-16, 14, -6],
  chest: [-12, 16, -8],
  look: [-6, 0, 0],
  footL: plant(-0.1, 0.36, { pitch: -52, knee: 8 }),
  footR: plant(0.13, -0.36, { knee: 14 }),
  armL: [-38, 30, 0, 52, 0, 0, 0],
  armR: [-6, 0, 44, 116, 0, 0, 0],
})

/** The door gives way: the body stumbles through before straightening. */
const BREACH_THROUGH = vary(BREACH_IMPACT, {
  hips: [-22, 30, -3],
  hipsPos: [0, -0.22, -0.16],
  spine: [-16, 8, -3],
  chest: [-10, 8, -3],
  footL: plant(-0.12, -0.3, { knee: 12 }),
  footR: plant(0.13, 0.22, { pitch: -40, knee: 10 }),
  armL: [20, 24, 0, 60, 0, 0, 0],
  armR: [-20, 14, 20, 84, 0, 0, 0],
})

// --- Starts, stops, turns ----------------------------------------------------------------------

const DRIVE = vary(
  {},
  {
    hips: [-14, -8, 0],
    hipsPos: [0, -0.13, -0.05],
    spine: [-14, 6, 0],
    chest: [-10, 8, 0],
    look: [2, 0, 0],
    footL: plant(-0.09, 0.26, { pitch: -46 }),
    footR: [0.08, 0.34, -0.2, -12, 4, 4, 0],
    armL: [44, 8, 14, 92, 0, 0, 0],
    armR: [-44, 10, 0, 74, 0, 0, 0],
    curl: [52, 52],
  },
)

const BRAKE = vary(
  {},
  {
    hips: [6, 6, 0],
    hipsPos: [0, -0.17, 0.13],
    spine: [2, -2, 0],
    chest: [-6, -4, 0],
    look: [2, 0, 0],
    footL: plant(-0.12, -0.3, { pitch: 10, knee: 8 }),
    footR: plant(0.13, 0.12, { pitch: -26, out: 16, knee: 12 }),
    armL: [12, 26, 8, 44, 0, 0, 0],
    armR: [24, 24, 8, 50, 0, 0, 0],
    curl: [26, 26],
  },
)

const TURN_STEP_RIGHT = shift(STAND, {
  hips: [-2, 12, 0],
  hipsPos: [-0.045, -0.022, 0],
  spine: [0, 4, 0],
  chest: [-2, 6, 0],
  look: [0, 14, 0],
  footR: [0.02, 0.085, -0.03, -22, -14, 6],
  armL: [-8, 3, 0, 6],
  armR: [10, 4, 0, 8],
})
const TURN_STEP_LEFT = shift(STAND, {
  hips: [-2, 5, 0],
  hipsPos: [0.045, -0.022, 0],
  spine: [0, 2, 0],
  chest: [-1, 3, 0],
  look: [0, 5, 0],
  footL: [-0.02, 0.08, 0.03, -20, 12, 6],
  armL: [8, 3, 0, 6],
  armR: [-6, 3, 0, 4],
})

const CUT_PLANT = vary(
  {},
  {
    hips: [-10, 10, 7],
    hipsPos: [-0.07, -0.19, 0.03],
    spine: [-10, -4, 6],
    chest: [-6, -6, 5],
    look: [2, 12, 0],
    footL: plant(-0.12, -0.04, { knee: 10 }),
    footR: plant(0.31, 0.03, { out: 2, knee: 4 }),
    armL: [28, 22, 10, 62, 0, 0, 0],
    armR: [-12, 28, 4, 50, 0, 0, 0],
    curl: [34, 34],
  },
)

// --- Gestures ------------------------------------------------------------------------------------

/** Right hand closed next to the shoulder, about to show the finger. */
const FINGER_WINDUP = shift(STAND, {
  hips: [0, 3, 0],
  spine: [-2, 2, 0],
  chest: [-1, 4, 0],
  look: [3, 0, 0],
  armR: [26, 5, -4, 100, 0, 0, 0, 60],
  curl: [4, 46],
})
const FINGER_UP = shift(STAND, {
  hips: [1, 5, 0],
  hipsPos: [0, 0, -0.006],
  spine: [1, 3, -1],
  chest: [3, 5, -2],
  look: [6, 0, -5],
  armR: [56, 8, -14, 96, -4, 0, 0, 90],
  curl: [4, 48],
  fingersR: [0, -72, 0, 0, 0],
})
const FINGER_PUSH = shift(FINGER_UP, {
  armR: [7, 0, 0, -9],
  chest: [-2, 1, 0],
  look: [-2, 0, -2],
})

/** Fist pulled back at the hip, then offered at chest height. */
const FIST_WINDUP = shift(STAND, {
  hips: [0, -9, 0],
  hipsPos: [0, -0.02, 0.015],
  spine: [-1, -5, 0],
  chest: [0, -7, 0],
  armR: [-30, 5, 6, 84, 0, 0, 0, -30],
  curl: [4, 48],
})
const FIST_OUT = shift(STAND, {
  hips: [-3, 9, 0],
  hipsPos: [0, -0.02, -0.03],
  spine: [-4, 6, 0],
  chest: [-3, 9, 0],
  armR: [70, -4, 4, 4, 0, 0, 0, -75],
  curl: [4, 48],
})

// --- Transitions ---------------------------------------------------------------------------------

/** Lift a foot that changes place on the ground, each one in its own time window. */
function withSteps(keys: PoseKey[], length: number) {
  // Every key is a full pose: both feet are always given.
  const [first, last] = [keys[0]![1], keys.at(-1)![1]] as [Controls, Controls]
  const windows = {
    footR: [0.05, 0.6],
    footL: [0.4, 0.95],
  } as const
  return (time: number) => {
    const pose = interpolate(keys, time)
    for (const foot of Object.keys(windows) as (keyof typeof windows)[]) {
      const [from, to] = windows[foot]
      const travel = Math.hypot(
        last[foot][0] - first[foot][0],
        last[foot][2] - first[foot][2],
      )
      if (travel < 0.03) continue
      const u = Math.min(1, Math.max(0, (time / length - from) / (to - from)))
      const eased = u * u * (3 - 2 * u)
      pose[foot] = first[foot].map(
        (v, i) => v + ((last[foot][i] ?? 0) - v) * eased,
      )
      pose[foot][1] += Math.min(0.09, travel * 0.3) * Math.sin(u * Math.PI)
    }
    return pose
  }
}

/** Dip and rise between two upright postures, with a slight overshoot. */
function uprightKeys(from: Controls, to: Controls, length: number): PoseKey[] {
  const lower = to.hipsPos[1] < from.hipsPos[1]
  const settle = shift(mix(from, to, lower ? 1 : 0.94), {
    hipsPos: [0, lower ? -0.028 : 0.004, 0],
    spine: [lower ? -4 : 1.5, 0, 0],
    chest: [lower ? -3 : 1, 0, 0],
  })
  const middle = shift(mix(from, to, 0.45), {
    spine: [-6, 0, 0],
    hips: [-4, 0, 0],
  })
  return [
    [0, from],
    [length * 0.36, middle],
    [length * 0.74, settle],
    [length, to],
  ]
}

const toProne = (from: Controls, length: number): PoseKey[] => [
  [0, from],
  [length * 0.36, ALL_FOURS],
  [length * 0.7, LOW_PLANK],
  [length, PRONE],
]
const fromProne = (to: Controls, length: number): PoseKey[] => [
  [0, PRONE],
  [length * 0.28, LOW_PLANK],
  [length * 0.62, ALL_FOURS],
  [length, to],
]

const upright = (
  name: string,
  from: Controls,
  to: Controls,
  length: number,
): ClipEntry => [name, length, withSteps(uprightKeys(from, to, length), length)]
const keyed = (name: string, length: number, keys: PoseKey[]): ClipEntry => [
  name,
  length,
  (time: number) => interpolate(keys, time),
]
/** Short change of pace between an idle and a gait, or between two gaits. */
const paceChange = (
  name: string,
  from: Controls,
  to: Controls,
  length: number,
): ClipEntry => [
  name,
  length,
  withSteps(
    [
      [0, from],
      [length, to],
    ],
    length,
  ),
]

const TRANSITIONS = [
  upright('anim-idle-standing-to-crouched', STAND, CROUCH, 0.5),
  keyed('anim-idle-standing-to-prone', 0.8, toProne(STAND, 0.8)),
  upright('anim-idle-standing-to-post-action', STAND, READY, 0.3333),
  upright('anim-idle-crouched-to-standing', CROUCH, STAND, 0.4583),
  keyed('anim-idle-crouched-to-prone', 0.6667, toProne(CROUCH, 0.6667)),
  upright('anim-idle-crouched-to-post-action', CROUCH, READY, 0.4167),
  keyed('anim-idle-prone-to-standing', 0.9167, fromProne(STAND, 0.9167)),
  keyed('anim-idle-prone-to-crouched', 0.7083, fromProne(CROUCH, 0.7083)),
  keyed('anim-idle-prone-to-post-action', 0.875, fromProne(READY, 0.875)),
  upright('anim-idle-post-action-to-standing', READY, STAND, 0.4167),
  upright('anim-idle-post-action-to-crouched', READY, CROUCH, 0.4583),
  keyed('anim-idle-post-action-to-prone', 0.75, toProne(READY, 0.75)),

  upright('anim-stand-to-crouch', STAND, CROUCH, 0.3333),
  upright('anim-crouch-to-stand', CROUCH, STAND, 0.3333),
  keyed('anim-crouch-to-prone', 0.5, toProne(CROUCH, 0.5)),
  keyed('anim-prone-to-crouch', 0.5, fromProne(CROUCH, 0.5)),
  keyed('anim-stand-to-prone', 0.5833, toProne(STAND, 0.5833)),
  keyed('anim-prone-to-stand', 0.625, fromProne(STAND, 0.625)),

  paceChange('anim-crouch-idle-to-walk', CROUCH, poseOf('crouch-walk'), 0.25),
  paceChange('anim-crouch-walk-to-idle', poseOf('crouch-walk'), CROUCH, 0.25),
  paceChange(
    'anim-crouch-idle-to-strafe-left',
    CROUCH,
    poseOf('crouch-strafe-left'),
    0.25,
  ),
  paceChange(
    'anim-crouch-idle-to-strafe-right',
    CROUCH,
    poseOf('crouch-strafe-right'),
    0.25,
  ),
  paceChange(
    'anim-crouch-strafe-left-to-idle',
    poseOf('crouch-strafe-left'),
    CROUCH,
    0.25,
  ),
  paceChange(
    'anim-crouch-strafe-right-to-idle',
    poseOf('crouch-strafe-right'),
    CROUCH,
    0.25,
  ),
  paceChange(
    'anim-walk-to-crouch-walk',
    poseOf('walk-forward'),
    poseOf('crouch-walk'),
    0.3333,
  ),
  paceChange(
    'anim-crouch-walk-to-walk',
    poseOf('crouch-walk'),
    poseOf('walk-forward'),
    0.3333,
  ),

  keyed('anim-jump-prepare-launch', 0.2917, [
    [0, STAND],
    [0.1667, JUMP_DIP],
    [0.2917, JUMP_PUSH],
  ]),
  keyed('anim-jump-descent', 0.4583, [
    [0, AIRBORNE],
    [0.4583, TOUCHDOWN],
  ]),
  keyed('anim-jump-landing', 0.4167, [
    [0, TOUCHDOWN],
    [0.0833, LANDED],
    [0.1667, shift(LANDED, { hipsPos: [0, 0.03, 0] })],
    [0.4167, STAND],
  ]),
  keyed('anim-run-to-jump', 0.2917, [
    [0, poseOf('run-forward')],
    [0.125, mix(JUMP_PUSH, AIRBORNE, 0.35)],
    [0.2917, AIRBORNE],
  ]),

  keyed('anim-slide-start', 0.4167, [
    [0, poseOf('run-forward')],
    [0.1667, SLIDE_ENTRY],
    [0.4167, SLIDE],
  ]),
  keyed('anim-slide-decelerate', 0.4167, [
    [0, SLIDE],
    [0.4167, SLIDE_BRAKE],
  ]),
  keyed('anim-slide-exit', 0.5, [
    [0, SLIDE_BRAKE],
    [0.25, SLIDE_RISE],
    [0.5, CROUCH],
  ]),
  keyed('anim-slide-drop', 0.25, [
    [0, SLIDE_ENTRY],
    [0.1667, shift(SLIDE, { hipsPos: [0, -0.015, 0], chest: [-4, 0, 0] })],
    [0.25, SLIDE],
  ]),

  keyed('anim-accelerate', 0.375, [
    [0, STAND],
    [0.1667, DRIVE],
    [0.375, poseOf('run-forward')],
  ]),
  keyed('anim-decelerate', 0.5, [
    [0, poseOf('run-forward')],
    [0.1667, mix(poseOf('run-forward'), BRAKE, 0.75)],
    [0.3, BRAKE],
    [0.5, STAND],
  ]),
  keyed('anim-stop', 0.4167, [
    [0, poseOf('run-forward')],
    [0.125, BRAKE],
    [0.2083, shift(BRAKE, { hipsPos: [0, -0.02, -0.03], chest: [-6, 0, 0] })],
    [0.4167, STAND],
  ]),
  keyed('anim-turn-in-place', 0.5833, [
    [0, STAND],
    [0.1667, TURN_STEP_RIGHT],
    [0.2917, STAND],
    [0.4167, TURN_STEP_LEFT],
    [0.5833, STAND],
  ]),
  // Shoulder through a door at full speed: tuck, hit with the right shoulder,
  // carry on. The game bursts the door on `DOOR_BREACH_IMPACT`.
  keyed('anim-door-breach', 0.5833, [
    [0, poseOf('sprint')],
    [0.125, BREACH_WIND_UP],
    [DOOR_BREACH_IMPACT, BREACH_IMPACT],
    [0.375, BREACH_THROUGH],
    [0.5833, poseOf('sprint')],
  ]),

  keyed('anim-gesture-middle-finger', 1.75, [
    [0, STAND],
    [0.25, FINGER_WINDUP],
    [0.4583, FINGER_UP],
    [0.625, FINGER_PUSH],
    [0.7917, FINGER_UP],
    [0.9583, FINGER_PUSH],
    [1.3333, FINGER_UP],
    [1.75, STAND],
  ]),
  keyed('anim-gesture-fist-bump', 1.25, [
    [0, STAND],
    [0.25, FIST_WINDUP],
    [0.4583, FIST_OUT],
    [0.5417, shift(FIST_OUT, { armR: [-4, 0, 0, 12], chest: [1, -2, 0] })],
    [0.8333, shift(FIST_OUT, { armR: [-1, 0, 0, 5] })],
    [1.25, STAND],
  ]),

  keyed('anim-direction-change', 0.4583, [
    [0, STAND],
    [0.1667, CUT_PLANT],
    [0.25, shift(CUT_PLANT, { hipsPos: [-0.03, 0.03, 0] })],
    [0.4583, STAND],
  ]),
]

// --- Swimming ----------------------------------------------------------------------------------

/**
 * Swim clips are in place like the others, with the hips held `SWIM_DEPTH`
 * above the origin whatever the body lean: the game sets the origin that far
 * under the point the hips should stay at.
 */
const SWIM_DEPTH = 1
const HIP_HEIGHT = 0.95

/**
 * A pose of a body leaning `lean` degrees forward (negative: on its back).
 * Feet are given as `[x, y, z]` of the upright body and follow the lean.
 */
interface SwimControls extends Pose {
  footL: number[]
  footR: number[]
  point?: number
  knee?: number
}

function swimPose(
  lean: number,
  { footL, footR, point = 45, knee = 6, ...controls }: SwimControls,
) {
  const cos = Math.cos((lean * Math.PI) / 180)
  const sin = Math.sin((lean * Math.PI) / 180)
  const rootPos = [0, SWIM_DEPTH - HIP_HEIGHT * cos, HIP_HEIGHT * sin]
  const foot = ([x, y, z]: number[]) => [
    x!,
    y! * cos + z! * sin + rootPos[1]!,
    z! * cos - y! * sin + rootPos[2]!,
    -lean - point,
    4,
    knee,
    0,
  ]
  return vary(
    {},
    {
      root: [-lean, 0, 0],
      rootPos,
      footL: foot(footL),
      footR: foot(footR),
      curl: [8, 8],
      ...controls,
    },
  )
}

/** Front crawl: alternate strokes over a fast flutter kick. */
function crawlStroke(phase: number) {
  // 180: reaching ahead; 0: along the hip; then over the back to reach again.
  const arm = (p: number) => {
    const swing = 180 - 360 * (p % 1)
    const recovery = Math.max(0, -Math.sin((swing * Math.PI) / 180))
    return [swing, 8 + 30 * recovery, 0, 12 + 80 * recovery, 0, 0, 0]
  }
  return swimPose(78, {
    footL: [-0.1, 0.12, 0.17 * wave(phase * 3)],
    footR: [0.1, 0.12, -0.17 * wave(phase * 3)],
    spine: [0, 9 * wave(phase), 0],
    chest: [2, 12 * wave(phase), 0],
    look: [-24, 0, 0],
    armR: arm(phase),
    armL: arm(phase + 0.5),
  })
}

/** Backstroke: on the back, arms going over the head in turn. */
function backStroke(phase: number) {
  const arm = (p: number) => [360 * (p % 1), 14, 0, 8, 0, 0, 0]
  return swimPose(-72, {
    footL: [-0.1, 0.12, 0.15 * wave(phase * 3)],
    footR: [0.1, 0.12, -0.15 * wave(phase * 3)],
    spine: [0, 7 * wave(phase), 0],
    chest: [0, 10 * wave(phase), 0],
    look: [34, 0, 0],
    armR: arm(phase),
    armL: arm(phase + 0.5),
  })
}

/** Treading water: legs circling in turn, hands sculling at chest height. */
function treadWater(phase: number) {
  const leg = (sign: number, p: number) => [
    sign * (0.19 + 0.05 * wave(p)),
    0.3 + 0.1 * wave(p, 0.25),
    0.13 * wave(p),
  ]
  const arm = [
    28 + 6 * wave(phase * 2),
    44 + 16 * wave(phase * 2, 0.25),
    30,
    58,
    0,
    0,
    0,
    25 * wave(phase * 2),
  ]
  return swimPose(10, {
    footL: leg(-1, phase),
    footR: leg(1, phase + 0.5),
    point: 20,
    knee: 30,
    hipsPos: [0, 0.018 * wave(phase * 2), 0],
    spine: [-4, 0, 0],
    armL: arm,
    armR: arm,
  })
}

/** Breaststroke under the surface: glide, pull, gather, kick. */
function divingStroke(phase: number) {
  const stroke = (foot: Vec3, arm: number[]) =>
    swimPose(84, {
      footL: [-foot[0], foot[1], foot[2]],
      footR: foot,
      knee: foot[0] > 0.12 ? 34 : 8,
      look: [-30, 0, 0],
      armL: arm,
      armR: arm,
    })
  const glide = stroke([0.09, 0.11, 0], [174, 6, 0, 6, 0, 0, 0])
  return interpolate(
    [
      [0, glide],
      [0.22, glide],
      [0.45, stroke([0.09, 0.13, 0], [96, 62, 0, 34, 0, 0, 0])],
      [0.68, stroke([0.2, 0.52, 0.2], [52, 8, 30, 120, 0, 0, 0])],
      [0.84, stroke([0.28, 0.24, 0.05], [132, 6, 10, 66, 0, 0, 0])],
      [1, glide],
    ],
    phase,
  )
}

/** Running dive from the bank into the first stroke of the crawl. */
function diveIn(time: number) {
  const flight = swimPose(48, {
    footL: [-0.09, 0.14, 0.04],
    footR: [0.09, 0.14, -0.02],
    look: [-12, 0, 0],
    armL: [164, 10, 0, 8, 0, 0, 0],
    armR: [164, 10, 0, 8, 0, 0, 0],
  })
  const swing = vary(
    {},
    {
      hips: [-24, 0, 0],
      hipsPos: [0, -0.3, 0.04],
      spine: [-18, 0, 0],
      chest: [-8, 0, 0],
      footL: plant(-0.12, 0.04),
      footR: plant(0.12, 0.04),
      armL: [-48, 12, 0, 20, 0, 0, 0],
      armR: [-48, 12, 0, 20, 0, 0, 0],
    },
  )
  return interpolate(
    [
      [0, vary({}, STAND)],
      [0.22, swing],
      [0.48, flight],
      [0.75, crawlStroke(0)],
    ],
    time,
  )
}

const SWIMS: Record<string, [number, Sampler]> = {
  'anim-swim-idle': [1.6, treadWater],
  'anim-swim-forward': [1.4, crawlStroke],
  'anim-swim-backward': [1.8, backStroke],
  'anim-swim-underwater': [1.8, divingStroke],
}

const DIVE: ClipEntry = ['anim-swim-enter', 0.75, diveIn]

const LOOPS: LoopEntry[] = [
  ...Object.entries(SWIMS).map(([name, [length, sampler]]): LoopEntry => [
    name,
    length,
    sampler,
    LOOP_FRAME_RATE,
  ]),
  ...Object.entries(IDLES).map(([name, [length, sampler]]): LoopEntry => [
    name,
    length,
    sampler,
    12,
  ]),
  ...Object.entries(GAITS).map(([name, { length }]): LoopEntry => [
    name,
    length,
    GAIT_POSES[name]!,
    LOOP_FRAME_RATE,
  ]),
  ...Object.entries(CRAWLS).map(([name, [length, sampler]]): LoopEntry => [
    name,
    length,
    sampler,
    16,
  ]),
  [
    'anim-jump-airborne',
    0.8,
    (phase: number) =>
      shift(AIRBORNE, {
        footL: [0, 0.012 * wave(phase), 0.02 * wave(phase)],
        footR: [0, -0.012 * wave(phase), -0.02 * wave(phase)],
        armL: [3 * wave(phase), 3 * wave(phase, 0.25)],
        armR: [-3 * wave(phase), 3 * wave(phase, 0.25)],
      }),
    12,
  ],
  [
    'anim-slide-glide',
    0.5,
    (phase: number) =>
      shift(SLIDE, {
        hipsPos: [0, 0.006 * breath(phase * 2), 0],
        chest: [1.2 * wave(phase * 2), 0, 0.8 * wave(phase)],
        armL: [2 * wave(phase), 2 * breath(phase)],
        armR: [3 * wave(phase), 0, 0, 3 * wave(phase)],
        look: [0.6 * wave(phase * 2), 0, 0],
      }),
    FRAME_RATE,
  ],
]

/** Clips lying or sliding on the ground follow it exactly, both ways. */
const GROUND_HUGGING = /^anim-(idle-prone$|crawl|slide-(glide|decelerate|drop))/

// --- Baking -----------------------------------------------------------------------------------------

const round = (v: number) => Math.round(v * 1000) / 1000 + 0
const roundPosition = (v: number) => Math.round(v * 1e5) / 1e5 + 0

function bake(
  solver: PoseSolver,
  name: string,
  length: number,
  loop: boolean,
  sampler: Sampler,
  frameRate: number,
): Clip {
  const count = Math.max(2, Math.round(length * frameRate))
  const tracks = new Map<string, Track>()
  for (let index = 0; index <= count; index++) {
    const u = index / count
    const solved = solver.solve(sampler(loop ? u % 1 : u * length))
    const lowest = solver.lowestPoint(solved)
    if (lowest < 0 || GROUND_HUGGING.test(name)) {
      solved.pos.root = solved.pos.root!.map((v, axis) =>
        axis === 1 ? v - lowest : v,
      )
    }
    const time = Math.round(u * length * 1e5) / 1e5
    for (const [channel, values] of [
      ['rotation', solved.rot],
      ['position', solved.pos],
    ] as [Channel, Solved['rot']][]) {
      for (const [bone, value] of Object.entries(values)) {
        const id = `${bone}|${channel}`
        if (!tracks.has(id)) tracks.set(id, { bone, channel, keyframes: [] })
        tracks.get(id)!.keyframes.push({
          time,
          value: value.map(channel === 'rotation' ? round : roundPosition),
        })
      }
    }
  }
  return { name, length, loop, tracks: [...tracks.values()].map(simplify) }
}

/** A constant track needs a single key. */
function simplify(track: Track): Track {
  const first = track.keyframes[0]!
  const constant = track.keyframes.every((key) =>
    key.value.every((v, i) => v === first.value[i]),
  )
  return constant ? { ...track, keyframes: [first] } : track
}

/**
 * Solve every clip on a rig.
 */
export function buildCharacterClips(
  bones: ReadonlyMap<string, RigBone>,
  volumes: Volume[],
) {
  const solver = new PoseSolver(bones, volumes)
  return [
    ...LOOPS.map(([name, length, sampler, rate]) =>
      bake(solver, name, length, true, sampler, rate),
    ),
    ...[...TRANSITIONS, DIVE].map(([name, length, sampler]) =>
      bake(solver, name, length, false, sampler, FRAME_RATE),
    ),
  ]
}

/** Resting postures joined by the clips kept from the Blockbench sessions. */
export const CHARACTER_POSTURES = Object.freeze({ STAND, CROUCH, PRONE })
