import { CORE_EVENTS, GAME_STATES } from './constants.js'
import { EventBus } from './event-bus.js'
import { GameLoop } from './game-loop.js'
import { hashSeed, SeededRandom } from './rng.js'
import { DIFFICULTIES } from '../data/difficulties.js'
import { Player } from '../entities/player/player.js'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.js'
import { WEAPON_EVENTS } from '../weapons/weapon-events.js'
import { CameraController } from '../systems/camera/camera-controller.js'
import { CombatSystem } from '../systems/combat/combat-system.js'
import { ExplosionSystem } from '../systems/combat/explosion-system.js'
import { ProjectileSystem } from '../systems/combat/projectile-system.js'
import { StatusEffectSystem } from '../systems/combat/status-effect-system.js'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.js'
import { INPUT_EVENTS, InputSystem } from '../systems/input/input-system.js'
import { PlayerInteractionSystem } from '../systems/player/player-interaction-system.js'
import { PlayerMovementSystem } from '../systems/player/player-movement-system.js'
import { PlayerPhysicsSystem } from '../systems/player/player-physics-system.js'
import { AssetManager } from '../render/asset-manager.js'
import { ASSET_TYPES, registerKnownAssets } from '../render/asset-registry.js'
import { CameraManager } from '../render/camera-manager.js'
import { PlayerCharacterView } from '../render/character-view.js'
import { ModelFactory } from '../render/model-factory.js'
import { ModelLoader } from '../render/model-loader.js'
import { Renderer } from '../render/renderer.js'
import { SceneManager } from '../render/scene-manager.js'
import { createLegacyStructureRegistry } from '../world/structures/legacy-buildings.js'
import { World } from '../world/world.js'
import { DEFAULT_SEED } from '../world/world-constants.js'
import { WorldGenerator } from '../world/world-generator.js'

/**
 * State machine transitions of the game. Each transition method only runs
 * from its source state, so a stale UI callback cannot jump to an invalid
 * state.
 */
const TRANSITIONS = Object.freeze({
  startRun: Object.freeze({
    from: GAME_STATES.MENU,
    to: GAME_STATES.PLAYING,
  }),
  pause: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.PAUSED,
  }),
  resume: Object.freeze({
    from: GAME_STATES.PAUSED,
    to: GAME_STATES.PLAYING,
  }),
  openMods: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.MODS,
  }),
  closeMods: Object.freeze({
    from: GAME_STATES.MODS,
    to: GAME_STATES.PLAYING,
  }),
  endRun: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.END,
  }),
  returnToMenu: Object.freeze({
    from: GAME_STATES.END,
    to: GAME_STATES.MENU,
  }),
})

const EMPTY_ENEMIES = Object.freeze([])

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}

function createDefaultWorld() {
  return new World({
    generator: new WorldGenerator({
      registry: createLegacyStructureRegistry(),
    }),
  })
}

/**
 * Game orchestrator and state machine.
 *
 * This is the only core file allowed to wire the other game layers. It owns
 * the lifecycle, the event bus, the loop, the state machine and, when a
 * canvas or rendering dependencies are supplied, the rendering stack (scene,
 * camera, WebGL renderer and asset pipeline) together with the run-scoped
 * player stack started by `startRun()`:
 *
 * - `InputSystem` produces input state and actions;
 * - `Player` holds the logical player state;
 * - `PlayerPhysicsSystem` applies gravity, support, jumps, landings and
 *   collision resolution through the `World` collision API;
 * - `PlayerMovementSystem` turns input into look, view, dash, jump and
 *   horizontal movement;
 * - `CombatSystem` turns input into weapon selection, reloads and shots
 *   through the weapon SDK, spawns projectiles and explosions and applies
 *   damage and status effects;
 * - `ProjectileSystem`, `ExplosionSystem` and `StatusEffectSystem` resolve
 *   projectile impacts, area damage and active status effects;
 * - `PlayerInteractionSystem` dispatches the interact action to registered
 *   handlers;
 * - `CameraController` follows the resulting player transform last;
 * - `PlayerCharacterView` mirrors the player on the character rig (when the
 *   rendering stack exists).
 *
 * Without a canvas or renderer the game stays headless, which keeps it
 * runnable in a plain Node test environment.
 */
