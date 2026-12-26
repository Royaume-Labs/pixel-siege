/* What a link may touch of the run it is wired into. */
import type { SavedBlast, SavedKit } from '../../../shared/types/saved-game.ts'
import type { EventBus } from '../../core/event-bus.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Session } from '../../net/session.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import type { World } from '../../world/world.ts'
import type { DestructionSystem } from '../destruction-system.ts'
import type { EnemySystem } from '../enemies/enemy-system.ts'
import type { GroundWeaponSystem } from '../ground-weapon-system.ts'
import type { MissileSystem } from '../missile-system.ts'
import type { StrikeOrder } from '../strike-system.ts'
import type { SceneAction } from './messages.ts'
import type { DropSystem } from '../drop/drop-system.ts'
import type { ProjectileInput } from '../combat/projectile-system.ts'
import type { LootSystem } from '../progression/loot-system.ts'
import type { ProgressionSystem } from '../progression/progression-system.ts'

export interface LinkContext {
  session: Session
  events: EventBus
  player: Player
  world: World
  weapons: WeaponRegistry
  enemies: () => EnemySystem
  progression: () => ProgressionSystem
  loot: () => LootSystem
  ground: () => GroundWeaponSystem | null
  destruction: () => DestructionSystem | null
  missile: () => MissileSystem | null
  /** Play a strike another player called. */
  strike(order: StrikeOrder): void
  /** Draw the shot another player fired. */
  gunfire(shot: Extract<SceneAction, { type: 'gunfire' }>): void
  /** Show a round another player sent flying, without its damage. */
  ghostRound(round: ProjectileInput): void
  /** Another player's blast went off here. */
  clearRounds(x: number, y: number, z: number): void
  /** What a resumed game keeps for the next player to join. */
  rejoin?(): { kit: SavedKit | null; blasts: SavedBlast[] } | null
  /** Take back the kit and the ruins of a resumed game. */
  restore?(kit: SavedKit | null, blasts: SavedBlast[]): void
  /** The arrival under way or done; `null` in a run without one. */
  drop?(): DropSystem | null
  /** A player asks to stand, jump or skip. */
  dropAction?(from: number, action: 'stand' | 'jump' | 'skip'): void
  /** The run is over for everyone. */
  end(): void
}

/** The part a session plays in a run, on the host or on a guest. */
export interface Link {
  readonly role: 'host' | 'guest'
  /** The players on the other machines. */
  readonly others: readonly Player[]
  update(dt: number): void
  /** A guest asks the host for a part of the arrival. */
  ask?(action: 'stand' | 'jump' | 'skip'): void
  /** A scenery change made by the local player. */
  act(action: SceneAction): void
  dispose(): void
}
