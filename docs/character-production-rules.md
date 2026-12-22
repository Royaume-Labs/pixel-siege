# Character production rules — Pixel Siege modular character

Production rules supplied by the project owner for the modular character
system of Pixel Siege 3D. They govern every character asset under
`public/assets/models/character/` and `public/assets/textures/character/`,
whose tracking list is `docs/character-catalogue.md` and the GitHub character
production issue.

Weapons and their animations are produced separately (weapon arsenal issue).
This mission covers the character, its rig, its equipment, its textures and
its own animations only.

## Art direction: semi-realistic pixel

- Blend a deliberate pixel-art rendering language with the material fidelity
  and military atmosphere of Call of Duty: Modern Warfare, adapted to the
  graphic language of Pixel Siege.
- Credible human proportions, modern military silhouette, detailed tactical
  clothing and equipment, volumes readable at gameplay distance.
- Materials must be immediately distinguishable: military fabric, nylon,
  leather, metal, polymer, rubber, ballistic plates, glass, reflective
  elements and textile equipment.
- Military and natural palette consistent with `docs/texture-production-rules.md`
  and the existing texture library: olive greens, forest greens, khaki, earth
  browns, sand, concrete greys, charcoal, muted metals and restrained accents.
- No toy or cartoon style: no childish proportions, exaggerated rounded shapes
  or simplistic textures. Humour comes from accessories and customization
  (for example the baby bonnet with propeller), never from breaking the art
  direction.
- One artistic family across the whole character and its equipment. No copying
  of proprietary models, textures or designs.

## Textures: resolution, format and filtering

- Format: one PNG bitmap per material, 8-bit RGBA, no interlacing, stored in
  `public/assets/textures/character/<slug>/` and named after the material in
  kebab-case (`fabric_olive` → `fabric-olive.png`, `skin` → `skin.png`,
  `boot_dark` → `boot-dark.png`, ...).
- Resolution: 32×32 px for body, clothing and equipment materials, 8×8 px for
  micro-materials (eyes, lenses, small emblems). Texel density target is about
  32 texels per metre (8 UV units per bitmap texel on Blockbench's 256-unit UV
  space, i.e. roughly 256 UV units per metre), so every face is mapped with an
  explicit UV rectangle at the same density.
- Filtering: nearest-neighbour (`THREE.NearestFilter`, glTF sampler
  `nearest`), clamp-to-edge wrapping, no mipmap blending; pixel art stays
  crisp at gameplay distance and in both FPS and TPS views.
- Every material is exported inside the `.glb` (embedded bitmaps) and reused
  through the material pipeline; the material/texture table of each asset is
  documented in its `docs/character-<slug>.md` page (base:
  `docs/character-base.md`).
- Layout per asset: the asset folder holds exactly the bitmaps its materials
  reference, no shared atlas across assets.
- Layout per variant: a variant replaces the bitmap of the concerned material
  in the same folder with a `<material>-<variant>.png` file and is declared as
  a variant entry pointing to the same model, never a duplicated geometry.

## Previews

- Every produced character asset ships a 256x256 px transparent PNG preview at
  `public/assets/models/character/previews/<slug>.png`, rendered from its
  exported `.glb` with a fixed orthographic three-quarter front view and
  nearest-neighbour texture sampling (same convention as the environmental
  previews).
- Render or refresh the previews with `npm run character:previews` (every
  `.glb` in the character models folder) or
  `node tools/character/render-character-previews.mjs <slug>` for one asset.
- The preview is part of the deliverable: a completed entry shows its preview
  in the Preview column of its tracking issue. Untouched entries keep a dash.

## Gameplay-distance captures

- A validated character asset also ships gameplay-distance captures in
  `public/assets/models/character/previews/gameplay/`: `<slug>-tps.png` is the
  frame of the running app on a run (1280×720), `<slug>-front.png` and
  `<slug>-side.png` are review views at the same third-person camera geometry
  (vertical FOV 78°, 4.9 m).
- First-person evidence of the running app is `<slug>-fps.png` (forward) and
  `<slug>-fps-lookdown.png` (looking down at the body); they are captured on a
  dev server, since the built app has no input system yet.
- Refresh them with `npm run character:capture` against a running server
  (`npm run dev` for every capture, or `npm run build && npm run preview` for
  the app frame only); the script requires a Chromium/Chrome executable in
  `CHROME_PATH` or on PATH and prints the silhouette measurements.
