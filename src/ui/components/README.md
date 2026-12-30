# UI library

The tactical look of the game as reusable pieces: charcoal plates, hairlines,
one amber accent, display type. Styles: `../styles/ui.css`,
`../styles/choices.css`, `../styles/pages.css`, `../styles/base-ui.css`. The
tokens (colours, fonts, motion) are in `../styles/global.css`.

| Component                 | Use it for                                                                  |
| ------------------------- | --------------------------------------------------------------------------- |
| `Panel`                   | a plate of the interface; `as` picks the element                            |
| `Heading`                 | a title with a kicker and a subtitle, `victory` / `defeat`                  |
| `Button`                  | `primary` (one per screen), `secondary`, `nav`, `small`                     |
| `MenuList`                | a vertical stack of actions, numbered, arrow keys                           |
| `Screen`                  | full-screen view with a key hint bar                                        |
| `PageScreen`              | a titled page reached from a menu, with RETOUR                              |
| `Dialog`                  | modal, or sheet with `placement="right"`, `left`, `bottom`                  |
| `ConfirmDialog`           | a question before an action that loses something                            |
| `PurchaseAnnouncement`    | the title card of a successful purchase, gone after 1.8 s                   |
| `OptionGroup`             | one choice among a few (difficulty, crosshair)                              |
| `CardButton`              | one-shot picks in a `ui-card-grid` (mods, stations)                         |
| `HomeTile`                | the card of every home: picture, title, description, a button at the bottom |
| `TextField`               | labelled input (seed, code)                                                 |
| `Gauge`                   | a bar filled to a share, coloured by the parent's `color`                   |
| `StatBar`                 | a labelled value on a gauge                                                 |
| `SkinCard`                | a weapon skin on sale: the weapon whole, glyphs, its name and price         |
| `BaseSelect` (`../base/`) | one choice among many as a closed control: the weapon of the skins shop     |
| `ShopGroup`, `ShopCard`   | a group of a shop's lists (name, rarity tag, count) and its card            |
| `PreviewState`            | the note of a preview still loading, or that failed                         |
| `PictureLayers`           | the soldier in files, a piece a layer                                       |
| `WardrobeStage`           | the plate a model is drawn on, turned by dragging                           |
| `OutfitHeld`              | at the top right of the card of a skin: how many of its pieces are owned    |
| `SkinOffer`               | the purchase of a weapon skin, under its picture                            |
| `SkinBadges`              | what a weapon skin does: ANIMÉ, LUMINEUX                                    |

```tsx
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
  with the window; `Dialog` and `Screen` also clamp it so it stays readable.
  Outside those, set it on the screen root if the default is too small.
- Components take French text from the caller and never talk to the game.
- One primary button per screen: what the screen is for. What destroys
  (abandon, delete) is `secondary` too, never the accent.
- A label over a control is `.ui-label`; a sentence is `.ui-note`; a section
  title is `.ui-section`.
- Keys are shown with `.ui-kbd` (a monospace cap), never written in a
  sentence.

## Base UI

Interactive components (button, text field, option group, dialog) are built on
`@base-ui/react`. `../base/` holds the other Base UI parts (tabs, switch,
slider, select) in the same look (`bui-` classes, `styles/base-ui.css`). Radio
buttons are square tiles (`OptionGroup`), never round.

## Type and colour

- Titles are set in the display font (Bebas Neue) by `.ui-heading__title` or
  `.ui-title`; the small labels over them are `.ui-heading__kicker`.
- Text is Saira Semi Condensed; figures, codes and keys are Share Tech Mono
  (`.hud-figure`, `.ui-kbd`).
- Colours come from the variables of `styles/global.css`: `--color-accent`
  (amber) for what is picked or for ROY, `--color-danger` for health and
  defeat, `--color-info` for the shield and the squad, `--color-success` for
  victory and what is owned.
