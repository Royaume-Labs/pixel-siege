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
  1 skin with 78 joints, 6 materials/textures, 7 clips.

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

## Character animation clips (batch 1)

35 clips of section 16 of `docs/character-catalogue.md` are authored on this rig in
`tools/character/character-clips.mjs` and merged into `character-base.glb` by the exporter, next to
the 7 `pose_hand_*` presets of the `.bbmodel` (42 clips). Blockbench's animation editor was
unreachable while they were produced, so they live in code.

Batch 2 (idle transitions, 12 clips) is authored in Blockbench through the MCP and stored in
`character-base.glb` via the `.bbmodel` itself: `anim-idle-standing-to-crouched` (0.5 s),
`anim-idle-standing-to-prone` (0.67 s), `anim-idle-standing-to-post-action` (0.33 s),
`anim-idle-crouched-to-standing` (0.42 s), `anim-idle-crouched-to-prone` (0.5 s),
`anim-idle-crouched-to-post-action` (0.42 s), `anim-idle-prone-to-standing` (0.75 s),
`anim-idle-prone-to-crouched` (0.5 s), `anim-idle-prone-to-post-action` (0.75 s),
`anim-idle-post-action-to-standing` (0.33 s), `anim-idle-post-action-to-crouched` (0.5 s),
`anim-idle-post-action-to-prone` (0.67 s). The export then carried 54 clips (7 `pose_hand_*` + 35 in
code + 12 in the `.bbmodel`). Every idle transition is a one-shot clip whose first key equals the
idle loop it leaves and whose last key equals the idle loop it enters, on a 24 fps grid, with
anticipation/settle keys in between.

Batch 3 (crouch transitions, 8 clips) is authored in Blockbench through the MCP and stored in the
`.bbmodel`: `anim-crouch-idle-to-walk` (0.25 s), `anim-crouch-walk-to-idle` (0.25 s),
`anim-crouch-idle-to-strafe-left` (0.25 s), `anim-crouch-idle-to-strafe-right` (0.25 s),
`anim-crouch-strafe-left-to-idle` (0.25 s), `anim-crouch-strafe-right-to-idle` (0.25 s),
`anim-walk-to-crouch-walk` (0.33 s), `anim-crouch-walk-to-walk` (0.33 s). Each one-shot clip
starts on the first key of the loop it leaves and ends on the first key of the loop it enters
(crouched idle, crouch walk, crouch strafes, walk forward), on a 24 fps grid, with dip/stride-push
and settle keys in between. The export now carries 62 clips (7 `pose_hand_*` + 35 in code + 20 in
the `.bbmodel`).

Batch 4 (ground rotation, 1 clip) is authored in Blockbench through the MCP and stored in the
`.bbmodel`: `anim-ground-rotate` (0.83 s, one-shot, 24 fps). It starts on `anim-idle-prone` and ends on
the prone pose turned 180 degrees: the root yaws 0 -> 180 deg about the vertical while its position
offset compensates the swing so the body pivots in place around the hips, the chest arches up on the
propped arms (fingers gripping), the head leads the turn, the right leg lifts and bends; the export now
carries 63 clips (7 `pose_hand_*` + 35 in code + 21 in the `.bbmodel`).

Batch 5 (slide, 1 clip) is authored in Blockbench through the MCP and stored in the `.bbmodel`:
`anim-slide-start` (0.42 s, one-shot, 10 frames at 24 fps). It starts on the first key of `anim-sprint`
(passing pose, forward lean, pumping arms), plants and drives the right knee forward, drops the hips
(0.035 -> 0.60 m down, overshoot) with the arms flung back, then settles on the slide glide pose
(`hips` -0.55 m, spine +18 deg back, left leg extended 76 deg, right knee tucked -62 deg, hands open
and bracing behind, fingers slightly curled). The export now carries 64 clips (7 `pose_hand_*` + 35 in
code + 22 in the `.bbmodel`).

