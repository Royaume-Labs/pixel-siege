# Pixel Siege 3D: rules for contributors and agents

Pixel Siege 3D is a co-op zombie shooter played in the browser: 500 waves, 1 to
12 players, one fixed map. How the code works is in
[`docs/architecture.md`](docs/architecture.md); how issues, branches and pull
requests work is in [`docs/github-workflow.md`](docs/github-workflow.md).

The first version of the game lives on the `legacy` branch. Never change that
branch, and never bring its systems back (missiles, train, drones, weather,
destruction, kill streaks).

## Language

What the player reads is in French. Everything else is in English: code,
comments, file names, tests, commits, issues, pull requests.

## Commands

npm is the only package manager.

| Command                | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `npm run dev`          | development server                                   |
| `npm run build`        | production build in `dist/`                          |
| `npm run lint`         | oxlint                                               |
| `npm run typecheck`    | TypeScript                                           |
| `npm run format`       | format the repository, or the files given after `--` |
| `npm run format:check` | same, without writing                                |
| `npm test`             | Vitest                                               |
| `npm run hooks`        | format and check the commit message at each commit   |

Run `lint`, `typecheck`, `format:check`, `test` and `build` before a pull
request, and say what you could not check.

## Code

- Files are in kebab-case, 600 lines at most (oxlint refuses more). Split by
  responsibility, not by length.
- No dead code, no code for later, no placeholder. No new dependency without a
  good reason.
- A comment says why, or what a name cannot. It does not repeat the code nor tell
  its history.
- Nothing in the repository is in French, file names included: what the player
  reads alone is. The models of a delivery take English names as the import
  tool brings them in, through `src/game/data/delivery-ids.ts`, and
  `scripts/english-names.test.ts` refuses a French word in any name of file or
  folder or any id of a catalogue, the chapter `royaume` alone excepted.
- Every import that reaches `src/` goes through the `@/` alias, without
  extension, in the game as in the server, the tools and the scripts:
  `import { WAVES } from '@/game/data/waves'`. Node resolves it with
  `server/alias.mjs`. An import that stays inside `server/`, `tools/` or
  `scripts/` keeps its relative path with its extension.
- Tests sit beside the code they cover and run in Node. One that needs a DOM asks
  for it in its first line.
- The look of the code (line width, blank lines, broken-up objects) is the
  formatter's business: `scripts/format-style.ts`.
- A component of the interface is written with arrow functions, never a
  `function` declaration, and is styled by Tailwind classes in its JSX, read
  from the tokens of `src/ui/styles/tailwind.css` (the colours, the fonts, the
  sizes and the spacing in `--ui-unit`: `p-4` is `calc(var(--ui-unit) * 4)`).
  No value in `rem`, no colour outside the theme, no `!important`.
- One component a file. What two components share is a component, not a copy of
  classes: a variant is a prop of the component, not a restyle of it elsewhere.
- An agent that modifies a component migrates it to Tailwind in the same
  change, and deletes its old rule when nothing else uses it. A rule of a page
  sheet that reaches into that component goes with it. The old sheets are
  unlayered and win over a utility: a component is not moved while such a
  rule stands. The sheets under `src/ui/styles/` remain only until their rules
  are all moved; none gains a rule.

## Layers

An import only goes down this list.

| Layer                                                                                | Uses                                                       |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `src/app.tsx`, `src/app/`                                                            | the game and the interface                                 |
| `src/ui/`                                                                            | sessions and catalogues of the game; its hooks call `Game` |
| `src/game/core/game.ts`, `src/game/run/`                                             | the whole game                                             |
| `src/game/render/`                                                                   | Three.js; reads the state, never writes it                 |
| `src/game/systems/`                                                                  | world, weapons, entities, network                          |
| `src/game/world/`, `src/game/entities/`, `src/game/components/`, `src/game/weapons/` | data                                                       |
| `src/game/net/`, `src/game/data/`                                                    | data, `src/shared/`                                        |
| `src/shared/`                                                                        | nothing else                                               |

`src/game/` never imports React nor `src/ui/`, and runs in Node without a DOM.

## Game rules to respect

- Do not change the balance, the physics or the controls unless the task asks
  for it. Tests pin many of these values on purpose.
- Gameplay randomness comes from `core/rng.ts`, never from `Math.random()`.
  Visual effects have their own generator.
- Damage goes through `Actor.isAttacked()`, healing through `heal()`.
- In the loop: no allocation, no DOM read, and no light added or removed (it
  recompiles every shader).
- Whatever a run creates is disposed of at its end.

## Assets

The models are the owner's Blockbench exports. They are never redrawn by hand:
an import tool in `tools/` turns a delivery into what `public/` serves.

| Delivery                    | Tool                                      |
| --------------------------- | ----------------------------------------- |
| map of the kingdom          | `tools/environment/import-kingdom-map.ts` |
| weapons and arms            | `tools/weapons/import-arms.ts`            |
| weapon skins                | `tools/weapons/import-skins.ts`           |
| attachments                 | `tools/weapons/import-attachments.ts`     |
| shot finishes and XP boosts | `tools/cosmetics/import-cosmetics.ts`     |
| wardrobe                    | `tools/character/import-wardrobe.ts`      |
| zombies and king            | `tools/zombies/import-zombies.ts`         |
| chests                      | `tools/loot/import-chests.ts`             |

`import-skins.ts` also brings in a source of our own: the default vignettes
under `art/skin-thumbnails/`, copied beside the skins of every weapon as
`<weapon>/default-icon.png`. One missing refuses the import.

A weapon redone with its parts lives under `art/weapons/<model>/`: the
`.bbmodel` sources of its base, of the parts taken out of it and of the
attachments made for it in its own style, each with the `.gltf` Blockbench
exported beside it, and `parts.json`, which says of each its mount, its place
in Blockbench units and its turn. `import-attachments.ts` writes the base as
the model of the weapon in place of the one of the arms delivery (which
`import-arms.ts` then leaves alone), the parts and the attachments beside it,
and, in `src/game/data/attachment-models.json`, the palette and where each
stands in the frame of its bone. A weapon with no folder keeps its whole
model and holds no attachment. The mounts, the part each replaces, the kinds
of weapon each attachment fits, the effects and the unlocks are the game's,
in `src/game/weapons/attachments.ts`, which the tool checks against the
delivery. The picture of each attachment is drawn by the page `?pictures`
into `public/assets/pictures/attachments/<model>/`, as the wardrobe's
pictures are.

`public/` only holds what the game loads. Sources we own go to `art/`.

The pictures the `?pictures` page writes (the wardrobe's, the attachments') are not
tracked: the CDN serves them, and `art/pictures/` keeps their manifest, with
`PICTURES_VERSION` in `src/game/data/wardrobe-pictures.ts`.
