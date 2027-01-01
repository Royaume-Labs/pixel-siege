/*
 * One frame of the game: the state decides what goes on. Alone, nothing moves
 * outside the playing state; in a session, the others play on behind a menu.
 */
import { CORE_EVENTS, GAME_STATES, MENU_STATES } from "@/game/core/constants"
import { readFrame } from "@/game/core/game-input"
import type { Game } from "@/game/core/game"
import { updateRun } from "@/game/run/run-frame"

/** A vote is on and nothing shows it: it opened while a menu covered the run. */
const voteWaiting = ({ progression }: Game) => progression?.phase === "choosing" && progression.offer.length > 0

export const updateGame = (game: Game, dt: number) => {
  // The pause menu lets the music die down, and keeps its place.
  const track = game.sound.track()
  game.audio?.music(track === "menu" && game.menuMusicOff ? null : track, game.state === GAME_STATES.PAUSED)
  const playing = game.state === GAME_STATES.PLAYING

  if (!playing && !(game.link && MENU_STATES.includes(game.state))) return

  const asks = readFrame(game.input, game.asks)

  // The vote opened while a menu covered the run: it shows now.
  if (playing && voteWaiting(game)) {
    game.openMods()
    return
  }
  if (playing && asks.pause) {
    game.pause()
    return
  }

  // The squad voted, or was left to its own devices: the screen of the vote goes.
  if (game.state === GAME_STATES.MODS && game.progression?.phase !== "choosing") {
    game.closeMods()
    return
  }

  // Everybody sits in their pause menu: the run waits, as in Black Ops II.
  if (game.link?.frozen()) {
    game.link.update(dt)
    return
  }

  if (playing && asks.chat) game.events.emit(CORE_EVENTS.CHAT_REQUESTED, {})
  if (playing && asks.voice) game.events.emit(CORE_EVENTS.VOICE_TOGGLE_REQUESTED, {})

  // The list of the players shows and hides with its key at once: the next snapshot of the HUD would make it wait.
  const listed = playing && asks.playersShown

  if (listed !== game.playersListed) {
    game.playersListed = listed
    game.publishHud()
  }

  // Down with a second chance to buy: jump to take it, reload to give up.
  if (playing && game.chances.offer && game.player) {
    if (asks.jump) void game.chances.accept()
    else if (asks.reload) game.chances.decline()
  }

  if (asks.mute) game.events.emit(CORE_EVENTS.MUTE_TOGGLED, {})
  game.time += dt
  if (playing && asks.nightVision) game.toggleNightVision()

  if (playing && asks.map) {
    game.mapOpen = !game.mapOpen
    game.publishHud()
  }

  if (game.player && game.arrival.underway) game.arrival.update(dt)
  else if (game.player && !updateRun(game, dt)) return
  game.input.endFrame()
}
