# Character rig — `character-base`

Rig reference for `public/assets/models/character/character-base.glb`, exported from
`public/assets/models/character/sources/character-base.bbmodel` by
`tools/character/export-character-glb.mjs`. Regenerate this document's numbers from the
source when the rig changes: the `.bbmodel` is the source of truth.

## Conventions

- Origin at the feet, centred X/Z, +Y up, body facing -Z, model's own right is +X.
- Height 1.78 m, collision radius 0.4 m (`src/game/core/constants.js` gameplay constants).
- Units are metres. Bone origins are stored world-space in Blockbench and exported as
  parent-relative glTF node translations; skin inverse bind matrices are recomputed from the
  same local offsets so the rest pose has zero drift.
- glTF structure: root node `character-base` → skeleton root bone + 6 skinned region meshes,
  1 skin with 78 joints, 5 materials/textures, 87 clips.

## Rig version

The exported `.glb` carries `rigVersion: 1` in `asset.extras` and in the scene
`extras` (`CHARACTER_RIG_VERSION` in `src/game/render/character-rig.js`). That number is
the contract for every asset that targets the skeleton: bone names, hierarchy and pivots
of `root`, `hips`, `spine`, `chest`, `neck`, `head`, the `shoulder_*` / `arm_upper_*` /
`arm_lower_*` / `hand_*` / finger chains and the mounts `weapon_grip_left`,
`weapon_grip_right`, `weapon_trigger_right`. It stays at 1 as long as those do not change;
it is bumped only when a bone is renamed, added, removed in a chain or moved, together with
the exporter and this document. The exporter (`tools/character/export-character-glb.mjs`)
writes it, `character-rig-version.test.js` checks the committed `.glb` against the runtime
constant.

## Skeleton (78 bones)

`root` → `hips` → `spine` → `chest` → `neck` → `head`, arms `shoulder_*` → `arm_upper_*` →
`arm_lower_*` → `hand_*` → per-finger chains (`f_index_1/2/3_*`, `f_middle_*`, `f_ring_*`,
`f_pinky_*`, `thumb_1/2/3_*`), legs `leg_upper_*` → `leg_lower_*` → `foot_*` → `toe_*`.

