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

Silhouette and art-direction validation against the semi-realistic pixel direction is still open:
it needs a gameplay-distance render review in engine once the player runtime exists.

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
