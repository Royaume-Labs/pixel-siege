// What the UI reads from the game. The part the game publishes lives in
// `shared/`, since the game side cannot import from `ui/`.
import type {
  HudLauncher,
  HudUpdate,
  HudWeapons,
  MapPosition,
} from '../../shared/types/hud.ts'

export type * from '../../shared/types/hud.ts'

export interface HudVitals {
  health: HudUpdate['health']
  shield: { active: boolean; cooldown: number; charge: number }
}

export interface HudAbility {
  key: string
  label: string
  /** Remaining time in seconds, 0 when ready. */
  cooldown: number
}

export interface HudObjective {
  label: string
  done: boolean
}

export interface HudRun {
  wave: number
  waveCount: number
  score: number
  kills: number
  difficulty: string
  seed: string
}

export interface HudMinimap {
  walls: { x: number; y: number; width: number; height: number }[]
  chests: { x: number; y: number; content: 'weapon' | 'supply' }[]
  enemies: { x: number; y: number; type: string }[]
}

export interface HudSnapshot {
  heading: number
  run: HudRun
  objectives: HudObjective[]
  vitals: HudVitals
  abilities: HudAbility[]
  weapons: HudWeapons
  minimap: HudMinimap
  crosshair: { spread: number }
  position?: MapPosition
  dead?: boolean
  launcher?: HudLauncher | null
}