Batch 6 (slide drop, 1 clip) is authored in Blockbench through the MCP and stored in the `.bbmodel`:
`anim-slide-drop` (0.25 s, one-shot, 6 frames at 24 fps). It starts exactly on the last key of
`anim-slide-start` (hips -0.55 m, spine +18 deg back, left leg extended 76 deg, right knee tucked
-62 deg) and drops the body fast onto the low slide pose: hips -0.55 -> -0.72 m (overshoot -0.757 m
at frame 3, settling by frame 5), pelvis tips back 10 deg, spine/chest to +26/+14 deg, neck/head
compensate to -21/-15 deg so the gaze stays forward, the lead left leg straightens (leg_upper_left
84 deg, knee -8 deg, heel leading with the toe up 24 deg), the trailing right leg folds flat under
the thigh (leg_upper_right 96 deg, knee -104 deg, toe pointed back -22 deg), the right arm reaches
back further to plant the open hand (shoulders 10 deg, fingers splayed 1.35x, wrist extended 24 deg)
while the left arm swings forward for balance (arm_upper_left -10 deg, elbow 38 deg). The export now
carries 65 clips (7 `pose_hand_*` + 35 in code + 23 in the `.bbmodel`).

Batch 7 (slide glide, 1 clip) is authored by script into the `.bbmodel` (same keyframe format as the
Blockbench-authored clips, 13 keys per track at 24 fps) and stored in `character-base.bbmodel`:
`anim-slide-glide` (0.5 s, looping, 12 frames at 24 fps, 78 bones / 50 non-rest tracks). It starts
exactly on the last key of `anim-slide-drop` and loops on itself (first key == last key on every
track): the low slide pose holds with a gentle one-cycle breathing oscillation - hips bob -0.72 ->
-0.732 -> -0.72 m with a 6 mm fore/aft rock (-1 deg yaw sway), spine/chest/neck/head counter-rotate
(spine 26 -> 27.6 deg, head -15 deg with phase lag so the gaze stays forward), the lead left leg
wavers (leg_upper_left 84 +/- 1.6 deg, knee -8 +/- 2.2 deg, toe 24 +/- 3 deg), the tucked right leg
(`leg_lower_right` -104 +/- 2.4 deg) rubs against the ground, the braced right hand presses (hand_right
24 +/- 2.4 deg) and the fingers of both hands flutter by ~14% of their curl. The export now carries
66 clips (7 `pose_hand_*` + 35 in code + 24 in the `.bbmodel`).

Batch 8 (slide deceleration, 1 clip) is authored in Blockbench through the MCP and stored in the
`.bbmodel`: `anim-slide-decelerate` (0.42 s, one-shot, 10 frames at 24 fps). It starts exactly on the
last key of `anim-slide-drop` (hips -0.72 m, spine +26 deg back, left leg extended 84 deg, right
knee tucked -104 deg) and brakes the slide to a compact crouch stop: the lead left knee folds
-8 -> -96 deg while the trailing right leg swings forward and plants flat (thigh 96 -> 72 deg, knee
-104 -> -92 deg, foot -22 -> +18 deg), the hips rise -0.72 -> -0.42 m (overshoot -0.405 m at
frame 4, settle by frame 9), the pelvis tips forward 10 -> 2 deg, the torso comes up and over the
feet (spine 26 -> -4, chest 14 -> -2, neck -21 -> +6, head -15 -> +4), the braced arms swing
forward for balance (right upper arm -52 -> +22, left upper arm -10 -> +26, elbows 8/38 -> 42/44)
and both hands close from splayed fingers to a half-curled ready grip, layered legs -> torso ->
arms for overlap. The export now carries 66 clips (7 `pose_hand_*` + 35 in code + 25 in the
`.bbmodel`).