- These captures are verification evidence, not asset previews: the 256×256
  orthographic `previews/<slug>.png` stays the deliverable preview.

## Source of truth and directory layout

- `docs/character-catalogue.md` is the canonical checklist of assets and
  animations. Work through it in listed order; do not duplicate the catalogue
  in another file.
- Target layout, following `docs/asset-pipeline.md`:
  - export: `public/assets/models/character/<slug>.glb`
  - Blockbench source: `public/assets/models/character/sources/<slug>.bbmodel`
  - character textures: `public/assets/textures/character/<slug>/`
- Paths, folders, slugs and categories are English, kebab-case and ASCII.
- Origin at the feet, centred X/Z, +Y up, body height 1.78 m and collision
  radius 0.4 m matching the gameplay constants in `src/game/core/constants.js`.
- Do not create empty speculative folders. Do not modify `legacy/`.

## Modularity rules

- Every equipment asset is an independent file with its own `.bbmodel` source,
  export, textures and attachment point.
- Never build a full model per loadout combination and never build a monolithic
  character: body parts are designed to accept interchangeable equipment.
- Each asset declares its slot, its attachment point and its compatibility
  constraints. Two assets must never occupy the same space without a declared
  rule.
- Variants (colour, camouflage, finish) swap textures on the same model; they
  never duplicate the geometry.

## FPS and TPS rules

- The first-person view shows the player's own body: torso, legs, knees,
  shoes and visible equipment when looking down, following movement, jumping,
  crouching, sliding, rolling and prone motion.
- No immobile legs, no vanishing limbs, no camera clipping, no detached arms,
  no drift between FPS and TPS states.
- A dedicated FPS representation, when required by the engine, stays
  synchronised with the TPS representation and shares the same loadout.
- Customization is visible in FPS when the equipment enters the field of view,
  and in TPS for other players.

## Production workflow: one task at a time

For each checklist task:

1. Read the exact catalogue entry and its dependencies in
   `docs/character-catalogue.md` and the tracking issue.
2. Check the real state of the repository and of the existing assets.
3. Create or resume the production branch `agent/feat/character-production`.
4. Produce the asset in Blockbench through its MCP operations, individually,
   with its own editable source.
5. Export to `.glb`, verify scale, orientation, pivots and materials.
6. Integrate and verify in the game when the runtime systems exist; otherwise
   document the exact dependency and leave the integration item unticked.
7. Only after verification, tick the entry in `docs/character-catalogue.md`
   and in the tracking issue, then commit.

Never tick an item because an operation was attempted. Never substitute an
externally generated model or placeholder for native Blockbench production
without explicit approval from the project owner.

## Blockbench MCP access

The Blockbench MCP server runs at `https://blockbench-mcp-bloop.gaetanhus.fr/mcp`
(HTTP streamable transport, not SSE) and is the official production tool for
the character assets. When its tools are not exposed directly in an agent
session, connect to that endpoint from the VM over JSON-RPC (`initialize`,
`notifications/initialized`, `tools/list`, then `tools/call`).

If the MCP server stays unreachable after several attempts, produce nothing in
that session: no model, no catalogue edit, no commit. Report the blocker and
wait for the next session.

## Animation rules

- Animations are created on the character rig in Blockbench and exported with
  the armature as named clips.
- Cover idle, locomotion, jump, crouch, ground and prone, slide, rolls, fall
  and landing, and extra body motion, with the transitions between states.
- Timing and stride stay coherent with the gameplay speeds and constants.
- Weapon animations (reload, fire, weapon handling, weapon switch, grenade
  use) are out of scope; only the arm rig, hands and hand attachment points
  are prepared for them.

## Quality checks

- Inspect each asset in Blockbench previews and at gameplay scale.
- Check UVs for stretching and overlap; check textures on the textured model.
- Check clipping with the base body, clothing layers and equipment of
  neighbouring slots, including during motion.
- Reuse materials and textures where appropriate for performance; dispose
  runtime resources cleanly.
- Keep English documentation for any limitation or `N/A` justification.

## Git and validation

- Work on the dedicated branch `agent/feat/character-production` with English
  commit messages (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`).
- Never commit directly on `main`; rebase onto `main` when the root or a
  scoped `AGENTS.md` changes; never force-push a shared branch.
- Before declaring a task complete, run `npm run lint`, `npm run format:check`,
  `npm test` and `npm run build`, and check that `legacy/` is unchanged with
  `git status legacy/`. Report any check that could not run, and why.
- Open or update a pull request following the repository workflow.
