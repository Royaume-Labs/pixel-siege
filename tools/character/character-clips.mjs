/**
 * Character animation clips for the `character-base` rig (section 16 of
 * `docs/character-catalogue.md`, batch 1).
 *
 * Blockbench's animation editor was not reachable while the clips were
 * produced (its MCP server stayed busy), so the clips are authored here on
 * the exported rig and merged into `character-base.glb` by
 * `tools/character/export-character-glb.mjs`, next to the `pose_hand_*`
 * presets that live in the `.bbmodel`. The rig contract is untouched: every
 * clip only keys rotation on existing bones and, for the postures that move
 * the body (crouch, prone), rest-relative position offsets on `hips` and
 * `root`.
 *
 * Conventions, identical to the exported rig:
 * - rotations are Euler degrees, Blockbench order (ZYX), applied as offsets
 *   from the rest orientation; the model axes are +X right, +Y up, forward -Z.
 *   A positive X rotation swings a hanging limb forward, a negative one bends
 *   a knee or leans the spine forward; a positive Z rotation moves a hanging
 *   limb towards +X.
 * - positions are offsets in metres from the rest position of the bone; the
 *   exporter adds the rest translation back when it writes the glTF sampler.
 * - a looping clip starts and ends on the same pose and lasts exactly its
 *   `length`; a one-shot clip holds its last pose.
 */

const TAU = Math.PI * 2

/** A pose is a set of per-bone rotation and position overrides. */
function pose(rot = {}, pos = {}) {
  return { rot, pos }
}

/** Merge two poses, the second one winning on every bone it defines. */
function mergePose(base, override) {
  return {
    rot: { ...base.rot, ...override.rot },
    pos: { ...base.pos, ...override.pos },
  }
}

/** Interpolate two poses component-wise (degrees and metres). */
function blendPose(a, b, t) {
  const rot = {}
  const pos = {}
  for (const bone of new Set([...Object.keys(a.rot), ...Object.keys(b.rot)])) {
    const from = a.rot[bone] ?? [0, 0, 0]
    const to = b.rot[bone] ?? [0, 0, 0]
    rot[bone] = from.map((value, index) => value + (to[index] - value) * t)
  }
  for (const bone of new Set([...Object.keys(a.pos), ...Object.keys(b.pos)])) {
    const from = a.pos[bone] ?? [0, 0, 0]
    const to = b.pos[bone] ?? [0, 0, 0]
    pos[bone] = from.map((value, index) => value + (to[index] - value) * t)
  }
  return { rot, pos }
}

/**
 * Turn a list of `{ time, pose }` keys into a clip. Every bone keyed anywhere
 * in the clip is keyed on every key, so a missing value always means the rest
 * pose instead of stretching a neighbouring key.
 */
function keyedClip(name, { length, loop, keys }) {
  const sorted = [...keys].sort((a, b) => a.time - b.time)
  const rotationBones = new Set(
    sorted.flatMap((key) => Object.keys(key.pose.rot)),
  )
  const positionBones = new Set(
    sorted.flatMap((key) => Object.keys(key.pose.pos)),
  )
  const tracks = []
  for (const bone of rotationBones) {
    tracks.push({
      bone,
      channel: 'rotation',
      keyframes: sorted.map((key) => ({
        time: key.time,
        value: key.pose.rot[bone] ?? [0, 0, 0],
      })),
    })
  }
  for (const bone of positionBones) {
    tracks.push({
      bone,
      channel: 'position',
      keyframes: sorted.map((key) => ({
        time: key.time,
        value: key.pose.pos[bone] ?? [0, 0, 0],
      })),
    })
  }
  return { name, length, loop, tracks }
}

/**
 * Sample a periodic pose function over one full cycle. The first and last key
 * are the same phase so a looping clip wraps without a pop.
 */
function cyclicClip(name, { length, samples = 9, sampler }) {
  const keys = []
  for (let index = 0; index < samples; index += 1) {
    const phase = index / (samples - 1)
    keys.push({ time: length * phase, pose: sampler(phase) })
  }
  return keyedClip(name, { length, loop: true, keys })
}

/** One-shot clip with an eased midpoint: overshoot of `mid` at `midTime`. */
function oneShotClip(name, { length, from, to, mid = 0.6, midTime = 0.5 }) {
  return keyedClip(name, {
    length,
    loop: false,
    keys: [
      { time: 0, pose: from },
      { time: length * midTime, pose: blendPose(from, to, mid) },
      { time: length, pose: to },
    ],
  })
}

/**
 * Clip driven by sparse control poses. Output keys are sampled every `step`
 * frames and each span between two controls is eased with a smootherstep, so
 * the linear keyframes read as an ease-in / ease-out with no velocity pop at
 * the controls.
 */
function easedClip(
  name,
  { length, loop = false, step = 1, fps = 24, controls },
) {
  const sorted = [...controls].sort((a, b) => a.time - b.time)
  const frameTime = step / fps
  const keyCount = Math.round(length / frameTime)
  const keys = []
  let segment = 0
  for (let index = 0; index <= keyCount; index += 1) {
    const time = Math.min(length, index * frameTime)
    while (segment < sorted.length - 2 && time > sorted[segment + 1].time) {
      segment += 1
    }
    const from = sorted[segment]
    const to = sorted[Math.min(sorted.length - 1, segment + 1)]
    const span = to.time - from.time
    const raw = span > 0 ? (time - from.time) / span : 1
    const t = Math.min(1, Math.max(0, raw))
    const eased = t * t * t * (t * (6 * t - 15) + 10)
    keys.push({ time, pose: blendPose(from.pose, to.pose, eased) })
  }
  return keyedClip(name, { length, loop, keys })
}

