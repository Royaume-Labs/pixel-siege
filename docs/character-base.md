# Character base — `character-base`

Source: `public/assets/models/character/sources/character-base.bbmodel`
Export: `public/assets/models/character/character-base.glb`
Textures: `public/assets/textures/character/character-base/`
Exporter: `tools/character/export-character-glb.mjs <source.bbmodel> <output.glb>`

## Geometry

- 79 cubes, 78 bones, 7 pose clips.
- Bounds: [-0.280, 0.000, -0.176] → [0.280, 1.780, 0.132] (m).
- Regions and bones: see `docs/character-rig.md`.

Measured proportions against the 1.78 m gameplay height:

- Head block height 0.228 m → 7.8 heads tall (semi-realistic canon 7.5–8).
- Hips at 0.885 m → legs 49.7 % of height (canon ~50 %).
- Shoulder span 0.61 m → 34.3 % of height; silhouette stays inside
  the 0.4 m collision radius envelope for the torso.

## Gameplay-distance silhouette review

Captured in the running game (Three.js WebGL renderer, game hemisphere and sun
lights, game fog, third-person gameplay camera geometry: vertical FOV 78°,
4.9 m behind the player) with `npm run character:capture`
(`tools/character/capture-character-gameplay.mjs`):

- `public/assets/models/character/previews/gameplay/character-base-tps.png`:
  the frame of the built app on a run (`App` → `Game.startRun()`), character
  seen from the shoulder camera.
- `character-base-front.png` and `character-base-side.png`: review views of
  the same asset at the same 4.9 m / 78° camera geometry, aimed at the body
  centre.

Measured on the rendered 1280×720 frames (11 mm per pixel at 4.9 m):

| Measurement                  | Rendered frame                 | Model / canon                                                                   |
| ---------------------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| Silhouette height, front     | 166 px = 1.83 m apparent       | 1.78 m at the centre plane (the 0.13 m front face offset adds 2.9 %), 7.8 heads |
| Widest row (shoulders)       | 56 px = 0.62 m                 | 0.61 m = 34.3 % of the height (canon about 34 %)                                |
| Rows above the shoulder line | 28 px = 17 % of the height     | 0.228 m head block (21 px) + neck and trapezius                                 |
| Legs                         | split from about 55 % downward | legs 49.7 % of the height, boots wider than the calves                          |
| Material families (front)    | olive 84 %, warm 7 %, dark 8 % | `fabric_olive` / `skin`, `boot_dark` / `glove_dark`, `rubber_sole`, `eye_dark`  |
| Distinct colours (front)     | 118                            | nearest-neighbour texels, no filter blur at this distance                       |

Art-direction verdict at gameplay distance:

- The silhouette reads as a standing human soldier: separate head, neck,
  shoulder span with the pauldron caps, tapered torso, arms held clear of the
  torso by a visible gap, two distinct legs and wider boots. No disconnected
  limb, no toy proportion, no rounded cartoon mass.
- Proportions stay in the semi-realistic canon once rendered (7.8 heads,
  legs about half the height, shoulders about a third of the height), and the
  slopes of the trapezius, knees and boots are still readable at 165 px tall.
- Fabric, skin and leather/rubber stay separable by hue at gameplay distance;
  the texel grid is still crisp, so the pixel-art rendering language survives.
- Limits: this is the base blockout without equipment (helmets, vests and
  boots of sections 2–14 will cover parts of it), and the run renders no world
  geometry yet, so the silhouette was only read against the black scene
  background; contrast against world textures belongs to the in-game validation
  of section 21.

## In-game verification

2026-12-22: the exported `.glb` was loaded and drawn by the built app in a real
browser (headless Chrome 159, SwiftShader WebGL 2, 1280×720):

- `npm run build`, then `npm run preview` and
  `CHROME_PATH=<chrome> npm run character:capture -- --url http://localhost:4173/`.
- `character-base.glb` is served `200` (224 376 bytes) and the page reports no
  error and no failed request.
- The third-person rig is drawn by `PlayerCharacterView` in the app frame
  (5317 silhouette pixels, 57 × 164 px, left of the screen centre by the 0.75 m
  shoulder offset): `previews/gameplay/character-base-tps.png`. The same frame
  is captured from the dev server, which additionally drives the front and
  side review views above.
- The first-person rig is captured from the dev server (the built app has no
  input system yet, so the view is driven through the dev-only
  `window.__pixelSiegeGame` handle; the handle is stripped from the build):
  `previews/gameplay/character-base-fps.png` (forward, pitch 0: 8418 px of
  glove material, rows 664..719 only, columns 425..854, centre clear) and
  `previews/gameplay/character-base-fps-lookdown.png` (pitch -1.2 rad:
  341 094 px; the legs wedge between the arms adds 16 396 olive px and
  201 boot leather px, against 5 px before the FPS stance). Rig state read in
  the running game: FPS visible, TPS hidden, head region hidden, camera at the
  eye (y = 1.64), FPS root 0.16 m behind the player, TPS root on the player.