Batch 9 (slide exit, 1 clip) is authored by script into the `.bbmodel` (same keyframe format as
the other clips, Blockbench editor not used): `anim-slide-exit` (0.5 s, one-shot, 13 frames at
24 fps, 49 keyed bones / 50 tracks). It starts exactly on the last key of `anim-slide-decelerate`
(hips -0.42 m, thigh 76/72 deg, knee -96/-92 deg, spine -4, braced arms 26/22 deg with elbows
44/42) and rises from the compact crouch stop onto the crouch idle pose: hips -0.42 -> -0.32 m
(overshoot -0.294 m at frame 8, settle by frame 11), the thighs drop 76/72 -> 63 deg while the
knees fold -96/-92 -> -109 deg and the ankles flatten (foot 20/18 -> 0, -0.3 deg overshoot), the
torso folds forward over the feet (spine -4 -> -14, overshoot -16 at frame 7; chest -2 -> -10,
overshoot -11.5; neck 6 -> +11.6; head 4 -> +9), the braced arms push off the thighs (upper arm
26/22 -> 29, elbows 44/42 -> 58/54 at frame 3 then 29) and the hands open from the half-curled
ready grip back to the rest hand with a ~7 % flare overshoot (ring and thumb lag half a frame,
pinky one frame). The hips are lifted on frames 1-4 (+2.1 / +4.8 / +4.6 / +1.7 cm, from an FK pass
on the exported GLB) so the lower boot toe never sinks below the contact line of the previous
clip: the toe joint rises monotonically -0.055 -> +0.017 m, the ankle 0.018 -> 0.121 m. The clip
ends exactly on the first key of `anim-idle-crouched` (bone-by-bone max diff 0). The export now
carries 68 clips (7 `pose_hand_*` + 35 in code + 26 in the `.bbmodel`).

Batch 10 (roll, 1 clip) is authored by script into the `.bbmodel` (same keyframe format as
the other scripted clips, Blockbench editor not used): `anim-roll-forward` (0.83 s, one-shot,
21 frames at 24 fps, 50 keyed bones / 52 tracks). It starts exactly on the first key of
`anim-sprint` (forward lean, elbows 35 deg, hips -0.035 m) and ends exactly on the first key of
`anim-idle-crouched`: the character dips (frame 2), plants its hands (frame 4), curls into a tight
ball (spine -60, chest -52, neck -36, head -30, thighs 114, knees -147, hips -0.57 m, fingers in a
half grip) and rolls a full 360 deg around the ball centre (`root` pitch 0 -> -360 deg, centre
pinned at z = 0, 0.31-0.40 m above the floor so the silhouette stays in contact with the ground),
then unrolls (frames 15-18), lands in a deep crouch and settles with a 1.7 cm overshoot (frame 19)
onto the crouch idle pose. The `root` translation is solved per frame so the lowest skinned vertex
of every key rests on the floor (minY 0.000 m on frames 1-19; the two anchor frames keep their
natural contact), and the largest vertex travel is 0.46 m/frame during the dive and 0.18-0.25
m/frame while spinning. The export now carries 70 clips (7 `pose_hand_*` + 35 in code + 27 in the
`.bbmodel`).

Batch 11 (roll recovery, 1 clip) is authored by script into the `.bbmodel` (same keyframe format as
the other scripted clips, Blockbench editor not used): `anim-roll-recovery` (0.5 s, one-shot,
13 frames at 24 fps, 51 keyed bones / 52 tracks). It starts exactly on the first key of
`anim-idle-crouched` and ends exactly on the first key of `anim-idle-standing` (rest pose,
bone-by-bone max diff 0): the character dips onto the balls of the feet while the arms press down
on the knees (frames 1-4), pushes up (hips -0.32 -> 0 m, knees -109 -> 0 deg), the arms swing
down and slightly back past the rest line (frame 9), the torso overshoots into extension (spine
+3.5, chest +3.8 deg at frame 9) and the head leads the look-up (head -9.2 deg at frame 8)
before everything settles back to rest. Legs are solved with a two-bone sagittal IK (L1 = L2 =
0.40 m, hip joint 0.05 m below `hips`) on ankle targets so the feet stay planted; the feet roll
from the balls (-46 deg absolute pitch in the crouch pose) to flat, with the toe bones flexing up
to keep the toe box on the floor and a 2.5 deg heel slap at frame 10. An FK pass on the exported
GLB gives a monotone lowest-vertex line from -0.075 m (the sunk contact inherited from the
`anim-idle-crouched` anchor) to 0.000 m from frame 6 on, with the sole contact pinned to the floor
afterwards. The export now carries 70 clips (7 `pose_hand_*` + 35 in code + 28 in the `.bbmodel`).