| Bone                    | Parent             | World origin (x, y, z) |
| ----------------------- | ------------------ | ---------------------- |
| `root`                  | `—`                | 0.000, 0.000, 0.000    |
| `hips`                  | `root`             | 0.000, 0.950, 0.000    |
| `attach_belt`           | `hips`             | 0.000, 1.020, 0.000    |
| `spine`                 | `hips`             | 0.000, 1.060, 0.000    |
| `chest`                 | `spine`            | 0.000, 1.190, 0.000    |
| `neck`                  | `chest`            | 0.000, 1.455, 0.000    |
| `attach_neck`           | `neck`             | 0.000, 1.460, 0.000    |
| `head`                  | `neck`             | 0.000, 1.545, 0.000    |
| `attach_head`           | `head`             | 0.000, 1.760, 0.000    |
| `attach_head_face`      | `head`             | 0.000, 1.665, -0.104   |
| `attach_head_ears`      | `head`             | 0.000, 1.665, 0.000    |
| `attach_vest`           | `chest`            | 0.000, 1.300, -0.115   |
| `attach_back`           | `chest`            | 0.000, 1.320, 0.115    |
| `shoulder_right`        | `chest`            | 0.200, 1.440, 0.000    |
| `arm_upper_right`       | `shoulder_right`   | 0.230, 1.430, 0.000    |
| `attach_shoulder_right` | `arm_upper_right`  | 0.230, 1.440, 0.000    |
| `attach_arm_right`      | `arm_upper_right`  | 0.283, 1.300, 0.000    |
| `arm_lower_right`       | `arm_upper_right`  | 0.230, 1.200, 0.000    |
| `hand_right`            | `arm_lower_right`  | 0.230, 0.930, 0.000    |
| `attach_wrist_right`    | `hand_right`       | 0.230, 0.935, 0.000    |
| `weapon_grip_right`     | `hand_right`       | 0.230, 0.868, -0.005   |
| `weapon_trigger_right`  | `hand_right`       | 0.230, 0.752, -0.041   |
| `fingers_right`         | `hand_right`       | 0.230, 0.840, 0.000    |
| `f_index_1_right`       | `fingers_right`    | 0.230, 0.842, -0.041   |
| `f_index_2_right`       | `f_index_1_right`  | 0.230, 0.797, -0.041   |
| `f_index_3_right`       | `f_index_2_right`  | 0.230, 0.767, -0.041   |
| `f_middle_1_right`      | `fingers_right`    | 0.230, 0.838, -0.021   |
| `f_middle_2_right`      | `f_middle_1_right` | 0.230, 0.791, -0.021   |
| `f_middle_3_right`      | `f_middle_2_right` | 0.230, 0.759, -0.021   |
| `f_ring_1_right`        | `fingers_right`    | 0.230, 0.842, -0.001   |
| `f_ring_2_right`        | `f_ring_1_right`   | 0.230, 0.798, -0.001   |
| `f_ring_3_right`        | `f_ring_2_right`   | 0.230, 0.768, -0.001   |
| `f_pinky_1_right`       | `fingers_right`    | 0.230, 0.850, 0.021    |
| `f_pinky_2_right`       | `f_pinky_1_right`  | 0.230, 0.815, 0.021    |
| `f_pinky_3_right`       | `f_pinky_2_right`  | 0.230, 0.793, 0.021    |
| `thumb_1_right`         | `hand_right`       | 0.230, 0.902, -0.052   |
| `thumb_2_right`         | `thumb_1_right`    | 0.230, 0.868, -0.065   |
| `thumb_3_right`         | `thumb_2_right`    | 0.230, 0.832, -0.075   |
| `shoulder_left`         | `chest`            | -0.200, 1.440, 0.000   |
| `arm_upper_left`        | `shoulder_left`    | -0.230, 1.430, 0.000   |
| `attach_shoulder_left`  | `arm_upper_left`   | -0.230, 1.440, 0.000   |
| `attach_arm_left`       | `arm_upper_left`   | -0.283, 1.300, 0.000   |
| `arm_lower_left`        | `arm_upper_left`   | -0.230, 1.200, 0.000   |
| `hand_left`             | `arm_lower_left`   | -0.230, 0.930, 0.000   |
| `attach_wrist_left`     | `hand_left`        | -0.230, 0.935, 0.000   |
| `weapon_grip_left`      | `hand_left`        | -0.230, 0.868, -0.005  |
| `fingers_left`          | `hand_left`        | -0.230, 0.840, 0.000   |
| `f_index_1_left`        | `fingers_left`     | -0.230, 0.842, -0.041  |
| `f_index_2_left`        | `f_index_1_left`   | -0.230, 0.797, -0.041  |
| `f_index_3_left`        | `f_index_2_left`   | -0.230, 0.767, -0.041  |
| `f_middle_1_left`       | `fingers_left`     | -0.230, 0.838, -0.021  |
| `f_middle_2_left`       | `f_middle_1_left`  | -0.230, 0.791, -0.021  |
| `f_middle_3_left`       | `f_middle_2_left`  | -0.230, 0.759, -0.021  |
| `f_ring_1_left`         | `fingers_left`     | -0.230, 0.842, -0.001  |
| `f_ring_2_left`         | `f_ring_1_left`    | -0.230, 0.798, -0.001  |
| `f_ring_3_left`         | `f_ring_2_left`    | -0.230, 0.768, -0.001  |
| `f_pinky_1_left`        | `fingers_left`     | -0.230, 0.850, 0.021   |
| `f_pinky_2_left`        | `f_pinky_1_left`   | -0.230, 0.815, 0.021   |
| `f_pinky_3_left`        | `f_pinky_2_left`   | -0.230, 0.793, 0.021   |
| `thumb_1_left`          | `hand_left`        | -0.230, 0.902, -0.052  |
| `thumb_2_left`          | `thumb_1_left`     | -0.230, 0.868, -0.065  |
| `thumb_3_left`          | `thumb_2_left`     | -0.230, 0.832, -0.075  |
| `attach_hip_right`      | `hips`             | 0.158, 1.005, 0.000    |
| `leg_upper_right`       | `hips`             | 0.095, 0.900, 0.000    |
| `attach_leg_right`      | `leg_upper_right`  | 0.168, 0.820, 0.000    |
| `leg_lower_right`       | `leg_upper_right`  | 0.095, 0.500, 0.000    |
| `attach_knee_right`     | `leg_lower_right`  | 0.095, 0.500, -0.082   |
| `foot_right`            | `leg_lower_right`  | 0.095, 0.100, 0.000    |
| `attach_foot_right`     | `foot_right`       | 0.095, 0.112, 0.000    |
| `toe_right`             | `foot_right`       | 0.095, 0.050, -0.095   |
| `attach_hip_left`       | `hips`             | -0.158, 1.005, 0.000   |
| `leg_upper_left`        | `hips`             | -0.095, 0.900, 0.000   |
| `attach_leg_left`       | `leg_upper_left`   | -0.168, 0.820, 0.000   |
| `leg_lower_left`        | `leg_upper_left`   | -0.095, 0.500, 0.000   |
| `attach_knee_left`      | `leg_lower_left`   | -0.095, 0.500, -0.082  |
| `foot_left`             | `leg_lower_left`   | -0.095, 0.100, 0.000   |
| `attach_foot_left`      | `foot_left`        | -0.095, 0.112, 0.000   |
| `toe_left`              | `foot_left`        | -0.095, 0.050, -0.095  |

