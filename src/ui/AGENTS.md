# AGENTS.md — `src/ui/`

Scoped rules for the React interface. They complete `/AGENTS.md` and never override it.

The UI is a thin presentation layer: it renders what the game publishes and sends player intentions back. It contains no game rules, no Three.js and no game state ownership.

## React component organization

- Function components only. Files are `.jsx`, kebab-case, one component per file, named after the component: `PlaceholderScreen` → `placeholder-screen.jsx`, `MenuScreen` → `menu-screen.jsx`.
- Components are exported as named exports (`export function MenuScreen() {}`), with the same PascalCase name as the file. Hooks are named `use-something.js` and export `useSomething`.
- No class components, no legacy context, no new state library. Only React itself and the game-facing interface: do not add a dependency for state that a hook and `useSyncExternalStore` or `useEffect` can handle.
- React 19 `StrictMode` is enabled: every effect runs mount → unmount → mount in development. Subscriptions, listeners and timers must be created and cleaned symmetrically.
- `src/app.jsx` is the root: it decides which screen is displayed from the game state and nothing else.
- Keep components small. A component that needs several unrelated states is split.

### Screens, components and hooks

- `screens/` contains the full-screen views, one per legacy screen: `menu-screen.jsx`, `hud.jsx`, `pause-screen.jsx`, `mod-picker.jsx`, `end-screen.jsx`. A screen composes components and a hook; it owns its French copy. Do not implement the actual screens before the task that introduces them.
- `components/` contains reusable presentational pieces (buttons, resource bar, minimap canvas wrapper, weapon slot). They receive props and call the callbacks they are given; they do not subscribe to the game directly.
- Build screens from the shared library (panel, button, dialog, sheet, menu list, heading, gauge, option group, card, text field): read `components/README.md` first and extend it instead of restyling in a screen. `gallery/` is its dev-only showcase (`/gallery.html`).
- `hooks/` contains the React glue to the game: subscribing to HUD snapshots, reading the current screen state, sending a command. Only hooks may call the game-facing interface.
- `styles/` contains CSS. `global.css` is imported once from `src/main.jsx`. Use kebab-case class names, prefix with the screen or component name (`menu-screen__button`) to avoid collisions, and reuse the CSS variables in `global.css` for the palette instead of hardcoding colors.
- Do not keep unused template files or demo assets; `public/` only holds assets that are actually served.

## Separation of concerns

- Screens and templates never contain gameplay logic: no damage or cooldown computation, no rarity rolls, no wave thresholds, no scoring rules, no physics, no RNG, no `Math.random()`.
- The UI never imports `three`, `src/game/entities/`, `src/game/systems/`, `src/game/world/`, `src/game/render/`, `src/game/components/` or `src/game/core/game.js`. It only imports the game-facing interface: the HUD snapshot bridge, the command functions, the screen-state hook and the event names exposed alongside them.
- UI state (open dropdown, hovered slot, selected tab) lives in React. Game state (health, ammo, wave, score, run state) belongs to the game and reaches the UI only as an immutable snapshot.
- Presentational components receive plain serializable props. Do not pass entity instances, Three.js objects or mutable game objects to components.

## French player-facing text

Visible to the player = French, invisible to the player = English (see the Language rules in `/AGENTS.md`).

- Every string a player can read is in French: labels, buttons, menu entries, HUD values with units, banners, prompts, dialogs, tooltips, `alt` and `aria-label` attributes, `<title>`.
- The existing wording of the legacy game is the reference: keep the same French labels, prompts and end messages unless a task asks for a wording change.
- Everything else stays in English: file names, identifiers, comments, prop names, CSS classes, `data-*` attributes, console warnings, test names. No French file name, folder or path.
- Keep the copy close to its screen (constants at the top of the screen file or a screen-local object, or a hook returning already-worded items) instead of scattering strings inside gameplay systems. Never read gameplay text from `src/game/`.
- Numbers are formatted for French display (`Intl.NumberFormat('fr-FR')`) when shown to the player.

## No mutation of game state

- Components and hooks never write to a game object, never mutate a snapshot and never call a gameplay method directly. Player intentions go through explicit commands exposed by the game-facing interface: start a run, pause, resume, pick a mod, open a chest prompt, return to the menu.
- Snapshots are treated as read-only. If the UI needs a derived value, compute it from the snapshot without changing it.
- Subscriptions (snapshot listeners, event bus listeners) are created in `useEffect` and removed in the cleanup function. Never subscribe during render.
- Timers and animation frames created by the UI are cleared on unmount. Never poll the game state in a `requestAnimationFrame` loop: subscribe to the bridge, which throttles updates to about 10 Hz.
- Commands are the only path from a click to the game. Do not reach into `window.__PS3D` or any debug handle from the UI.
