# Arsenal weapons catalogue — Pixel Siege 3D

> **Active tracking list.** This file is the canonical checklist of the 56
> weapons of the Pixel Siege 3D arsenal, driven by the production rules in
> [`weapons-production-rules.md`](weapons-production-rules.md) and the
> production prompt supplied by the project owner. Produce the weapons one at a
> time, in catalogue order, and tick an item only once the deliverable exists
> and has been verified in Blockbench and in the game. The GitHub tracking
> issue (#105) is generated from this catalogue and from the files in
> `public/assets/models/weapons/` and `public/assets/textures/weapons/` by
> `npm run weapons:issue`; do not edit the issue by hand.
>
> Every weapon entry carries its number, its name, its stable slug and a
> one-line role, followed by its `PR:` line, an optional `Status:` line and its
> checklist items:
>
> ```text
> - [ ] **1. Assault rifle** — `assault-rifle` — Modular 30-round assault rifle
>   - PR: #118 (open) — branch `agent/feat/weapons`
>   - [ ] Blockbench model created and editable source saved
> ```
>
> Statuses: `[ ]` to do · `[x]` done and verified. A non-applicable item is
> marked explicitly `N/A` with a justification instead of being ticked.

- Art direction: Semi-realistic pixel
- Scope: 56 individual weapons — model, textures, animations in first and third
  person, integration and in-game verification
- Export format: GLB (`.glb`), source format: Blockbench (`.bbmodel`)
- Preview format: PNG, 256×256 px, rendered from the exported model by
  `node tools/weapons/render-weapon-preview.mjs <slug>`
- Target directories: `public/assets/models/weapons/` and
  `public/assets/textures/weapons/`

## Objective

Produce the complete arsenal of Pixel Siege 3D: **56 individual weapons**, each
with its own 3D model, textures, materials, first-person and third-person
animations, configuration, integration in the render pipeline and in-game
verification. Every weapon is a full, standalone asset delivered in Blockbench
and exported to the format accepted by the project.

This issue is the single production tracker of the arsenal. Structure, rules
and tracking method follow the texture production issue #27, adapted to 3D
weapon assets.

## Reference documents

- `AGENTS.md` and the scoped `AGENTS.md` files: language rules (GitHub, code
  and assets in English; player text in French), naming, validation commands,
  git workflow, `legacy/` remains untouched.
- [docs/asset-pipeline.md](asset-pipeline.md):
  asset directories, `.glb` loading, `AssetManager`, `ModelLoader`,
  `ModelFactory`, `MaterialManager`, animation integration.
- [docs/texture-production-rules.md](texture-production-rules.md):
  art direction, Blockbench-native production, Blockbench MCP access.
- [docs/textures-catalogue.md](textures-catalogue.md):
  texture library the weapons reuse or mirror for their materials.
- Issue #27: texture production tracker, structural reference of this issue.
- `src/game/data/weapons.js`, `src/game/data/rarities.js`,
  `src/game/render/`: gameplay weapon definitions (12 legacy weapons) and the
  rendering layer the arsenal plugs into.

## Art direction

- **Semi-realistic pixel**: stylised realism with a pixel-art rendering
  language, inspired by the visual approach of Call of Duty / Modern Warfare /
  Black Ops and adapted to the graphic language of the game.
- Credible shapes, proportions and details; materials that read as metal,
  polymer, wood, rubber, fabric, paper or liquid; crisp pixel textures
  consistent with the existing texture library; readable volumes and an
  identifiable silhouette.
- No toy or cartoon style: no inflatable weapons, childish proportions,
  exaggerated round shapes, toy colours by default or simplistic plastic.
- Humorous weapons keep an absurd concept but follow the same modelling,
  material and texturing quality as conventional weapons. The humour comes
  from the concept and behaviour, not from a lower-quality look.
- The Blockbench screenshots supplied as a workflow test are **not** an art
  reference. The visual reference is the assets and textures already in the
  repository.
- Same artistic family across the whole arsenal: same proportions philosophy,
  same geometry and finish logic, same quality level, same texture treatment,
  same presentation lighting in previews. No copying of proprietary designs.

## Deliverables for every weapon

1. Individual Blockbench model with its editable source (`.bbmodel`), its
   components and its pivots (magazine, bolt, pump, lever, cylinder, trigger,
   sight elements, projectile parts, specific components).
2. Export in the format accepted by the project (`.glb`, see
   `docs/asset-pipeline.md`) and integration into the asset pipeline.
3. Individual textures (no generic reused texture) respecting the resolution
   and pixel conventions of the project, clean UVs, verified on the model.
4. Materials applied and verified, distinguishing clearly metal, polymer,
   rubber, wood, fabric, paper, liquid, glass and emissive parts.
5. First-person animations (idle, equip, unequip, fire/use, reload, inspect,
   weapon switch, specific ones) with a readable framing and no clipping.
6. Third-person animations of the same asset attached to the character rig,
   visible by other players, without crossing the body, arms or hands.
7. Credible hand and component interactions: the magazine, cartridge, cylinder,
   pump, lever, paper roll or liquid tank is a real manipulable component; no
   disappearing component without visual consistency.
8. Integration and in-game verification: loading, instantiation, rendering,
   materials, scale, orientation, collisions, special behaviour of the weapon,
   no errors in relevant logs.
9. Rarity and visual variants where applicable, without duplicating the whole
   model.
10. Firing effects, triggered at the projectile-release event of the fire clip:
    per-shot recoil, muzzle flash, projectile or tracer, ejected casing when the
    weapon cycles one, impact effect on the surface hit and the shot sound.

## First person and third person

Every weapon is usable and animated in both perspectives. It is the same asset:
adapt rigs, attachment points and animations, never two visually different
weapons. Animations must be triggerable by gameplay, with documented states
and clean transitions between idle, fire, reload and weapon switch. Key events
(fire start, magazine inserted, projectile released, reload end) must be
synchronisable with gameplay events. Where the game systems for animating a
weapon in the hands do not exist yet, document the dependency precisely and
prepare the attachment points; a weapon is not marked integrated until it is
verified in the game.

## Character-based animations (rule since 21/12/2026)

Weapon animations are no longer produced on the weapon alone. Every weapon is
animated **with the character rig**, so that the weapon is held, carried,
handled and manipulated by the character's arms and hands.

- Character: `public/assets/models/character/character-base.glb` (78 bones,
  6 regional meshes, 9 primitives, 6 materials, 7 `pose_hand_*` clips), rig
  documented in `docs/character-rig.md`, shoulder height 0.61 m in
  `docs/character-base.md`.
- Bone chain to animate: `shoulder_*` -> `arm_upper_*` -> `arm_lower_*` ->
  `hand_*` -> finger chains (`f_index_1/2/3_*`, `f_middle_*`, `f_ring_*`,
  `f_pinky_*`, `thumb_1/2/3_*`), using the attachment points
  `weapon_grip_right`, `weapon_grip_left`, `weapon_trigger_right` and the hand
  poses `pose_hand_rest`, `pose_hand_open`, `pose_hand_fist_right`,
  `pose_hand_trigger_grip_right`, `pose_hand_point_right`,
  `pose_hand_handguard_grip_left`, `pose_hand_vertical_foregrip_left`.
- Every animation clip moves the character's arms and hands together with the
  weapon; a clip that only transforms the weapon does not count. Example:
  reload = the left hand grabs the magazine, pulls it out, grabs a fresh one,
  inserts it, then returns to the handguard, synchronised with the recoil and
  the bolt.
- Two versions of every state: first person (`fp_*`) and third person (`tp_*`),
  both driven by the character rig.
- Every character state tied to the weapon must be covered: idle, run/sprint,
  crouch, aim down sights, reload, fire, equip/unequip, jump/fall, plus any
  other posture state listed in `docs/character-rig.md` /
  `docs/character-catalogue.md`.
- Check the skeleton/weapon fit: hand on the grip, index finger on the
  trigger, stock against the shoulder when aiming, no hand/weapon
  interpenetration and no finger clipping through the model.
- The special handling item of each weapon (magazine, cartridge, cylinder,
  pump, lever, paper roll, liquid tank...) keeps its own checklist line, now
  performed by the character's hands.
- If the Blockbench MCP is unavailable (busy instances, expired session,
  hanging `execute_script`), the model and the clips are generated by script
  (like `tools/weapons/export-weapon-glb.mjs`) rather than left aside, and the
  production note records that `check_model` / `analyze_animation` could not
  be run. The MCP is retried at the start of each run.

The clips already delivered for the assault rifle are weapon-only
animations and do not satisfy this rule: they are to be redone with the
character rig.

## Firing effects (rule since 21/12/2026)

A shot is not only an animation clip: every shot must read on screen, both in
first and third person, and be emitted from the weapon's own attachment points.

- Recoil: the `fire` / `fp_fire` / `tp_fire` clips carry the kick of the weapon
  and the cycle of the moving parts (bolt, charging handle, trigger), and the
  character rig follows. The assault rifle source already has it (weapon pulled
  1.15 unit back and 0.24 unit up at 0.05 s, bolt and charging handle cycling,
  trigger pressed). The camera also takes the shot: the per-shot `recoil` value
  of `src/game/data/weapons.js`.
- Muzzle flash: emitted on the `<slug>_muzzle` node kept in the exported `.glb`
  (present on the assault rifle), a short emissive flash plus its light.
- Projectile or tracer: hitscan weapons show a tracer from the muzzle to the
  impact point, `rocket` and the other projectile weapons use their own
  projectile asset with its flight clip.
- Ejected casing where the weapon cycles one, and an impact effect on the
  surface hit (bullet-impacts and sparks textures of the texture library).
- Shot sound from the `sfx` family of the weapon definition.

Current state (21/12/2026): none of the firing effects exist yet in the new
game code (`src/game`). There is no combat or weapon runtime, so nothing emits
a muzzle flash, a tracer, a casing, an impact effect or a camera recoil:
`docs/TASK_08_WEAPONS_COMBAT.txt` is still to do. The `recoil` values sit in
`src/game/data/weapons.js`, `ParticlePool` exists in
`src/game/render/particle-pool.js` but no gameplay code uses it yet. The legacy
game (`legacy/pixel-siege-3d.html`) is the only reference: `tryFire` applies
the camera recoil (`P.recoil`, `P.pitch`), spawns three muzzle particles and a
gun kick, `spawnBeam` draws the tracers, impacts spark, `SFX.shoot` plays the
sound; the legacy has no muzzle flash mesh or light and no ejected casing, so
those two are new work on top of the legacy behaviour.

## Rarity and visual variants

Rarities follow the existing system in `src/game/data/rarities.js`: common
(commun), uncommon (peu commun), rare, epic (épique), legendary (légendaire).
Rarity changes materials, colours, patterns, finishes and possibly visual
effects, never the 3D model duplication, never a flat tint on the whole weapon
and never gameplay stats. If the game data does not distinguish rarities on an
asset yet, the variant support is prepared without inventing balance changes.

## Special cases

- **Toilet paper launcher**: roll projectile that unrolls in flight, unrolling
  animation, wrap effect on collision, paper variants applied to the roll, the
  projectile, the unrolled paper and the wrap; paper resources shared with the
  toilet paper roller.
- **Toilet paper roller**: separate weapon with its own model, roll, winding
  mechanism and winding animation; paper strips visible on the target;
  materials shared with the launcher. Paper variants: common white, uncommon
  pink, rare and epic distinct finishes, legendary gold.
- **Sauce launcher**: single weapon model, configurable sauce selection
  (cheese, ketchup, mayonnaise, mustard, barbecue, hot sauce, green sauce and
  any future sauce) driving projectile colour, material, impact appearance and
  effects; extensible without redoing the model. Each sauce carries its own
  on-hit effect: hot sauce applies burn damage over time (heat/chilli) to hit
  enemies; green sauce makes monsters passive for 2s (single-player only, no
  effect on players until multiplayer exists); cheese sauce slows enemies
  (sticky slow, similar to a cobweb); ketchup splashes over a small area and
  also hits close neighbours; mustard slows less strongly but for longer;
  mayonnaise makes the target slip (reduced accuracy); barbecue releases a
  small smoke cloud that hinders aiming.
- **Ketchup launcher**: own weapon model, may reuse technical liquid, projectile,
  impact and particle resources of the sauce launcher, never confused with it.
- **Duck launcher**: independent duck model, launch animation, coherent
  trajectory and rotation, collision reaction, duck stays visible on the
  ground for a configurable lifetime, simultaneous count limit and clean
  removal when lifetime ends or the limit is exceeded.
- **Magazine-fed, belted, pump, bolt, cylinder and launcher weapons**: dedicated
  handling animation checkout in each checklist entry.

## Production workflow: strictly one weapon at a time

Order: preparation, modelling, textures and materials, animations, integration,
verification, validation. Never produce several weapons in parallel, never
produce spritesheets or weapon grids, never group several weapons in one model
or one image, never replace a weapon by an icon or a plane.

A weapon is ticked as complete only when every applicable checklist item is
ticked and verified. A non-applicable sub-item is marked explicitly `N/A` with
a justification, never ticked as if the deliverable existed. Never tick on
the mere existence of a file.

## Pull request tracking

All weapons share one single branch `agent/feat/weapons` and one single pull
request to `main`, reused from run to run: never open a separate branch or pull
request per weapon, and never push a weapon straight to `main`. A weapon
produced by the hourly run is committed on `agent/feat/weapons` and
accumulates in that same pull request, whose title and description are updated
after every weapon. Every weapon entry below carries a `PR:` line right under
its title: the line stays `none yet` until the weapon is delivered in the
shared pull request, then it is updated with the pull request link and its
state (`open`, `merged`, `closed`) and the shared branch name. A weapon worked
on outside the hourly run records its own branch on the same line while it is
not part of the shared pull request. The `PR:` line is updated in the same run
that pushes the weapon, never left stale. A weapon paused at the owner's
request carries a `Status: **paused**` line under its `PR:` line and is not
resumed by any run until the owner asks for it.

## Completion criteria for a weapon

Every applicable point: individual model created and Blockbench source kept;
export produced; silhouette and proportions in line with the art direction;
textures created; materials applied and verified; UVs and textures checked;
moving parts and pivots configured; applicable animations created; first
person verified; third person verified; hand and component interactions
verified; transitions and animation events verified; visual variants working
according to the weapon scope; in-game loading and integration verified; no
undocumented blocking problem; issue and catalogue updated.

## Global completion criteria

All 56 weapons present; every weapon has its model, textures and applicable
animations; every weapon tested in first and third person; art conventions
respected across the arsenal; rarity variants and configurable materials
working; toilet paper, sauce and duck special cases implemented; resources
integrated in the render pipeline; the catalogue and this issue reflect the
real production state; no asset declared complete on the mere basis of its
presence on disk.

## Asset layout

Following `docs/asset-pipeline.md` and `docs/weapons-production-rules.md`, the
layout of every weapon is:

- export: `public/assets/models/weapons/<slug>.glb`
- Blockbench source: `public/assets/models/weapons/sources/<slug>.bbmodel`
- weapon textures: `public/assets/textures/weapons/<slug>/<slug>.png`, plus one
  atlas per rarity variant (`<slug>-<rarity>.png`) when the weapon carries
  variant materials
- preview: `public/assets/models/weapons/previews/<slug>.png`, 256×256 px PNG
  rendered from the exported `.glb` with
  `node tools/weapons/render-weapon-preview.mjs <slug>`
- generated metadata: `public/assets/models/weapons/manifest.json`
- naming: English, kebab-case, ASCII, stable slug shown in each entry below

The tracking issue shows one row per weapon with its preview, its name and
slug, its status, its role, its pull request and its checklist progress, then
the detailed checklist of the weapon in a collapsible block.

## Progress

| Section                             | Done | Weapons | Checklist | Progress |
| ----------------------------------- | ---- | ------- | --------- | -------- |
| A. Assault rifles and battle rifles | 0/5  | 5       | 0 / 50    | 0.0%     |
| B. Compact machine guns             | 0/3  | 3       | 0 / 30    | 0.0%     |
| C. Shotguns                         | 0/4  | 4       | 0 / 40    | 0.0%     |
| D. Sniper rifles                    | 0/4  | 4       | 0 / 40    | 0.0%     |
| E. Machine guns                     | 0/3  | 3       | 0 / 30    | 0.0%     |
| F. Pistols and revolvers            | 0/5  | 5       | 0 / 50    | 0.0%     |
| G. Heavy weapons                    | 0/5  | 5       | 0 / 50    | 0.0%     |
| H. Melee weapons                    | 0/2  | 2       | 0 / 18    | 0.0%     |
| I. Explosives and projectiles       | 0/7  | 7       | 0 / 70    | 0.0%     |
| J. Humorous and special weapons     | 0/18 | 18      | 4 / 193   | 0.0%     |

## A. Assault rifles and battle rifles

- [ ] **1. Assault rifle** — `assault-rifle` — Modular 30-round assault rifle, the baseline automatic primary
  - PR: #118 (open) — branch `agent/feat/weapons`; character-rig animations delivered and wired to the game: 24 `fp_*`/`tp_*` clips in `public/assets/models/weapons/assault-rifle.glb` (rigVersion 1, arms/hands region meshes) played by `src/game/render/weapon-animation.js` and `src/game/render/weapon-view.js`, built by `Game` (`weaponView`, `weaponState`, `playWeaponAction`) while `PlayerCharacterView` hides its own arms, with unit and integration tests (`weapon-animation.test.js`, `weapon-view.test.js`, `game-run.test.js`, `character-view.test.js`); weapon glb paths registered in `ASSET_PATHS`; `check_model` / `analyze_animation` in Blockbench and in-game verification still pending (Blockbench MCP unreachable, no combat runtime: TASK 08), firing effects (camera recoil, muzzle flash, tracer, casing, impact) pending, only the `fire` clip kick and the `<slug>_muzzle` node are ready; rigged bbmodel rest pose set on the High Ready hold (first frame of `tp_idle`) with all clips rebased on it; `weapon-assault-rifle.test.js` (6 tests), `check_model` audit in `docs/weapons-blockbench-audit.md`, `analyze_animation` and in-game verification still pending
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **2. Heavy assault rifle** — `heavy-assault-rifle` — Heavier assault rifle with a larger magazine, more recoil and slower handling
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon-only source (104 cubes, 18 groups, 12 linear weapon clips), 5 atlases with the brass casing swatch, materials (`casing_shell` in `metal`), `ejected_casing` group and brass casing ejected on the `fire` clips, rigged glb (character-base rigVersion 1, weaponScale 0.05, 24 `fp_*`/`tp_*` clips, 99 nodes, 19 meshes) and `heavy-assault-rifle-rigged.bbmodel` regenerated on 22/12 from the new source, 256 preview re-rendered, tests (`weapon-heavy-assault-rifle.test.js`, `weapon-assets.test.js`, `weapon-ejected-casing.test.js`); exporter reports 4 `tp_reload` left-arm reach warnings (max 0.512 m); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **3. Burst rifle** — `burst-rifle` — Assault rifle firing controlled bursts
  - PR: #118 (open) — branch `agent/feat/weapons`; model, textures, materials and 24 character-rig clips delivered, nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **4. Battle rifle** — `battle-rifle` — Full-power semi-automatic rifle for accurate long-range shots
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (112 cubes), 5 atlases, materials, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **5. Tactical carbine** — `tactical-carbine` — Short, light carbine with quick handling for close quarters
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (118 cubes), 5 atlases, materials, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified

## B. Compact machine guns

- [ ] **6. Compact machine gun** — `compact-machine-gun` — Light machine gun with a high fire rate and a small magazine
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (123 cubes), 5 atlases, materials, folded bipod and carry handle, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **7. High-capacity machine gun** — `high-capacity-machine-gun` — Machine gun built around an oversized magazine for sustained fire
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (129 cubes), 5 atlases, materials, oversized box magazine with visible brass rounds, carry handle, long heavy barrel with folded bipod, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **8. Suppressed machine gun** — `suppressed-machine-gun` — Machine gun whose suppressor keeps shots quiet and the muzzle flash small
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (139 cubes), 5 atlases, materials, long integral suppressor with a fabric heat wrap, folded bipod, carry handle and visible brass rounds, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified

## C. Shotguns

- [ ] **9. Shotgun** — `shotgun` — Pump-action shotgun firing a spread of pellets
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (107 cubes), 5 atlases, materials, pump-action shotgun with tube magazine, ribbed pump fore-end, shell side saddle, pistol grip stock and ghost ring sights, ejected red shell on the fire clips, pump and bolt slide on the fire and reload clips and rack on the inspect (1.85-2.14 s) and equip (0.22-0.44 s) clips on the character-rig left-hand schedule, reload shell loading (carrier drops 3.05 u into the loading port, trigger press at 2.42-2.60 s, root dip 0.45-2.05 s), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Pump action and shell loading animation verified
- [ ] **10. Double-barrel shotgun** — `double-barrel-shotgun` — Break-open two-shot shotgun: heavy close-range burst, slow reload
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (106 cubes), 5 atlases, materials (blued steel, dark painted receiver, walnut furniture, red shells, emissive sights), side-by-side break-open double-barrel with rib, dual triggers, top-tang opening lever, chambered shells and extractor, side saddle, ejected red shell on the fire clips, break-open barrel and shell rotation on the reload, inspect and equip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Break-open reload animation verified
- [ ] **11. Semi-automatic shotgun** — `semi-automatic-shotgun` — Magazine-fed shotgun firing as fast as the trigger is pulled
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (136 cubes), 5 atlases, materials (slate painted receiver, blued steel, black polymer furniture, red shells, amber sights), gas-operated semi-automatic shotgun with vented rib barrel, gas cylinder and twin action rods, extended tube magazine under the barrel, ambidextrous charging handle and bolt carrier cycling on the fire, equip and inspect clips, shell-by-shell carrier loading on the reload clip, ghost-ring rear sight and winged front bead, collapsible stock on buffer tube, four-shell side saddle, ejected red shell on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Shell-by-shell loading animation verified
- [ ] **12. Automatic shotgun** — `automatic-shotgun` — Full-auto shotgun fed by a drum magazine
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (169 cubes), 5 atlases, materials (olive-drab painted receiver, blued steel, black polymer furniture, red shells, amber auto indicator), full-auto drum-fed shotgun with perforated heat-shield barrel, vertical foregrip, ghost-ring sights, auto selector with emissive AUTO mark, ambidextrous charging handle and bolt carrier cycling on the fire, equip, inspect and reload clips, 22-cube drum magazine dropping out of the mag well and reseating on the reload clip and ratcheting on the fire clip, ejected red shell on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified

## D. Sniper rifles

- [ ] **13. Semi-automatic sniper rifle** — `semi-automatic-sniper-rifle` — Scoped semi-automatic sniper rifle for mid and long range
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (132 cubes), 5 atlases, materials (dark green painted receiver, blued steel, black polymer stock, brass, blue emissive lenses), scoped semi-automatic precision rifle with magnified telescopic sight (objective bell, eyepiece, three turrets, blue coated lenses), fluted match barrel with muzzle brake, free-float vented handguard, adjustable cheek riser stock, box magazine removed and reseated on the reload clip, right-side charging handle and bolt carrier cycling on the fire, equip, inspect and reload clips, ejected brass case on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **14. Bolt-action rifle** — `bolt-action-rifle` — Bolt-action rifle with high single-shot damage and a slow bolt cycle
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (98 cubes), 5 atlases, materials (blued steel, walnut wood, black polymer, rubber, brass, amber emissive sights), classic bolt-action rifle with a walnut full stock and handguard, blued receiver with a weaver rail, tangent rear sight and hooded front sight, bolt with locking lug, shroud and bent bolt handle, internal box magazine with a brass round, trigger guard and flag safety, cartridge trap and sling swivels; bolt handle lifted and the bolt pulled back, pushed forward and locked down on the reload, fire, equip and inspect clips, box magazine removed and reseated on the reload clip, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Bolt cycle animation verified
- [ ] **15. Anti-materiel rifle** — `anti-materiel-rifle` — Heavy anti-materiel rifle with a scope and a bipod
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (152 cubes), 5 atlases, materials (olive drab painted steel, blued steel, black polymer, rubber, brass, coated blue optic lenses, amber emissive turret mark), heavy anti-materiel rifle with a long painted handguard over the barrel, blued receiver with a weaver rail and large box magazine, scope on two rings with three turrets and sunshades over both lenses, fluted free-floating barrel, three-baffle muzzle brake with gas ports, folding bipod, polymer stock with adjustable cheek riser, rubber butt pad and rear monopod, straight-pull bolt and charging handle, bolt handle lifted and the bolt pulled back, pushed forward and locked down on the reload, fire, equip and inspect clips, box magazine removed and reseated on the reload clip, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **16. Heavy sniper rifle** — `heavy-sniper-rifle` — Heavy scoped sniper rifle: maximum precision damage, very slow to handle
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (160 cubes), 5 atlases, materials (charcoal painted chassis, blued steel, black polymer, rubber, brass, coated blue optic lenses, amber emissive turret mark), heavy scoped sniper rifle with a long painted chassis and free-float handguard over a fluted heavy barrel, blued receiver with a weaver rail and large box magazine, oversized scope on two rings with three turrets, a sunshade over the objective lens, bubble level, big four-baffle muzzle brake with gas ports, folding bipod, polymer stock with adjustable cheek riser, rubber butt pad and rear monopod, bolt handle lifted and the bolt pulled back, pushed forward and locked down on the reload, fire, equip and inspect clips, box magazine removed and reseated on the reload clip, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id, registration in `ASSET_PATHS` (`models/weapons/heavy-sniper-rifle.glb`) and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified

## E. Machine guns

- [ ] **17. High-rate machine gun** — `high-rate-machine-gun` — Machine gun built for volume of fire, wider spread
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (147 cubes, 18 groups), 5 atlases, materials (charcoal painted-metal with orange high-rate hazard accents, blued steel with heat-tinted barrel shroud/gas block/muzzle, polymer, rubber, brass, amber emissive rate-gauge and sight dots), high-rate machine gun with a long painted handguard and three pairs of cooling vents, finned cooling jacket over the barrel, gas block with regulator, three-chamber compensator with vertical ports, oversized box-drum magazine, carry handle, top rail, iron sights and folding bipod, box magazine removed and reseated on the reload clip, bolt and charging handle cycled on fire, reload, equip and inspect clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview and materials json delivered; asset id `WEAPON_HIGH_RATE_MACHINE_GUN` and `ASSET_PATHS` entry, `weapon-high-rate-machine-gun.test.js` (6 tests), ejected-casing entry (casing inside `receiver_body`, duplicate zero-rotation casing key removed at 0.035 s on the fire clip, rigged bbmodel + glb re-exported, 0 warning) and manifest/issue sync delivered; Blockbench `check_model`/`analyze_animation` and in-game verification still pending
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **18. Belt-fed machine gun** — `belt-fed-machine-gun` — Belt-fed machine gun with a long ammo belt and a long reload
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (159 cubes), 5 atlases, materials (olive-drab ammo box, brass belt rounds, metal links), hinged feed cover, ammo box + belt on the magazine group, long barrel with cooling jacket and bipod, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id, registration in `ASSET_PATHS` (`models/weapons/belt-fed-machine-gun.glb`) and tests delivered; nothing verified in Blockbench or in game yet, z-fighting manual pass (check_model coplanar_overlap: 28 proud + 38 flush pairs pushed out to 0.06 u, receiver right side re-layered one depth per part, belt links nested inside their rounds, trigger guard inset; offline replica 85 -> 0 flagged pairs, `docs/weapons-blockbench-audit.md`, `weapon-belt-fed-machine-gun.test.js` 5 tests)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Ammo belt or ammo box feed animation verified
- [ ] **19. Heavy machine gun** — `heavy-machine-gun` — Heavy machine gun on a bipod: high damage, heavy movement penalty
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (158 cubes, 18 groups), 5 atlases 128x128 (gunmetal painted steel with tan heat shield and ammo box, blued steel, polymer, rubber, brass, amber emissive), materials rules, heavy machine gun with slab-sided reinforced receiver, hinged feed cover, ladder rear sight and winged front post, perforated cooling jacket with barrel change handle, thick long barrel with gas regulator, large three-port muzzle brake, heavy bipod, slung ribbed ammo box with a brass belt, hinged feed cover opened and ammo box dropped and reseated on the reload clip, bolt and charging handle cycled on fire, reload, equip and inspect clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id, registration in `ASSET_PATHS` (`models/weapons/heavy-machine-gun.glb`) and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Ammo belt or ammo box feed animation verified

## F. Pistols and revolvers

- [ ] **20. Pistol** — `pistol` — Standard semi-automatic sidearm
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (74 cubes, 14 groups), 5 atlases, materials (charcoal painted frame, blued steel slide and barrel, black polymer grip, rubber accents, brass, amber emissive sights and fire selector mark), semi-automatic sidearm with blued slide and rear serrations, threaded barrel and muzzle crown, recoil guide rod, dust cover with four-slot accessory rail, polymer grip with rubber side panels and backstrap, trigger guard and trigger blade, ghost-ring rear sight and front blade, slide racker charging handle, box magazine removed and reseated on the reload clip, slide and charging handle cycled on fire, reload, inspect, equip and unequip clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, z-fighting manual pass (check_model coplanar_overlap: 29 proud + 11 flush pairs pushed out to 0.06 u, stacked grip segments butted, decals parked inside their body; offline replica 43 -> 1 buried pair, `docs/weapons-blockbench-audit.md`, `weapon-pistol.test.js` 5 tests)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **21. Semi-automatic pistol** — `semi-automatic-pistol` — Faster-cycling semi-automatic sidearm
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (82 cubes, 14 groups), 5 atlases 128x128 (burnt-bronze painted slide and compensator, dark steel, black polymer frame, rubber, brass, amber emissive fiber-optic sights), materials rules, compensated polymer-framed pistol with lightened slide, ported compensator, flared magwell, extended magazine with flared basepad, ejection port and extractor, ambidextrous safety, slide stop and mag release, rear racking blocks, slide cycled on the fire, reload, equip and inspect clips, magazine dropped and reseated on the reload clip, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and materials json delivered; `weapon-semi-automatic-pistol.test.js` (6 tests) and ejected-casing entry (casing inside `slide_body`, the slide cube holding the casing) added; Blockbench `check_model`/`analyze_animation` and in-game verification still pending
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **22. Magnum revolver** — `magnum-revolver` — Six-shot revolver: heavy damage per round, slow reload
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (96 cubes, 15 groups), 5 atlases 128x128 (blued painted frame and ventilated-rib barrel, polished steel six-shot cylinder and crane, walnut grip panels, rubber backstrap and grooves, brass medallions and cartridge noses, amber/red emissive sight inserts), materials rules, six-shot magnum revolver with a full underlug over the ejector rod, fluted cylinder with six chambers and brass round noses, crane-swing cylinder and ejector rod stroke on the reload, hammer cocks and drops and the cylinder advances on the fire, cylinder latch worked by the left hand on equip/reload/inspect, semi-adjustable rear sight and red ramp front sight, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Cylinder handling animation (open, extract, load, close) verified
- [ ] **23. Double pistol** — `double-pistol` — Pair of pistols fired in alternating shots
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (145 cubes), 5 atlases 128x128 (navy painted slide and muzzle, blued steel, black polymer, rubber, brass medallions and trigger, amber emissive sight dots), materials rules, akimbo pair of matched pistols with mirrored steel frame, slide with top rib and rear serrations, twin rear slide rackers, ported muzzle, railed dust cover, brass-trigger trigger guard, polymer grip (the offhand grip is the `support_grip` anchor), box magazines, box magazine pair removed and reseated on the reload clip, both slides and charging handles cycled on the fire, reload, equip and inspect clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id, materials json and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified
- [ ] **24. Compact pistol** — `compact-pistol` — Small, fast-handling backup pistol
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (73 cubes, 13 groups), 5 atlases 128x128 (blue-steel slide, dark polymer subcompact frame, bright steel controls and barrel, black rubber grip panels and serrations, brass casing, green tritium emissive sights), materials rules, subcompact polymer-framed pistol with short slide, ramped low-profile sights, accessory rail, finger-rest extended magazine reaching y -1.86, magazine dropped to y -4.86 on reload, slide and charging handle cycled on fire, reload, inspect and equip clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and materials json delivered; nothing verified in Blockbench or in game yet, z-fighting manual pass (check_model coplanar_overlap: 23 proud + 7 flush pairs pushed out to 0.06 u, grip stack butted, ribs and top round parked inside their body; offline replica 54 -> 13 buried pairs, `docs/weapons-blockbench-audit.md`, `weapon-compact-pistol.test.js` 5 tests)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Detachable magazine animation (remove, grab, insert) verified

## G. Heavy weapons

- [ ] **25. Rocket launcher** — `rocket-launcher` — Shoulder rocket launcher with explosive splash damage
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (83 cubes, 12 groups), 5 atlases 128x128 (olive-drab painted steel launch tube, blued steel rings and venturi, walnut forend, dark polymer pistol grip and charging knob, rubber grip panels and vents, brass launch cartridge and rocket band, amber emissive sights), materials rules, shoulder-fired rocket launcher with front muzzle bell, vented wooden handguard, trigger group, flip-up iron sights, rear venturi bell and a tail-loading rocket (rocket pulled from the venturi and reseated once on the reload clip, breech block and charging handle cycled on fire, reload, inspect and equip clips, ejected brass launch cartridge on the fire clips), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and materials json delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Rocket reload animation verified
- [ ] **26. Rotary grenade launcher** — `rotary-grenade-launcher` — Revolving drum grenade launcher, one grenade per chamber
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (108 cubes, 15 groups), 5 atlases 128x128 (olive-drab painted steel, blued steel, black polymer, rubber, brass grenade rounds, orange hazard band and index mark, amber emissive sight dots), materials rules, six-chamber rotary drum carried by the magazine group (octagonal drum slabs, hubs, axis, six chamber bores with brass grenade rounds) ratcheting on the fire, reload and inspect clips and dropped and reseated on the reload clip, bolt and charging handle cycled on fire, reload, equip and inspect clips, open front frame with short barrel, muzzle bell and bore, ribbed handguard under the frame, ghost-ring rear sight and winged front post, skeleton stock with rubber butt pad, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Drum handling animation verified
- [ ] **27. Flamethrower** — `flamethrower` — Fuel-tank sprayer projecting a short-range flame stream
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (100 cubes, 12 groups), 5 atlases 128x128 (olive-drab painted steel with brass fittings, blued steel barrel and nozzle, black polymer fore-end and grip, rubber hoses, amber emissive pilot light, pressure gauge and sight dots), materials rules, fuel canister (removable magazine group) with brass valve and hose stub, ribbed heat-shield handguard, perforated barrel shroud, igniter lever (charging_handle) and fuel valve spool (bolt) cycling on the fire, reload, inspect and equip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Fuel tank handling and refuel animation verified
- [ ] **28. Energy weapon** — `energy-weapon` — Energy weapon powered by rechargeable energy cells
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (119 cubes, 12 groups), 5 atlases 128x128 (slate-blue painted casing, steel rails and coils, brass accelerator coils and contacts, black polymer furniture, rubber ribs, cyan emissive plasma core windows and coil glows), materials rules, pulse rifle with glowing side core windows and charge-level gauge, four-brass-coil accelerator barrel with emissive coil glows, vented handguard with energy conduit, holo rear sight and winged front post, pronged emitter muzzle with cyan lens and bore, removable rechargeable energy cell (magazine group) with emissive charge windows and brass contacts swapped on the reload clip, plasma chamber spool (bolt) and charging handle cycled on fire, reload, inspect and equip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview and materials json delivered; asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Energy cell handling and recharge animation verified
- [ ] **29. Minigun** — `minigun` — Spinning multi-barrel minigun with a very high fire rate
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (164 cubes, 16 groups), 5 atlases 128x128 (olive-drab painted housing and ammo box, blued steel barrels, plates and clamps, brass cartridges, belt rounds, muzzle collars and hub, black polymer chute and fore-end panels, rubber spade-grip bar and ribs, amber emissive status light and sight dots), materials rules, six-barrel cluster with roller clamps and index mark (spinning 1080 degrees on the fire clip, 360 on inspect), shroud housing with fore-end panels and bottom rail, raid rear aperture sight and front ring sight, top carry handle and feed cover, removable ammo box with belt chute (magazine group dropped to y -3.96 on the reload clip), spade grips, drive bolt and cocking handle cycled on fire, reload, inspect and equip clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id, materials json and ejected-casing entry delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Ammo belt or ammo box feed animation verified

## H. Melee weapons

- [ ] **30. Knife** — `knife` — Melee knife: fast swing, short reach
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (51 cubes, 6 groups), 5 atlases 128x128 (satin steel blade flats, bright steel edge bevel and clip point, blued steel guard core and fuller grooves, dark bronze painted crossguard and pommel cap, black polymer handle core, rubber grip scales and ribs, brass rivets, guard pins and lanyard ring), materials rules, fixed-blade tactical knife with clip-point blade, stepped tip, bright edge bevel, fuller grooves, five spine serrations and a crossguard, ribbed rubber handle scales on a polymer core with brass rivets, sliding guard latch (`charging_handle` group, pushed back on the reload, inspect and equip clips), screw-off pommel cap with lanyard ring (`magazine` group, pulled out and reseated on the reload clip), diagonal slash driven by the weapon root track on the fire clip and raised/ lowered on the equip and unequip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (melee weapon, N/A); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
- [ ] **31. Baseball bat** — `baseball-bat` — Melee baseball bat: slower swing, wider knockback
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (84 cubes, 6 groups), 5 atlases 128x128 (pale ash barrel, walnut-stained taper and knob, burned pine-tar brand ring, steel batting weight, dark painted end plug and brand plate, brass ring/pins, black rubber grip tape), materials rules, two-tone wooden baseball bat with octagonal barrel, burned brand ring and brand plate, taped handle with ribs, flared knob, sliding steel batting weight donut (`charging_handle` group, slid along the taper on the reload, inspect and equip clips), threaded end plug with brass ring (`magazine` group, pulled out and reseated on the reload clip), wide horizontal swing driven by the root track on the fire clip and raised/lowered on the equip and unequip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and materials json delivered; no ejected casing (melee weapon, N/A); `weapon-baseball-bat.test.js` (6 tests) and `weapons:issue` sync delivered; Blockbench `check_model`/`analyze_animation` and in-game verification pending
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable

## I. Explosives and projectiles

- [ ] **32. Explosive grenade launcher** — `explosive-grenade-launcher` — Single-shot grenade launcher with a larger blast
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (91 cubes, 14 groups), 5 atlases, materials (coyote painted receiver, blued steel barrel, walnut wood stock and fore-end, polymer grip, rubber accents, hazard-orange warning band, brass 40 mm round, amber emissive sights), single-shot break-open 40 mm launcher with a wooden shoulder stock, hinged barrel and fore-end tipping open on the reload and the inspect clips, 40 mm grenade round removed and reseated on the reload clip, breech opening lever and breech block cycled on the reload, fire, equip and inspect clips, ejected brass casing on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; breech loading, check_model/analyze_animation in Blockbench and in-game verification still pending
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Breech loading animation verified
- [ ] **33. Smoke grenade** — `smoke-grenade` — Thrown smoke grenade that conceals an area
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (54 cubes, 6 groups), 5 atlases 128x128 (olive-drab painted canister, blued steel fuze neck, collar and base rim, dark polymer vents, label bands and grip panels, black rubber rib rings and collar knurling, brass pull pin and pull ring, orange emissive fuze indicator band, striker dot and label badge), materials rules, M18-style smoke canister with octagonal tube, rib rings, cream label bands and an orange smoke badge, knurled steel collar, fuze head with four smoke vent ports and orange indicator band, striker post with glowing primer dot, steel base cap with polymer plate and hub (`magazine` group, kicked out and reseated on the fire and reload clips), hinged safety lever (spoon) plus brass pull pin and pull ring (`charging_handle` group, blown off on the fire clip and re-pinned on the reload, inspect and equip clips), throw driven by the weapon root track on the fire clip, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (thrown grenade, N/A); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] World behaviour (fuse, smoke, flash, fire, stick) verified
- [ ] **34. Flashbang** — `flashbang` — Thrown flashbang that blinds enemies near the impact
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (64 cubes, 6 groups), 5 atlases 128x128 (light titanium grey painted body, dark blued steel collar/head/cap, black polymer flash ports, dark rubber rib rings and knurl, brass pull pin and ring, cream label band, orange emissive hazard band, port slits, badge and primer dot), materials rules, M84-style stun canister with octagonal body, two rows of four flash ports with glowing centre slits, cream identification band and hazard badge, knurled steel collar, fuze head with emissive hazard band and striker post, screw-on base cap with hub (`magazine` group, kicked out and reseated on the fire and reload clips), hinged safety lever (spoon) plus brass pull pin and pull ring (`charging_handle` group, blown off on the fire clip and re-pinned on the reload, inspect and equip clips), throw driven by the weapon root track on the fire clip, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (thrown grenade, N/A); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] World behaviour (fuse, smoke, flash, fire, stick) verified
- [ ] **35. Molotov cocktail** — `molotov-cocktail` — Thrown bottle that ignites a fire area on impact
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (52 cubes, 5 groups), 5 atlases 128x128 (clear glass body, shoulder and neck, dark glass ridges, lip and base, amber fuel body and surface line, aged paper label with red print band, ink stamp and badge, brass crown cap over the mouth, woven rag collar, knot and tail with scorched ends, orange emissive ember tip and core), materials rules (glass, liquid, label, fabric, brass, emissive), 0.5 L molotov bottle with an octagonal glass body, shouldered neck, paper label, brass crown cap and a burning rag wick tied around the neck (`magazine` group = crown cap, pulled off forward and reseated on the reload clip, popped on the fire clip and twisted on the inspect clip; `charging_handle` group = rag collar, knot and ember tail, tugged on the reload, inspect and equip clips and whipped on the fire clip), throw arc driven by the weapon root track on the fire clip and raised/lowered on the equip and unequip clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (thrown bottle, N/A); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] World behaviour (fuse, smoke, flash, fire, stick) verified
- [ ] **36. Sticky bomb** — `sticky-bomb` — Thrown bomb that sticks to what it touches, then explodes
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (83 cubes, 6 groups), 5 atlases 128x128 (olive-drab painted fuze head and butt cap, blued steel fuze base collar, polymer fuze collar, rubber tape wraps and hub ring, brass pull pin, pull ring and lanyard eye, walnut wooden handle, cream cloth label band, orange emissive hazard band, striker dot and label badge, sticky ochre adhesive coating), materials rules, No. 74-style sticky bomb: low-poly glass sphere wrapped in a sticky adhesive goo coating with drips, metal strapping hoop and cream identification band with hazard badge, wooden grip handle with three rubber tape wraps and a steel neck ferrule, fuze head on top of the sphere with a hazard band, striker post and glowing primer dot (`fuze` group), hinged safety lever (spoon) running over the sphere back plus brass pull pin and pull ring (`charging_handle` group, blown off on the fire clip and re-pinned on the reload, inspect and equip clips), butt cap with lanyard eye (`magazine` group, kicked out and reseated on the fire and reload clips), throw driven by the weapon root track on the fire clip, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (thrown bomb, N/A); nothing verified in Blockbench or in game yet, z-fighting manual pass (check_model coplanar_overlap: 20 proud + 34 flush pairs removed — goo sphere cross slabs and cores stepped, handle cross re-cut, fuze and lever joints separated; offline replica 60 -> 10 buried pairs, `docs/weapons-blockbench-audit.md`, `weapon-sticky-bomb.test.js` 5 tests)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] World behaviour (fuse, smoke, flash, fire, stick) verified
- [ ] **37. Remote explosive** — `remote-explosive` — Placed explosive detonated remotely
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (84 cubes, 6 groups), 5 atlases 128x128 (pale grey C4 putty charge blocks, olive-drab painted receiver base, handle neck and butt, dark charcoal polymer receiver, handle and power cell, near-black rubber grip ribs, battery ribs and antenna tip, blued steel buckle, lever, antenna base and rod, brass safety pin, pull ring and battery contacts, cream warning label sheets and receiver plate, orange emissive status LEDs, hazard badge and power LED, red firing wire and det cord coil, khaki webbing straps), materials rules, satchel demolition charge: two stacked C4 blocks strapped with two webbing bands and a steel buckle, cream warning label with glowing hazard badge on the top face and left flank, firing wire running down the front face and a det cord coil on the right shoulder, receiver/detonator module on top (`fuze` group: mounting plate, keypad with four keys, three status LEDs, cream plate, whip antenna with base collar and rubber tip, wire plugs), polymer carry handle with steel neck, rubber ribs and butt (`grip` group), power cell at the rear of the handle with brass contacts and power LED (`magazine` group, kicked out and reseated on the fire and reload clips), arming lever and brass safety pin with pull ring on the receiver back (`charging_handle` group, flipped on the fire clip and pulled on the reload, inspect and equip clips), detonation kick driven by the weapon root track on the fire clip, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (placed charge, N/A); remote detonation behaviour not implemented in game yet, nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Remote detonation behaviour verified
- [ ] **38. Shuriken** — `shuriken` — Thrown shuriken: fast and silent
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (77 cubes, 6 groups: shuriken, blade, handguard, grip, magazine weighted core plug, charging_handle slide lock), 5 atlases 128×128 (base + uncommon/rare/epic/legendary HSV variants), materials (steel, steel-edge, metal, painted-metal, polymer, rubber, brass), rigged glb (character-base rigVersion 1, weaponScale 0.05, 24 `fp_*`/`tp_*` clips, 0 IK warning), rigged bbmodel companion, 256 preview, asset id `WEAPON_SHURIKEN` and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Throw animation and flight behaviour verified

