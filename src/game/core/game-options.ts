import type { Wallet } from '@/shared/types/wallet'
import type { DifficultyId } from '@/game/data/difficulties'
import type { Session } from '@/game/net/session'
import type { SoundOutput } from '@/game/systems/audio/synth'
import type { CameraController, ControllableCamera } from '@/game/systems/camera/camera-controller'
import type { InputSystem } from '@/game/systems/input/input-system'
import type { PlayerInteractionSystem } from '@/game/systems/player/player-interaction-system'
import type { PlayerPhysicsSystem } from '@/game/systems/player/player-physics-system'
import type { WeaponRegistry } from '@/game/weapons/weapon-registry'
import type { World } from '@/game/world/world'
import type { EventBus } from '@/game/core/event-bus'
import type { GameLoop } from '@/game/core/game-loop'
import type { RenderingDependencies } from '@/game/core/rendering-stack'

/** Optional overrides of the game collaborators, used by tests. */
export interface GameOptions extends Partial<RenderingDependencies> {
  eventBus?: EventBus
  loop?: Pick<GameLoop, 'start' | 'stop'> & Partial<Pick<GameLoop, 'maxFps' | 'fps'>>
  canvas?: HTMLCanvasElement | null
  width?: number
  height?: number
  pixelRatio?: number
  seed?: string
  loadout?: readonly string[]
  world?: World
  overview?: boolean
  /** Hour the sky stays at, for development. */
  hour?: number
  input?: InputSystem
  physics?: PlayerPhysicsSystem
  interaction?: PlayerInteractionSystem
  cameraController?: CameraController
  camera?: ControllableCamera | null
  weaponRegistry?: WeaponRegistry | null
  /** ROY of the player; without it the stations cannot be used. */
  wallet?: Wallet
  /** Sound output; the browser synth with a canvas, silence without. */
  sound?: SoundOutput | null
}

/** Which collaborators the game built itself, and therefore disposes. */
export type Owned = Record<keyof RenderingDependencies | 'world' | 'weaponRegistry', boolean>

/** What the player starts a run with. */
export interface RunOptions {
  /** Weapon ids carried by this run, instead of the game loadout. */
  weapons?: readonly string[]
  difficulty?: DifficultyId
  /** Session the run is played in with others. */
  session?: Session | null
  /** Arrive by air; `skippable` once the player has seen it. */
  drop?: { skippable: boolean } | null
}