/**
 * Body tilt pose: an additive movement lean split between the root (rotating
 * about the ground pivot like an ankle lean) and the spine chain. `forward`
 * > 0 leans towards -Z (running forward), `side` > 0 leans towards -X (left
 * strafe). Legs and feet tip with the body as one piece over the ankle, the
 * head counter-pitches to keep the gaze near level and the arms
 * counter-balance the lean. The root lifts by the solved `BODY_TILT_LIFT_*`
 * values so the lowest foot edge just touches the floor.
 */
function bodyTiltPose({ forward = 0, side = 0 }) {
  const lean = Math.abs(forward) + Math.abs(side)
  return pose(
    {
      root: [-BODY_TILT_ROOT * forward, 0, BODY_TILT_ROOT * side],
      spine: [-4 * forward, 0, 4 * side],
      chest: [-3 * forward, 0, 3 * side],
      neck: [4.5 * forward, 0, -3.5 * side],
      head: [3.5 * forward, 0, -3 * side],
      arm_upper_left: [4 * forward, 0, -7 * side],
      arm_upper_right: [4 * forward, 0, 7 * side],
      arm_lower_left: [6 * lean, 0, 0],
      arm_lower_right: [6 * lean, 0, 0],
    },
    {
      root: [
        0,
        (forward >= 0 ? BODY_TILT_LIFT_FORWARD : BODY_TILT_LIFT_BACKWARD) *
          Math.abs(forward) +
          BODY_TILT_LIFT_SIDE * Math.abs(side),
        0,
      ],
    },
  )
}

/**
 * Head look pose: a total yaw / pitch / tilt in degrees split down the neck
 * chain so every joint keeps its natural share (spine 3 %, chest 10 %,
 * neck 32 %, head 55 % of the yaw; spine 4 %, chest 8 %, neck 36 %, head
 * 52 % of the pitch; spine 8 %, chest 15 %, neck 32 %, head 45 % of the tilt).
 */
function headLookPose({ yaw = 0, pitch = 0, tilt = 0 }) {
  return pose({
    spine: [pitch * 0.04, yaw * 0.03, tilt * 0.08],
    chest: [pitch * 0.08, yaw * 0.1, tilt * 0.15],
    neck: [pitch * 0.36, yaw * 0.32, tilt * 0.32],
    head: [pitch * 0.52, yaw * 0.55, tilt * 0.45],
  })
}

// Posture poses shared by the loops, the transitions and the procedural
// fallback of the runtime (`src/game/render/character-view.js`).
export const CHARACTER_BASE_POSES = Object.freeze({
  rest: pose(),
  crouch: pose(
    {
      spine: [-14, 0, 0],
      chest: [-9, 0, 0],
      neck: [11, 0, 0],
      head: [9, 0, 0],
      arm_upper_left: [29, 0, 0],
      arm_upper_right: [29, 0, 0],
      arm_lower_left: [29, 0, 0],
      arm_lower_right: [29, 0, 0],
      leg_upper_left: [63, 0, 0],
      leg_upper_right: [63, 0, 0],
      leg_lower_left: [-109, 0, 0],
      leg_lower_right: [-109, 0, 0],
    },
    { hips: [0, -0.32, 0] },
  ),
  prone: pose(
    {
      root: [-90, 0, 0],
      neck: [29, 0, 0],
      head: [20, 0, 0],
      leg_upper_left: [-3, 0, 0],
      leg_upper_right: [-3, 0, 0],
    },
    { root: [0, 0.176, 0] },
  ),
  airborne: pose({
    spine: [-3, 0, 0],
    leg_upper_left: [-29, 0, 0],
    leg_upper_right: [23, 0, 0],
    leg_lower_left: [-20, 0, 0],
    leg_lower_right: [-11, 0, 0],
    arm_upper_left: [-17, 0, 0],
    arm_upper_right: [-17, 0, 0],
    arm_lower_left: [11, 0, 0],
    arm_lower_right: [11, 0, 0],
  }),
})

const {
  rest: REST,
  crouch: CROUCH,
  prone: PRONE,
  airborne: AIRBORNE,
} = CHARACTER_BASE_POSES

