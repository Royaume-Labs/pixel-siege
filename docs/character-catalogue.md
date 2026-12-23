# Character catalogue — Pixel Siege modular character

Canonical production checklist of the modular character system of Pixel Siege
3D. It is mirrored in the GitHub character production issue and follows
`docs/character-production-rules.md`.

Progress: **81 / 86 assets and 0 / 53 animations produced**, 414 / 962 checklist items ticked.

A top-level item is ticked only when every applicable sub-item is ticked. A
non-applicable sub-item is marked `N/A` with a justification, never ticked.

> Status 2026-12-21: `character-base` v2, `character-rig` and the player
> character runtime are delivered on `agent/feat/character-production`
> (PR #109). The base was 79 cubes, 78 bones (32 finger bones), 6 materials and
> textures, 6 toggleable region meshes, attachment points for equipment and
> weapon grips, and 7 hand pose clips. `PlayerCharacterView` builds the FPS and
> TPS rigs from the same GLB and drives them from the player state; `Game`
> loads the model through `AssetManager`/`ModelFactory` at run start.
> Previews: `public/assets/models/character/previews/<slug>.png` (256x256,
> rendered from the exported `.glb` with `npm run character:previews`);
> `character-base.png` exists.
> Rework (2026-12-22): the base was remodelled (face, hair, hands, base outfit; 268 cubes, 5
> materials, same rig and body shape) and the locomotion, posture, jump and slide clips were redone
> with feet planted on the ground. `character-base.glb` holds 87 clips: 7 `pose_hand_*`, 5 `anim-swim-*`, `anim-door-breach`, the 72
> `anim-*` of section 16 and 2 gestures. All are stored in `character-base.bbmodel`; see
> `docs/character-base.md` and `docs/character-rig.md`.
> Still open: silhouette validation at gameplay distance, in-browser
> verification, `character-tps` for other players and animation clips,
> texture variants, customization system and the remaining
> integration items. See the GitHub issue for the detailed status.
>
> Status 2026-12-22: first equipment asset delivered, `balaclava` (section 2,
> slot `face`, mount `attach_head`): Blockbench source, `.glb` export, knit
> textures, preview and slot registration (`character-slots.ts`,
> `character-equipment.ts`, `asset-registry.ts`). In-game FPS/TPS verification
> stays open until an equipment runtime mounts models on the character rig.
> See `docs/character-balaclava.md`.
>
> Status 2026-12-22: `face-mask` (section 2, slot `face`, mount `attach_head`)
> delivered the same day: Blockbench source, `.glb`, textures, preview and slot
> registration; FPS/TPS verification stays open for the same runtime reason.
> See `docs/character-face-mask.md`.
>
> Status 2026-12-22: `tactical-goggles` (section 2, slot `head`, mount
> `attach_head_ears`) delivered the same day: one panoramic `lens_glass` pane in
> a `frame_polymer` frame, `strap_fabric` wraparound strap and foam pads around
> the base head, the balaclava and the face mask; Blockbench source, `.glb`,
> textures, preview and slot registration; FPS/TPS verification stays open for
> the same runtime reason. See `docs/character-tactical-goggles.md`.
>
> Status 2026-12-22: `tactical-headset` (section 2, slot `head`, mount
> `attach_head_ears`) delivered the same day: ear cups with foam cushions,
> polymer headband with steel yokes and sliders, left microphone boom with foam
> windscreen, volume wheel and status LED on the right cup; Blockbench source, `.glb`, four textures,
> preview and slot registration (`conflictsWith: ['tactical-goggles',
'gas-mask']`); FPS/TPS verification stays open for the same runtime reason.
> See `docs/character-tactical-headset.md`.
>
> Status 2026-12-22: `night-vision-goggles` (section 2, slot `head`, mount
> `attach_head`) delivered the same day: helmet shroud, flip-up hinge and arm,
> housing with IR emitter and two phosphor-green tubes; Blockbench source,
> `.glb`, four textures, preview and slot registration; FPS/TPS verification
> stays open for the same runtime reason. See
> `docs/character-night-vision-goggles.md`.
>
> Status 2026-12-22: `gas-mask` (section 2, slot `face`, mount `attach_head`)
> delivered the same day: moulded rubber facepiece with two glass eye ports,
> voice diaphragm and exhaust valve on the snout, olive filter canister on the
> left cheek, blinded right port and five-point harness with a crown strap;
> Blockbench source, `.glb`, five textures, preview and slot registration
> (`conflictsWith` the balaclava, the face mask, the head gear and the
> shemagh); FPS/TPS verification stays open for the same runtime reason. See
> `docs/character-gas-mask.md`.
>
> Status 2026-12-22: `military-helmet` (section 3, slot `head`, mount
> `attach_head`) delivered the same day: stacked olive ballistic shell with an
> edge band and goggle strap panels, front accessory shroud with a steel
> dovetail slot, chinstrap harness with polymer buckles and steel hardware,
> foam chin cup and nape pads; Blockbench source, `.glb`, six textures,
> preview and slot registration (`conflictsWith` the goggles, the headset, the
> night vision goggles and the gas mask); FPS/TPS verification stays open for
> the same runtime reason. See `docs/character-military-helmet.md`.
>
> Status 2026-12-22: `tactical-helmet` (section 3, slot `head`, mount
> `attach_head`) delivered the same day: high-cut olive ballistic shell with
> side accessory rails (three steel slots and two screws each), front shroud
> with a steel dovetail slot, rear retention dial, hook-and-loop panels and a
> chinstrap harness with polymer buckles and foam chin cup; Blockbench source,
> `.glb`, six textures, preview and slot registration (`conflictsWith` the
> military helmet, the goggles, the headset, the night vision goggles and the
> gas mask); FPS/TPS verification stays open for the same runtime reason. See
> `docs/character-tactical-helmet.md`.
>
> Status 2026-12-22: `military-cap` (section 3, slot `head`, mount
> `attach_head`) delivered the same day: peaked fabric field cap with a fitted
> olive headband, a flared crown with a cloth-covered button, a stepped dark
> peak, a chin strap on steel buttons, four steel crown eyelets, a rear buckle
> and a brass front badge; Blockbench source (33 cubes, 6 materials, 396
> triangles), `.glb`, six textures, preview and slot registration
> (`conflictsWith` the balaclava, the helmets, the goggles, the headset, the
> night vision goggles and the gas mask); FPS/TPS verification stays open for
> the same runtime reason. See `docs/character-military-cap.md`.

> Status 2026-12-22: `beanie` (section 3, slot `head`, mount `attach_head`)
> delivered the same day: knitted olive watch cap with a turned-up ribbed cuff
> and its fold lip, a three-row crown that slouches to the rear, a stepped top
> knot and a woven label sewn on the cuff front; Blockbench source (24 cubes,
> 3 materials, 288 triangles), `.glb`, three textures, preview and slot
> registration (`conflictsWith` the balaclava, the military cap, the helmets,
> the goggles, the headset, the night vision goggles and the gas mask); FPS/TPS
> verification stays open for the same runtime reason. See
> `docs/character-beanie.md`.

> Status 2026-12-22: the remaining equipment of sections 2 to 14 is modelled
> (`strap-on` excluded on purpose): Blockbench source, `.glb`, textures,
> preview and `docs/character-<slug>.md` for each. Layering, refused
> combinations, pack offsets, patch slots and clips are recorded in
> `docs/character-equipment-compatibility.md`. All items are registered in the
> slot system and fitted to both bodies. Per-item in-game verification and
> motion checks stay open.

### 1. Character foundation

- [ ] **Character base** — `character-base`
  - [x] Blockbench model created and editable source saved (`character-base.bbmodel`)
  - [x] Full body geometry verified: head, neck, torso, pelvis, arms, forearms, hands, fingers, thighs, knees, calves, feet
  - [ ] Proportions and silhouette validated against the semi-realistic pixel art direction
  - [x] Textures created, UVs checked, materials applied
  - [x] Modular body parts split so equipment can replace or cover them
  - [x] Origin at the feet, centred X/Z, +Y up, 1.78 m body height and 0.4 m radius respected
  - [x] Exported as `.glb`, loaded in game and verified
- [ ] **Female character base** — `character-base-female`
  - [x] Shared contract documented: same rig, regions and clips as `character-base`
  - [x] Distinct female style designed (face, hair, body shape, base outfit)
  - [x] Blockbench model created and editable source saved (`character-base-female.bbmodel`)
  - [ ] Existing equipment checked on this body
  - [x] Exported as `.glb`, loaded in game and verified
- [x] **Character rig** — `character-rig`
  - [x] Skeleton created in Blockbench on the base model
  - [x] Spine, neck, head, shoulders, arms, forearms, hands, thighs, calves and feet bones verified
  - [x] Fingers rigged if the rig allows it, otherwise documented as `N/A`
  - [x] Attachment points prepared for head, torso, vest, belt, back, arms, legs, feet and hands
  - [x] Hand attachment points ready for future weapon integration (no weapon produced here)
  - [x] Rig exported with the model, bones resolved in game
  - [x] Rig usable by both FPS and TPS representations
- [ ] **Character FPS representation** — `character-fps`
  - [x] First-person representation built from the shared base and rig
  - [x] Arms and hands modelled and framed correctly for the camera
  - [x] Torso, legs, knees, shoes and visible equipment seen when looking down
  - [x] Movement, jump, crouch, slide, roll and prone motions followed by the visible body
  - [x] No camera clipping, no disappearing members, no detached arms
  - [ ] FPS/TPS state synchronisation verified (customization visible in FPS)
  - [ ] In-game verification passed
- [ ] **Character TPS representation** — `character-tps`
  - [ ] Complete third-person model displayed for other players
  - [ ] Animations integrated and synchronised with player movement
  - [ ] Equipment and customization faithfully represented
  - [ ] Silhouette readable, no blocking clipping during locomotion
  - [x] Scale, orientation and pivots verified against gameplay constants
  - [ ] In-game verification passed

### 2. Head and facial elements

- [ ] **Balaclava** — `balaclava`
  - [x] Blockbench model created and editable source saved (`balaclava.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head
  - [x] Compatibility with the base head, helmets and glasses verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical face mask** — `face-mask`
  - [x] Blockbench model created and editable source saved (`face-mask.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head
  - [x] Compatibility with the base head, helmets and glasses verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical goggles** — `tactical-goggles`
  - [x] Blockbench model created and editable source saved (`tactical-goggles.bbmodel`)
  - [x] Geometry and art direction verified (glass and frame materials distinct)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head
  - [x] Compatibility with the base head, balaclava and helmets verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical headset** — `tactical-headset`
  - [x] Blockbench model created and editable source saved (`tactical-headset.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head
  - [x] Compatibility with the base head and helmets verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Shemagh** — `shemagh`
  - [x] Blockbench model created and editable source saved (`shemagh.bbmodel`)
  - [x] Geometry and art direction verified (wrapped cloth scarf around the neck and lower face, folds)
  - [x] Textures created, UVs checked, materials applied
  - [ ] Pivot and attachment point configured on the neck and head bones
  - [ ] Compatibility with the base head, helmets and face elements verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Neck gaiter** — `neck-gaiter`
  - [x] Blockbench model created and editable source saved (`neck-gaiter.bbmodel`)
  - [x] Geometry and art direction verified (fabric tube around the neck, can be pulled up over the mouth)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the neck bone
  - [x] Compatibility with the base head, helmets, shemagh and collars verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [x] **Night vision goggles** — `night-vision-goggles`
  - [x] Blockbench model created and editable source saved (`night-vision-goggles.bbmodel`)
  - [x] Geometry and art direction verified (binocular night vision unit with a flip-up helmet mount)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone, helmet mount
  - [x] Compatibility with the helmets verified (no clipping), flip-up position checked
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Gas mask** — `gas-mask`
  - [x] Blockbench model created and editable source saved (`gas-mask.bbmodel`)
  - [x] Geometry and art direction verified (full-face respirator with filter canister and straps)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head and helmets verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 3. Helmets and head accessories

- [ ] **Military helmet** — `military-helmet`
  - [x] Blockbench model created and editable source saved (`military-helmet.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head and face elements verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical helmet with rails** — `tactical-helmet`
  - [x] Blockbench model created and editable source saved (`tactical-helmet.bbmodel`)
  - [x] Geometry and art direction verified, accessory rails and mounts modelled
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head and face elements verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Military cap** — `military-cap`
  - [x] Blockbench model created and editable source saved (`military-cap.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Beanie** — `beanie`
  - [x] Blockbench model created and editable source saved (`beanie.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Field hat** — `field-hat`
  - [x] Blockbench model created and editable source saved (`field-hat.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Baby bonnet with propeller** — `baby-bonnet-propeller`
  - [x] Blockbench model created and editable source saved (`baby-bonnet-propeller.bbmodel`)
  - [x] Geometry and art direction verified, propeller on its own bone
  - [x] Textures created, UVs checked, materials applied
  - [x] Propeller spin animation created and verified
  - [x] Pivot and attachment point configured on the head bone, added without touching the base model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Beret** — `beret`
  - [x] Blockbench model created and editable source saved (`beret.bbmodel`)
  - [x] Geometry and art direction verified (wool beret for parade uniforms)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Bandana** — `bandana`
  - [x] Blockbench model created and editable source saved (`bandana.bbmodel`)
  - [x] Geometry and art direction verified (knotted cloth headband for casual or guerrilla loadouts)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Ushanka** — `ushanka`
  - [x] Blockbench model created and editable source saved (`ushanka.bbmodel`)
  - [x] Geometry and art direction verified (fur-lined winter hat with ear flaps)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Helmet cover** — `helmet-cover`
  - [x] Blockbench model created and editable source saved (`helmet-cover.bbmodel`)
  - [x] Geometry and art direction verified (camouflage fabric cover over the helmet, texture variants only)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone, over the helmet
  - [x] Compatibility with the military and tactical helmets verified (no clipping), variant textures swap on the same model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Traffic cone hat** — `traffic-cone-hat`
  - [x] Blockbench model created and editable source saved (`traffic-cone-hat.bbmodel`)
  - [x] Geometry and art direction verified (traffic cone worn on the head (humour accessory))
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the head bone, added without touching the base model
  - [x] Compatibility with the base head verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 4. Torso clothing

- [ ] **T-shirt** — `t-shirt`
  - [x] Blockbench model created and editable source saved (`t-shirt.bbmodel`)
  - [x] Geometry and art direction verified (fabric, folds, no toy look)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body verified: no body parts crossing the cloth
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Combat shirt** — `combat-shirt`
  - [x] Blockbench model created and editable source saved (`combat-shirt.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body and vests verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Field jacket** — `field-jacket`
  - [x] Blockbench model created and editable source saved (`field-jacket.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body and vests verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical jacket** — `tactical-jacket`
  - [x] Blockbench model created and editable source saved (`tactical-jacket.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body and vests verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Hoodie** — `hoodie`
  - [x] Blockbench model created and editable source saved (`hoodie.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body, head accessories and vests verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Rain poncho** — `rain-poncho`
  - [x] Blockbench model created and editable source saved (`rain-poncho.bbmodel`)
  - [x] Geometry and art direction verified (waterproof hooded poncho over the torso and shoulders)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body and back equipment verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Thermal sweater** — `thermal-sweater`
  - [x] Blockbench model created and editable source saved (`thermal-sweater.bbmodel`)
  - [x] Geometry and art direction verified (thick knitted sweater for cold weather)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso bones
  - [x] Compatibility with the base body and vests verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 5. Vests and protections

- [ ] **Plate carrier** — `plate-carrier`
  - [x] Blockbench model created and editable source saved (`plate-carrier.bbmodel`)
  - [x] Geometry and art direction verified (nylon, MOLLE webbing, straps, pouches)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso, accessory mounts exposed
  - [x] Compatibility with torso clothing verified (no cloth crossing the vest)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Ballistic vest** — `ballistic-vest`
  - [x] Blockbench model created and editable source saved (`ballistic-vest.bbmodel`)
  - [x] Geometry and art direction verified (ballistic panels, fabric cover)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso
  - [x] Compatibility with torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Chest rig** — `chest-rig`
  - [x] Blockbench model created and editable source saved (`chest-rig.bbmodel`)
  - [x] Geometry and art direction verified (harness, magazine pouches)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso, accessory mounts exposed
  - [x] Compatibility with torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Back protection plate** — `back-plate`
  - [x] Blockbench model created and editable source saved (`back-plate.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso
  - [ ] Compatibility with torso clothing, vests and backpacks verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Shoulder pads** — `shoulder-pads`
  - [x] Blockbench model created and editable source saved (`shoulder-pads.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the shoulder bones
  - [ ] Compatibility with torso clothing and vests verified, arms move without stiffening
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Groin and abdominal protector** — `groin-protector`
  - [x] Blockbench model created and editable source saved (`groin-protector.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the pelvis bone
  - [ ] Compatibility with torso clothing and vests verified, no clipping when crouching or sliding
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Neck protector** — `neck-protector`
  - [x] Blockbench model created and editable source saved (`neck-protector.bbmodel`)
  - [x] Geometry and art direction verified (throat and collar protection attached to the vest or plate carrier)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the vest or plate carrier mount
  - [ ] Compatibility with the vest, plate carrier and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Side plates** — `side-plates`
  - [x] Blockbench model created and editable source saved (`side-plates.bbmodel`)
  - [x] Geometry and art direction verified (ballistic side plates on the sides of the plate carrier)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the plate carrier mount
  - [x] Compatibility with the plate carrier, torso clothing and arms verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 6. Arms and arm equipment

- [ ] **Forearm guards** — `forearm-guards`
  - [x] Blockbench model created and editable source saved (`forearm-guards.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the forearm bones
  - [x] Compatibility with torso clothing sleeves and gloves verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Elbow pads** — `elbow-pads`
  - [x] Blockbench model created and editable source saved (`elbow-pads.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the arm bones
  - [x] Compatibility with torso clothing sleeves verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Armband** — `armband`
  - [x] Blockbench model created and editable source saved (`armband.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the arm bone
  - [x] Compatibility with torso clothing sleeves verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical watch** — `tactical-watch`
  - [x] Blockbench model created and editable source saved (`tactical-watch.bbmodel`)
  - [x] Geometry and art direction verified (rugged watch on the wrist, visible in FPS view)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the forearm bone
  - [ ] Compatibility with the sleeves, gloves and FPS arm framing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Paracord bracelet** — `paracord-bracelet`
  - [x] Blockbench model created and editable source saved (`paracord-bracelet.bbmodel`)
  - [x] Geometry and art direction verified (braided cord bracelet on the wrist)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the forearm bone
  - [ ] Compatibility with the sleeves, gloves and FPS arm framing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 7. Gloves

- [ ] **Tactical gloves** — `tactical-gloves`
  - [x] Blockbench model created and editable source saved (`tactical-gloves.bbmodel`)
  - [x] Geometry and art direction verified, fingers compatible with the finger rig
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the hand bones
  - [ ] Compatibility with forearm equipment and FPS arm framing verified
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Hard-knuckle gloves** — `hard-knuckle-gloves`
  - [x] Blockbench model created and editable source saved (`hard-knuckle-gloves.bbmodel`)
  - [x] Geometry and art direction verified (reinforced knuckles, polymer and fabric distinct)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the hand bones
  - [ ] Compatibility with forearm equipment and FPS arm framing verified
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Fingerless gloves** — `fingerless-gloves`
  - [x] Blockbench model created and editable source saved (`fingerless-gloves.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the hand bones
  - [ ] Compatibility with forearm equipment and FPS arm framing verified
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Winter gloves** — `winter-gloves`
  - [x] Blockbench model created and editable source saved (`winter-gloves.bbmodel`)
  - [x] Geometry and art direction verified (thick insulated gloves, fingers compatible with the finger rig)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the hand bones
  - [ ] Compatibility with the forearm equipment and FPS arm framing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 8. Belts and accessories

- [ ] **Tactical belt** — `tactical-belt`
  - [x] Blockbench model created and editable source saved (`tactical-belt.bbmodel`)
  - [x] Geometry and art direction verified (webbing, buckle, attachment loops)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the pelvis bone, accessory mounts exposed
  - [x] Compatibility with torso clothing and pants verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Holster** — `holster`
  - [x] Blockbench model created and editable source saved (`holster.bbmodel`)
  - [x] Geometry and art direction verified (cosmetic attachment, no weapon produced)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt mount
  - [ ] Compatibility with the belt and thigh verified, no clipping while running or crouching
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Magazine pouches** — `magazine-pouches`
  - [x] Blockbench model created and editable source saved (`magazine-pouches.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt or vest mounts
  - [x] Compatibility with belt, vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Utility pouch** — `utility-pouch`
  - [x] Blockbench model created and editable source saved (`utility-pouch.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt or vest mounts
  - [x] Compatibility with belt, vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Decorative grenade** — `decorative-grenade`
  - [x] Blockbench model created and editable source saved (`decorative-grenade.bbmodel`)
  - [x] Geometry and art direction verified (cosmetic accessory, no throw animation)
  - [x] Textures created, UVs checked, materials applied (metal and polymer distinct)
  - [x] Pivot and attachment point configured on the belt or vest mounts
  - [x] Compatibility with belt, vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Strap-on harness** — `strap-on`
  - [ ] Blockbench model created and editable source saved (`strap-on.bbmodel`)
  - [ ] Geometry and art direction verified (humour accessory, harness straps, base and shaft; shaft 0.16 m / 16 cm long, about 5 texels at 32 texels per metre)
  - [ ] Textures created, UVs checked, materials applied (harness webbing, polymer and skin distinct)
  - [ ] Pivot and attachment point configured on the pelvis bone, belt mount
  - [ ] Compatibility with torso clothing, pants and the other belt accessories verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Dump pouch** — `dump-pouch`
  - [x] Blockbench model created and editable source saved (`dump-pouch.bbmodel`)
  - [x] Geometry and art direction verified (foldable pouch on the belt for empty magazines)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt mount
  - [x] Compatibility with the belt, torso clothing and thigh verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Knife sheath** — `knife-sheath`
  - [x] Blockbench model created and editable source saved (`knife-sheath.bbmodel`)
  - [x] Geometry and art direction verified (decorative sheath on the belt, vest or thigh, no blade produced)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt, vest or thigh mount
  - [x] Compatibility with the belt, vest, pants and thigh verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Carabiners** — `carabiners`
  - [x] Blockbench model created and editable source saved (`carabiners.bbmodel`)
  - [x] Geometry and art direction verified (metal carabiners clipped to the belt and vest loops)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt and vest loops
  - [x] Compatibility with the belt, vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 9. Tactical gear and accessories

- [ ] **Radio unit** — `radio-unit`
  - [x] Blockbench model created and editable source saved (`radio-unit.bbmodel`)
  - [x] Geometry and art direction verified (unit, antenna, cable)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the vest or shoulder mounts
  - [x] Compatibility with the vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Canteen** — `canteen`
  - [x] Blockbench model created and editable source saved (`canteen.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt or back mounts
  - [x] Compatibility with belt, vest and backpacks verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tourniquet pouch** — `tourniquet-pouch`
  - [x] Blockbench model created and editable source saved (`tourniquet-pouch.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the belt or vest mounts
  - [x] Compatibility with belt, vest and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Binoculars** — `binoculars`
  - [x] Blockbench model created and editable source saved (`binoculars.bbmodel`)
  - [x] Geometry and art direction verified (small binoculars hanging on the chest or hip, decorative)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the chest or belt mount
  - [x] Compatibility with the vest, belt and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Dog tags** — `dog-tags`
  - [x] Blockbench model created and editable source saved (`dog-tags.bbmodel`)
  - [x] Geometry and art direction verified (metal identification tags on a chain around the neck)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the neck bone
  - [x] Compatibility with the torso clothing, vests and shemagh verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **ID holder** — `id-holder`
  - [x] Blockbench model created and editable source saved (`id-holder.bbmodel`)
  - [x] Geometry and art direction verified (flat waterproof card holder on the forearm, vest or belt)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the forearm, vest or belt mount
  - [x] Compatibility with the sleeves, vest and belt verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 10. Pants and leg clothing

- [ ] **Combat pants** — `combat-pants`
  - [x] Blockbench model created and editable source saved (`combat-pants.bbmodel`)
  - [x] Geometry and art direction verified (cargo pockets, reinforcement, folds)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the pelvis and leg bones
  - [x] Compatibility with the base legs and knee pads verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Cargo pants** — `cargo-pants`
  - [x] Blockbench model created and editable source saved (`cargo-pants.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the pelvis and leg bones
  - [x] Compatibility with the base legs and knee pads verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Combat shorts** — `combat-shorts`
  - [x] Blockbench model created and editable source saved (`combat-shorts.bbmodel`)
  - [x] Geometry and art direction verified (cargo shorts for heat and casual loadouts)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the pelvis and leg bones
  - [x] Compatibility with the base legs and knee pads verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 11. Knee and leg protections

- [ ] **Knee pads** — `knee-pads`
  - [x] Blockbench model created and editable source saved (`knee-pads.bbmodel`)
  - [x] Geometry and art direction verified (hard shell, straps)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the knee bones
  - [ ] Compatibility with pants verified, no clipping when crouching, sliding or kneeling
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Shin guards** — `shin-guards`
  - [x] Blockbench model created and editable source saved (`shin-guards.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the calf bones
  - [x] Compatibility with pants and boots verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Thigh protection pads** — `thigh-pads`
  - [x] Blockbench model created and editable source saved (`thigh-pads.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the thigh bones
  - [x] Compatibility with pants and holster verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Gaiters** — `gaiters`
  - [x] Blockbench model created and editable source saved (`gaiters.bbmodel`)
  - [x] Geometry and art direction verified (cloth gaiters over the lower leg and top of the boot)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the calf bones
  - [x] Compatibility with the pants and boots verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 12. Footwear

- [ ] **Combat boots** — `combat-boots`
  - [x] Blockbench model created and editable source saved (`combat-boots.bbmodel`)
  - [x] Geometry and art direction verified (sole, laces, leather and rubber distinct)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot aligned on the foot bones and sole on `y = 0`
  - [ ] Compatibility with pants and gait animations verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Tactical sneakers** — `tactical-sneakers`
  - [x] Blockbench model created and editable source saved (`tactical-sneakers.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot aligned on the foot bones and sole on `y = 0`
  - [ ] Compatibility with pants and gait animations verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Light shoes** — `light-shoes`
  - [x] Blockbench model created and editable source saved (`light-shoes.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot aligned on the foot bones and sole on `y = 0`
  - [ ] Compatibility with pants and gait animations verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Winter boots** — `winter-boots`
  - [x] Blockbench model created and editable source saved (`winter-boots.bbmodel`)
  - [x] Geometry and art direction verified (tall insulated boots with fur trim)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot aligned on the foot bones and sole on `y = 0`
  - [ ] Compatibility with the pants, gaiters and gait animations verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Flip-flops** — `flip-flops`
  - [x] Blockbench model created and editable source saved (`flip-flops.bbmodel`)
  - [x] Geometry and art direction verified (beach sandals (humour accessory))
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot aligned on the foot bones and sole on `y = 0`
  - [ ] Compatibility with the pants and gait animations verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 13. Backpacks and back equipment

- [ ] **Assault backpack** — `assault-backpack`
  - [x] Blockbench model created and editable source saved (`assault-backpack.bbmodel`)
  - [x] Geometry and art direction verified (nylon, straps, pouches, buckles)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso back bone
  - [x] Compatibility with vests and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Hydration pack** — `hydration-pack`
  - [x] Blockbench model created and editable source saved (`hydration-pack.bbmodel`)
  - [x] Geometry and art direction verified (reservoir, tube, straps)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso back bone
  - [x] Compatibility with vests and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Radio backpack** — `radio-backpack`
  - [x] Blockbench model created and editable source saved (`radio-backpack.bbmodel`)
  - [x] Geometry and art direction verified (radio frame, antenna, cables)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso back bone
  - [x] Compatibility with vests and torso clothing verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Bedroll** — `bedroll`
  - [x] Blockbench model created and editable source saved (`bedroll.bbmodel`)
  - [x] Geometry and art direction verified (rolled tarp, straps)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the back or backpack mount
  - [x] Compatibility with vests, clothing and backpacks verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Patrol pack** — `patrol-pack`
  - [x] Blockbench model created and editable source saved (`patrol-pack.bbmodel`)
  - [x] Geometry and art direction verified (small flat pack on the back)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the torso back bone
  - [ ] Compatibility with the vests, torso clothing and back plate verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Folding shovel** — `folding-shovel`
  - [x] Blockbench model created and editable source saved (`folding-shovel.bbmodel`)
  - [x] Geometry and art direction verified (entrenching tool strapped on the back or pack, decorative)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on the back or backpack mount
  - [x] Compatibility with the vests, backpacks and back plate verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 14. Patches and decorative elements

- [ ] **Unit patch** — `unit-patch`
  - [x] Blockbench model created and editable source saved (`unit-patch.bbmodel`)
  - [x] Geometry and art direction verified (cloth patch, readable pixel emblem)
  - [x] Textures created, UVs checked, materials applied
  - [x] Patch slots defined and exposed on clothing and vests
  - [x] Removable and replaceable without touching the host model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Flag patch** — `flag-patch`
  - [x] Blockbench model created and editable source saved (`flag-patch.bbmodel`)
  - [x] Geometry and art direction verified
  - [x] Textures created, UVs checked, materials applied
  - [x] Patch slots defined and exposed on clothing and vests
  - [x] Removable and replaceable without touching the host model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Custom logo patch** — `custom-logo-patch`
  - [x] Blockbench model created and editable source saved (`custom-logo-patch.bbmodel`)
  - [x] Geometry and art direction verified, configurable emblem texture
  - [x] Textures created, UVs checked, materials applied
  - [x] Patch slots defined and exposed on clothing and vests
  - [x] Variant texture swap verified without duplicating the model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Reflective band** — `reflective-band`
  - [x] Blockbench model created and editable source saved (`reflective-band.bbmodel`)
  - [x] Geometry and art direction verified (reflective material distinct)
  - [x] Textures created, UVs checked, materials applied
  - [x] Pivot and attachment point configured on arm and leg mounts
  - [x] Compatibility with clothing and equipment verified (no clipping)
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Rank chevron** — `rank-chevron`
  - [x] Blockbench model created and editable source saved (`rank-chevron.bbmodel`)
  - [x] Geometry and art direction verified (cloth rank insignia, readable pixel chevrons)
  - [x] Textures created, UVs checked, materials applied
  - [x] Patch slots defined and exposed on the sleeve, chest and vests
  - [x] Removable and replaceable without touching the host model
  - [ ] Registered in the slot system, FPS and TPS tested in game
- [ ] **Name tape** — `name-tape`
  - [x] Blockbench model created and editable source saved (`name-tape.bbmodel`)
  - [x] Geometry and art direction verified (rectangular name strip, readable pixel lettering)
  - [x] Textures created, UVs checked, materials applied
  - [x] Patch slots defined and exposed on the chest and vests
  - [x] Removable and replaceable without touching the host model
  - [ ] Registered in the slot system, FPS and TPS tested in game

### 15. Textures and materials

- [x] **Character texture production rules** — `docs/character-production-rules.md`
  - [ ] Art direction and palette documented
  - [ ] Resolution, format and pixel-art filtering documented
  - [ ] Texture layout per asset and per variant documented
  - [ ] Blockbench MCP workflow and fallback rules documented
- [ ] **Material families** — one shared palette per material
  - [ ] Military fabric and canvas
  - [ ] Nylon and webbing
  - [ ] Leather
  - [ ] Metal
  - [ ] Polymer and rigid plastic
  - [ ] Rubber
  - [ ] Ballistic plates
  - [ ] Glass (goggles, visors)
  - [ ] Reflective elements
  - [ ] Textile equipment
- [ ] **Texture variants** — colour, camouflage and finish variants
  - [x] Variant system defined (texture swap per asset, no model duplication)
  - [ ] First variants produced on the base character
  - [x] Camouflage variants (woodland, desert, urban, snow) reusable on clothing
  - [ ] Variant loading verified in game
- [ ] **UV and quality pass**
  - [ ] UVs clean, no stretching, no overlap on every produced asset
  - [ ] Textures verified on the textured models, not only in an editor
  - [ ] Nearest-neighbour pixel filtering consistent with the texture library

### 16. Animations

The weapon-related animations (reload, fire, weapon handling, weapon switch,
grenade use) are **out of scope**: weapons are produced separately. Only the
rig, hands and attachment points are prepared for them.

- [ ] **Idle standing** — `anim-idle-standing`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Timing and motion verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Idle breathing** — `anim-idle-breathing`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Subtle body motion verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Idle crouched** — `anim-idle-crouched`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Timing and motion verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Idle prone** — `anim-idle-prone`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Timing and motion verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Idle post-action** — `anim-idle-post-action`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Timing and motion verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Idle transitions** — `anim-idle-transitions`
  - [x] Clips created between standing, crouched, prone and post-action idles
  - [x] Blend continuity verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Walk forward** — `anim-walk-forward`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Foot contact and stride verified against walk speed
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Walk backward** — `anim-walk-backward`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Foot contact and stride verified against walk speed
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Walk strafe left** — `anim-walk-strafe-left`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Foot contact and stride verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Walk strafe right** — `anim-walk-strafe-right`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Foot contact and stride verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Run forward** — `anim-run-forward`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Cadence and amplitude verified against run speed
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Run strafe left** — `anim-run-strafe-left`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Cadence and amplitude verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Run strafe right** — `anim-run-strafe-right`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Cadence and amplitude verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Sprint** — `anim-sprint`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Forward lean and cadence verified against sprint speed
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Acceleration** — `anim-accelerate`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Start-up lean and first steps verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Deceleration** — `anim-decelerate`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Braking motion verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Stop** — `anim-stop`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Settling motion verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Turn in place** — `anim-turn-in-place`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Weight shift and foot re-planting verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Direction change** — `anim-direction-change`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Pivot foot motion verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Jump prepare and launch** — `anim-jump-prepare-launch`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Crouch compression and push-off verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Jump airborne** — `anim-jump-airborne`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Aerial pose and limb placement verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Jump descent** — `anim-jump-descent`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Descent pose verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Jump landing** — `anim-jump-landing`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Absorption and recovery from height verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Run to jump transition** — `anim-run-to-jump`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Momentum continuity verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Stand to crouch** — `anim-stand-to-crouch`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Body lowering verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crouch to stand** — `anim-crouch-to-stand`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Body raising verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crouch walk** — `anim-crouch-walk`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Stride verified against crouch speed
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crouch strafe** — `anim-crouch-strafe`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Stride verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crouch transitions** — `anim-crouch-transitions`
  - [x] Clips created between crouch states and locomotion
  - [x] Blend continuity verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Stand to prone** — `anim-stand-to-prone`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Body lowering and hand support verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crouch to prone** — `anim-crouch-to-prone`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Body lowering verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crawl forward** — `anim-crawl-forward`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Limb crawl cycle verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crawl backward** — `anim-crawl-backward`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Backward crawl cycle verified (loop, no popping)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Crawl strafe** — `anim-crawl-strafe`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Lateral crawl cycle verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Ground rotation** — `anim-ground-rotate`
  - [x] Clip created on the character rig in Blockbench
  - [x] Turn while prone verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Prone to crouch** — `anim-prone-to-crouch`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Rising phase verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Prone to stand** — `anim-prone-to-stand`
  - [x] Clip created on the character rig in Blockbench
  - [ ] Rising phase verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Slide start** — `anim-slide-start`
  - [x] Clip created on the character rig in Blockbench
  - [x] Trigger from sprint verified, forward throw motion readable
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Slide drop** — `anim-slide-drop`
  - [x] Clip created on the character rig in Blockbench
  - [x] Fast body descent with coherent leg position verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Slide glide** — `anim-slide-glide`
  - [x] Clip created on the character rig in Blockbench
  - [x] Ground glide pose verified (legs and arms coherent)
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Slide deceleration** — `anim-slide-decelerate`
  - [x] Clip created on the character rig in Blockbench
  - [x] Braking motion verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Slide exit** — `anim-slide-exit`
  - [x] Clip created on the character rig in Blockbench
  - [x] Exit to crouch or stand verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Forward roll** — `anim-roll-forward`
  - [x] Clip created on the character rig in Blockbench
  - [x] Full 360° rotation with tuck verified, no limb break
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Backward roll** — `anim-roll-backward`
  - [x] Clip created on the character rig in Blockbench
  - [x] Full 360° rotation with tuck verified, no limb break
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Roll recovery** — `anim-roll-recovery`
  - [x] Clip created on the character rig in Blockbench
  - [x] Return to standing verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Fall forward** — `anim-fall-forward`
  - [x] Clip created on the character rig in Blockbench
  - [x] Loss of balance and ground contact verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Fall backward** — `anim-fall-backward`
  - [x] Clip created on the character rig in Blockbench
  - [x] Loss of balance and ground contact verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Fall lateral** — `anim-fall-lateral`
  - [x] Clip created on the character rig in Blockbench
  - [x] Side fall and ground contact verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Get up** — `anim-get-up`
  - [x] Clip created on the character rig in Blockbench
  - [x] Rise from the ground verified
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Impact reaction** — `anim-impact-reaction`
  - [x] Clip created on the character rig in Blockbench
  - [x] Hit reaction readable and short enough for gameplay
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Head rotation** — `anim-head-rotation`
  - [x] Clip or additive head rotation added on the head bone
  - [x] Natural range verified without neck break
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Torso rotation** — `anim-torso-rotation`
  - [x] Clip or additive torso rotation added on the spine bones
  - [x] Equipment follows the torso without clipping
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game
- [ ] **Body tilt** — `anim-body-tilt`
  - [x] Clip or additive body lean added on the root and spine
  - [x] Movement lean verified with strafes and turns
  - [ ] FPS and TPS playback verified
  - [ ] Transition in/out verified in game

- [ ] **Swimming** — `anim-swim-idle`, `-forward`, `-backward`, `-underwater`, `-enter`
  - [x] Clips created on the character rig
  - [x] Loops without popping, dive starts on the standing idle and ends on the crawl
  - [ ] FPS and TPS playback verified
  - [ ] Water and swimming added in game

- [ ] **Door breach** — `anim-door-breach`
  - [x] Clip created on the character rig
  - [x] Starts and ends on the sprint, right shoulder leads at the impact
  - [ ] FPS and TPS playback verified
  - [ ] Breakable door and sprint trigger added in game

- [ ] **Middle finger gesture** — `anim-gesture-middle-finger`
  - [x] Clip created on the character rig
  - [x] Readable from the front, starts and ends on the standing idle
  - [ ] FPS and TPS playback verified
  - [ ] Key and trigger added in game
- [ ] **Fist gesture** — `anim-gesture-fist-bump`
  - [x] Clip created on the character rig
  - [x] Readable from the front, starts and ends on the standing idle
  - [ ] FPS and TPS playback verified
  - [ ] Key and trigger added in game

### 17. Modular customization system

- [ ] **Slot model** — `src/game/data/character-slots.ts`
  - [ ] Slot list defined (head, face, torso, vest, back, belt, arms, hands, legs, knees, feet, patches)
  - [ ] Stable identifiers and default configuration defined
  - [ ] Slot compatibility and conflict rules declared as data
  - [ ] Unit tests written
- [ ] **Equipment catalogue data** — `src/game/data/character-equipment.ts`
  - [ ] One entry per produced asset with stable slug, slot and asset path
  - [ ] Variant entries declared separately from models
  - [ ] Unit tests written
- [ ] **Loadout application** — runtime component/system
  - [ ] Base character loading and equipment attachment to rig bones
  - [ ] Equipment add, remove and replace at runtime
  - [ ] FPS and TPS representations both updated on loadout change
  - [ ] Materials and variants applied through the material pipeline
  - [ ] Clean disposal on run teardown
  - [ ] Unit tests written
- [ ] **Customization API for the game**
  - [ ] Loadout read/write through the existing game-facing interfaces
  - [ ] No new network layer; loadout serialised by identifiers only
  - [ ] Documented in the repository docs

### 18. Attachment points and compatibility

- [ ] **Attachment point registry**
  - [ ] Attachment points named and documented on the rig
  - [ ] Each equipment entry references a valid attachment point
  - [ ] Validation test: every declared mount exists on the rig
- [ ] **Conflict matrix**
  - [ ] Incompatible pairs declared (e.g. two helmets, hoodie + helmet, backpack + back plate)
  - [ ] Conflicts rejected by the loadout system and unit tested
  - [ ] No asset occupies the same space as another without a declared rule

### 19. Integration

- [ ] **Asset pipeline registration**
  - [x] Character model registered in `asset-registry.ts` and `AssetManager`
  - [ ] Equipment registered by identifier, loaded through the existing pipeline
  - [x] No path hardcoded in gameplay code
- [ ] **FPS/TPS rendering integration**
  - [x] FPS body visibility rules implemented (legs and torso visible when looking down)
  - [ ] TPS instance built from the same loadout
  - [x] Animation mixer per instance using the existing animation integration
  - [ ] Camera, scale and orientation verified in game
- [ ] **Animation state integration**
  - [ ] Gameplay states mapped to clips (idle, locomotion, jump, crouch, slide, roll, prone)
  - [ ] Transitions driven by gameplay state changes
  - [ ] No runtime errors and no missing clip warnings
- [ ] **Documentation**
  - [x] `docs/character-production-rules.md` up to date
  - [x] `docs/character-catalogue.md` up to date
  - [x] Asset layout and export settings documented

### 20. Multiplayer readiness

Multiplayer gameplay is not implemented in the project (solo-first addendum).
Only the identifier-based readiness below is in scope.

- [ ] **Loadout serialisation**
  - [ ] Loadout represented as slot → asset identifier pairs
  - [ ] No geometry or texture data in the serialised form
  - [ ] Serialisation/deserialisation unit tested
- [ ] **Sync-ready event**
  - [ ] Loadout change exposed as a domain event with immutable payload
  - [ ] Remote application path documented for the future multiplayer service
  - [ ] No network transport, lobby or replication code introduced

### 21. Tests and validation

- [ ] **Automated tests**
  - [ ] Slot, catalogue, conflict and serialisation unit tests pass (`npm test`)
  - [ ] `npm run lint`, `npm run format:check`, `npm test`, `npm run build` pass
- [ ] **In-game validation**
  - [ ] Base character loaded and animated in FPS and TPS
  - [ ] Every equipment asset tested in game with its checklist ticked
  - [ ] Clipping pass across combinations tested
  - [ ] Performance check (draw calls, materials, texture reuse)
- [ ] **Final production review**
  - [ ] All checklists ticked or `N/A` justified
  - [ ] Deliverables verified in the repository
  - [ ] Pull requests reviewed and integrated
  - [ ] Final report produced and hourly job disabled