## J. Humorous and special weapons

- [ ] **39. Toilet paper launcher** — `toilet-paper-launcher` — Launcher firing a paper roll that unrolls in flight and wraps the target
  - PR: none yet — WIP on branch `agent/feat/weapon-toilet-paper-launcher` (commit cc6d4e7: model rebuilt clean on 85 cubes / 15 groups with a 128x128 atlas, 5 rarity paper atlases, 11 clips `idle/equip/unequip/fire/reload/inspect` + `tp_*` in source and `.glb`, roll projectile source + `.glb` with `spin/unroll/wrap` clips and its 5 rarity atlases, `ASSET_IDS.WEAPON_TOILET_PAPER_LAUNCHER` / `WEAPON_TOILET_PAPER_ROLL` registered, `docs/weapons-production-rules.md`; tests, lint and format green. Not verified in Blockbench/game yet, no gameplay animation system to drive the clips)
  - [x] Blockbench model created and editable source saved
  - [x] Model exported and integrated
  - [x] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [x] Toilet paper roll projectile model created
  - [ ] Roll unrolling animation in flight verified
  - [ ] Roll paper variant system (common to legendary) applied to the roll, the projectile, the unrolled paper and the wrap effect
  - [ ] Collision and wrapping effect verified
- [ ] **40. Toilet paper roller** — `toilet-paper-roller` — Winding roller that wraps paper strips around the target
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (98 cubes, 9 groups), 5 atlases 128x128 (sage-teal painted chassis and motor head, dark polymer furniture, rubber ribs and drum tread, blued steel axle/fork hardware, brass axle nuts and motor ring, white paper roll with blue print band, cardboard core, emissive green and amber status LEDs), materials rules, motorised toilet-paper holder: pistol grip with rubber ribs, trigger guard and trigger, chassis with vented side panels and accent stripes, ribbed foregrip, roll fork arms with axle bosses and brass nuts, top drive head (finned motor, gearbox, power dial, rear battery pack, iron sights), ratcheting winding pump handle on top (`charging_handle`), toilet paper roll between the fork arms (`magazine`, dropped out and reseated on the reload clip, spun on the fire clip), winding drum (`winding_drum`, spun on the fire, reload, inspect and equip clips), wrap chute with tear bar and paper strip feed, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; no ejected casing (paper roller, N/A); nothing verified in Blockbench or in game yet, part animation tracks of the source clips are not carried into the exported glb yet (to fix)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Roll and winding mechanism verified
  - [ ] Winding animation verified
  - [ ] Paper strips visible on the target verified
  - [ ] Paper variant materials shared with the toilet paper launcher
