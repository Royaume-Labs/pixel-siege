# UI and game integration

## Contract

The UI reads one event, `hud-updated` (`shared/types/hud.ts`), and the game state (`game-state-changed`). `app.tsx` picks the screen from the state and turns the payload into the HUD snapshot.

| Field          | Content                                                                                                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `run`          | `null` without waves; otherwise wave, score, kills, remaining enemies, mods, mod offer, notice, chest and enemy minimap points, victory |
| `chestInReach` | shows the chest prompt                                                                                                                  |

The game publishes it on a timer and right before opening the mod picker or ending a run, so those screens read the last payload.

## Commands

`startRun(seed, appearance)` with `appearance.difficulty`, `startWaves()`, `chooseMod(id)`, `pause()`, `resume()`, `abandonRun()`, `returnToMenu()`. A death during waves ends the run; wave 10 cleared wins it.

## Temporary visuals

`render/placeholder-view.ts` draws enemy orbs, pickups and chests as plain boxes. Replace it when the models exist. Enemies have their models (`render/enemy-view.ts`).

## Not wired

The shield bar (no activation key yet) and the multiplayer screen. The audio,
chat and voice settings are stored but wait for their systems.

## Settings

`ui/hooks/use-settings.ts` keeps `shared/types/settings.ts` in `localStorage`;
`Game.applySettings()` hands them to the input, camera, renderer and loop.
