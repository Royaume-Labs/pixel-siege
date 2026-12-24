# TypeScript migration

Every source file is TypeScript: `src/`, `scripts/`, `tools/` and
`vite.config.ts`.

## Checking

`npm run typecheck` runs both configurations, both with `strict`:

- `tsconfig.json`: the application (`src/`), bundled by Vite.
- `tsconfig.tools.json`: scripts, tools and the Vite config, run directly by
  Node 24 with type stripping. Only erasable syntax is allowed there: no
  `enum`, no namespace, no constructor parameter properties.

Vite and Vitest strip types without checking them, so a green build does not
replace the typecheck.

## Conventions

- Imports spell the real extension (`./rng.ts`, `./screen.tsx`). Type-only
  imports use `import type`.
- Types live next to the code that owns them. `src/shared/types/` holds the ones
  two layers share without importing each other: HUD payload and event names.
- No `any`. If one is unavoidable, a comment says why.
- Data tables are typed by an interface and frozen with `deepFreeze`.
- A class field assigned through `super()`, or one that must not be initialised
  again, is written `declare name: Type`. A plain field declaration would reset
  it to `undefined`.
- Tests that pass invalid input on purpose use `// @ts-expect-error` with the
  reason.
- A new event name goes in `src/shared/types/events.ts` before it is emitted.
  `new EventBus<string>()` is for tests of the bus itself.

## Adding a typed definition

The interfaces reject missing or misspelled properties. Player-facing strings
stay French.

### Weapon

1. Add a row to `WEAPONS` in `src/game/data/weapons.ts` (`WeaponDefinition`).
2. Add its capability profile in `src/game/data/weapon-profiles.ts`
   (`WeaponProfile`) when the legacy row does not describe it.
3. Add its model in `src/game/data/weapon-models.ts` (`WeaponModel`).

The SDK contracts built from these rows are in `src/game/weapons/types.ts`.

### Enemy

1. Add the kind to the `EnemyKind` union in `src/game/data/enemies.ts`.
2. Add its `EnemyDefinition` to the table in the same file. Every
   `Record<EnemyKind, ...>` then fails to compile until it has the new kind.

### Progression (mods, difficulties, rarities)

- Mod: add a `ModDefinition` in `src/game/data/mods.ts` and its effect helper.
- Difficulty: extend `DifficultyId`, then add its `DifficultyDefinition`.
- Rarity: add a `RarityDefinition` in `src/game/data/rarities.ts`.
