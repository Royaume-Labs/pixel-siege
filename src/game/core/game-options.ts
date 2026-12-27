import type { Wallet } from '../../shared/types/wallet.ts'
import type { DifficultyId } from '../data/difficulties.ts'
import type { Session } from '../net/session.ts'
import type { SoundOutput } from '../systems/audio/synth.ts'
import type { CameraController, ControllableCamera } from '../systems/camera/camera-controller.ts'
import type { InputSystem } from '../systems/input/input-system.ts'
import type { PlayerInteractionSystem } from '../systems/player/player-interaction-system.ts'
import type { PlayerPhysicsSystem } from '../systems/player/player-physics-system.ts'
import type { WeaponRegistry } from '../weapons/weapon-registry.ts'
import type { World } from '../world/world.ts'
import type { EventBus } from './event-bus.ts'
import type { GameLoop } from './game-loop.ts'
import type { RenderingDependencies } from './rendering-stack.ts'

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
