# Rules for the interface

They add to the root `AGENTS.md`.

- Every string a player can read is in French, `aria-label` and `alt` included.
  Keep it in the screen that shows it. Numbers go through
  `Intl.NumberFormat('fr-FR')`.
- Screens are built from [`components/`](components/README.md). Extend a component
  rather than restyle it in a screen.
- Components take plain props and never talk to the game. The hooks in `hooks/`
  and `src/app/` do.
- No game rule here, no Three.js, and no change to a snapshot.
- Colours come from the CSS variables of `styles/global.css`.
- An effect cleans up what it started: React runs each one twice in development.
