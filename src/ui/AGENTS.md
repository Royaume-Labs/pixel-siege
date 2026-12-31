# Rules for the interface

They add to the root `AGENTS.md`.

- Every string a player can read is in French, `aria-label` and `alt` included, kept in the screen that shows it. Numbers go through `Intl.NumberFormat("fr-FR")`.
- A component is written with arrow functions, one a file, styled by Tailwind classes in its JSX, read from the tokens of `styles/tailwind.css` (the colours, the fonts, the sizes and the spacing in `--ui-unit`). No value in `rem`, no colour outside the theme, no `!important`.
- Check `components/` and its README before writing a primitive; extend a component rather than restyle it in a screen. A variant is a prop of the component, never a copy of its classes elsewhere.
- An agent that modifies a component migrates it to Tailwind in the same change, and deletes its old rule when nothing else uses it; a rule of a page sheet that reaches into that component goes with it. The old sheets are unlayered and win over a utility: a component is not moved while such a rule stands. No sheet under `styles/` gains a rule.
- Components take plain props and never talk to the game: the hooks in `hooks/` and `src/app/` do.
- No game rule here, no Three.js, and no change to a snapshot.
- An effect cleans up what it started: React runs each one twice in development.

Add a screen: `screens/<name>-screen.tsx` built from the components, its French wording in a `screens/<name>-wording.ts` beside it, its answers through a hook of `hooks/` — never a fetch of its own.