- Still open for `character-fps`: the built app cannot be switched to first
  person until the player/input task exposes the legacy view toggle, so the
  FPS capture only runs on the dev server.
- The run renders no world geometry yet (world systems are produced
  separately), so the frame is the character over the black scene background.

## First-person stance

`PlayerCharacterView` poses the FPS body 0.16 m behind the eye
(`CHARACTER_FPS_BACKWARD_OFFSET`) so the model face sits at the camera, hides
the head region and frames the arms. With the third-person leg pose the legs
sit in the same plane as the torso faces (`chest_ribcage`, `pelvis`) and stay
hidden when looking down: raycast over 61x61 screen samples, standing, legs at
0.32 % of the frame from pitch -1.0 to -1.2 and boots at 0.38 %.

The FPS representation therefore carries its own lower-body stance, added on
top of the locomotion pose so the walk swing and the airborne split stay in
phase with TPS (`CHARACTER_FPS_STANCE_THIGH = 0.5`,
`CHARACTER_FPS_STANCE_KNEE = -0.1` rad, `src/game/render/character-view.js`):

| Pitch (rad) | Legs before | Legs after | Boots before | Boots after |
| ----------- | ----------- | ---------- | ------------ | ----------- |
| -0.9        | 0.00 %      | 1.93 %     | 0.11 %       | 0.54 %      |
| -1.0        | 0.32 %      | 2.79 %     | 0.38 %       | 0.38 %      |
| -1.2        | 0.32 %      | 2.10 %     | 0.27 %       | 0.32 %      |
| -1.5        | 0.11 %      | 1.61 %     | 0.16 %       | 0.43 %      |

Walking keeps the swing plus the stance (legs 3.47 % at -1.0, 2.74 % at -1.2)
and the airborne split gains the same offset (legs 2.45 % at -1.0, 1.91 % at
-1.2). Crouch, prone, slide and roll keep their own leg poses. The test now
asserts per-pitch coverage (legs >= 1.5 % and boots >= 0.2 % of the samples at
pitch -1.0, -1.2 and -1.3) instead of a union of pitches, and the FPS/TPS
parity test compares the swing with the stance offset removed.

## Textures and UVs

| Material / texture | Bitmap |
| ------------------ | ------ |
| `fabric_olive`     | 32×32  |
| `skin`             | 32×32  |
| `glove_dark`       | 32×32  |
| `boot_dark`        | 32×32  |
| `rubber_sole`      | 32×32  |
| `eye_dark`         | 8×8    |

- Every cube face has a material and an explicit UV rect, at a constant density of about
  256 UV units per metre (8 UV units per bitmap texel on the 256×256 UV space, i.e. 32 texels/m).
- Textures are embedded in the `.glb` and sampled with NEAREST filtering, clamp wrapping.
- UV density drifts slightly on micro-faces (knuckle guard, finger tips); the UV/quality pass of
  section 15 of the catalogue is still open.

## Z-fighting audit

Blockbench `check_model` now reports 0 coplanar overlaps (the 17 pairs of the audit are fixed
in the `.bbmodel` and re-exported). Corrections applied, all symmetrical for left and right:

- glutes narrowed (half-width 0.11) so they clear the pelvis side faces by 40 mm;
- abdomen narrowed to the waist (x ±0.118, z -0.075 → 0.068), clearing pelvis and ribcage on
  every axis by more than 25 mm;
- chest_ribcage stops at 1.305 m so it abuts chest_upper instead of overlapping it;
- neck_mass starts at 1.487 m (trapezius top) instead of sinking into it;
- jaw narrowed (x ±0.058) and pushed forward to z -0.122 (chin line between brow and nose);
- face_brow moved forward to z -0.120 with its back face embedded 4 mm in the skull;
- shoulder caps widened (x to ±0.305, z ±0.072) to read as pauldrons over the upper arms, and
  the upper arms slimmed to z ±0.048 inside them;
- forearm_upper stops at 1.19 m under the elbow pad;
- thighs widened to 0.03–0.172, knee pads narrowed to 0.052–0.146 and pushed forward to
  z -0.11, calves widened to 0.036–0.158 and cut at 0.452 m, shins cut at 0.24 m under the
  calves, boot bottoms set on the sole top at 0.026 m.

`check_model` still lists 133 `side_name_on_centred_part` findings: they are false positives of
the tool's side-name heuristic on a model built in metres (every x below the model half-width,
0.305 m, is treated as the centre line). `check_sides`/the orientation check confirm right is
+x and left is -x; the bone names are the runtime contract and are unchanged.