/** Forward or backward stride cycle (walk, run, sprint, crouch walk). */
function strideSampler({
  swing,
  knee,
  armSwing,
  elbow = 0,
  lean = 0,
  twist = 0,
  bob = 0,
  base = REST,
  reversed = false,
}) {
  return (phase) => {
    const s = Math.sin(phase * TAU) * (reversed ? -1 : 1)
    const leftSwing = s * swing
    return mergePose(base, {
      rot: {
        leg_upper_left: [(base.rot.leg_upper_left?.[0] ?? 0) + leftSwing, 0, 0],
        leg_upper_right: [
          (base.rot.leg_upper_right?.[0] ?? 0) - leftSwing,
          0,
          0,
        ],
        leg_lower_left: [
          (base.rot.leg_lower_left?.[0] ?? 0) - knee * Math.max(0, -s),
          0,
          0,
        ],
        leg_lower_right: [
          (base.rot.leg_lower_right?.[0] ?? 0) - knee * Math.max(0, s),
          0,
          0,
        ],
        arm_upper_left: [
          (base.rot.arm_upper_left?.[0] ?? 0) - s * armSwing,
          0,
          0,
        ],
        arm_upper_right: [
          (base.rot.arm_upper_right?.[0] ?? 0) + s * armSwing,
          0,
          0,
        ],
        arm_lower_left: [elbow, 0, 0],
        arm_lower_right: [elbow, 0, 0],
        hips: [0, s * twist, 0],
        spine: [(base.rot.spine?.[0] ?? 0) + lean, 0, 0],
        chest: [(base.rot.chest?.[0] ?? 0) + lean * 0.5, -s * twist, 0],
      },
      pos: {
        hips: [
          0,
          (base.pos.hips?.[1] ?? 0) - bob * Math.cos(phase * TAU * 2),
          0,
        ],
      },
    })
  }
}

/** Lateral shuffle cycle; `direction` is -1 for left and +1 for right. */
function strafeSampler({
  abduction,
  knee,
  armOut,
  lean = 0,
  bob = 0,
  base = REST,
  direction,
}) {
  return (phase) => {
    const s = Math.sin(phase * TAU) * direction
    const leading = Math.max(0, s)
    const trailing = Math.max(0, -s)
    return mergePose(base, {
      rot: {
        leg_upper_left: [
          base.rot.leg_upper_left?.[0] ?? 0,
          0,
          direction * abduction * trailing,
        ],
        leg_upper_right: [
          base.rot.leg_upper_right?.[0] ?? 0,
          0,
          direction * abduction * leading,
        ],
        leg_lower_left: [
          (base.rot.leg_lower_left?.[0] ?? 0) - knee * trailing,
          0,
          0,
        ],
        leg_lower_right: [
          (base.rot.leg_lower_right?.[0] ?? 0) - knee * leading,
          0,
          0,
        ],
        hips: [0, 0, direction * 2 * Math.sin(phase * TAU)],
        spine: [(base.rot.spine?.[0] ?? 0) + lean * 0.4, 0, -direction * lean],
        arm_upper_left: [base.rot.arm_upper_left?.[0] ?? 0, 0, -armOut],
        arm_upper_right: [base.rot.arm_upper_right?.[0] ?? 0, 0, armOut],
      },
      pos: {
        hips: [
          0,
          (base.pos.hips?.[1] ?? 0) - bob * Math.cos(phase * TAU * 2),
          0,
        ],
      },
    })
  }
}

/** Prone crawl: alternating arm reach and small leg push on the prone pose. */
function crawlSampler({
  armSwing,
  knee,
  armOut,
  lateral = false,
  reversed = false,
}) {
  return (phase) => {
    const s = Math.sin(phase * TAU) * (reversed ? -1 : 1)
    if (lateral) {
      return mergePose(PRONE, {
        rot: {
          arm_upper_left: [105, 0, -armOut - armSwing * Math.max(0, s)],
          arm_upper_right: [105, 0, armOut + armSwing * Math.max(0, -s)],
          arm_lower_left: [-45, 0, 0],
          arm_lower_right: [-45, 0, 0],
          leg_lower_left: [-knee * Math.max(0, s), 0, 0],
          leg_lower_right: [-knee * Math.max(0, -s), 0, 0],
        },
      })
    }
    return mergePose(PRONE, {
      rot: {
        arm_upper_left: [105 + armSwing * s, 0, -armOut],
        arm_upper_right: [105 - armSwing * s, 0, armOut],
        arm_lower_left: [-45, 0, 0],
        arm_lower_right: [-45, 0, 0],
        leg_lower_left: [-knee * Math.max(0, s), 0, 0],
        leg_lower_right: [-knee * Math.max(0, -s), 0, 0],
      },
    })
  }
}

/** Falling idle: standing with arms slightly raised, ready to move again. */
const POST_ACTION_POSE = pose({
  chest: [-3, 0, 0],
  head: [4, 0, 0],
  arm_upper_left: [8, 0, 0],
  arm_upper_right: [8, 0, 0],
  arm_lower_left: [12, 0, 0],
  arm_lower_right: [12, 0, 0],
})

const JUMP_DIP_POSE = pose(
  {
    spine: [-12, 0, 0],
    chest: [-6, 0, 0],
    neck: [10, 0, 0],
    arm_upper_left: [-20, 0, 0],
    arm_upper_right: [-20, 0, 0],
    arm_lower_left: [20, 0, 0],
    arm_lower_right: [20, 0, 0],
    leg_upper_left: [40, 0, 0],
    leg_upper_right: [40, 0, 0],
    leg_lower_left: [-75, 0, 0],
    leg_lower_right: [-75, 0, 0],
  },
  { hips: [0, -0.2, 0] },
)

