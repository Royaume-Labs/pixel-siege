/*
 * What the run asks of the keyboard and the mouse, read in one place. The
 * game names its keys here by what they ask, and reads the answers once a
 * frame; the systems that read the input themselves (the movement, the
 * weapons, the stations, the arrival) name their own.
 */
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import type { ControlSettings } from "@/shared/types/settings"

/** What the game asks of the input system; a test hands one that answers all of it. */
export interface GameInput {
  /** Whether an action is held. */
  isDown(action: string): boolean
  /** Whether an action went down since the last `endFrame()`. */
  wasPressed(action: string): boolean
  /** Read and clear the look of the frame, in `out`. */
  consumeLook(out?: { x: number; y: number }): {
    x: number
    y: number
  }
  consumeWheelSteps(): number
  consumeWeaponSlot(): number | null
  /** The keys and the mouse follow the player's settings. */
  setControls(controls: Readonly<ControlSettings>): void
  /** Played on a touch screen: no pointer lock and no mouse. */
  setTouch(touch: boolean): void
  /** Listen to the page; false without anything to listen to. */
  attach(): boolean
  /** While off, the keys of the run are ignored. */
  setActive(active: boolean): void
  /** Forget what is held, as when a text is typed. */
  release(): void
  requestPointerLock(): void
  exitPointerLock(): void
  readonly pointerLocked: boolean
  endFrame(): void
  dispose(): void
}

/** What the keys asked during the frame, each true on the frame its key went down; held keys as they stand. */
export interface FrameAsks {
  /** The pause menu, by its key or by Escape. */
  pause: boolean
  chat: boolean
  voice: boolean
  mute: boolean
  nightVision: boolean
  map: boolean
  /** The list of the players is held shown. */
  playersShown: boolean
  /** A jump takes the second chance on offer. */
  jump: boolean
  /** A reload gives the second chance up. */
  reload: boolean
  drop: boolean
  /** The trigger went down, and whether it is held. */
  fire: boolean
  fireHeld: boolean
  grenade: boolean
  medkit: boolean
  /** The sights are held up. */
  aiming: boolean
}

export const createFrameAsks = (): FrameAsks => ({
  pause: false,
  chat: false,
  voice: false,
  mute: false,
  nightVision: false,
  map: false,
  playersShown: false,
  jump: false,
  reload: false,
  drop: false,
  fire: false,
  fireHeld: false,
  grenade: false,
  medkit: false,
  aiming: false,
})

/** Reads what the keys asked into `asks`, filled in place: nothing is made in the loop. */
export const readFrame = (input: GameInput, asks: FrameAsks): FrameAsks => {
  asks.pause = input.wasPressed(INPUT_ACTIONS.PAUSE) || input.wasPressed(INPUT_ACTIONS.TOGGLE_PAUSE)
  asks.chat = input.wasPressed(INPUT_ACTIONS.OPEN_CHAT)
  asks.voice = input.wasPressed(INPUT_ACTIONS.TOGGLE_VOICE)
  asks.mute = input.wasPressed(INPUT_ACTIONS.TOGGLE_AUDIO)
  asks.nightVision = input.wasPressed(INPUT_ACTIONS.NIGHT_VISION)
  asks.map = input.wasPressed(INPUT_ACTIONS.OPEN_MAP)
  asks.playersShown = input.isDown(INPUT_ACTIONS.SHOW_PLAYERS)
  asks.jump = input.wasPressed(INPUT_ACTIONS.JUMP)
  asks.reload = input.wasPressed(INPUT_ACTIONS.RELOAD)
  asks.drop = input.wasPressed(INPUT_ACTIONS.DROP)
  asks.fire = input.wasPressed(INPUT_ACTIONS.FIRE)
  asks.fireHeld = input.isDown(INPUT_ACTIONS.FIRE)
  asks.grenade = input.wasPressed(INPUT_ACTIONS.GRENADE)
  asks.medkit = input.wasPressed(INPUT_ACTIONS.MEDKIT)
  asks.aiming = input.isDown(INPUT_ACTIONS.AIM)

  return asks
}
