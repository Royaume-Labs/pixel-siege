# GitHub workflow

## Issues

Create issues only from the templates in `.github/ISSUE_TEMPLATE/`. Blank issues are disabled. Title format: `[Task NN.N] type(scope): description`, or `[TS N]`, `[Content]`, `[Bug]`, `[Docs]`, `[Test]`, `[Chore]`.

## Sub-step numbering

- `08.1`, `08.2`, `08.3`: run strictly in numbered order (`order:strict`).
- No sub-number: any order (`order:free`).

## Pull requests

Use `.github/pull_request_template.md`. Every PR closes an issue (`Closes #N`). PRs target `main` or the previous step of their stack. Nothing is merged by an agent.

## Branches

- Format: `agent/<type>/<area>/<short-subject>`, for example `agent/feat/world/bounded-map-generator`.
- The `agent/` prefix is mandatory: the repository ruleset only allows agent branches to be pushed by agents.
- Existing active branches keep their names.
- Nothing is committed directly to `main`. Changes to docs, rules and templates go through a branch and a PR.

## Commits

- Conventional prefixes: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
- No attribution lines.

## Labels

- Type: `type:feature`, `type:fix`, `type:refactor`, `type:docs`, `type:test`, `type:chore`, `type:content`.
- Area: `area:player`, `area:weapons`, `area:enemies`, `area:progression`, `area:ui`, `area:world`, `area:environment`, `area:character`, `area:assets`, `area:typescript`, `area:integration`, `area:multiplayer`.
- Priority: `priority:p0` (blocks everything), `priority:p1` (needed to finish the game), `priority:p2` (later).
- Order: `order:strict`, `order:free`.
- Blocking: `blocked:owner-input` (waiting for owner content).

## Milestones

TypeScript migration, Task 06 to Task 14, Content production, Multiplayer, Game completion.
