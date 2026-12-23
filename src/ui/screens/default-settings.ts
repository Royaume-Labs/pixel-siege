export interface Settings {
  master: number
  effects: number
  music: number
  muted: boolean
  view: string
  fullscreen: boolean
  quality: string
}

/** Settings a player starts with. */
export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  master: 80,
  effects: 80,
  music: 60,
  muted: false,
  view: 'first',
  fullscreen: false,
  quality: 'high',
})
