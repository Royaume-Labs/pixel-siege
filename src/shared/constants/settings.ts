import type { Settings } from "@/shared/types/settings"
import { deepFreeze } from "@/shared/utils/deep-freeze"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"

export interface SettingRange {
  min: number
  max: number
  step: number
}

const PERCENT: SettingRange = { min: 0, max: 100, step: 5 }
const SCALE: SettingRange = { min: 75, max: 130, step: 5 }

/** Every numeric setting, by name: the smallest, the largest and the step its slider offers. A saved value is kept inside its range. */
export const SETTING_RANGES = deepFreeze({
  sensitivity: { min: 0.1, max: 3, step: 0.05 },
  aimSensitivity: { min: 0.1, max: 2, step: 0.05 },
  fov: { min: 60, max: 100, step: 1 },
  maxFps: { min: 0, max: 240, step: 6 },
  screenShake: PERCENT,
  scale: SCALE,
  fontScale: SCALE,
  master: PERCENT,
  effects: PERCENT,
  ambience: PERCENT,
  music: PERCENT,
  interface: PERCENT,
  opacity: PERCENT,
  threshold: PERCENT,
  volume: PERCENT,
  micGain: { min: 0, max: 200, step: 5 },
  range: { min: 5, max: 100, step: 5 },
})

/** Every setting holding one of a few words, by name: the words it may hold. A saved word is kept only among them. */
export const SETTING_CHOICES = deepFreeze({
  view: ["first", "third"],
  quality: ["auto", "high", "medium", "low"],
  crosshair: ["white", "green", "yellow", "cyan", "red", "none"],
  mode: ["push-to-talk", "voice-activity"],
} as const)

/** Settings a player starts with. */
export const DEFAULT_SETTINGS: Readonly<Settings> = deepFreeze({
  controls: { bindings: DEFAULT_BINDINGS, sensitivity: 1, aimSensitivity: 1, invertY: false, toggleAim: false, toggleSprint: false },
  display: { view: "third", quality: "auto", fullscreen: false, fov: 78, maxFps: 0, showFps: false, screenShake: 100, headBob: true, blood: true },
  hud: { scale: 100, compass: true, minimap: true, crosshair: "white" },
  audio: { master: 80, effects: 80, ambience: 70, music: 60, interface: 70, muted: false, menuMuted: false },
  chat: { enabled: true, opacity: 50, fontScale: 100 },
  voice: { enabled: false, mode: "push-to-talk", threshold: 30, microphone: "", volume: 80, micGain: 100, range: 30 },
})