- [ ] **41. Fly swatter** — `fly-swatter` — Melee fly swatter with a comedic swing
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (54 cubes, 6 groups: fly-swatter, grip, handguard, magazine butt cap + hanging loop, charging_handle telescopic lock collar, head shaft + swat grid), 5 atlases 128x128 (charcoal high-impact polymer handle and frame, safety-orange accent trim/bumpers/latch, rubber overmould ribs and panels, gunmetal collars/socket, galvanized steel shaft and wire mesh grid), materials rules (polymer, rubber, metal, steel, accent), wide comedic wind-up and sweep swing in the fire clip, lock collar slid on the reload/inspect/equip clips, butt cap pulled out and reseated on the reload clip, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id `WEAPON_FLY_SWATTER` and tests delivered; no ejected casing (melee weapon, N/A); nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
- [ ] **42. Plunger launcher** — `plunger-launcher` — Launcher firing plungers that stick to what they hit
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (98 cubes, 15 groups), 5 atlases 128x128 (teal painted air-cannon receiver, barrel collar and pressure shield, blued steel tank bands, sights and valve hardware, brass gauge tag, casing and plunger ferrule, charcoal polymer grip, port cover and charging knob, near-black rubber panels and butt pad, crimson rubber plunger suction cups, warm wood stock, foregrip and plunger rod, yellow hazard band and receiver panel, orange emissive sight dots and pressure gauge needle), materials rules (accent, brass, emissive, metal, painted-metal, polymer, rubber, rubber-red, wood), pneumatic plunger cannon: teal receiver with tank bands, cap latch, top rail, gauge plate, serial tag, brass air valve, sling loops, ejection port cover, rivets, hazard panel and glowing pressure gauge, barrel with hazard band and top pressure pipe, wooden foregrip with rubber panels and ribs, muzzle bell holding a loaded plunger (brass ferrule, wooden rod, crimson rubber suction cup with flared lip), front and rear iron sights, wooden stock with rubber butt pad, polymer pistol grip, trigger guard and trigger, valve bolt and right-side charging handle, drop-out plunger cassette (`magazine`: crimson plunger head, painted body, brass band, shell, rim and valve, dropped out and reseated on the reload clip), brass air cartridge ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clip), break-open reload tilting barrel, handguard, muzzle and front sight, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Plunger projectile and sticking behaviour verified
- [ ] **43. Water balloon launcher** — `water-balloon-launcher` — Launcher firing water balloons that splash on impact
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (106 cubes, 15 groups), 5 atlases 128x128 (azure painted-metal water-cannon body, funnel bell and pressure shield, blued steel bands, rail, sights and valve hardware, brass gauge tag, air valve, bottle cap and cartridge, translucent blue water bottle and balloon pod, charcoal polymer grip, port cover and cheek rest, near-black rubber panels, pump ribs and butt pad, deep-blue latex water balloons, yellow accent stripes and pump grips, cyan emissive sight dots and pressure gauge needle), materials rules (accent, brass, emissive, glass-blue, metal, painted-metal, polymer, rubber, rubber-blue), pneumatic water-balloon cannon: azure receiver with tank bands, cap latch, top rail, gauge plate, serial tag, brass air valve and bottle cap, sling loops, ejection port cover, rivets, yellow stripe panel and glowing pressure gauge, strapped water bottle on the right side, fat water-cannon barrel with pressure hose, mid band, pressure shield and yellow stripe band, rubber-wrapped pump foregrip with yellow ribs, flared funnel muzzle holding a loaded deep-blue water balloon (accent neck band, octagonal balloon body, dangling knot), front and rear iron sights, azure stock with rubber butt pad, polymer pistol grip, trigger guard and trigger, pressure piston bolt and right-side pump charging handle, drop-out water balloon pod (`magazine`: blue balloons peeking under the painted pod, brass band, brass valve and steel rim, dropped out and reseated on the reload clip), spent brass air cartridge ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clip), break-open reload tilting barrel, handguard, muzzle and front sight, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; water balloon projectile and splash behaviour not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Balloon projectile and splash behaviour verified
- [ ] **44. Magic wand** — `magic-wand` — Wand with a sparkling magic effect on use
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (87 cubes, 8 groups), 5 atlases 128x128 (dark walnut handle and shaft, brass guard collar, heel, ferrule and star frame, gold rings and star tips, violet enamel guard wings and tassel, purple leather wraps, glowing violet mana crystal and orb, cyan emissive rune ring and floating sparks, steel pins, knobs and bands), materials rules (accent, brass, crystal, emissive, emissive-cyan, gold, leather, metal, wood, wood-dark), arcane wand: leather-wrapped walnut handle with gold spiral bands, thumb rest and brass heel, brass pommel with glowing crystal gem and violet tassel, brass guard collar with gold rings, violet enamel guard wings with gold tips, steel pins and a lower hand shield with a crystal stud, drop-in mana crystal (`magazine`: crystal core, side facets and front shard, gold band, brass cap with gold stud, two floating shards, lifted out and reseated on the reload clip), rune ring (`charging_handle`: brass band with gold lips, cyan emissive rune plates, steel knob stem and gold knob tip, racked back on fire, reload, inspect and equip), walnut shaft (`barrel`) with leather wrap, gold spiral bands, brass steps, rune ring and three floating crystal shards, golden star head (`head`: brass ferrule, core plate, four arms, four shoulders, gold tips) spinning a full turn on the cast, glowing orb muzzle (`muzzle`: emissive orb core, four crystal facets and three cyan sparks) punching forward on the cast, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview (6.1% coverage), asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; sparkling magic effect on use, wand projectile and its VFX not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Wand use animation and magic effect verified
- [ ] **45. Banana launcher** — `banana-launcher` — Launcher firing bananas that leave a peel behind
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (101 cubes, 15 groups), 5 atlases 128x128 (banana-yellow painted-metal body and barrel, leaf-green accent peel bands and handguard, blued steel hardware, brass plates and cartridge, charcoal polymer grip, near-black rubber panels, brown stems, amber emissive sights and pressure needle), materials rules (accent, brass, emissive, metal, painted-metal, polymer, rubber, wood), banana-cannon launcher: yellow receiver with green peel bands, top rail, pressure plate and glowing needle, brass serial tag and stem vent, ejection port cover, sling loops and rivets, fat yellow launch tube with green bands and brass tip band, green painted handguard with rubber panels and ribs, flared muzzle crowned with four green peel petals holding a loaded yellow banana (brown stem), front and rear iron sights, yellow stock with rubber butt pad and polymer cheek rest, polymer pistol grip, trigger guard and trigger, breech bolt and right-side charging handle, drop-out banana clip (`magazine`: yellow mag with green collar and band, brass stripe, stems at the base, dropped and reseated on the reload clip), spent brass cartridge ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clip), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; banana projectile and peel behaviour not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Banana projectile and peel behaviour verified
- [ ] **46. Drain unclogger cannon** — `drain-unclogger-cannon` — Unclogger cannon firing a plunger-like projectile
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (119 cubes, 14 groups), 5 atlases 128x128 (verdigris teal painted body, chrome drain-pipe barrel with iron couplings, toxic green side pressure tank and gauge window, brass bands and gauge rim, yellow hazard bands, red rubber plunger projectiles, wood plunger shaft, lime emissive gauge needle and sight dots), drain-bell muzzle with rubber gasket and a loaded plunger cup, front plunger drum magazine, carry handle, top rail, iron sights and folding grip, plunger drum removed and reseated on the reload clip, bolt and charging handle cycled on fire, reload, equip and inspect clips, brass shell ejected on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, materials json, 256 preview, asset id and dedicated tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **47. Sauce launcher** — `sauce-launcher` — Sauce launcher with selectable sauces, each with its own on-hit effect
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (113 cubes, 15 groups), 5 atlases 128x128 (mustard-cream enamel body, ketchup-red sauce tank and accent bands, blued steel rail and sights, brass tank bands and dial face, charcoal polymer grip, near-black rubber panels, walnut selector notch, amber emissive sights, gauge and cheese notch), condiment sauce cannon: ivory receiver with a red sauce reservoir tank on the left flank (brass bands, filler cap, amber level gauge), top accessory rail with rubber slot pads, brass serial tag, breech block and latched front cap, right-side flavor selector dial (brass face, polymer hub, ketchup/cheese/mayonnaise/barbecue notches), polymer ejection port cover and sling loops, fat ivory launch barrel with red bands and brass tip band, ivory handguard with rubber panels, red sleeve bands and rubber ribs, flared nozzle muzzle with a brass squeeze nozzle, red flip cap and hanging sauce drops, front and rear iron sights, ivory stock with red band, polymer cheek rest and rubber butt pad, polymer pistol grip, trigger guard and trigger, receiver bolt and right-side charging handle, drop-out sauce bottle magazine (`magazine`: ivory bottle body with red label, brass band and polymer base feet, dropped and reseated on the reload clip), spent brass sauce capsule ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clip), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, materials json, 256 preview, asset id and dedicated tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; sauce selection, per-sauce projectile colours and on-hit effects not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Sauce system implemented (cheese, ketchup, mayonnaise, mustard, barbecue, hot sauce, green sauce)
  - [ ] Sauce effects implemented: hot sauce burn damage over time on hit enemies, green sauce makes monsters passive for 2s (single-player only), cheese sauce slows enemies (sticky slow), ketchup small splash area that also hits close neighbours, mustard weaker slow with longer duration, mayonnaise slip effect (reduced accuracy), barbecue smoke cloud that hinders aiming
  - [ ] Sauce liquid materials, projectile colours and impacts verified
  - [ ] System extensible to new sauces without redoing the weapon model