Batch 12 (roll backward, 1 clip) is authored by script into the `.bbmodel` (Blockbench editor not used):
`anim-roll-backward` (0.83 s, one-shot, 21 frames at 24 fps, 50 keyed bones / 52 tracks). Starts and
ends exactly on the first key of `anim-idle-crouched` (bone-by-bone max diff 0): sits back (hips
-0.32 -> -0.57 m, feet planted until frame 3), plants the hands behind the shoulders (arms -52 deg,
elbows 88-98 deg), tucks into a ball (spine -62, chest -50, neck -36, head -30, thighs 114, knees
-147) and rolls a full 360 deg backwards (`root` pitch 0 -> +360 deg, ball centre kept near
z = -0.05 m by a per-frame root translation), uncurls over frames 15-18 and settles onto the crouch
idle pose. FK pass on the exported GLB: lowest skinned vertex on the floor on every rolling frame
(minY 0.000 m on frames 1-19), max vertex travel 0.42 m/frame at the unroll (0.20-0.38 m/frame while
spinning). In-place clip. The export now carries 71 clips.

Batch 13 (fall, 1 clip) is authored by script into the `.bbmodel` (Blockbench editor not used):
`anim-fall-forward` (0.83 s, one-shot, 21 frames at 24 fps, 52 keyed bones / 54 tracks). It starts
exactly on the first key of `anim-idle-standing` (rest pose) and ends exactly on the first key of
`anim-idle-prone` (bone-by-bone max diff 0): the character trips (frame 1-2: head jerks, knees
give, hips drop to -0.062 m at frame 3), the arms fly forward to brace (arm_upper 14 -> 62 deg,
elbow 8-16 deg, fingers splayed) while the right leg trails behind and the toe box stays flat on
the floor, the hands plant at frame 8 (pitch -68 deg), the chest takes the ground at frame 11-12
(chest flex -9 deg squash, head lifted to keep the face off the floor), the arms then abduct out
to 76 deg and slide back along the floor to the sides (frames 13-17), the legs straighten from
the knee buckle, and the body settles into the prone look-up pose (neck 29, head 20 deg, frames
15-19). The `root` pitch runs 0 -> -90 deg and its translation is solved per frame so the lowest
skinned vertex of every key rests on the floor: minY 0.000 m on frames 1-16, then 0.004 / 0.012 /
0.024 / 0.036 / 0.0435 m on frames 15-19 to blend into the 0.0453 m of the prone anchor (the
prone idle rests on the toes with the body 6 cm above the floor). The `arm_upper` pitch is solved
on frames 8-13 so both hands sit exactly on the floor (42.6 -> 4.0 deg) and clamped on frames
14-17 so they never sink; FK pass on the exported GLB gives minY 0.000 m on frames 1-16 and a max
vertex travel of 0.31 m/frame at the fall (0.22 m/frame at the hand plant). In-place clip. The
export now carries 72 clips (7 `pose_hand_*` + 35 in code + 30 in the `.bbmodel`).

Batch 14 (fall, 1 clip) is authored by script into the `.bbmodel` (Blockbench editor not used):
`anim-fall-backward` (1.0 s, one-shot, 25 frames at 24 fps, 52 keyed bones / 54 tracks). It starts
exactly on the first key of `anim-idle-standing` (rest pose): the character loses balance backward
(startle frames 1-4: head snaps back, chest arches, knees buckle, hips drop to -0.10 m at frame 5,
arms windmill forward-up to 86 deg with splayed fingers), pivots on the heels while the body tips
(`root` pitch 0 -> 92 -> 90 deg, feet rigid with the shin so the toes lift), the legs kick up
(thighs 30/25 deg, knees -42/-35 deg), the butt hits the floor at frame 11 and the back settles by
frame 12-13 (spine/chest squash -7/-9 deg then release), the arms drop out to the sides (abduct
60 deg) and slap the floor, the head tucks forward while falling (-8 deg) then lays back
(neck 3.2, head 4.4 deg) and the legs drop back straight (knees -4/-3 deg). It ends in a supine
rest pose: `root` `[90, 0, 0]` with its translation solved per frame so the lowest skinned vertex
rests on the floor: FK pass on the exported GLB gives minY 0.000 m on frames 0-24 (contact runs
heels -> butt -> back -> head), max vertex travel 0.34 m/frame at the fall (frames 4-10). In-place
clip; no supine idle exists yet in section 16 (terminal supine pose documented above for the next
`anim-get-up`). The export now carries 73 clips (7 `pose_hand_*` + 35 in code + 31 in the `.bbmodel`).

