# Rules for the tools

They add to the root `AGENTS.md`. The models are the owner's Blockbench exports, never redrawn by hand: a tool turns a delivery into what `public/` serves and refuses one that breaks its contract, which its head states; it checks the delivery against the catalogues of the game, never writes them.

| Delivery                    | Tool                                  |
| --------------------------- | ------------------------------------- |
| weapons and arms            | `tools/weapons/import-arms.ts`        |
| weapon skins                | `tools/weapons/import-skins.ts`       |
| attachments                 | `tools/weapons/import-attachments.ts` |
| shot finishes and XP boosts | `tools/cosmetics/import-cosmetics.ts` |
| wardrobe                    | `tools/character/import-wardrobe.ts`  |
| zombies and king            | `tools/zombies/import-zombies.ts`     |
| chests                      | `tools/loot/import-chests.ts`         |

The map of Operation Royaume is no delivery: it is written in Python and built by Blender. `python tools/environment/models/build.py [part]` writes the GLB of `public/assets/models/royaume/` and the JSON of `src/game/world/royaume/models/` (the parts are listed in `build.py`; `BLENDER` names the executable when it is not where its installer puts it). `python tools/environment/extract-plan.py <folder>` reads the map's reference plans (they stay in the map's own project, never in this repository) into `plan-outlines.json` (numpy, scipy, Pillow). Never edit a `.glb` nor a JSON of `models/` by hand. `npm test` refuses a model set on a road, in another, in a pillar or in a lamp, and a road the horde could not pass.

- Run a tool from the root: `node --import ./server/alias.ts tools/<delivery>/import-<name>.ts <folder>`.
- Three tools work without a delivery: `tools/audio/compose-score.py` writes the rock recordings of `public/assets/audio/score/` (fluidsynth, ffmpeg and the FluidR3 soundfont); `tools/zombies/gold-from-standard.ts` rebuilds the model of the gilded zombie from the standard one, the export of the delivery being unusable, so run it again after `import-zombies.ts`; `node tools/character/import-collection.ts art/character/<name>.json` adds a collection of ours to the wardrobe, made after the delivery that `import-wardrobe.ts` needs whole.
- The deliveries name their models in French; the ids pass through `src/game/data/delivery-ids.ts` into English: nothing French stays in the repository.
- The mounts, the part each attachment replaces, the kinds of weapon each fits, the effects and the unlocks are the game's, in `src/game/weapons/attachments.ts`: `import-attachments.ts` checks its delivery against it, never the other way round.
- What the owner exports whole, animated (the stations' stalls, the beacon) reaches `public/assets/models/stations/` as it is, through no tool; the source of the beacon is kept under `art/stations/`.
- The pictures no tool draws (the wardrobe's, the attachments') are written by the page `?pictures` into `public/assets/pictures/`: they are not tracked, the CDN serves them, `art/pictures/` keeps the manifest, and `PICTURES_VERSION` in `src/game/data/wardrobe-pictures.ts` says their version.

A weapon redone with its parts lives under `art/weapons/<model>/`: the `.bbmodel` sources of its base, of the parts taken out of it and of the attachments made for it in its own style, each with the `.gltf` Blockbench exported beside it, and `parts.json`, which says of each its mount, its place in Blockbench units and its turn. `import-attachments.ts` writes the base as the model of the weapon in place of the one of the arms delivery (which `import-arms.ts` then leaves alone), the parts and the attachments beside it, and, in `src/game/data/attachment-models.json`, the palette and where each stands in the frame of its bone. A weapon with no folder keeps its whole model and holds no attachment.

`import-skins.ts` also brings in a source of our own: the default vignettes under `art/skin-thumbnails/`, copied beside the skins of every weapon as `<weapon>/default-icon.png`. One missing refuses the import.