const JUMP_EXTEND_POSE = pose(
  {
    spine: [-3, 0, 0],
    arm_upper_left: [25, 0, 0],
    arm_upper_right: [25, 0, 0],
    leg_upper_left: [-5, 0, 0],
    leg_upper_right: [-5, 0, 0],
  },
  { hips: [0, 0.02, 0] },
)

const JUMP_DESCENT_POSE = pose({
  spine: [-2, 0, 0],
  leg_upper_left: [-12, 0, 0],
  leg_upper_right: [10, 0, 0],
  leg_lower_left: [-25, 0, 0],
  leg_lower_right: [-18, 0, 0],
  arm_upper_left: [0, 0, -18],
  arm_upper_right: [0, 0, 18],
})

const LANDING_POSE = pose(
  {
    spine: [-18, 0, 0],
    chest: [-8, 0, 0],
    neck: [14, 0, 0],
    arm_upper_left: [20, 0, 0],
    arm_upper_right: [20, 0, 0],
    leg_upper_left: [42, 0, 0],
    leg_upper_right: [42, 0, 0],
    leg_lower_left: [-80, 0, 0],
    leg_lower_right: [-80, 0, 0],
  },
  { hips: [0, -0.22, 0] },
)

const BRAKE_POSE = pose(
  {
    spine: [5, 0, 0],
    leg_upper_left: [20, 0, 0],
    leg_upper_right: [-12, 0, 0],
    leg_lower_left: [-15, 0, 0],
    arm_upper_left: [-12, 0, 0],
    arm_upper_right: [-12, 0, 0],
  },
  { hips: [0, -0.05, 0] },
)

/** Stride pose used to start and end the acceleration and stop clips. */
const RUN_STRIDE_POSE = strideSampler({
  swing: 36,
  knee: 60,
  armSwing: 20,
  elbow: 25,
  lean: -8,
  twist: 6,
  bob: 0.03,
})(0.25)

/**
 * Finger curl (positive, degrees on the phalanges) or splay (negative), applied
 * symmetrically on both hands: the right hand curls on +Z, the left on -Z.
 */
function fingerPose(curl, spread = 0) {
  const rot = {}
  for (const side of ['left', 'right']) {
    const sign = side === 'right' ? 1 : -1
    for (const [finger, fan] of [
      ['f_index', 1],
      ['f_middle', 0.35],
      ['f_ring', -0.35],
      ['f_pinky', -1],
    ]) {
      for (const [joint, scale] of [
        ['1', 1],
        ['2', 1.1],
        ['3', 0.9],
      ]) {
        const splay = joint === '1' ? spread * fan : 0
        rot[`${finger}_${joint}_${side}`] = [
          0,
          0,
          sign * (curl * scale + splay),
        ]
      }
    }
    rot[`thumb_1_${side}`] = [-curl * 0.4, 0, -sign * curl * 0.5]
    rot[`thumb_2_${side}`] = [0, 0, -sign * curl * 0.7]
    rot[`thumb_3_${side}`] = [0, 0, -sign * curl * 0.6]
  }
  return rot
}

/**
 * Impact reaction key: rotations on top of an explicit hips offset. The hips
 * height is solved per key so the planted foot stays on the floor.
 */
function impactKey(time, base, [hipsY, hipsZ]) {
  return {
    time,
    pose: mergePose(base, { pos: { hips: [0, hipsY, hipsZ] } }),
  }
}

/** Impact reaction: the shot lands on the chest, the torso snaps back. */
const IMPACT_SNAP = pose({
  hips: [1, 0, 0],
  spine: [3, 0, -1],
  chest: [5, -2, 0],
  neck: [1, 0, 0],
  head: [2, -3, 0],
  arm_upper_left: [7, 0, -6],
  arm_lower_left: [12, 0, 0],
  hand_left: [-4, 0, 0],
  arm_upper_right: [6, 0, 5],
  arm_lower_right: [10, 0, 0],
  hand_right: [-3, 0, 0],
  leg_upper_left: [5, 0, 0],
  leg_lower_left: [-10, 0, 0],
  foot_left: [5, 0, 0],
  leg_upper_right: [-4, 0, 0],
  leg_lower_right: [-8, 0, 0],
  foot_right: [12, 0, 0],
})

const IMPACT_PEAK = mergePose(
  pose({
    hips: [3, 0, 0],
    spine: [7, 0, -2],
    chest: [9, -4, 0],
    neck: [5, 2, 0],
    head: [8, 4, 0],
    arm_upper_left: [-2, 0, -16],
    arm_lower_left: [20, 0, 0],
    hand_left: [-10, 0, 0],
    arm_upper_right: [-4, 0, 15],
    arm_lower_right: [18, 0, 0],
    hand_right: [-8, 0, 0],
    leg_upper_left: [12, 0, -2],
    leg_lower_left: [-26, 0, 0],
    foot_left: [12, 0, 0],
    leg_upper_right: [-9, 0, 2],
    leg_lower_right: [-16, 0, 0],
    foot_right: [22, 0, 0],
  }),
  { rot: fingerPose(16) },
)

