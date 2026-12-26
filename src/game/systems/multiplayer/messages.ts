/* What the players of a session tell each other, above the replicated tables. */
import type { SavedBlast, SavedKit } from '../../../shared/types/saved-game.ts'
import type { BodyZone, WoundHit } from '../../entities/enemy/wounds.ts'
import type { ChestContent } from '../progression/loot-rolls.ts'
import type { ProjectileInput } from '../combat/projectile-system.ts'
import type { BeamFx, ParticleFx } from '../../weapons/types.ts'
import type { AimPose } from '../destruction-system.ts'
import type { StrikeOrder } from '../strike-system.ts'
import type { Row } from '../../net/world-delta.ts'
import type { DropMirror } from '../drop/drop-system.ts'

export type Point = { x: number; y: number; z: number }

/** Changes of the scenery, played by every player. */
export type SceneAction =
  | {
      type: 'gunfire'
      weapon: string
      aim: Point
      beams: readonly BeamFx[]
      particles: readonly ParticleFx[]
    }
  | { type: 'round'; round: ProjectileInput }
  | { type: 'shot'; pose: AimPose; reach: number | null }
  | { type: 'blast'; x: number; y: number; z: number; radius: number }
  | ({ type: 'breach'; dx: number; dz: number } & Point)
  | ({ type: 'strike' } & StrikeOrder)
  | ({ type: 'weapon-added'; weapon: string } & Point)
  | ({ type: 'weapon-removed'; weapon: string } & Point)

/** Player to host. */
export type GuestMessage =
  | { type: 'ready' }
  | { type: 'pose'; row: Row }
  | { type: 'hit'; enemy: number; damage: number }
  | {
      type: 'wound'
      enemy: number
      hit: WoundHit & { zone: BodyZone }
      damage: number
      shot: number
    }
  | { type: 'open'; chest: number }
  | { type: 'take'; pickup: number }
  /** What the player asks of the arrival: only the host decides. */
  | { type: 'drop'; action: 'stand' | 'jump' | 'skip' }
  | SceneAction

/** Host to players, sent with the snapshots. */
export type HostEvent =
  | { type: 'hurt'; to: number; damage: number }
  | { type: 'shove'; to: number; x: number; z: number; launch: number }
  | {
      type: 'reward'
      to: number
      source: 'pickup' | 'chest'
      content: ChestContent
    }
  | { type: 'launch'; x: number; z: number }
  | {
      type: 'restore'
      to: number
      kit: SavedKit | null
      blasts: SavedBlast[]
    }
  | { type: 'end'; victory: boolean }
  | { type: 'drop'; state: DropMirror; skipped: boolean }
  | (SceneAction & { from: number })