export class Game {
  /**
   * @param {object} [dependencies] Optional overrides used by tests.
   * @param {EventBus} [dependencies.eventBus]
   * @param {{ start: () => void, stop: () => void }} [dependencies.loop]
   * @param {HTMLCanvasElement} [dependencies.canvas] Browser canvas; when
   *   provided the game builds the scene, camera, renderer and asset pipeline.
   * @param {number} [dependencies.width]
   * @param {number} [dependencies.height]
   * @param {number} [dependencies.pixelRatio]
   * @param {Renderer} [dependencies.renderer]
   * @param {SceneManager} [dependencies.sceneManager]
   * @param {CameraManager} [dependencies.cameraManager]
   * @param {AssetManager} [dependencies.assetManager]
   * @param {ModelFactory} [dependencies.modelFactory]
   * @param {World} [dependencies.world] World instance; a generated legacy
   *   world is created by default.
   * @param {InputSystem} [dependencies.input]
   * @param {PlayerPhysicsSystem} [dependencies.physics]
   * @param {PlayerInteractionSystem} [dependencies.interaction]
   * @param {CameraController} [dependencies.cameraController]
   * @param {object} [dependencies.camera] Camera object driven by the camera
   *   controller when no `CameraManager` is supplied.
   * @param {import('../weapons/weapon-registry.js').WeaponRegistry} [dependencies.weaponRegistry]
   *   Weapon registry; a registry with the 12 legacy weapons is created by
   *   default.
   */
  constructor({
    eventBus,
    loop,
    canvas = null,
    width = 1,
    height = 1,
    pixelRatio,
    renderer = null,
    sceneManager = null,
    cameraManager = null,
    assetManager = null,
    modelFactory = null,
    world,
    input,
    physics,
    interaction,
    cameraController,
    camera = null,
    weaponRegistry = null,
  } = {}) {
    this.events = eventBus ?? new EventBus()
    this.loop = loop ?? new GameLoop(this)
    this.state = GAME_STATES.MENU
    this.time = 0
    this.disposed = false

    const stack = createRenderingStack({
      canvas,
      width,
      height,
      pixelRatio,
      renderer,
      sceneManager,
      cameraManager,
      assetManager,
      modelFactory,
    })
    this.renderer = stack.renderer
    this.sceneManager = stack.sceneManager
    this.cameraManager = stack.cameraManager
    this.assetManager = stack.assetManager
    this.modelFactory = stack.modelFactory
    this.owned = stack.owned

    this.seed = DEFAULT_SEED
    this.owned.world = !world
    this.world = world ?? createDefaultWorld()

    this.input = input ?? new InputSystem({ eventBus: this.events, canvas })
    this.input.attach?.()

    this.physics =
      physics ??
      new PlayerPhysicsSystem({ world: this.world, events: this.events })
    this.interaction =
      interaction ??
      new PlayerInteractionSystem({
        input: this.input,
        events: this.events,
        world: this.world,
      })

    this.cameraController =
      cameraController ??
      (this.cameraManager || camera
        ? new CameraController({
            world: this.world,
            cameraManager: this.cameraManager,
            camera,
          })
        : null)

    /** Weapon definitions and capability registry (lives for the game). */
    this.owned.weaponRegistry = !weaponRegistry
    this.weaponRegistry = weaponRegistry ?? createWeaponRegistry()
    /** Seeded gameplay RNG of the current run, `null` outside a run. */
    this.rng = null

    /** Run-scoped player, `null` outside a run. */
    this.player = null
    /** Run-scoped movement system, `null` outside a run. */
    this.movementSystem = null
    /** Run-scoped combat systems, `null` outside a run. */
    this.combatSystem = null
    this.projectileSystem = null
    this.explosionSystem = null
    this.statusEffectSystem = null
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null

    // Legacy: losing the pointer lock during a run opens the pause screen.
    this.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
      if (this.state === GAME_STATES.PLAYING) this.pause()
    })

    // Legacy `explode`: a large blast shakes the camera
    // (`G.shake = max(G.shake, clamp(radius / 7, 0.25, 1.1))`).
    this.events.on(WEAPON_EVENTS.EXPLOSION, (payload) => {
      if (!this.cameraController || payload.radius <= 2.5) return
      this.cameraController.addShake(clamp(payload.radius / 7, 0.25, 1.1))
    })
  }

  /**
   * Start the animation loop. Rendering and updates run from the loop
   * callbacks; the state decides which updates are active.
   */
  start() {
    this.#assertNotDisposed()
    this.loop.start()
  }

  /**
   * Stop the animation loop without releasing the game.
   */
  stop() {
    this.loop.stop()
  }

  /**
   * Stop the loop, release every listener, run object and the resources the
   * game created itself, then make the instance unusable. Safe to call
   * several times.
   */
  dispose() {
    if (this.disposed) return

    this.loop.stop()
    this.#teardownRun()
    this.interaction?.dispose?.()
    this.physics?.dispose?.()
    this.cameraController?.dispose?.()
    if (this.owned.weaponRegistry) this.weaponRegistry?.dispose()
    this.input?.dispose?.()
    if (this.owned.renderer) this.renderer?.dispose()
    if (this.owned.sceneManager) this.sceneManager?.dispose()
    if (this.owned.cameraManager) this.cameraManager?.dispose()
    if (this.owned.modelFactory) this.modelFactory?.dispose()
    if (this.owned.assetManager) this.assetManager?.dispose()
    if (this.owned.world) this.world?.dispose?.()
    this.events.clear()
    this.disposed = true
  }

  /**
   * Advance the active gameplay by `dt` seconds. Nothing is updated outside
   * the playing state, so menus, pause and mod selection freeze gameplay
   * while rendering keeps running.
   *
   * Legacy frame order: input is already tracked, the player moves and lands,
   * interactions consume their edge, then the camera and the character
   * representation follow the resulting player transform on the same frame.
   *
   * @param {number} dt Clamped frame delta in seconds.
   */
  update(dt) {
    if (this.disposed || this.state !== GAME_STATES.PLAYING) return

    if (
      this.input?.wasPressed?.(INPUT_ACTIONS.PAUSE) ||
      this.input?.wasPressed?.(INPUT_ACTIONS.TOGGLE_PAUSE)
    ) {
      this.pause()
      return
    }

    this.time += dt

    if (this.player) {
      this.movementSystem?.update(dt)
      this.combatSystem?.update(dt)
      this.projectileSystem?.update(dt)
      this.statusEffectSystem?.update(dt)
      this.cameraController?.setZoom?.(
        this.player.weaponry.current?.definition.stats.zoom ?? 1,
      )
      this.interaction?.update?.(dt, this.player)
      this.cameraController?.update?.(dt, this.player)
      this.characterView?.update?.(dt, this.player)
    }
    this.input?.endFrame?.()
  }

  /**
   * Render the current frame through the camera. Rendering runs in every
   * state; it is a no-op when the game has no renderer or camera.
   */
  render() {
    if (this.disposed) return
    if (!this.renderer || !this.cameraManager) return
    this.renderer.render(this.cameraManager)
  }

  /**
   * Apply a viewport change to the renderer and the camera.
   *
   * @param {number} width Positive viewport width in pixels.
   * @param {number} height Positive viewport height in pixels.
   * @param {number} [pixelRatio]
   */
  resize(width, height, pixelRatio) {
    this.#assertNotDisposed()
    if (this.renderer) this.renderer.resize(width, height, pixelRatio)
    if (this.cameraManager) this.cameraManager.resize(width, height)
  }

  /**
   * Start a run from the menu: regenerate the world from `seed`, spawn the
   * player at the world spawn, create the player systems and the character
   * representation, reset the run clock and enter the playing state.
   *
   * @param {unknown} [seed] Seed string; defaults to the current game seed.
   */
  startRun(seed = this.seed) {
    this.#assertTransition('startRun')
    this.seed = seed
    this.#teardownRun()
    this.time = 0
    this.#prepareRun(seed)
    this.#applyState(TRANSITIONS.startRun.to)
  }

  /**
   * Pause an active run.
   */
  pause() {
    this.#transition('pause')
  }

  /**
   * Resume a paused run.
   */
  resume() {
    this.#transition('resume')
  }

  /**
   * Open the mod picker at the end of a wave.
   */
  openMods() {
    this.#transition('openMods')
  }

  /**
   * Close the mod picker and return to the run.
   */
  closeMods() {
    this.#transition('closeMods')
  }

  /**
   * End the current run (victory or defeat) and release the run objects.
   */
  endRun() {
    this.#transition('endRun')
    this.#teardownRun()
  }

  /**
   * Leave the end screen and go back to the menu.
   */
  returnToMenu() {
    this.#transition('returnToMenu')
  }

  #prepareRun(seed) {
    if (this.world?.generator && typeof this.world.regenerate === 'function') {
      this.world.regenerate(seed)
    }

    const spawn = this.world?.spawn ?? { x: 0, z: 0 }
    this.rng = new SeededRandom(hashSeed(`combat:${String(seed)}`))
    this.player = new Player({
      id: 1,
      events: this.events,
      position: { x: spawn.x ?? 0, y: 0, z: spawn.z ?? 0 },
    })
    this.#giveStartingWeapons()
    this.movementSystem = new PlayerMovementSystem({
      player: this.player,
      input: this.input,
      physics: this.physics,
      events: this.events,
    })
    this.#createCombatSystems()

    this.cameraController?.reset?.()
    this.cameraController?.setWorld?.(this.world)
    this.cameraController?.setPlayer?.(this.player)

    if (this.modelFactory && this.sceneManager) {
      const view = new PlayerCharacterView({ modelFactory: this.modelFactory })
      this.characterView = view
      this.sceneManager.add(view.group)
      this.characterReady = view.load().catch((error) => {
        this.characterLoadError = error
      })
    }
  }

  /**
   * Give the starting weapons of the run. Difficulty selection does not exist
   * yet (progression task): the legacy normal loadout is used (`pistol` only,
   * `startAmmo` 1.0). Mods are owned by the player and applied to the weapon
   * instances and formulas by the combat layer.
   */
  #giveStartingWeapons() {
    const difficulty = DIFFICULTIES.normal
    const weaponry = this.player.weaponry
    for (const id of difficulty.start) {
      weaponry.pushStartingWeapon(
        this.weaponRegistry.createInstance(id, {
          rarityIdx: 0,
          ammoFactor: difficulty.startAmmo,
          mods: this.player.mods,
        }),
      )
    }
    weaponry.curW = 0
  }

  /**
   * Build the run-scoped combat stack. Order matters: the explosion, status
   * and projectile systems are created first so the combat system can route
   * every payload to its owner, and the projectile system resolves impacts
   * through the combat system.
   */
  #createCombatSystems() {
    const events = this.events
    this.explosionSystem = new ExplosionSystem({
      events,
      world: this.world,
      getEnemies: () => EMPTY_ENEMIES,
      getPlayer: () => this.player,
      damageCollider: null,
    })
    this.statusEffectSystem = new StatusEffectSystem({
      capabilities: this.weaponRegistry.capabilities,
      events,
    })
    this.projectileSystem = new ProjectileSystem({
      events,
      world: this.world,
      getEnemyViews: () => this.combatSystem?.collectEnemyViews() ?? [],
      onImpact: (projectile, record) =>
        this.combatSystem?.handleProjectileImpact(projectile, record),
    })
    this.combatSystem = new CombatSystem({
      player: this.player,
      input: this.input,
      world: this.world,
      registry: this.weaponRegistry,
      events,
      explosions: this.explosionSystem,
      projectiles: this.projectileSystem,
      statuses: this.statusEffectSystem,
      getEnemies: () => EMPTY_ENEMIES,
      random: () => this.rng.next(),
    })
  }

  #teardownRun() {
    this.combatSystem?.dispose?.()
    this.combatSystem = null
    this.projectileSystem?.dispose?.()
    this.projectileSystem = null
    this.explosionSystem?.dispose?.()
    this.explosionSystem = null
    this.statusEffectSystem?.dispose?.()
    this.statusEffectSystem = null
    this.rng = null
    this.movementSystem?.dispose?.()
    this.movementSystem = null
    this.player?.dispose?.()
    this.player = null
    this.characterView?.dispose()
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
    this.cameraController?.reset?.()
  }

  #transition(name) {
    this.#assertTransition(name)
    this.#applyState(TRANSITIONS[name].to)
  }

  #assertTransition(name) {
    this.#assertNotDisposed()
    if (this.state !== TRANSITIONS[name].from) {
      throw new Error(
        `Invalid game state transition: cannot ${name} from state "${this.state}"`,
      )
    }
  }

  #applyState(nextState) {
    const previousState = this.state
    this.state = nextState
    this.input?.setActive?.(nextState === GAME_STATES.PLAYING)

    // Payload: { state, previousState } — read-only for listeners.
    this.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, {
      state: nextState,
      previousState,
    })
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed game')
    }
  }
}

