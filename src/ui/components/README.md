# UI library

The HUD's pixel style as reusable pieces. Styles: `../styles/ui.css`. Live
examples: `npm run dev`, then open `/gallery.html` (not part of the build).

| Component     | Use it for                                                 |
| ------------- | ---------------------------------------------------------- |
| `Panel`       | the pixel frame; `as` picks the element                    |
| `Heading`     | titles and subtitles, `victory` / `defeat` tones           |
| `Button`      | `primary` (one per screen), `secondary` or `nav`           |
| `MenuList`    | a vertical stack of actions, arrow key navigation          |
| `Screen`      | full-screen view with a key hint bar                       |
| `StatBar`     | a labelled value on a gauge                                |
| `Dialog`      | modal, or sheet with `placement="right"`, `left`, `bottom` |
| `OptionGroup` | one choice among a few (difficulty)                        |
| `CardButton`  | one-shot picks in a `ui-card-grid` (mods)                  |
| `TextField`   | labelled input (seed)                                      |
| `Gauge`       | segmented bar, coloured by the parent's `color`            |

```jsx
<Dialog title="PAUSE" subtitle="Partie en cours" onClose={resume}>
  <MenuList>
    <Button variant="primary" data-autofocus onClick={resume}>
      REPRENDRE
    </Button>
    <Button onClick={quit}>RETOUR AU MENU</Button>
  </MenuList>
</Dialog>
```

## Rules

- A `Dialog` is open while mounted: render it conditionally.
- Omit `onClose` when a choice is mandatory (mod picker, end screen): Escape
  then does nothing.
- Escape keydown is `preventDefault`ed by the dialog; global key handlers should
  skip events with `defaultPrevented`.
- Sizes are multiples of `--ui-unit` (one pixel at 1280 x 720). `.hud` scales it
  with the window; `Dialog` also clamps it so it stays readable. Outside those,
  set it on the screen root if the default is too small.
- Components take French text from the caller and never talk to the game.

## Base UI

Interactive components (button, text field, option group, dialog) are built on
`@base-ui/react`. `../base/` holds the other Base UI parts in the pixel look
(`bui-` classes, `styles/base-ui.css`). Radio buttons are square tiles
(`OptionGroup`), never round.

`/screens.html` (dev server) shows the screens the game cannot reach on demand.
