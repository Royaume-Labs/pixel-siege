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
- Shoulder span 0.56 m → 31.5 % of height; silhouette stays inside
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

Blockbench `check_model` reports 17 `coplanar_overlap` pairs between neighbouring cubes
(pelvis/glutes, pelvis/abdomen, abdomen/chest_ribcage, chest_ribcage/chest_upper,
trapezius/neck_mass, head_skull/jaw, head_skull/face_brow, shoulder caps/upper arms,
elbows/forearms, thighs/knees, calves/shins, boots/soles): parallel faces facing the same way,
on planes 1–20 mm apart, with a labelled overlap area above 0.004 m². There is no exact
duplicate face (0 pairs on an exact plane). They are not fixed yet.