/** Head and hands keep travelling after the torso has reached its peak. */
const IMPACT_WHIP = mergePose(IMPACT_PEAK, {
  rot: {
    hips: [2, 0, 0],
    spine: [6, 0, -1],
    chest: [8, -3, 0],
    neck: [10, 3, 0],
    head: [12, 5, 0],
    arm_upper_left: [-6, 0, -20],
    arm_lower_left: [16, 0, 0],
    hand_left: [-9, 0, 0],
    arm_upper_right: [-7, 0, 18],
    arm_lower_right: [15, 0, 0],
    hand_right: [-7, 0, 0],
    leg_upper_left: [10, 0, -2],
    leg_lower_left: [-22, 0, 0],
    foot_left: [10, 0, 0],
    leg_upper_right: [-6, 0, 2],
    leg_lower_right: [-12, 0, 0],
    foot_right: [18, 0, 0],
  },
})

/** Recovery overshoot: the body folds slightly forward before settling. */
const IMPACT_RECOVER = mergePose(
  pose({
    hips: [-1, 0, 0],
    spine: [-3, 0, 0],
    chest: [-5, 0, 0],
    neck: [-8, 0, 0],
    head: [-10, 0, 0],
    arm_upper_left: [4, 0, -1],
    arm_lower_left: [6, 0, 0],
    hand_left: [-2, 0, 0],
    arm_upper_right: [4, 0, 1],
    arm_lower_right: [5, 0, 0],
    hand_right: [-2, 0, 0],
    leg_upper_left: [1.5, 0, 0],
    leg_lower_left: [-3, 0, 0],
    foot_left: [1.5, 0, 0],
    leg_upper_right: [-0.8, 0, 0],
    leg_lower_right: [-1.6, 0, 0],
    foot_right: [2.4, 0, 0],
  }),
  { rot: fingerPose(0) },
)

/**
 * Torso rotation: total yaw of the shoulder line each way, split between the
 * `spine` and `chest` bones (lumbar yaw stays small, the chest carries most of
 * the twist); `neck` and `head` counter-rotate so the gaze only turns by about
 * a third of the chest. Only the upper body is keyed, so the clip can be
 * layered additively on the locomotion and posture clips.
 */
const TORSO_ROTATION_TWIST = 38
// Body tilt (batch 19): root lean in degrees; the spine chain adds 7 more
// degrees and the head counter-rotates so the gaze stays near level.
const BODY_TILT_ROOT = 8
// Root lift (metres per unit of lean) that keeps the tilted feet on the floor.
const BODY_TILT_LIFT_FORWARD = 0.0245
const BODY_TILT_LIFT_BACKWARD = 0.0125
const BODY_TILT_LIFT_SIDE = 0.0212