Batch 15 (fall, 1 clip) is authored by script into the `.bbmodel` (Blockbench editor not used):
`anim-fall-lateral` (0.83 s, one-shot, 21 frames at 24 fps, 48 keyed bones / 49 tracks). It starts
exactly on the rest pose (first key of `anim-idle-standing`): the character tips over its right
side (`root` roll 0 -> -90 deg around Z), the right arm swings out to brace (abduct 52 deg at
frame 9, hand reaches the floor at frames 12-13), the left arm flails out then folds onto the
belly (hand rests 0.07 m above the torso top), the left leg steps across and settles on the right
leg (knees folded), then the body collapses onto the right upper arm (frames 14-15) and the legs
drop to the floor (frames 14-18). `root` translation Y is solved per frame so the lowest skinned
vertex rests on the floor: FK pass on the exported GLB gives minY 0.000 m on frames 0-20, contact
runs right toes -> right hand -> right upper arm (the chunky shoulder box is the widest part of
the rig, torso 0.13 m above the floor with the lateral spine bend kept small), max vertex travel
0.29 m/frame at the fall (frames 8-10). In-place clip (no horizontal root offset). It ends in a
right side-lying rest pose (`root` `[0, 0, -90]`, pos `[0, 0.364, 0]`); no side-lying idle exists
yet in section 16 (terminal pose documented above for the next `anim-get-up`). The export now
carries 74 clips (7 `pose_hand_*` + 35 in code + 32 in the `.bbmodel`).

Batch 16 (get up, 1 clip) is authored by script into the `.bbmodel` (Blockbench editor not used): `anim-get-up` (1.5 s, one-shot, 37 frames at 24 fps, 47 keyed bones / 48 tracks). It starts exactly on the last key of `anim-fall-backward` (supine rest, `root` `[90, 0, 0]`) and ends exactly on the rest pose (first key of `anim-idle-standing`): the character lifts its head and presses its arms down beside the hips while the torso curls up (frames 1-8), sits up over the hips as the heels slide in and plant (frames 8-15), rocks forward over the bent knees with the hands reaching down (frames 16-20), plants both palms flat on the floor beside the feet (frames 20-24, upper-arm angle solved per frame so the hand mesh sits on the floor, wrist laid flat), pushes off as the hips rise over the feet into a deep squat (frames 25-30, knees travel over the toes) and stands up tall with a small spine/neck extension overshoot (frames 33-34) before settling on rest. The `root` pitch runs 90 -> 8 (seated, frames 0-18) -> -12 (folded forward, frames 22-27) -> 0 (rest); during the sitting phase the root height is solved per frame so the torso/head rest on the floor and the legs are a two-bone sagittal IK on world ankle targets (feet flat from frame 15, toes-up while lying), during the rise the hips follow a world trajectory (y 0.111 -> 0.95 m, z 0.56 -> 0 m) with the same leg IK so the feet stay planted. Fingers curl up to a 0.34 half grip while the hands press and open back to rest. FK pass on the exported GLB: minY 0.000 m on all 37 frames, max vertex travel 0.27 m/frame. In-place clip. NOT verified this run: `npm run lint`, `npm run format:check`, `npm test`, `npm run build` (node_modules not installed in the run sandbox), engine verifier not run. The export now carries 75 clips (7 `pose_hand_*` + 35 in code + 33 in the `.bbmodel`). That run left `character-rig.test.js` and `verify-character-in-engine.mjs` expecting 74 clips; batch 17 bumps them to 76.

