import type { Settings } from '../types/settings.ts'
import { deepFreeze } from '../utils/deep-freeze.ts'
import { DEFAULT_BINDINGS } from './controls.ts'

/** Numeric settings: smallest, largest and step offered. */
export const SETTING_RANGES = deepFreeze({
  sensitivity: { min: 0.1, max: 3, step: 0.05 },
  aimSensitivity: { min: 0.1, max: 2, step: 0.05 },
  fov: { min: 60, max: 100, step: 1 },
  maxFps: { min: 0, max: 240, step: 6 },
  percent: { min: 0, max: 100, step: 5 },
  scale: { min: 75, max: 130, step: 5 },
  micGain: { min: 0, max: 200, step: 5 },
  range: { min: 5, max: 100, step: 5 },
})

/** Settings a player starts with. */
export const DEFAULT_SETTINGS: Readonly<Settings> = deepFreeze({
  controls: {
    bindings: DEFAULT_BINDINGS,
    sensitivity: 1,
    aimSensitivity: 1,
    invertY: false,
    toggleAim: false,
    toggleSprint: false,
  },
  display: {
    view: 'third',
    quality: 'high',
    fullscreen: false,
    fov: 78,
    maxFps: 0,
    showFps: false,
    screenShake: 100,
    headBob: true,
    blood: true,
  },
  hud: { scale: 100, compass: true, minimap: true, crosshair: 'white' },
  audio: {
    master: 80,
    effects: 80,
    ambience: 70,
    music: 60,
    interface: 70,
    muted: false,
  },
  chat: { enabled: true, opacity: 50, fontScale: 100 },
  voice: {
    enabled: false,
    mode: 'push-to-talk',
    threshold: 30,
    microphone: '',
    volume: 80,
    micGain: 100,
    range: 30,
  },
})