- [ ] **48. Ketchup launcher** — `ketchup-launcher` — Ketchup launcher with its own model, sharing the sauce liquid and impact resources
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (108 cubes, 15 groups), 5 atlases 128x128 (ketchup-red enameled receiver and shroud, tomato-red squeeze-bottle hopper with a cream label band and stripes, brass nozzle tube, flared cap-bell muzzle with ketchup drips, walnut cheek comb, steel fittings, amber emissive pressure-gauge needle and sight dots), materials rules, ketchup bottle hopper (magazine group) removed and reseated on the reload clip, piston bolt and squeeze charging handle cycled on fire, reload, inspect and equip clips, brass sauce capsule ejected on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Own weapon model, distinct from the sauce launcher
  - [ ] Liquid, projectile, impact and particle resources shared with the sauce launcher
- [ ] **49. Snowball launcher** — `snowball-launcher` — Launcher firing snowballs
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (118 cubes, 14 groups), 5 atlases 128x128 (ice-blue painted-metal receiver, barrel and stock with pale frost bands and emblem plate, white snow caps, ridges and snowballs, bright cyan ice-paint accents, steel bands, rails and hardware, brass valve, pins and gauge body, charcoal polymer grip and hopper latch, near-black rubber panels and butt pad, cyan emissive gauge needle and sight dots), materials rules (painted-metal, ice-paint, metal, brass, polymer, rubber, snow, emissive), compressed-air snowball launcher: ice-blue receiver with frost panel inlays, frost emblem plate, pressure gauge dial, top rail with three slots, air valve and cap under the receiver, air valve track, breech block and port cover, barrel tube with cooling rings, ice band and top air pipe with clamps and frost cap, ribbed rubber handguard with ice stripe and clamps, flared muzzle bell with rim rings holding a loaded snowball (core, powder top, dimple), frost icicles and drips, hooded front post and ghost-ring rear sight with cyan dots, ice-blue stock with cheek rest, frost stripe, rubber butt pad and sling swivel, polymer pistol grip, trigger guard and trigger blade, piston bolt and right-side charging handle with knob, front snow hopper (`magazine`: hopper body, lid, chute, brass valve, latch, label and three loaded snowballs) dropped and reseated on the reload clip, bolt and charging handle cycled on fire, reload, inspect and equip clips; no ejected casing (compressed-air hopper, N/A), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview (8.4% coverage), asset id `WEAPON_SNOWBALL_LAUNCHER` and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; built from slot 40's WIP source (inverted cube boxes fixed and re-exported)
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Balloon projectile and splash behaviour verified
- [ ] **50. Confetti cannon** — `confetti-cannon` — Cannon firing a burst of confetti
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (112 cubes, 14 groups), 5 atlases 128x128 (magenta enamel body and stock, turquoise accent bands and bell lip, gold brass nozzle tube and seal ring, cream label plates, steel rail and sight hardware, charcoal polymer grip and handguard, near-black rubber panels and bore, multicolour paper confetti streamers and stickers, warm yellow emissive gauge needle and muzzle glow core), materials rules, festive party cannon: magenta receiver with label plate, turquoise stripes, brass seal, confetti gauge, rail and port lip, wide flared turquoise party-popper bell with paper streamers hanging from the lip and confetti stickers, emissive glow core in the bore, gold nozzle tube, pump handguard with rubber panels and ribs, confetti hopper drum magazine with cream label band and magenta stripes, dropped and reseated on the reload clip, piston bolt and pump charging handle cycled on fire, reload, inspect and equip clips, spent brass CO2 cartridge ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clips), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; confetti projectile burst, impact effect and particle VFX not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **51. Fart cannon** — `fart-cannon` — Cannon firing gas projectiles
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (117 cubes, 15 groups), 5 atlases 128x128 (swamp-green enameled receiver and shroud with lime accent bands, toxic-lime gas tank on the left flank with brass cap and steel bands, burlap-canvas gas sack stock with a patch and tie cord, flared whoopee-trumpet muzzle with lime bell, pale green gas puffs and brass seal ring, ribbed rubber gas hose coils and vent fins, bean-can hopper magazine with a cream label, steel fittings, green emissive gauge needle and sight dots), materials rules, bean-can hopper (magazine group) removed and reseated on the reload clip, piston bolt and charging handle cycled on fire, reload, inspect and equip clips, brass gas capsule ejected on the fire clips, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **52. Duck launcher** — `duck-launcher` — Launcher firing rubber ducks that bounce, land and stay on the ground
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (126 cubes, 14 groups), 5 atlases 128x128 (duck-yellow enamel body, barrel, stock and tail feather, orange bill muzzle, collar, bands, ribs and knob, brass gauge ring, valve and seal, cream label plates and feather panel, steel rail, bolt and sight hardware, charcoal polymer grip, handguard and bore, near-black rubber panels and butt pad, bright rubber-duck yellow rack ducks, amber emissive gauge needle, sight dots and muzzle glow core), materials rules, rubber-duck launcher: yellow painted receiver with quack label plate (duck emblem and orange stripes), pressure gauge, top rail, left-side air tank and sling loop, barrel tube with painted shroud, orange bands and ribs, charcoal pump handguard with rubber panels, orange duck-bill muzzle (upper and lower bill halves, tip plates, nostrils) with dark bore and emissive glow core, iron sights, yellow stock with cream feather panel, raised orange tail feather, rubber cheek rest and butt pad, polymer pistol grip, duck-rack magazine with three loaded rubber ducks (body, head and bill) on the label face, dropped and reseated on the reload clip, piston bolt and duck-head charging handle cycled on fire, reload, inspect and equip clips, spent brass CO2 cartridge ejected through the port (`ejected_casing`, `casing_shell` hidden in `receiver_body`, ejection tracks on the fire clips), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; independent duck projectile, its launch trajectory, rotation, collision and ground lifetime not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Independent duck model created
  - [ ] Launch animation, trajectory and rotation verified
  - [ ] Collision reaction and presence on the ground after impact verified
  - [ ] Configurable lifetime and simultaneous duck limit verified
  - [ ] Clean removal at end of life or over limit verified