Batch 17 (impact reaction, 1 clip) is authored in `tools/character/character-clips.mjs` (rest-relative
Euler keys, Blockbench editor not used): `anim-impact-reaction` (0.5 s, one-shot, 12 intervals /
13 keys at 24 fps, 47 keyed bones / 48 tracks). It starts and ends exactly on the rest pose (all
offsets 0, the first key of `anim-idle-standing`): the shot lands on the chest at frame 1 (torso
snaps back: hips 1, spine 3, chest 5 deg; elbows flex, shoulders abduct), the recoil peaks at frame
2 (hips 3, spine 7, chest 9 deg; shoulders `arm_upper_left` Z -16 / `arm_upper_right` Z 15 deg,
elbows 20/18 deg, hands laid back 10/8 deg, fingers clenched to a 16 deg curl, left leg bracing
with thigh 12 / knee -26 / foot 12 deg while the right leg gives way back with thigh -9 / knee -16 /
foot 22 deg, heel lifted), then the head and hands keep travelling at frame 3 (neck 5 -> 10, head
8 -> 12 deg, shoulders -20/18 deg), the body settles back through frames 4-7 (blends of the peak,
65 -> 22 % remaining) and overshoots slightly forward at frame 8 (spine -3, chest -5, neck -8,
head -10 deg, knees -4/-2 deg, fingers open) before easing onto rest at frame 12. The hips
translation is keyed per key: y solved so the planted foot stays on the floor, z thrown back
0.05 m at the peak and 0.042 m at the head whip, returning to 0. FK pass on the exported GLB:
minY 0.000 m on all 13 frames (worst -0.0006 m), max vertex travel 0.24 m/frame at the flinch
(frame 1) and 0.22 m/frame at the peak, first and last frame equal the rest pose (max diff 1e-8 m).
In-place clip: no root motion. The export now carries 76 clips (7 `pose_hand_*` + 36 in code +
33 in the `.bbmodel`). Validation: `npm run lint` (0 error, 4 pre-existing warnings), `npm run
format:check` OK, `npm test` 768 pass, `git status legacy/` clean; the engine verifier was not run
and FPS/TPS playback and in-game transitions remain unticked.

Batch 18 (torso rotation, 1 clip) is authored in `tools/character/character-clips.mjs` (rest-relative
Euler keys, Blockbench editor not used): `anim-torso-rotation` (3.0 s, looping, 21 keys at 24 fps,
12 keyed bones / 12 tracks). It scans the upper body from side to side around the vertical axis:
the shoulder line yaws 0 -> +38 deg at 0.75 s (turn to the left) -> 0 at 1.5 s -> -38 deg at
2.25 s (turn to the right) -> 0 at 3.0 s, split between `spine` (0.42 of the twist, 16 deg) and
`chest` (0.58, 22 deg, the lumbar yaw stays small), with the clavicles adding 3 deg each and a
1.5 / 1.0 deg lateral curve in the spine/chest. `neck` and `head` counter-rotate (`-0.32` / `-0.34`
of the twist, plus a counter side-bend) so the gaze only turns by about a third of the chest
(12.9 deg at the peak). The arms trail the chest slightly (upper arms -5 deg with a 0.04-cycle lag,
shifted so the loop seams stay on rest), the elbows flex to 4 deg and the wrists lay back 2 deg at
the extremes. Only the spine chain and the arms it carries are keyed: the hips, legs, feet and
root are untouched (no root motion, feet identical on every frame), so the clip can be played on
its own or layered additively on a locomotion or posture clip. FK pass on the exported GLB: chest
world yaw 0 -> 37.98 -> 0 -> -37.98 -> 0 deg, head 0 -> 12.9 -> 0 -> -12.9 -> 0 deg, first and last
frame equal rest, max vertex travel 0.018 m/frame, minY 0.000 m. Equipment: `attach_vest` and
`attach_back` (children of `chest`) rotate with the torso exactly (constant 0.1591 m from the chest
bone), the clearance between `attach_vest` and the torso mesh stays positive (0.155 m at rest,
0.131 m at the peaks) and `attach_back` keeps its 0.152 m clearance. The export now carries 77
clips (7 `pose_hand_*` + 37 in code + 33 in the `.bbmodel`).