## Attachment points

Empty bones (no geometry) used as mounts for equipment and weapons. A future equipment asset is
parented to its mount bone; the mount name is the contract between the character and the
equipment catalogue.

| Mount                   | World origin (x, y, z) |
| ----------------------- | ---------------------- |
| `attach_belt`           | 0.000, 1.020, 0.000    |
| `attach_neck`           | 0.000, 1.460, 0.000    |
| `attach_head`           | 0.000, 1.760, 0.000    |
| `attach_head_face`      | 0.000, 1.665, -0.104   |
| `attach_head_ears`      | 0.000, 1.665, 0.000    |
| `attach_vest`           | 0.000, 1.300, -0.115   |
| `attach_back`           | 0.000, 1.320, 0.115    |
| `attach_shoulder_right` | 0.230, 1.440, 0.000    |
| `attach_arm_right`      | 0.283, 1.300, 0.000    |
| `attach_wrist_right`    | 0.230, 0.935, 0.000    |
| `weapon_grip_right`     | 0.230, 0.868, -0.005   |
| `weapon_trigger_right`  | 0.230, 0.752, -0.041   |
| `attach_shoulder_left`  | -0.230, 1.440, 0.000   |
| `attach_arm_left`       | -0.283, 1.300, 0.000   |
| `attach_wrist_left`     | -0.230, 0.935, 0.000   |
| `weapon_grip_left`      | -0.230, 0.868, -0.005  |
| `attach_hip_right`      | 0.158, 1.005, 0.000    |
| `attach_leg_right`      | 0.168, 0.820, 0.000    |
| `attach_knee_right`     | 0.095, 0.500, -0.082   |
| `attach_foot_right`     | 0.095, 0.112, 0.000    |
| `attach_hip_left`       | -0.158, 1.005, 0.000   |
| `attach_leg_left`       | -0.168, 0.820, 0.000   |
| `attach_knee_left`      | -0.095, 0.500, -0.082  |
| `attach_foot_left`      | -0.095, 0.112, 0.000   |

Weapon mounts: `weapon_grip_left`, `weapon_grip_right` (palm centre), `weapon_trigger_right`
(index pad). No weapon is produced by the character production.

## Hand pose presets

Static poses keyed on the finger bones, exported as named clips on the skin. They seed
per-weapon animations; they are not weapon animations.

| Clip                               | Length | Animated bones |
| ---------------------------------- | ------ | -------------- |
| `pose_hand_rest`                   | 0.1 s  | 78 bones       |
| `pose_hand_open`                   | 0.1 s  | 78 bones       |
| `pose_hand_fist_right`             | 0.1 s  | 78 bones       |
| `pose_hand_trigger_grip_right`     | 0.1 s  | 78 bones       |
| `pose_hand_point_right`            | 0.1 s  | 78 bones       |
| `pose_hand_handguard_grip_left`    | 0.1 s  | 78 bones       |
| `pose_hand_vertical_foregrip_left` | 0.1 s  | 78 bones       |

## Modular body split

The exporter groups cubes into six skinned region meshes by owning bone, so equipment can hide
or replace a region without touching the rest of the body:

| Region mesh            | Bones mapped to the region                 |
| ---------------------- | ------------------------------------------ |
| `character-base-torso` | `root`, `hips`, `spine`, `chest`, `neck`   |
| `character-base-head`  | `head`                                     |
| `character-base-arms`  | `shoulder_*`, `arm_upper_*`, `arm_lower_*` |
| `character-base-hands` | `hand_*`, `fingers_*`, finger chains       |
| `character-base-legs`  | `leg_upper_*`, `leg_lower_*`               |
| `character-base-feet`  | `foot_*`, `toe_*`                          |

Each region mesh is split into one primitive per material. Region meshes are found by name
(`character-base-<region>`) on an instantiated model; no region geometry is duplicated.