export const CHARACTER_ANIMATION_CLIPS = Object.freeze([
  // --- Idles -------------------------------------------------------------
  cyclicClip('anim-idle-standing', {
    length: 2.4,
    sampler: (phase) => {
      const s = Math.sin(phase * TAU)
      return pose({
        hips: [0, 0, 1.2 * s],
        spine: [0, 0, 0.8 * s],
        chest: [0, 0, -0.6 * s],
        head: [0, 2 * s, 0],
        arm_upper_left: [1.5 * s, 0, 0],
        arm_upper_right: [-1.5 * s, 0, 0],
      })
    },
  }),
  cyclicClip('anim-idle-breathing', {
    length: 3.6,
    sampler: (phase) => {
      const breath = (1 + Math.cos(phase * TAU)) / 2
      return pose({
        spine: [-0.6 * breath, 0, 0],
        chest: [-1.5 * breath, 0, 0],
        neck: [0.8 * breath, 0, 0],
        arm_upper_left: [0, 0, -1.2 * breath],
        arm_upper_right: [0, 0, 1.2 * breath],
      })
    },
  }),
  cyclicClip('anim-idle-crouched', {
    length: 2.4,
    sampler: (phase) => {
      const breath = (1 + Math.cos(phase * TAU)) / 2
      const s = Math.sin(phase * TAU)
      return mergePose(CROUCH, {
        rot: {
          chest: [-9 - 1 * breath, 0, 0],
          neck: [11 + 0.6 * breath, 0, 0],
          head: [9, 1.5 * s, 0],
        },
      })
    },
  }),
  cyclicClip('anim-idle-prone', {
    length: 2.8,
    sampler: (phase) => {
      const breath = (1 + Math.cos(phase * TAU)) / 2
      const s = Math.sin(phase * TAU)
      return mergePose(PRONE, {
        rot: {
          chest: [-0.8 * breath, 0, 0],
          neck: [29, 0, 0.8 * breath],
          head: [20, 1.5 * s, 0],
        },
      })
    },
  }),
  cyclicClip('anim-idle-post-action', {
    length: 2.4,
    sampler: (phase) => {
      const breath = (1 + Math.cos(phase * TAU)) / 2
      const s = Math.sin(phase * TAU)
      return mergePose(POST_ACTION_POSE, {
        rot: {
          chest: [-3 - 1 * breath, 0, 0],
          head: [4, 1.5 * s, 0],
          arm_upper_left: [8 + 1.5 * s, 0, 0],
          arm_upper_right: [8 - 1.5 * s, 0, 0],
        },
      })
    },
  }),

  // --- Walk --------------------------------------------------------------
  cyclicClip('anim-walk-forward', {
    length: 1.1,
    sampler: strideSampler({
      swing: 22,
      knee: 30,
      armSwing: 12,
      elbow: 10,
      lean: -3,
      twist: 4,
      bob: 0.015,
    }),
  }),
  cyclicClip('anim-walk-backward', {
    length: 1.1,
    sampler: strideSampler({
      swing: 18,
      knee: 26,
      armSwing: 8,
      elbow: 8,
      lean: -1,
      twist: 3,
      bob: 0.012,
      reversed: true,
    }),
  }),
  cyclicClip('anim-walk-strafe-left', {
    length: 1.1,
    sampler: strafeSampler({
      abduction: 12,
      knee: 35,
      armOut: 4,
      lean: 2,
      bob: 0.012,
      direction: -1,
    }),
  }),
  cyclicClip('anim-walk-strafe-right', {
    length: 1.1,
    sampler: strafeSampler({
      abduction: 12,
      knee: 35,
      armOut: 4,
      lean: 2,
      bob: 0.012,
      direction: 1,
    }),
  }),

  // --- Run and sprint ----------------------------------------------------
  cyclicClip('anim-run-forward', {
    length: 0.72,
    sampler: strideSampler({
      swing: 36,
      knee: 60,
      armSwing: 20,
      elbow: 25,
      lean: -8,
      twist: 6,
      bob: 0.03,
    }),
  }),
  cyclicClip('anim-run-strafe-left', {
    length: 0.72,
    sampler: strafeSampler({
      abduction: 16,
      knee: 50,
      armOut: 6,
      lean: 5,
      bob: 0.02,
      direction: -1,
    }),
  }),
  cyclicClip('anim-run-strafe-right', {
    length: 0.72,
    sampler: strafeSampler({
      abduction: 16,
      knee: 50,
      armOut: 6,
      lean: 5,
      bob: 0.02,
      direction: 1,
    }),
  }),
  cyclicClip('anim-sprint', {
    length: 0.6,
    sampler: (phase) => {
      const stride = strideSampler({
        swing: 44,
        knee: 75,
        armSwing: 28,
        elbow: 35,
        lean: -14,
        twist: 8,
        bob: 0.035,
      })(phase)
      return mergePose(stride, { rot: { head: [10, 0, 0], neck: [6, 0, 0] } })
    },
  }),

  // --- Crouch and crawl --------------------------------------------------
  cyclicClip('anim-crouch-walk', {
    length: 1.3,
    sampler: strideSampler({
      swing: 14,
      knee: 18,
      armSwing: 8,
      elbow: 29,
      lean: 0,
      twist: 3,
      bob: 0.012,
      base: CROUCH,
    }),
  }),
  cyclicClip('anim-crouch-strafe-left', {
    length: 1.3,
    sampler: strafeSampler({
      abduction: 10,
      knee: 20,
      armOut: 8,
      lean: 2,
      bob: 0.01,
      base: CROUCH,
      direction: -1,
    }),
  }),
  cyclicClip('anim-crouch-strafe-right', {
    length: 1.3,
    sampler: strafeSampler({
      abduction: 10,
      knee: 20,
      armOut: 8,
      lean: 2,
      bob: 0.01,
      base: CROUCH,
      direction: 1,
    }),
  }),
  cyclicClip('anim-crawl-forward', {
    length: 1.8,
    sampler: crawlSampler({ armSwing: 35, knee: 18, armOut: 8 }),
  }),
  cyclicClip('anim-crawl-backward', {
    length: 1.8,
    sampler: crawlSampler({
      armSwing: 35,
      knee: 18,
      armOut: 8,
      reversed: true,
    }),
  }),
  cyclicClip('anim-crawl-strafe', {
    length: 1.8,
    sampler: crawlSampler({
      armSwing: 14,
      knee: 12,
      armOut: 10,
      lateral: true,
    }),
  }),

  // --- Jump --------------------------------------------------------------
  keyedClip('anim-jump-prepare-launch', {
    length: 0.28,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      { time: 0.14, pose: JUMP_DIP_POSE },
      { time: 0.28, pose: JUMP_EXTEND_POSE },
    ],
  }),
  cyclicClip('anim-jump-airborne', {
    length: 0.6,
    sampler: (phase) => {
      const s = Math.sin(phase * TAU)
      return mergePose(AIRBORNE, {
        rot: {
          arm_upper_left: [-17 - 2 * s, 0, 0],
          arm_upper_right: [-17 + 2 * s, 0, 0],
        },
      })
    },
  }),
  oneShotClip('anim-jump-descent', {
    length: 0.45,
    from: AIRBORNE,
    to: JUMP_DESCENT_POSE,
    mid: 0.7,
  }),
  keyedClip('anim-jump-landing', {
    length: 0.36,
    loop: false,
    keys: [
      { time: 0, pose: LANDING_POSE },
      { time: 0.16, pose: blendPose(LANDING_POSE, REST, 0.55) },
      { time: 0.36, pose: REST },
    ],
  }),
  keyedClip('anim-run-to-jump', {
    length: 0.3,
    loop: false,
    keys: [
      { time: 0, pose: RUN_STRIDE_POSE },
      { time: 0.15, pose: blendPose(RUN_STRIDE_POSE, JUMP_EXTEND_POSE, 0.7) },
      { time: 0.3, pose: AIRBORNE },
    ],
  }),

  // --- Posture transitions ----------------------------------------------
  oneShotClip('anim-stand-to-crouch', {
    length: 0.32,
    from: REST,
    to: CROUCH,
    mid: 0.72,
  }),
  oneShotClip('anim-crouch-to-stand', {
    length: 0.32,
    from: CROUCH,
    to: REST,
    mid: 0.55,
  }),
  oneShotClip('anim-crouch-to-prone', {
    length: 0.5,
    from: CROUCH,
    to: PRONE,
    mid: 0.68,
  }),
  oneShotClip('anim-prone-to-crouch', {
    length: 0.5,
    from: PRONE,
    to: CROUCH,
    mid: 0.55,
  }),
  keyedClip('anim-stand-to-prone', {
    length: 0.55,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      { time: 0.2, pose: blendPose(REST, CROUCH, 0.75) },
      { time: 0.36, pose: blendPose(CROUCH, PRONE, 0.6) },
      { time: 0.55, pose: PRONE },
    ],
  }),
  keyedClip('anim-prone-to-stand', {
    length: 0.55,
    loop: false,
    keys: [
      { time: 0, pose: PRONE },
      { time: 0.19, pose: blendPose(PRONE, CROUCH, 0.6) },
      { time: 0.35, pose: blendPose(CROUCH, REST, 0.75) },
      { time: 0.55, pose: REST },
    ],
  }),

  // --- Start, stop, turn -------------------------------------------------
  keyedClip('anim-accelerate', {
    length: 0.35,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      {
        time: 0.18,
        pose: strideSampler({
          swing: 36,
          knee: 60,
          armSwing: 20,
          elbow: 25,
          lean: -8,
          twist: 6,
          bob: 0.03,
        })(0.75),
      },
      { time: 0.35, pose: RUN_STRIDE_POSE },
    ],
  }),
  keyedClip('anim-decelerate', {
    length: 0.4,
    loop: false,
    keys: [
      { time: 0, pose: RUN_STRIDE_POSE },
      { time: 0.2, pose: BRAKE_POSE },
      { time: 0.4, pose: REST },
    ],
  }),
  keyedClip('anim-stop', {
    length: 0.4,
    loop: false,
    keys: [
      { time: 0, pose: RUN_STRIDE_POSE },
      { time: 0.16, pose: BRAKE_POSE },
      { time: 0.3, pose: blendPose(BRAKE_POSE, REST, 0.7) },
      { time: 0.4, pose: REST },
    ],
  }),
  keyedClip('anim-turn-in-place', {
    length: 0.5,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      {
        time: 0.25,
        pose: pose({
          hips: [0, 10, 0],
          chest: [0, -6, 0],
          head: [0, -8, 0],
          leg_upper_right: [8, 0, 0],
          leg_lower_right: [-25, 0, 0],
        }),
      },
      { time: 0.5, pose: REST },
    ],
  }),
  keyedClip('anim-direction-change', {
    length: 0.4,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      {
        time: 0.2,
        pose: pose(
          {
            hips: [0, -8, 0],
            chest: [0, 10, 0],
            leg_upper_left: [15, 0, -10],
            leg_lower_left: [-20, 0, 0],
          },
          { hips: [0, -0.04, 0] },
        ),
      },
      { time: 0.4, pose: REST },
    ],
  }),
  // --- Impact reaction (batch 17) ---------------------------------------
  keyedClip('anim-impact-reaction', {
    length: 0.5,
    loop: false,
    keys: [
      { time: 0, pose: REST },
      impactKey(0.04167, IMPACT_SNAP, [-0.0017, 0.012]),
      impactKey(0.08333, IMPACT_PEAK, [-0.0181, 0.05]),
      impactKey(0.125, IMPACT_WHIP, [-0.012, 0.042]),
      impactKey(0.16667, blendPose(IMPACT_PEAK, REST, 0.35), [-0.0069, 0.0325]),
      impactKey(0.20833, blendPose(IMPACT_PEAK, REST, 0.6), [-0.0021, 0.03]),
      impactKey(0.25, blendPose(IMPACT_PEAK, REST, 0.78), [-0.0003, 0.011]),
      impactKey(0.29167, blendPose(REST, IMPACT_RECOVER, 0.55), [0.0014, 0]),
      impactKey(0.33333, IMPACT_RECOVER, [0.0021, -0.006]),
      impactKey(0.375, blendPose(REST, IMPACT_RECOVER, 0.65), [0.0016, -0.004]),
      impactKey(
        0.41667,
        blendPose(REST, IMPACT_RECOVER, 0.32),
        [0.0009, -0.002],
      ),
      impactKey(
        0.45833,
        blendPose(REST, IMPACT_RECOVER, 0.08),
        [0.0002, -0.0005],
      ),
      { time: 0.5, pose: REST },
    ],
  }),
  // --- Torso rotation (batch 18) ----------------------------------------
  cyclicClip('anim-torso-rotation', {
    length: 3,
    samples: 21,
    sampler: (phase) => {
      // `turn` is the yaw of the upper body: +1 turns the shoulders to the
      // character's left at 0.75 s, -1 to the right at 2.25 s, 0 at the loop
      // seams (rest pose).
      const turn = Math.sin(phase * TAU)
      // The arms trail the chest slightly; the offset is shifted so the loop
      // seams (phase 0 and 1) stay on the rest pose.
      const drag = Math.sin((phase - 0.04) * TAU) + Math.sin(0.04 * TAU)
      const twist = TORSO_ROTATION_TWIST * turn
      const reach = Math.abs(turn)
      return pose({
        spine: [0, twist * 0.42, 1.5 * turn],
        chest: [0, twist * 0.58, 1 * turn],
        shoulder_left: [0, 3 * turn, 0],
        shoulder_right: [0, 3 * turn, 0],
        neck: [0, -twist * 0.32, -1.2 * turn],
        head: [0, -twist * 0.34, -1 * turn],
        arm_upper_left: [0, -5 * drag, 0],
        arm_upper_right: [0, -5 * drag, 0],
        arm_lower_left: [4 * reach, 0, 0],
        arm_lower_right: [4 * reach, 0, 0],
        hand_left: [-2 * reach, 0, 0],
        hand_right: [-2 * reach, 0, 0],
      })
    },
  }),
  // --- Head rotation (batch 18) -----------------------------------------
  easedClip('anim-head-rotation', {
    length: 3,
    loop: true,
    step: 1,
    controls: [
      { time: 0, pose: REST },
      { time: 0.25, pose: headLookPose({ yaw: 62, pitch: 4, tilt: 2 }) },
      { time: 0.375, pose: headLookPose({ yaw: 58, pitch: 4, tilt: 3 }) },
      { time: 0.625, pose: headLookPose({ yaw: 56, pitch: 3, tilt: 3 }) },
      { time: 0.8333, pose: headLookPose({ yaw: -62, pitch: -2, tilt: -2 }) },
      { time: 0.9583, pose: headLookPose({ yaw: -58, pitch: -2, tilt: -3 }) },
      { time: 1.2083, pose: headLookPose({ yaw: -56, pitch: -1, tilt: -3 }) },
      { time: 1.375, pose: REST },
      { time: 1.5417, pose: headLookPose({ pitch: 22, tilt: 3 }) },
      { time: 1.75, pose: headLookPose({ pitch: 21, tilt: 4 }) },
      { time: 1.875, pose: REST },
      { time: 2.0417, pose: headLookPose({ pitch: -26 }) },
      { time: 2.2917, pose: headLookPose({ pitch: -24 }) },
      { time: 2.4583, pose: REST },
      { time: 2.5417, pose: headLookPose({ tilt: 14 }) },
      { time: 2.7083, pose: REST },
      { time: 2.8333, pose: headLookPose({ tilt: -13 }) },
      { time: 3, pose: REST },
    ],
  }),
  // --- Body tilt (batch 19) ----------------------------------------------
  easedClip('anim-body-tilt', {
    length: 3,
    loop: true,
    step: 2,
    controls: [
      { time: 0, pose: REST },
      { time: 0.375, pose: bodyTiltPose({ forward: 1 }) },
      { time: 0.5625, pose: bodyTiltPose({ forward: 0.92 }) },
      { time: 0.75, pose: REST },
      { time: 1.125, pose: bodyTiltPose({ side: 1 }) },
      { time: 1.3125, pose: bodyTiltPose({ side: 0.92 }) },
      { time: 1.5, pose: REST },
      { time: 1.875, pose: bodyTiltPose({ forward: -1 }) },
      { time: 2.0625, pose: bodyTiltPose({ forward: -0.92 }) },
      { time: 2.25, pose: REST },
      { time: 2.625, pose: bodyTiltPose({ side: -1 }) },
      { time: 2.8125, pose: bodyTiltPose({ side: -0.92 }) },
      { time: 3, pose: REST },
    ],
  }),
])

