# TypeScript migration

`npm run typecheck` runs `tsc --noEmit`. `allowJs` stays on and `checkJs` off
while JavaScript files remain.

## Conventions

- New game code is written in `.ts`; existing `.js` files are converted domain
  by domain, without behaviour change.
- Imports of a TypeScript module keep the `.ts` extension, so the same path
  works in Vite, Vitest and from JavaScript files.
- Types live next to the code that owns them, in a `types.ts` file when several
  modules share them.
- No `any` without a comment explaining why.

## State

| Area                            | Language                   |
| ------------------------------- | -------------------------- |
| `src/game/world/scenario/`      | TypeScript                 |
| `src/game/render/world-view.ts` | TypeScript                 |
| everything else under `src/`    | JavaScript, to be migrated |
