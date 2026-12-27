# Interface inventory

What the interface holds before its redesign: every screen, every component,
where its data comes from and what the redesign does with it. Written after
reading `src/ui/`, `src/app/`, `src/app.tsx`, `src/shared/types/hud.ts` and the
styles, and after opening every screen reachable without an account.

The plan below was carried out on the branch `ui-redesign`; the result is
summarised at the end, and the pictures of every screen are in
[`ui-redesign/`](ui-redesign/) (`before-<screen>-<size>.png` next to
`<screen>-<size>.png`, at 1920 x 1080, 1366 x 768 and on a phone).

Nothing here is removed: a line that says "kept" keeps its function and its
props. The plan is the order of the commits of the branch.

## How it is built

- `src/app.tsx` picks the screen from the state of `Game`
  (`menu`, `playing`, `paused`, `mods`, `shop`, `end`) and gives every screen
  its data and its callbacks. It owns the pointer lock, the touch controls,
  the arrival overlay, the full map, the second chance offer and the discovery
  popup.
- `src/ui/hooks/` talk to the game, to the server (`/api/...`) and to
  `localStorage`. `src/ui/screens/` and `src/ui/components/` only take props.
- The game publishes `HudUpdate` ten times a second; `src/app/hud-snapshot.ts`
  turns it into `HudSnapshot` (`src/ui/screens/hud-types.ts`), which the HUD
  shows without writing anything back.
- The styles are plain CSS files imported by `src/main.tsx`, in this order:
  `global.css` (variables), `ui.css` (library), `choices.css`, `pages.css`,
  `station.css`, `base-ui.css`, `hud.css`, `menu.css`, `lobby.css`,
  `run-screens.css`, `wardrobe.css`, `shop.css`, `bestiary.css`, `chat.css`,
  then `royaume.css` (the red "kingdom" look painted over all of them),
  `hud-frames.css`, `touch.css` and `phone.css`.
- Sizes are `calc(N * var(--ui-unit))`: one unit is one pixel at 1280 x 720,
  clamped in dialogs and screens. `.hud` has its own `--hud-unit`, scaled by
  `Settings['hud']['scale']`.
- Fonts: Barlow Condensed (600 to 900, italic) and VT323, both from
  `@fontsource`. `royaume.css` sets `--font-hud` to Barlow Condensed.

## Assets the interface may use (`public/assets/ui/`)

| Folder             | What                                                     |
| ------------------ | -------------------------------------------------------- |
| `bestiary/*.webp`  | 85 sprite sheets, 16 views side by side, turning zombies |
| `weapons/*.png`    | 32 pixel icons of the arsenal (`armIcon(model)`)         |
| `difficulty/*.jpg` | 4 pictures of the horde, one per difficulty              |
| `hud/soldier.webp` | the head of the soldier on the player card               |
| `panorama/0-3.jpg` | the four sides of the kingdom, behind the menus          |
| `lobby/street.jpg` | the street of the lobby                                  |
| `lobby/walk.webp`  | the walking players of the lobby, 12 frames              |
| `stations/*.png`   | ammo, grenade, medkit, upgrade, weapon shop              |
| `scope-*.png`      | sniper, svd, crossbow lenses                             |
| `royaume-logo.png` | "Pixel Siege 3D, Opération Royaume"                      |
| `roy.png`          | the ROY coin                                             |
| `textures/skins/`  | skin icons and textures of the shop (`skinFile()`)       |

## Screens (`src/ui/screens/`)

### Entry

| Screen                          | What it does                                                     | Data                                | Plan                                          |
| ------------------------------- | ---------------------------------------------------------------- | ----------------------------------- | --------------------------------------------- |
| `sign-in-gate.tsx`              | Asks `/api/auth/me`; shows the sign-in button or lets the app in | `useDiscordSession()`, the panorama | Redone in the graphic system (centered panel) |
| `maintenance-screen.tsx`        | The game is closed by an administrator                           | `useMaintenance()`                  | Redone (defeat tone, same system)             |
| `webgl-screen.tsx`              | The browser cannot render                                        | `Game` creation failure             | Redone                                        |
| `loading-screen.tsx`            | Indeterminate bar while the models load                          | `loading` state of `App`            | Redone (military loading card)                |
| `rotate-screen.tsx` (component) | Covers an upright phone                                          | `useTouchScreen().portrait`         | Restyled                                      |