Batch 18 (head rotation, 1 clip) is authored in `tools/character/character-clips.mjs` (rest-relative
Euler keys, Blockbench editor not used): `anim-head-rotation` (3.0 s, looping, 72 intervals / 73
keys at 24 fps, 4 keyed bones / 4 tracks: `spine`, `chest`, `neck`, `head`, rotation only). Ambient
look-around that starts and ends exactly on the rest pose (first key of `anim-idle-standing`): look
left (62 deg overshoot at frame 6, settle 58 -> 56 deg hold to frame 15), sweep through centre to the
right (-62 deg at frame 20, settle -58 -> -56 deg hold to frame 29), centre at frame 33, look up
(+22 deg at frame 37, hold to frame 42), centre, look down (-26 deg at frame 49, hold to frame 55),
centre, tilt the head towards the left shoulder (+14 deg at frame 61) and the right one (-13 deg at
frame 68) then rest at frame 72. Every control pose is split down the neck chain by `headLookPose()`
so no joint turns beyond its natural share: yaw spine 3 % / chest 10 % / neck 32 % / head 55 %
(head bone 34.1 deg, neck 19.8 deg at the 62 deg peak), pitch spine 4 % / chest 8 % / neck 36 % /
head 52 % (head bone 13.5 deg at the look down), tilt spine 8 % / chest 15 % / neck 32 % / head
45 % (head bone 6.3 deg). Keys are sampled every frame with a smootherstep ease between the controls
(`easedClip()`), so the linear glTF keyframes read as ease-in / ease-out. FK pass on the exported
GLB: the clip never moves the root or the hips, minY 0.000 m on all 73 frames, max vertex travel
0.114 m/frame (head corners), max displacement from rest 0.159 m; first and last frame equal rest.
Seam check on the exported GLB: the neck top ring stays fully inside the head box on all 73 frames
(worst violation 0.0000 m) and the neck bottom ring stays inside the chest footprint, so the neck
seam never opens. In-place clip, no root motion. The export now carries 78 clips (7 `pose_hand_*` +
38 in code + 33 in the `.bbmodel`). Not verified: FPS/TPS playback and in-game transitions stay
unticked; the engine verifier was not run.

Batch 19 (body tilt, 1 clip) is authored in `tools/character/character-clips.mjs` (rest-relative
Euler keys, Blockbench editor not used): `anim-body-tilt` (3.0 s, looping, 72 intervals / 73 keys
sampled every 2 frames at 24 fps, 9 keyed bones / 10 tracks: `root` rotation + position, `spine`,
`chest`, `neck`, `head`, `arm_upper_left`, `arm_upper_right`, `arm_lower_left`, `arm_lower_right`).
Additive movement lean that starts and ends exactly on the rest pose (first key of
`anim-idle-standing`), with the four lean directions in turn, each held ~0.19 s after a small
overshoot: forward (+Z movement, frames 3-15, peak 0.375 s), left strafe (-X, frames 21-33, peak
1.125 s), backward (frames 39-51, peak 1.875 s), right strafe (+X, frames 57-69, peak 2.625 s),
rest at the loop seam. The lean is split between the `root` (8 deg pitch / roll about the ground
pivot, like an ankle lean) and the spine chain (`spine` 4 deg + `chest` 3 deg, 15 deg total at the
head of the torso), the `neck` and `head` counter-pitch (7 deg back) and counter-roll (6.5 deg)
so the gaze stays near level and the arms counter-balance the lean (`arm_upper_*` 7 deg
abduction, `arm_lower_*` 6 deg elbow flex). Legs and feet tip with the body as one piece; the
`root` lifts per key (solved: 0.0245 m forward, 0.0125 m backward, 0.0212 m sideways) so the
outer foot edge just touches the floor. FK pass on the exported GLB: minY 0.000 m on all 73
frames, max vertex travel 0.081 m/frame, head bone displaced 0.26 m from rest at each peak
(forward/back in Z, left/right in X, direction matches the strafe side: left = -X), first and
last frame equal rest (seam diff 0). In-place clip, no forward root motion, so it can be layered
additively on the locomotion clips. The export now carries 79 clips (7 `pose_hand_*` + 39 in code

- 33 in the `.bbmodel`). Not verified: FPS/TPS playback and in-game transitions stay unticked; the
  engine verifier was not run.