/** Clip names produced by this module, in catalogue order. */
export const CHARACTER_CLIP_NAMES = Object.freeze(
  CHARACTER_ANIMATION_CLIPS.map((clip) => clip.name),
)

/**
 * Convert the clip library into the Blockbench animation shape read by
 * `export-character-glb.mjs`, resolved against the bone UUIDs of the source
 * `.bbmodel`. Bones absent from the rig are skipped.
 *
 * @param {Map<string, string>} boneUuidByName
 */
export function buildCharacterAnimations(boneUuidByName) {
  return CHARACTER_ANIMATION_CLIPS.map((clip) => {
    const animators = {}
    for (const track of clip.tracks) {
      const uuid = boneUuidByName.get(track.bone)
      if (!uuid) continue
      const animator = (animators[uuid] ??= {
        name: track.bone,
        type: 'bone',
        rotation_global: false,
        quaternion_interpolation: false,
        keyframes: [],
      })
      for (const keyframe of track.keyframes) {
        animator.keyframes.push({
          channel: track.channel,
          time: keyframe.time,
          interpolation: 'linear',
          data_points: [
            {
              x: keyframe.value[0],
              y: keyframe.value[1],
              z: keyframe.value[2],
            },
          ],
        })
      }
    }
    return {
      name: clip.name,
      loop: clip.loop ? 'repeat' : 'once',
      override: false,
      length: clip.length,
      snapping: 24,
      animators,
    }
  })
}