## Runtime usage

- Load with `AssetManager` + `ModelLoader`; instantiate per character with
  `ModelLoader.instantiate()` (independent skeleton, shared geometry/materials).
- Resolve bones and mounts by name on the instantiated scene graph
  (`object.getObjectByName('hand_right')`).
- Play `pose_hand_*` clips with a `THREE.AnimationMixer` on the instance root.
- FPS: the shared instance can hide the `head` region mesh (and `neck` if needed) while keeping
  torso, arms, legs and feet visible when looking down. The FPS visibility rules, camera framing and
  state synchronisation are not implemented yet: the repository has no `Player` entity nor player
  movement/camera systems, so both `character-fps` and `character-tps` remain blocked on that
  runtime (dependency: player entity and first/third-person camera task).

## Open items

- Bones are exported but not resolved in a running game (no player runtime in the repository).
- FPS and TPS representations are not built yet (same dependency).

## Character animation clips

87 clips: 7 `pose_hand_*`, 5 `anim-swim-*` (idle, forward, backward, underwater, enter; the hips
stay 1 m above the origin, so the game places the origin that far under them), `anim-door-breach` (shoulder through a door from a sprint, impact at
0.25 s), the 72 `anim-*` of section 16 of `docs/character-catalogue.md` and 2
gestures. All of them are stored in the `.bbmodel`, where they can be played in Blockbench, and
exported from there.

- 62 clips are generated by `tools/character/character-clips.mjs`: idles, idle and posture
  transitions, walk, run, sprint, crouch, crawl, jump, slide, starts, stops, turns and gestures.
- 12 clips exist only in the `.bbmodel`: rolls (3), falls (3), `anim-get-up`, `anim-ground-rotate`,
  `anim-impact-reaction`, `anim-head-rotation`, `anim-torso-rotation`, `anim-body-tilt`. The builder
  keeps them. Their first and last poses match the postures of the library.

The library describes control poses (feet in space, gaze, arms, finger curl) and
`tools/character/pose-solver.mjs` turns them into bone rotations: feet stay planted, the gaze stays
level, and no body part goes under the ground.

### Ground speeds

Clips are in place. Feet move back at these speeds while they touch the ground; scale the playback
rate by `actual speed / clip speed` to avoid sliding.

| Clip                   | Length | Speed    |
| ---------------------- | ------ | -------- |
| `anim-walk-forward`    | 1.1 s  | 1.4 m/s  |
| `anim-walk-backward`   | 1.1 s  | 1.05 m/s |
| `anim-walk-strafe-*`   | 0.95 s | 1 m/s    |
| `anim-run-forward`     | 0.72 s | 6.4 m/s  |
| `anim-run-strafe-*`    | 0.72 s | 5.4 m/s  |
| `anim-sprint`          | 0.58 s | 8.2 m/s  |
| `anim-crouch-walk`     | 0.95 s | 1.1 m/s  |
| `anim-crouch-strafe-*` | 0.95 s | 0.95 m/s |

### Gestures

| Clip                         | Length | Content                                                   |
| ---------------------------- | ------ | --------------------------------------------------------- |
| `anim-gesture-middle-finger` | 1.75 s | right hand raised, back of the hand forward, pushed twice |
| `anim-gesture-fist-bump`     | 1.25 s | right fist pulled back, then held out at chest height     |

Both start and end on the standing idle and use the right hand, which must be free of a weapon. For
a closed fist alone, `pose_hand_fist_right` still exists. The game does not trigger them yet: the
key and the playback are game code.

### Contract

- Every clip keys rotations as Euler degrees from the rest pose (Blockbench ZYX order), and
  rest-relative position offsets on `hips` and `root`. The exporter turns those offsets into
  absolute glTF `translation` samples.
- Looping clips start and end on the same pose; one-shot clips clamp on their final pose, which is
  the first pose of the clip they lead to.
- Runtime: `CharacterRig.playClip(name, { loop, fade, restart })` cross-fades between clips,
  `hasClip`, `getClipDuration` and `stopClip` expose the clip set. Stop a clip before writing bone
  rotations procedurally: the mixer caches the bone values it found when an action started.
- The player view still uses its procedural poses: playing these clips in game, and checking them in
  FPS and TPS, is game code still to be written.

## Clips in game

`selectCharacterClip` (`src/game/render/character-view.js`) picks the clip of the third-person rig from the
player posture, movement and vertical velocity. The first-person rig keeps procedural poses. Sprint, door
breach, swimming and gesture clips have no gameplay trigger yet.