| Group           | Clips                                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Idles           | `anim-idle-standing`, `anim-idle-breathing`, `anim-idle-crouched`, `anim-idle-prone`, `anim-idle-post-action`                                                                                                                                                |
| Locomotion      | `anim-walk-*` (forward, backward, strafe left/right), `anim-run-*` (forward, strafe left/right), `anim-sprint`                                                                                                                                               |
| Crouch          | `anim-crouch-walk`, `anim-crouch-strafe-left`, `anim-crouch-strafe-right`                                                                                                                                                                                    |
| Crawl           | `anim-crawl-forward`, `anim-crawl-backward`, `anim-crawl-strafe`                                                                                                                                                                                             |
| Air             | `anim-jump-prepare-launch`, `anim-jump-airborne`, `anim-jump-descent`, `anim-jump-landing`, `anim-run-to-jump`                                                                                                                                               |
| Transitions     | `anim-stand-to-crouch`, `anim-crouch-to-stand`, `anim-crouch-to-prone`, `anim-prone-to-crouch`, `anim-stand-to-prone`, `anim-prone-to-stand`                                                                                                                 |
| Ground turn     | `anim-ground-rotate`                                                                                                                                                                                                                                         |
| Slide           | `anim-slide-start`, `anim-slide-drop`, `anim-slide-glide`, `anim-slide-decelerate`, `anim-slide-exit`                                                                                                                                                        |
| Roll            | `anim-roll-forward`, `anim-roll-backward`, `anim-roll-recovery`                                                                                                                                                                                              |
| Fall            | `anim-fall-forward`, `anim-fall-backward`, `anim-fall-lateral`                                                                                                                                                                                               |
| Get up          | `anim-get-up`                                                                                                                                                                                                                                                |
| Impact reaction | `anim-impact-reaction`                                                                                                                                                                                                                                       |
| Head rotation   | `anim-head-rotation`                                                                                                                                                                                                                                         |
| Torso rotation  | `anim-torso-rotation`                                                                                                                                                                                                                                        |
| Body tilt       | `anim-body-tilt`                                                                                                                                                                                                                                             |
| Crouch blend    | `anim-crouch-idle-to-walk`, `anim-crouch-walk-to-idle`, `anim-crouch-idle-to-strafe-left`, `anim-crouch-idle-to-strafe-right`, `anim-crouch-strafe-left-to-idle`, `anim-crouch-strafe-right-to-idle`, `anim-walk-to-crouch-walk`, `anim-crouch-walk-to-walk` |
| Start / stop    | `anim-accelerate`, `anim-decelerate`, `anim-stop`, `anim-turn-in-place`, `anim-direction-change`                                                                                                                                                             |

- Every clip keys rotations as Euler degrees from the rest pose (Blockbench ZYX order) on existing
  bones, and, for crouch and prone, a rest-relative position offset on `hips` (down 0.32 m) and
  `root` (up 0.176 m, pitch -90°). The exporter turns those offsets into absolute glTF
  `translation` samples and maps the Blockbench `position` channel to the glTF `translation` path.
- Looping clips start and end on the same pose and last exactly their length; one-shot clips clamp
  on their final pose.
- Runtime: `CharacterRig.playClip(name, { loop, fade, restart })` cross-fades between clips,
  `hasClip`, `getClipDuration` and `stopClip` expose the clip set. Stop a clip before writing bone
  rotations procedurally: the mixer caches the bone values it found when an action started.
- Section 16 is complete as of batch 19: every `anim-*` entry of the catalogue now has its clip in
  `character-base.glb` (slide, roll, fall, get-up, impact reaction, head/torso rotation, body tilt);
  the TPS view still uses its procedural poses and FPS/TPS playback plus in-game transitions are
  still to be verified.
