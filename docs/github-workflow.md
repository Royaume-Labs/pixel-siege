# GitHub workflow

## Issues

Create issues only from the templates in `.github/ISSUE_TEMPLATE/`. Blank issues are disabled. Title format: `[Milestone] type(scope): description`, for example `[Task 07] feat(player): aim zoom`.

## Pull requests

Use `.github/pull_request_template.md`. Every PR closes an issue (`Closes #N`). PRs target `main` or the previous step of their stack. Nothing is merged by an agent.

## Branches

- Format: `agent/<type>/<area>/<short-subject>`, for example `agent/feat/world/bounded-map-generator`.
- The `agent/` prefix is mandatory: the repository ruleset only allows agent branches to be pushed by agents.
- `legacy` holds the first version of the game and never changes.
- Nothing is committed directly to `main`. Changes to docs, rules and templates go through a branch and a PR.

## Commits

- Conventional prefixes: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
- The body says why, when the title is not enough. No attribution lines, no
  co-author.
- `npm run hooks` turns on the hooks that format the code and check the message.

## Labels

- Type: `type:feature`, `type:fix`, `type:bug`, `type:refactor`, `type:docs`, `type:test`, `type:chore`, `type:content`.
- Area: `area:player`, `area:weapons`, `area:enemies`, `area:progression`, `area:ui`, `area:world`, `area:environment`, `area:character`, `area:assets`, `area:typescript`, `area:integration`, `area:multiplayer`, `area:rendering`.
- Priority: `priority:p0` (blocks everything), `priority:p1` (needed to finish the game), `priority:p2` (later).
- Order: `order:strict` (after the steps before it), `order:free`.
- Blocking: `blocked:owner-input` (waiting for owner content).

## Milestones

Pick the one that fits: Game completion, Multiplayer, Content production, or the
task it belongs to.