/**
 * Build the rendering stack of a game instance. Nothing is created without a
 * canvas: the game stays headless in Node until the browser entry point hands
 * it one. Every resource created here is flagged as owned so `dispose()`
 * releases only what the game built itself.
 */
function createRenderingStack({
  canvas,
  width,
  height,
  pixelRatio,
  renderer,
  sceneManager,
  cameraManager,
  assetManager,
  modelFactory,
}) {
  const stack = {
    renderer,
    sceneManager,
    cameraManager,
    assetManager,
    modelFactory,
    owned: {
      renderer: false,
      sceneManager: false,
      cameraManager: false,
      assetManager: false,
      modelFactory: false,
      weaponRegistry: false,
    },
  }
  if (!canvas) return stack

  if (!stack.sceneManager) {
    stack.sceneManager = new SceneManager()
    stack.owned.sceneManager = true
  }
  if (!stack.renderer) {
    stack.renderer = new Renderer({
      canvas,
      width,
      height,
      pixelRatio,
      sceneManager: stack.sceneManager,
    })
    stack.owned.renderer = true
  }
  if (!stack.cameraManager) {
    stack.cameraManager = new CameraManager({ aspect: width / height })
    stack.owned.cameraManager = true
  }
  if (!stack.assetManager) {
    const modelLoader = new ModelLoader()
    stack.assetManager = new AssetManager({
      loaders: { [ASSET_TYPES.MODEL]: modelLoader },
    })
    registerKnownAssets(stack.assetManager)
    stack.owned.assetManager = true
    if (!stack.modelFactory) {
      stack.modelFactory = new ModelFactory({
        assetManager: stack.assetManager,
        modelLoader,
      })
      stack.owned.modelFactory = true
    }
  } else if (!stack.modelFactory) {
    stack.modelFactory = new ModelFactory({
      assetManager: stack.assetManager,
      modelLoader: new ModelLoader(),
    })
    stack.owned.modelFactory = true
  }
  return stack
}
