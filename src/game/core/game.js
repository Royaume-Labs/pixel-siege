import { CORE_EVENTS, GAME_STATES } from './constants.js'
import { EventBus } from './event-bus.js'
import { GameLoop } from './game-loop.js'
import { Player } from '../entities/player.js'
import { CameraController } from '../systems/camera-controller.js'
import { PlayerMovementSystem } from '../systems/player-movement-system.js'
import { TrainSystem } from '../systems/train-system.ts'
import { AssetManager } from '../render/asset-manager.js'
import { ASSET_TYPES, registerKnownAssets } from '../render/asset-registry.js'
import { CameraManager } from '../render/camera-manager.js'
import { PlayerCharacterView } from '../render/character-view.js'
import { ModelFactory } from '../render/model-factory.js'
import { ModelLoader } from '../render/model-loader.js'
import { Renderer } from '../render/renderer.js'
import { SceneManager } from '../render/scene-manager.js'
import { WorldView } from '../render/world-view.ts'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { World } from '../world/world.js'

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

/**
 * Game orchestrator and state machine.
 *
 * This is the only core file allowed to wire the other game layers. It owns
 * the lifecycle, the event bus, the loop, the state machine and, when a
 * canvas or rendering dependencies are supplied, the rendering stack (scene,
 * camera, WebGL renderer and asset pipeline) together with the player
 * runtime started by `startRun()`. Without a canvas or renderer the game
 * stays headless, which keeps it runnable in a plain Node test environment.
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
   * @param {string} [dependencies.seed] World seed of the next runs.
   * @param {World} [dependencies.world] World override used by tests.
   * @param {boolean} [dependencies.overview] Look at the whole map from above
   *   instead of following the player.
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
    seed = '',
    world = null,
    overview = false,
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

    this.seed = seed
    this.overview = overview
    this.ownsWorld = !world
    this.world = world ?? new World({ generator: new ScenarioGenerator() })
    this.worldView = null

    this.player = null
    this.movementSystem = null
    this.trainSystem = null
    this.cameraController = null
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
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
   * Stop the loop, release every listener and make the instance unusable.
   * Safe to call several times.
   */
  dispose() {
    if (this.disposed) return

    this.loop.stop()
    this.#teardownRun()
    if (this.owned.renderer) this.renderer?.dispose()
    if (this.owned.sceneManager) this.sceneManager?.dispose()
    if (this.owned.cameraManager) this.cameraManager?.dispose()
    if (this.owned.modelFactory) this.modelFactory?.dispose()
    if (this.owned.assetManager) this.assetManager?.dispose()
    if (this.ownsWorld) this.world.dispose()
    this.events.clear()
    this.disposed = true
  }

  /**
   * Advance the active gameplay by `dt` seconds. Nothing is updated outside
   * the playing state, so menus, pause and mod selection freeze gameplay
   * while rendering keeps running.
   *
   * @param {number} dt Clamped frame delta in seconds.
   */
  update(dt) {
    if (this.disposed || this.state !== GAME_STATES.PLAYING) return
    this.time += dt
    this.trainSystem?.update(this.time)
    this.movementSystem?.update(dt)
    this.cameraController?.update(dt)
    this.characterView?.update(dt, this.player)
    this.worldView?.update(this.cameraManager?.camera.position)
  }

  /**
   * Render the current frame through the camera. Rendering runs in every
   * state; it is a no-op when the game has no renderer or camera.
   */
  render() {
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
   * Start a run from the menu and reset the run clock.
   */
  startRun() {
    this.#assertTransition('startRun')
    this.#teardownRun()
    this.time = 0
    this.#createRunObjects()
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
   * End the current run (victory or defeat).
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
    this.#teardownRun()
  }

  #createRunObjects() {
    const world = this.world.regenerate(this.seed)
    const { x, z } = world.spawn
    const player = new Player({
      id: 1,
      events: this.events,
      position: { x, y: world.heightAt(x, z), z },
    })
    this.player = player
    this.trainSystem = world.layout ? new TrainSystem({ world, player }) : null
    this.movementSystem = new PlayerMovementSystem({
      player,
      querySupport: () =>
        world.collideCircle(
          player.position,
          player.radius,
          player.position.y,
          player.height,
          true,
        ).support,
    })
    this.cameraController =
      this.cameraManager && !this.overview
        ? new CameraController({
            player,
            cameraManager: this.cameraManager,
            rayWorld: (...ray) => world.rayWorld(...ray),
          })
        : null
    this.#showWorld()
    if (this.modelFactory && this.sceneManager) {
      const view = new PlayerCharacterView({ modelFactory: this.modelFactory })
      this.characterView = view
      this.sceneManager.add(view.group)
      this.characterReady = view.load().catch((error) => {
        this.characterLoadError = error
      })
    }
  }

  #showWorld() {
    if (!this.sceneManager) return
    this.worldView = new WorldView(this.world)
    this.sceneManager.add(this.worldView.group)
    this.renderer?.applyTheme?.(this.world.theme)
    if (this.world.layout && this.cameraManager) {
      // The far side of the dome must not be clipped.
      this.cameraManager.camera.far = this.world.halfExtent * 2
      this.cameraManager.camera.updateProjectionMatrix()
    }
    if (!this.overview || !this.cameraManager) return
    const { camera } = this.cameraManager
    const half = this.world.halfExtent
    camera.position.set(0, half * 1.9, half * 1.25)
    camera.lookAt(0, 0, half * 0.1)
    camera.far = half * 6
    camera.updateProjectionMatrix()
    // The theme fog would hide the map from that far.
    if (this.renderer?.fog) this.renderer.fog.density = 0
  }

  #teardownRun() {
    this.worldView?.dispose()
    this.worldView = null
    this.characterView?.dispose()
    this.characterView = null
    this.characterReady = null
    this.cameraController = null
    this.movementSystem = null
    this.trainSystem = null
    this.player = null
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
