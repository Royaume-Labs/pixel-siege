import type { Bindings } from "@/shared/constants/controls"

export interface ControlSettings {
  bindings: Bindings
  /** Multiplier of the mouse look, 1 by default. */
  sensitivity: number
  /** Extra multiplier while aiming. */
  aimSensitivity: number
  invertY: boolean
  /** Press once to aim, again to stop, instead of holding. */
  toggleAim: boolean
  toggleSprint: boolean
}

export interface DisplaySettings {
  view: "first" | "third"
  /** `auto` reads the machine and lets the resolution follow the frames; the others are the player's word. */
  quality: "auto" | "high" | "medium" | "low"
  fullscreen: boolean
  /** Vertical field of view in degrees. */
  fov: number
  /** Frames per second, 0 for no limit. */
  maxFps: number
  showFps: boolean
  /** Camera shake, 0 to 100 percent. */
  screenShake: number
  /** The head moves with the steps, walking and running. */
  headBob: boolean
  blood: boolean
}

export interface HudSettings {
  /** Size of the HUD, percent. */
  scale: number
  compass: boolean
  minimap: boolean
  crosshair: "white" | "green" | "yellow" | "cyan" | "red" | "none"
}

export interface AudioSettings {
  master: number
  effects: number
  ambience: number
  music: number
  interface: number
  muted: boolean
  /** The theme of the menus alone is cut; a run keeps its music. */
  menuMuted: boolean
}

export interface ChatSettings {
  enabled: boolean
  /** Background of the chat, 0 to 100 percent. */
  opacity: number
  /** Size of the chat text, percent. */
  fontScale: number
}

export interface VoiceSettings {
  enabled: boolean
  mode: "push-to-talk" | "voice-activity"
  /** Microphone level from which voice detection transmits, 0 to 100. */
  threshold: number
  volume: number
  /** Name of the chosen microphone, empty for the system default. */
  microphone: string
  /** Microphone gain, 0 to 200 percent. */
  micGain: number
  /** Metres beyond which another player is not heard. */
  range: number
}

export interface Settings {
  controls: ControlSettings
  display: DisplaySettings
  hud: HudSettings
  audio: AudioSettings
  chat: ChatSettings
  voice: VoiceSettings
}