- [ ] **53. Shrink ray cannon** — `shrink-ray-cannon` — Ray cannon that shrinks what it hits
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (97 cubes, 15 groups), 5 atlases 128x128 (violet-indigo painted-metal receiver and stock, gunmetal steel barrel, focusing rings and hardware, cyan accent side panels, handguard ribs and emitter prongs, brass focusing rings, conduit and gauge body, copper accelerator coil rings and cell band, cyan emissive lens, gauge needle, sight dots and cell windows, violet crystal bolt core and lens core, charcoal polymer handguard, cheek rest and rail blocks, near-black rubber panels, grip ribs and butt pad, cream label plate and gauge face), materials rules, elongated ray cannon with a violet receiver, side panels, pressure gauge, label plate, top rail, drop-out quantum shrink cell (`magazine`: painted cell body with emissive windows, copper band, brass cap and rubber base, dropped out and reseated on the reload clip), plasma bolt piston (`bolt`) and right-side charging handle cycled on fire, reload, equip and inspect clips, spent brass capsule ejected through the port on the fire clips (`ejected_casing`, `casing_shell` hidden in `receiver_body`), four copper accelerator coils around the barrel with a top energy conduit, ribbed polymer handguard, triple-prong emitter muzzle with brass focusing rings and a glowing cyan lens, winged front sight and ghost-ring rear sight, synthetic stock with cheek rest and rubber butt pad, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; shrink ray beam and shrink effect on hit not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **54. Propulsion cannon** — `propulsion-cannon` — Cannon whose blast propels the player or the targets
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (116 cubes, 15 groups), 5 atlases 128x128 (petrol-blue painted-metal receiver, stock and flared bell, steel barrel, collars, rim plates, sights, trigger and hardware, safety-orange accent side panels, handguard ribs, intake slats, bell vanes and trigger shoe, brass pressure gauge housing, gauge bezel rings, duct clamps, sight knob, valve wheel, compressor cell cap and spent casing, copper accelerator rings, bell flare ring and cell band, charcoal polymer handguard, rails, intake slots, grip and charging handle knob, near-black rubber grip and handguard panels, grip ribs, cheek rest and butt pad, cream label plate, gauge face and stock serial plate, cyan emissive gauge needle, sight dots, duct cell, cell windows and throat emitter disc, crystal-compressed-air hub core), materials rules, flared propulsion bell (`muzzle`: housing, painted flare base, copper flare ring, hollow four-wall bell flare, brass rim plates and orange vanes around a polymer throat plate, cyan emitter disc and crystal hub), twin side air pipes with two clamps and a top duct carrying an emissive cell, compressor piston (`bolt`: steel body, copper rotor, orange plunger rod and cap) and right-side charging handle cycled on the fire, reload, inspect and equip clips, drop-out compressed-air cell (`magazine`: painted cell body with emissive windows, copper band, brass cap and rubber base, dropped out on the reload clip), spent pressure capsule ejected through the port on the fire clips (`ejected_casing`, `casing_shell` and `casing_rim` hidden in `receiver_body`), iron sights with emissive dots, valve wheel on the top plate, ribbed polymer handguard, synthetic stock with cheek rest and rubber butt pad, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; blast propulsion of the player and targets not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **55. Disco ray** — `disco-ray` — Ray weapon with a dancing disco effect
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (140 cubes, 15 groups), 5 atlases 128x128 (deep violet painted-metal receiver, stock, grip frame and funk cell, dark plum top plate and muzzle collar, chrome steel side panels, front collar, rear block, barrel and muzzles, gunmetal vents, rails and trigger guard, brass gauge body, conduit clamps, cell caps, mag cap and serial plates, copper barrel shroud rings and cell band, gold accent handguard ribs, grip ribs, trigger shoe and charging handle knob, mirror glass disco tiles in five tints, pink, cyan and gold emissive studs, gauge needle, barrel light tube, handguard light strips, energy cell, sight dots, mag windows, bolt core and muzzle halo, charcoal polymer handguard, rail blocks, vents and cheek rest, near-black rubber handguard and grip panels, mag base and butt pad, cream label plate and gauge face), materials rules, retro-futuristic disco ray rifle with a violet receiver, chrome side panels, a light wall of alternating coloured emissive studs on both sides, a BPM gauge dial, label plate and top rail, drop-out funk cell (`magazine`: painted cell body with emissive windows, copper band, brass cap and rubber base, dropped out and reseated on the reload clip), strobe bolt piston (`bolt`) and right-side charging handle cycled on fire, reload, equip and inspect clips, spent brass capsule ejected through the port on the fire clips (`ejected_casing`, `casing_shell` hidden in `receiver_body`), chrome barrel with four copper shroud rings, a pink light tube conduit, conductor clamps and a cyan energy cell, faceted mirror-ball emitter muzzle (`muzzle`: violet collar, brass ring, neck and 33 mirror glass disco tiles in five tints framed by a gold emissive halo), winged front sight and ghost-ring rear sight with cyan dots, synthetic stock with cheek rest and rubber butt pad, rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id and tests delivered; nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; disco beam and dancing disco effect on hit not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Projectile and impact behaviour verified
- [ ] **56. Bubble gun** — `bubble-gun` — Gun firing floating bubble projectiles
  - PR: #118 (open) — branch `agent/feat/weapons`; weapon source (129 cubes, 15 groups: receiver, barrel, handguard, muzzle, bubble_wand, sight_front, sight_rear, stock, grip, trigger_guard, trigger, bolt, charging_handle, magazine), 5 atlases 128x128 (sky-blue painted-metal receiver body, barrel shroud bands and butt plate, lemon-yellow accent front collar, rear cap, motor band, shroud, hoop and trim, cream top plate, side labels, gauge face and handguard panels, dark charcoal polymer motor housing, grip, foregrip, stock arms, bolt shoe and reservoir base, near-black rubber grip and handguard ribs, cheek rest and butt pad, blued steel barrel tube, rail, vents, guard, hardware and piston rod, brass nozzle collar, pump cylinder band, gauge ring and sight knob, translucent soap-blue solution reservoir bottle and neck, pearlescent pink soap film hoop membrane, sight bead and label emblems, cyan emissive gauge needle, power LED and sight dots), materials rules (accent, brass, cream, emissive, film, metal, painted-metal, polymer, rubber, soap-blue), bubble blaster: blue receiver with top motor housing, motor vents and band, side label plates with bubble emblems and stripes, rear cap with latch, brass soap feed fitting, top pressure gauge with glowing needle, sling loops and rivets, shrouded barrel with shroud bands and ribs, top rail, brass front collar and nozzle neck, under-barrel pump cylinder with brass band, foregrip handguard with rubber ribs, cream side panels and brand plate, brass muzzle neck collar with steel brackets and glowing core, spinning bubble wand hoop (`bubble_wand`: eight-piece yellow hoop around a pearlescent soap film disc with a highlight sheen, spinning a full turn on the fire clip and on inspect), iron sights with a soap bubble bead on the front post, short polymer stock with cheek rest, butt plate, rubber pad and sling loop, polymer pistol grip with rubber panels and yellow cap, steel trigger guard and trigger, air pump plunger (`bolt`: piston rod, brass piston head, valve rings and guide shoe, pumped on the fire, reload, inspect and equip clips), right-side charging handle knob (racked on fire, reload, inspect and equip), drop-out soap solution reservoir (`magazine`: translucent bottle, neck, yellow screw cap, cream label band with pink stripe, polymer base and brass pickup elbow, dropped out and reseated on the reload clip), rigged glb (character-base rigVersion 1, 24 `fp_*`/`tp_*` IK clips, 0 warning), rigged bbmodel companion, 256 preview, asset id `WEAPON_BUBBLE_GUN` and tests delivered; no ejected casing (bubble gun, N/A); nothing verified in Blockbench or in game yet, Blockbench MCP check_model/analyze_animation not run; bubble projectiles, floating behaviour and their VFX not implemented yet
  - [ ] Blockbench model created and editable source saved
  - [ ] Model exported and integrated
  - [ ] Textures created
  - [ ] Materials applied and verified
  - [ ] First-person animations created and verified
  - [ ] Third-person animations created and verified
  - [ ] Hand and component interactions verified
  - [ ] In-game loading and tests validated
  - [ ] Visual variants and rarities configured if applicable
  - [ ] Bubble projectiles verified