### Menu (`GAME_STATES.MENU`)

| Screen                   | What it does                                                                       | Data                                                            | Plan                                                         |
| ------------------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| `menu-screen.tsx`        | The flow: home, mode, chapters, solo, multiplayer, saved games and the pages       | All the props of `App`                                          | Kept as the flow; home becomes immersive                     |
| `entry-menu.tsx`         | A column of large entries and the briefing of the focused one; arrow keys, Escape  | `MenuEntry[]`                                                   | Redone: tactical list, briefing panel                        |
| `chapters-screen.tsx`    | Chapter 1 "Opération Royaume" with the best wave, two locked chapters              | `useChapterProgress()`, `WAVES.total`                           | Removed meanwhile: the mode leads straight to the deployment |
| `deployment-screen.tsx`  | Solo: four difficulty tiles with their picture, a briefing with five gauges        | `MENU_DIFFICULTIES`, `useBestScores()`                          | Redone as a mission select                                   |
| `multiplayer-screen.tsx` | Public games (one click to join), join by code, host private or public             | `usePublicRooms()`, `onHost`, `onJoin`, `previousCode`          | Redone: a menu, then one page per way in                     |
| `saved-games-screen.tsx` | The games kept on the server: resume or delete                                     | `useSavedGames()`                                               | Redone as a list of cards                                    |
| `wardrobe-screen.tsx`    | Eight squares around the soldier, the grid of a slot, the collections, the outfits | `Wardrobe` (game data), `useWardrobeAccount()`, `useWardrobe()` | Redone: loadout screen                                       |
| `locker-screen.tsx`      | A weapon, or all of them, then one of the skins owned; worn at once                | `useSkins()`, `createHandsPreview()`                            | Redone: skins shown large                                    |
| `skin-shop-screen.tsx`   | The skins for sale by weapon or universal, then the page of one with its preview   | `useSkins()`, `skinPrice()`, `SKIN_RARITIES`                    | Redone: shop with rarity and badges                          |
| `bestiary-screen.tsx`    | Search, category and rarity filters, the grid, then the sheet of a zombie          | `bestiaryEntries(useBestiary())`                                | Redone: military threat encyclopedia                         |
| `statistics-screen.tsx`  | PERSONNEL (records by difficulty) and GLOBAL (share of players per milestone)      | `useBestScores()`, `useChapterStats()`                          | Redone in the system                                         |
| `settings-screen.tsx`    | Six tabs: controls (rebinding), display, interface, audio, chat, voice             | `useSettings()`, `SETTING_RANGES`, `CONTROL_GROUPS`             | Redone: tactical settings                                    |

The home has, in its top right corner, `ProfileBadge` (avatar, ROY, the music of
the menus, the settings gear) and, when the browser allows, `InstallPrompt`.
The shop entry only appears when the skins account is in real ROY
(`shop.account?.currency === 'roy'`). There is no credits page: the owner
removed it.

### In a run

| Screen                    | What it does                                                                                  | Data                                                   | Plan                        |
| ------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------- |
| `hud.tsx` + components    | The HUD: see below                                                                            | `HudSnapshot`, `Settings['hud']`, key names            | Entirely redone             |
| `pause-screen.tsx`        | REPRENDRE, INVENTAIRE, BESTIAIRE, (CHANGER DE VUE), RECOMMENCER, ABANDONNER, QUITTER          | `HudSnapshot.run`, `live.run.mods`, `useWeaponKills()` | Redone: tactical pause      |
| `inventory-screen.tsx`    | The weapons carried with their stats, the mods picked, a way to the trophies                  | `weapons`, `mods`                                      | Redone                      |
| `trophies-screen.tsx`     | One cup per weapon by kills (bronze, silver, gold, platinum)                                  | `TROPHY_TIERS`, `trophyOf()`                           | Redone                      |
| `station-screen.tsx`      | Supply, workbench (4 tiers per stat, rarity, crit for blades), armory (reroll, throw, resale) | `HudStation`, `credits`, `breakSeconds`                | Redone: station terminal    |
| `mods-screen.tsx`         | Three mods to pick, or to vote for between two waves                                          | `live.run.offer`, `live.run.vote`                      | Redone: rarity cards        |
| `end-screen.tsx`          | VICTOIRE / DÉFAITE banner, five figures, the standing among all players                       | `live.run`, `game.time`, `standingLine()`              | Redone: after-action report |
| `second-chance-offer.tsx` | 15 seconds to buy a second wind (Space) or to give up (R)                                     | `snapshot.life.offer`, `game.chances.left`             | Redone: countdown card      |
| `lobby-screen.tsx`        | The squad walking in the street, the code, LANCER LA PARTIE for the host                      | `useLobby()`, `Squad`, `ProfileBadge`                  | Redone: squad ready room    |

