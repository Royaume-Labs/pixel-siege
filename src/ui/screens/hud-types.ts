// What the UI reads from the game. The part the game publishes lives in
// `shared/`, since the game side cannot import from `ui/`.
import type {
  HudAnnouncement,
  HudBoss,
  HudLauncher,
  HudUpdate,
  HudWeapons,
  MapPosition,
  MapRect,
} from '../../shared/types/hud.ts'

export type * from '../../shared/types/hud.ts'

export interface HudVitals {
  /** Shield points joined to the health bar. */
  guard?: number
  health: HudUpdate['health']
  /** Absent while the game has no shield. */
  shield?: { active: boolean; cooldown: number; charge: number }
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
  walls: MapRect[]
  /** The two crossing roads of the showcase when absent. */
  roads?: MapRect[]
  chests: { x: number; y: number; content: 'weapon' | 'supply' }[]
  enemies: { x: number; y: number; type: string }[]
}

export interface HudSnapshot {
  heading: number
  /** Absent while the game has no waves nor score. */
  run?: HudRun
  boss?: HudBoss | null
  announcement?: HudAnnouncement | null
  objectives: HudObjective[]
  vitals: HudVitals
  credits?: number | null
  roy?: boolean
  machine?: HudUpdate['machine']
  order?: HudUpdate['order']
  upgrade?: HudUpdate['upgrade']
  crateInReach?: boolean
  life?: HudUpdate['life']
  streak?: HudUpdate['streak']
  /** Picking up leaves a carried weapon behind. */
  swaps?: boolean
  /** Hits taken in the run. */
  hurt?: number
  abilities: HudAbility[]
  weapons: HudWeapons
  minimap: HudMinimap
  crosshair: { spread: number }
  position?: MapPosition
  dead?: boolean
  pickup?: string | null
  notice?: string | null
  chestInReach?: boolean
  launcher?: HudLauncher | null
}
