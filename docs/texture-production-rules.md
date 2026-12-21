# Texture production rules — Pixel Siege texture library

Production rules supplied by the project owner for the texture library. They
govern every texture produced for `public/assets/textures/`, whose tracking
list is `docs/textures-catalogue.md`.

This mission is strictly about textures and texture assets. No 3D model,
geometry, building, vehicle, animal, weapon or gameplay implementation is part
of it: model creation and scene assembly belong to a separate later task.

## Art direction: Pixelated Military Realism

- Blend a deliberate pixel-art / voxel visual language with the material
  fidelity and military atmosphere of Call of Duty: Modern Warfare.
- Use a military and natural palette: olive greens, forest greens, khaki,
  earth browns, sand, concrete greys, charcoal, muted metals and restrained
  accent colours.
- Aim for high surface detail while keeping individual pixels and pixel
  clusters intentional and readable.
- Avoid retro 8-bit visuals, generic Minecraft-like textures, cartoon styling,
  excessive saturation, smooth photographic gradients, random noise and
  inconsistent levels of detail.
- Materials must be immediately recognisable and visually consistent across
  the library.
- Standard resolution: 128×128 px for every listed base texture.
- Delivery format: PNG.

## Source of truth and directory layout

- `docs/textures-catalogue.md` is the canonical checklist. Work through it in
  its listed order; do not duplicate the catalogue in another file.
- Target root: `public/assets/textures/`, one sub-directory per catalogue
  category, following the repository conventions (see `docs/asset-pipeline.md`).
- Paths, folders, slugs and categories are English, kebab-case and ASCII.
  Never use French names in paths, `public/` included.
- Do not create empty speculative folders; create a directory only when a
  catalogue item needs it. Do not modify `legacy/`.

## Production workflow: one texture at a time

For each catalogue item:

1. Read the exact catalogue entry and determine the intended material or
   visual purpose.
2. Create the texture in Blockbench through its MCP operations, using
   Blockbench's native texture and pixel-editing capabilities.
3. Set the canvas to exactly 128×128 px.
4. Paint a coherent, high-detail pixel texture: deliberate pixel clusters,
   material-specific patterns, believable colour variation and restrained wear
   where appropriate.
5. Make repeating surface materials tile seamlessly and verify their edges.
   Decals, labels, signs and other non-repeating assets are not forced to tile.
6. Keep transparency only when the asset requires it (for example isolated
   decals).
7. Export as PNG to the correct category directory with a descriptive English
   kebab-case filename.
8. Verify that the exported file exists, has the expected dimensions and
   format, and can be reopened or inspected.
9. Only after successful verification, tick that item in
   `docs/textures-catalogue.md`, make sure its line ends with a short use case
   (`- [x] Name — \`path\` — <short use case>`), then run
`npm run textures:issue` so the progress table, the counts and the tracking
   issue follow (see "Tracking issue and catalogue sync").

Never tick an item because a paint or export operation was attempted. If
Blockbench MCP cannot perform a required operation, report the exact
limitation instead of claiming success. Do not substitute an externally
generated image for native Blockbench creation, not even as a stopgap: an
external fallback is allowed only after explicit approval from the project
owner.

## Blockbench MCP access

The Blockbench MCP server runs at `https://blockbench-mcp-bloop.gaetanhus.fr/mcp`
(HTTP streamable transport, not SSE) and is the official production tool for
this library. Blockbench MCP tools may be exposed directly in an agent session;
when they are not, the session connects to that endpoint from its VM over
JSON-RPC (`initialize`, `notifications/initialized`, `tools/list`, then
`tools/call` with `create_texture`, `paint_texture`, `get_texture`, ...).
Missing native MCP tools are not a blocker; only an endpoint that stays
unreachable after several attempts is.

If the Blockbench MCP server is unreachable in a session, produce nothing in
that session: no texture, no catalogue edit, no commit. Report the blocker and
wait for the next session.

## Quality and consistency checks

- Keep pixel scale, palette, contrast and material readability consistent
  across related assets.
- Keep clean, worn, damaged, wet, burnt or oxidised variants clearly distinct
  when the catalogue lists them separately.
- Do not bake directional lighting, cast shadows or ambient occlusion into
  reusable tiling albedo textures unless the asset specifically requires it.
- Do not add text, logos, watermarks, borders, mockup frames, perspective
  views or presentation layouts to material textures.
- Inspect each texture at native size, and at a representative in-game scale
  when possible.
- Keep Normal, Roughness, Metallic, Ambient Occlusion, Emissive, Height and
  Opacity maps separate from Base Colour. Produce a technical map only when
  the rendering pipeline supports it and its use is justified; never fabricate
  technical maps or assume every material needs every map.
- Record any exception or limitation in English documentation.

## Catalogue management

- Preserve the catalogue category order and item names unless a correction is
  necessary, and document any correction.
- Update statuses only after the matching PNG is saved and verified.
- Keep completed and remaining counts accurate.
- Never delete completed entries or reset existing progress.
- If an item already exists and passes the checks, inspect it and tick it
  rather than producing a duplicate.
- Every catalogue entry carries a short use case: one line in English saying
  what the texture is for and where it is used in game (for example
  `Fields, parks and roadside ground cover`). It stays on the entry line after
  the path (`- [x] Name — \`path\` — use case`) and the sync script refuses to
  run when one is missing. Write it for the new entries when you add them and
  keep it consistent if an entry changes.

## Tracking issue and catalogue sync

The tracking issue (#27) is generated, never edited by hand.
`scripts/sync-texture-issue.mjs` reads `docs/textures-catalogue.md`, checks every
listed PNG in `public/assets/textures/` (PNG signature and 128×128 px
dimensions), rewrites the catalogue checkboxes and progress table to match, and
regenerates the issue body: the progress table, then one table per category
listing every entry with its 64×64 px preview (produced items only), its name,
its status (`Done` / `To do`) and its one-line use case. When the whole
document no longer fits in a single GitHub issue body (65 536 characters), the
extra categories are posted as continuation comments on the same issue, each
tagged with a `<!-- textures-catalogue-part:N -->` marker the script keeps
updated.

- Run `npm run textures:issue` at the end of every session, after the PNGs are
  on the branch: it updates the catalogue, pushes the generated body to issue
  #27 (`gh issue edit`) and prints the counts. No manual checkbox, progress or
  preview edit on the issue.
- `npm run textures:issue:check` verifies without writing and exits non-zero
  when a file disagrees with the catalogue.
- The PNG files on the branch are the source of truth for "done": a texture
  whose PNG is missing, unreadable or not 128×128 px stays unchecked and is
  reported by the script.
- The session report is still posted as a comment on the issue and on the
  production PR during the same session.

## Session boundaries and reporting

Do not rush the whole catalogue in one batch. Produce textures incrementally and
preserve progress between sessions. At the end of each session, report in
English:

- Number of textures completed in that session.
- Total completed and remaining.
- Files created or updated.
- Any MCP limitation or verification failure.
- The next catalogue item to produce.

## Git and validation

- Work on a dedicated branch with English commit messages, following the Git
  workflow in `AGENTS.md`.
- If the root or an applicable scoped `AGENTS.md` changes, rebase the branch
  onto `main`; never rewrite shared history or force-push a shared branch.
- Do not modify `legacy/`.
- Before declaring the task complete, run `npm run lint`,
  `npm run format:check`, `npm test` and `npm run build`, and check that
  `legacy/` is unchanged with `git status legacy/`.
- Report any check that could not run, and why.