## Deferred tasks (end of production)

- [ ] Per-calibre ejected casings: every weapon family gets its own ammo
      silhouette and texture (5,56 assault rifle casing, longer 7,62 battle rifle
      casing, red and green brass-based shotgun shells, long necked sniper casing,
      short straight SMG and pistol casings, 12,7 heavy casing), with adapted
      ejection speed, spin and flight time (shotgun at the pump stroke, sniper at
      the bolt cycle, one looping casing per fire cycle for the high fire rate
      weapons, six revolver cases ejected on reload). Owner note of 22/12/2026: to
      be done at the end of the arsenal, once the models are produced.

## Catalogue correspondence (owner's French list → English slug)

| #   | Owner catalogue                     | Slug                          |
| --- | ----------------------------------- | ----------------------------- |
| 1   | Fusil d'assaut classique            | `assault-rifle`               |
| 2   | Fusil d'assaut lourd                | `heavy-assault-rifle`         |
| 3   | Fusil à rafale                      | `burst-rifle`                 |
| 4   | Fusil de combat                     | `battle-rifle`                |
| 5   | Carabine tactique                   | `tactical-carbine`            |
| 6   | Mitrailleuse classique              | `compact-machine-gun`         |
| 7   | Mitrailleuse grande capacité        | `high-capacity-machine-gun`   |
| 8   | Mitrailleuse silencieuse            | `suppressed-machine-gun`      |
| 9   | Fusil à pompe                       | `shotgun`                     |
| 10  | Fusil à double canon                | `double-barrel-shotgun`       |
| 11  | Fusil semi-automatique              | `semi-automatic-shotgun`      |
| 12  | Fusil automatique                   | `automatic-shotgun`           |
| 13  | Fusil de précision semi-automatique | `semi-automatic-sniper-rifle` |
| 14  | Fusil à verrou                      | `bolt-action-rifle`           |
| 15  | Fusil anti-matériel                 | `anti-materiel-rifle`         |
| 16  | Fusil de précision lourd            | `heavy-sniper-rifle`          |
| 17  | Mitrailleuse haute cadence          | `high-rate-machine-gun`       |
| 18  | Mitrailleuse à bande                | `belt-fed-machine-gun`        |
| 19  | Mitrailleuse lourde                 | `heavy-machine-gun`           |
| 20  | Pistolet classique                  | `pistol`                      |
| 21  | Pistolet semi-automatique           | `semi-automatic-pistol`       |
| 22  | Revolver Magnum                     | `magnum-revolver`             |
| 23  | Pistolet double                     | `double-pistol`               |
| 24  | Pistolet compact                    | `compact-pistol`              |
| 25  | Lance-roquettes                     | `rocket-launcher`             |
| 26  | Lance-grenades rotatif              | `rotary-grenade-launcher`     |
| 27  | Lance-flammes                       | `flamethrower`                |
| 28  | Arme énergétique                    | `energy-weapon`               |
| 29  | Minigun                             | `minigun`                     |
| 30  | Couteau                             | `knife`                       |
| 31  | Batte de baseball                   | `baseball-bat`                |
| 32  | Lance-grenade explosive             | `explosive-grenade-launcher`  |
| 33  | Grenade fumigène                    | `smoke-grenade`               |
| 34  | Grenade aveuglante                  | `flashbang`                   |
| 35  | Cocktail incendiaire                | `molotov-cocktail`            |
| 36  | Bombe adhésive                      | `sticky-bomb`                 |
| 37  | Explosif à distance                 | `remote-explosive`            |
| 38  | Shuriken                            | `shuriken`                    |
| 39  | Lanceur de PQ                       | `toilet-paper-launcher`       |
| 40  | Enrouleur de PQ                     | `toilet-paper-roller`         |
| 41  | Tapette à mouche                    | `fly-swatter`                 |
| 42  | Lance-ventouse                      | `plunger-launcher`            |
| 43  | Lance-ballon d'eau                  | `water-balloon-launcher`      |
| 44  | Baguette                            | `magic-wand`                  |
| 45  | Lance-banane                        | `banana-launcher`             |
| 46  | Canon déboucheur                    | `drain-unclogger-cannon`      |
| 47  | Lance-sauce                         | `sauce-launcher`              |
| 48  | Lance-ketchup                       | `ketchup-launcher`            |
| 49  | Lance-boule de neige                | `snowball-launcher`           |
| 50  | Canon à confettis                   | `confetti-cannon`             |
| 51  | Canon à pets                        | `fart-cannon`                 |
| 52  | Lance-canard                        | `duck-launcher`               |
| 53  | Canon rétrécissant                  | `shrink-ray-cannon`           |
| 54  | Canon à propulsion                  | `propulsion-cannon`           |
| 55  | Rayon disco                         | `disco-ray`                   |
| 56  | Pistolet à bulles                   | `bubble-gun`                  |