Overlays that are not screens: `DropOverlay` and `NightVision` (the arrival by
plane), `FullMap` (K), `DiscoveryPopup` (a new variant, I opens the bestiary),
`MousePrompt`, `TouchControls`, and the talk layer (`ChatBox`, `VoiceStatus`,
`TalkHints`) in `src/app/talk-layer.tsx`.

## The HUD, piece by piece (`src/ui/components/`)

| Component               | Shows                                                   | Position                   | Plan                                               |
| ----------------------- | ------------------------------------------------------- | -------------------------- | -------------------------------------------------- |
| `minimap.tsx`           | Walls, chests, enemies, the player arrow, the quarter   | Top left                   | Redone: square tactical map with the zone under it |
| `compass-bar.tsx`       | Ticks every 15 degrees, the heading, a pointer          | Top centre                 | Redone: thin strip                                 |
| `wave-status.tsx`       | MANCHE n, zombies left or the countdown, zombies killed | Top right                  | Redone: wave, remaining, own kills and squad kills |
| `boss-bar.tsx`          | Name, segmented health, stage, INVULNÉRABLE             | Under the compass          | Redone: one style for every boss, the colour kept  |
| `wave-announcement.tsx` | The title card of a wave, its headline, the standing    | Centre                     | Redone: military title card                        |
| `vitals.tsx`            | Head, name, ROY, second winds, health and shield        | Bottom left                | Redone: player card                                |
| `health-bar.tsx`        | Ten cells, the shield first in blue                     | In the player card         | Redone as a bar                                    |
| `weapon-panel.tsx`      | The weapon in hand large, the other small, ammunition   | Bottom right               | Redone                                             |
| `supply-counts.tsx`     | Grenades and medkits with their keys                    | Above the weapons          | Redone                                             |
| `interact-prompt.tsx`   | U: station, F: pick up / swap / open                    | Beside the crosshair       | Redone                                             |
| `life-status.tsx`       | SECOND SOUFFLE DANS n, ÉLIMINÉ, watching                | Centre                     | Redone                                             |
| `damage-overlay.tsx`    | Red edges when hit, VIE FAIBLE                          | Whole screen               | Restyled                                           |
| `crosshair.tsx`         | A dot in the colour picked                              | Centre                     | Kept                                               |
| `full-map.tsx`          | The whole kingdom, the squad, a legend                  | Whole screen               | Redone: tactical map                               |
| `chat-box.tsx`          | Lines that fade, the input when open                    | Bottom left                | Restyled                                           |
| `voice-status.tsx`      | What the voice chat does, who speaks                    | Bottom left, over the chat | Restyled                                           |
| `talk-hints.tsx`        | T: Tchat, B: Parler, N: Vocal                           | Bottom left                | Restyled                                           |
| `touch-controls.tsx`    | Stick, look, fire, aim, jump, the actions, PLUS         | Under the thumbs           | Restyled in the system                             |

The HUD follows `Settings['hud']`: `scale` (75 to 130 %), `compass`,
`minimap`, `crosshair` (six colours). A phone (`html.phone`) keeps only the
health bar at the very bottom and the weapons under the wave.

## Library (`src/ui/components/` and `src/ui/base/`)

