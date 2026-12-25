# Asset workflow

How a supplied asset reaches the game. Details of the rendering side are in `asset-pipeline.md`, production rules in the `*-production-rules.md` files.

## Naming

- Models: `public/assets/models/<family>/<slug>.glb`, lower case with dashes. The slug is the one of the catalogue.
- Editable sources: `sources/<slug>.bbmodel` next to them. Previews: `previews/<slug>.png`. Neither is shipped in the production build.
- Textures: `public/assets/textures/<category>/<file>.png`; variants are `<material>-<variant>.png`.
- Asset identifiers are upper case (`WEAPON_PISTOL`) and registered in `src/game/render/asset-registry.ts`. Gameplay code never names a path.

## Import settings

- glTF binary, metres, +Y up, facing -Z, pivot at the point of attachment or on the ground.
- Pixel textures: nearest filtering, sRGB, no mipmap blur; 32×32 px per material, 8×8 for micro-materials.
- Animation clips are found by name (for monsters: idle, move, attack, hit, death).

## Checking an asset

`npm test` rejects a model or a bitmap that is not a readable file, and a weapon or equipment piece that is not registered. A model that fails to load in a run is reported in the console and the rest of the game goes on.

## Cost

Measured on 2026-12-25: every runtime model and texture loaded once, one after the other, from a local server into headless Chromium (software rendering). No file failed. Times are only comparable with each other.

| Family      | Files | Size   | Mean load | Slowest | Triangles (largest) |
| ----------- | ----- | ------ | --------- | ------- | ------------------- |
| character   | 131   | 10 MB  | 13 ms     | 152 ms  | 3 164               |
| enemies     | 120   | 82 MB  | 13 ms     | 50 ms   | 55 524              |
| environment | 2 897 | 337 MB | 12 ms     | 87 ms   | 12 300              |
| loot        | 9     | 0.1 MB | 7 ms      | 11 ms   | 180                 |
| weapons     | 57    | 56 MB  | 40 ms     | 102 ms  | 2 580               |
| textures    | 3 815 | 118 MB | 6 ms      | 71 ms   |                     |

Models are loaded when first needed: starting a solo run on the built server transferred about 6 MB. The heaviest monsters are the first candidates if a large wave drops frames.
