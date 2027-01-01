/*
 * What the game is built from, and what it built itself. Everything it was
 * given stays its owner's; everything it made for want of one it disposes.
 */
import type { GpuInfo } from "@/game/render/gpu-tier"
import { InputSystem } from "@/game/systems/input/input-system"
import { PlayerInteractionSystem } from "@/game/systems/player/player-interaction-system"
import { PlayerPhysicsSystem } from "@/game/systems/player/player-physics-system"
import { CameraController } from "@/game/systems/camera/camera-controller"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { World } from "@/game/world/world"
import { EventBus } from "@/game/core/event-bus"
import { createRenderingStack, type RenderingDependencies } from "@/game/core/rendering-stack"
import type { GameInput } from "@/game/core/game-input"
import type { GameOptions, Owned } from "@/game/core/game-options"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"

/** The collaborators a game runs on, whether given or built. */
export interface GameParts extends RenderingDependencies {
  events: EventBus
  /** The loop the game was given; it loops on its own without one. */
  loop: GameOptions["loop"]
  owned: Owned
  world: World
  input: GameInput
  physics: PlayerPhysicsSystem
  interaction: PlayerInteractionSystem
  cameraController: CameraController | null
  weaponRegistry: WeaponRegistry
  /** What the machine bears, as its WebGL context says: nothing told, the middle tier. */
  gpu: GpuInfo
}

/** Cores the machine has, as the browser says: eight when it says nothing. */
const coresOf = () => (typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 8)

/** Builds what the options leave out: a game given nothing runs headless, on an empty world. */
export const createGameParts = (options: GameOptions): GameParts => {
  const { loop, eventBus, canvas, world, input, physics, interaction, cameraController, camera, weaponRegistry } = options
  const events = eventBus ?? new EventBus()
  const built = createRenderingStack({
    canvas: canvas ?? null,
    width: options.width ?? 1,
    height: options.height ?? 1,
    pixelRatio: options.pixelRatio,
    renderer: options.renderer ?? null,
    sceneManager: options.sceneManager ?? null,
    cameraManager: options.cameraManager ?? null,
    assetManager: options.assetManager ?? null,
    modelFactory: options.modelFactory ?? null,
  })
  const madeWorld = world ?? new World()
  const madeInput = input ?? new InputSystem({ eventBus: events, canvas: canvas ?? null })

  return {
    events,
    loop,
    renderer: built.renderer,
    sceneManager: built.sceneManager,
    cameraManager: built.cameraManager,
    assetManager: built.assetManager,
    modelFactory: built.modelFactory,
    owned: { ...built.owned, world: !world, weaponRegistry: !weaponRegistry },
    world: madeWorld,
    input: madeInput,
    physics: physics ?? new PlayerPhysicsSystem({ world: madeWorld, events }),
    interaction: interaction ?? new PlayerInteractionSystem({ input: madeInput, events, world: madeWorld }),
    cameraController:
      cameraController ?? (built.cameraManager || camera ? new CameraController({ world: madeWorld, cameraManager: built.cameraManager, camera }) : null),
    weaponRegistry: weaponRegistry ?? createWeaponRegistry(),
    // The machine is read once, from the context the game draws with: a headless game knows nothing of it.
    gpu: built.renderer?.webgl?.getContext ? built.renderer.gpu(coresOf()) : { renderer: "", tier: "medium" },
  }
}

/** Releases what the game built itself; what it was given stays its owner's. */
export const disposeParts = (parts: GameParts) => {
  const { owned } = parts

  parts.interaction.dispose()
  parts.physics.dispose()
  parts.cameraController?.dispose()
  if (owned.weaponRegistry) parts.weaponRegistry.dispose()
  parts.input.dispose()
  if (owned.renderer) parts.renderer?.dispose()
  if (owned.sceneManager) parts.sceneManager?.dispose()
  if (owned.cameraManager) parts.cameraManager?.dispose()
  if (owned.modelFactory) parts.modelFactory?.dispose()
  if (owned.assetManager) parts.assetManager?.dispose()
  if (owned.world) parts.world.dispose()
}