| Component            | Role                                                          | Plan                                     |
| -------------------- | ------------------------------------------------------------- | ---------------------------------------- |
| `Panel`              | The frame, `as` picks the element                             | Redone: the tactical panel               |
| `Heading`            | Title and subtitle, `victory` / `defeat` tones                | Redone: uppercase, tracking, accent rule |
| `Button`             | `primary` (one per screen), `secondary`, `nav`, `small`       | Redone: chamfered, one accent            |
| `MenuList`           | Vertical stack, arrow keys                                    | Kept, restyled                           |
| `Screen`             | Full view, body and hints bar                                 | Kept, restyled                           |
| `PageScreen`         | Titled page with RETOUR and Escape                            | Kept, restyled                           |
| `Dialog`             | Modal or sheet on Base UI                                     | Kept, restyled                           |
| `ConfirmDialog`      | ANNULER / confirm, the safe answer focused                    | Kept, restyled                           |
| `OptionGroup`        | Square radio tiles with a picture (difficulty)                | Kept, restyled                           |
| `CardButton`         | A clickable card with title and description                   | Kept, restyled                           |
| `TextField`          | Labelled input                                                | Kept, restyled                           |
| `Gauge`, `StatBar`   | Segmented bar, labelled value on a gauge                      | Kept, restyled                           |
| `HudFrame`           | The slanted red SVG frame of the HUD                          | Replaced by the new HUD frames           |
| `KeyBindings`        | Click a key, press the new one; Escape cancels, Delete clears | Kept, restyled                           |
| `MicrophoneSettings` | Asks for the microphone, picks one, shows the level           | Kept, restyled                           |
| `TrophyCup`          | Pixel cup by tier                                             | Kept                                     |
| `ZombiePortrait`     | A sprite sheet, turning or still                              | Kept                                     |
| `ZoneIcon`           | Pixel emblem of a quarter                                     | Kept                                     |
| `RoyIcon`            | The coin before an amount                                     | Kept                                     |
| `GameLogo`           | The logo of the chapter                                       | Kept                                     |
| `Panorama`           | The turning kingdom behind the menus                          | Kept                                     |
| `Squad`              | The players walking in the lobby                              | Kept                                     |
| `WardrobeOffer`      | Rarity, price, ACHETER / ÉQUIPER, the confirmation            | Kept, restyled                           |
| `ProfileBadge`       | Avatar, ROY, music, settings                                  | Kept, restyled                           |
| `InstallPrompt`      | Keeps the game on the home screen                             | Kept, restyled                           |
| `base/tabs.tsx`      | Vertical tabs on Base UI (settings, statistics)               | Kept, restyled                           |
| `base/switch.tsx`    | Switch on Base UI                                             | Kept, restyled                           |
| `base/slider.tsx`    | Slider on Base UI                                             | Kept, restyled                           |
| `base/select.tsx`    | Select on Base UI                                             | Kept, restyled                           |

## Tests that pin the interface

`src/ui/**/*.test.tsx` render the screens in jsdom and check their behaviour:
the menu flow and its keys (`menu-screen`), the pause and its confirmations
(`pause-screen`), the wardrobe and its two-click purchase (`wardrobe-screen`),
the locker (`locker-screen`), the shop (`skin-shop-screen`), the statistics
(`statistics-screen`), the HUD prompts (`hud`), the weapon panel
(`weapon-panel`), the minimap, the dialog, the option group, the talk hints.
They stay green; a structure change updates the selectors, never what they
check.

## What the redesign keeps out of the interface

No chest, battle pass, tutorial, currency other than ROY, nor any figure the
snapshot does not publish. The HUD shows what `HudSnapshot` carries; a field it
lacks is asked for in the report, not added to the game.

## What was done

- **Tokens** (`src/ui/styles/global.css`): charcoal surfaces, ink, hairlines,
  one amber accent (`--color-accent`) with red for danger, steel for the
  shield and the squad, green for victory and what is owned; three fonts
  (Bebas Neue for the display, Saira Semi Condensed for the text, Share Tech
  Mono for figures, codes and keys); motion and the chamfer of a button.
- **Library** (`ui.css`, `choices.css`, `pages.css`, `base-ui.css`): plates
  with hairlines and viewfinder brackets, chamfered buttons with one primary
  per screen, numbered menu entries, display headings with a kicker, monospace
  key caps. Cards are lit by the keyboard focus or by being picked, never by
  the pointer passing over them. `src/ui/components/README.md` lists them.
- **HUD** (`hud.css`, `hud-panels.css`, `hud-map.css`): the minimap and its
  quarter at the top left, the compass strip at the top centre, the wave, the
  score and the eliminations at the top right, the soldier's card and the
  weapon in hand at the bottom, the whole map as a tactical map drawn inside
  the HUD so that it follows its size.
- **Screens**: every screen of the tables above was drawn again from the
  library, with the same props and the same data. The full pages keep their
  bottom corner for their content: RETOUR stands beside their title.
