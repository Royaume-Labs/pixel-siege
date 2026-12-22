import { CORE_EVENTS, GAME_STATES } from './constants.js'
import { EventBus } from './event-bus.js'
import { GameLoop } from './game-loop.js'
import { Player } from '../entities/player.js'
import { CameraController } from '../systems/camera-controller.js'
import { PlayerMovementSystem } from '../systems/player-movement-system.js'
import { AssetManager } from '../render/asset-manager.js'
import { ASSET_TYPES, registerKnownAssets } from '../render/asset-registry.js'
import { CameraManager } from '../render/camera-manager.js'
import { PlayerCharacterView } from '../render/character-view.js'
import { ModelFactory } from '../render/model-factory.js'
import { ModelLoader } from '../render/model-loader.js'
import { Renderer } from '../render/renderer.js'
import { SceneManager } from '../render/scene-manager.js'
import { PlayerWeaponView } from '../render/weapon-view.js'

/**
 * Default weapon runtime flags read by the weapon animation resolver. No
 * combat runtime exists yet: the game owns this object so a future weapon
 * system can set `action`, `aiming` and `sprinting` without touching the
 * rendering layer.
 */
function createWeaponState() {
  return { action: null, aiming: false, sprinting: false }
}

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

    this.player = null
    this.movementSystem = null
    this.cameraController = null
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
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
    this.movementSystem?.update(dt)
    this.cameraController?.update(dt)
    this.characterView?.update(dt, this.player)
    this.weaponView?.update(dt, this.player, this.weaponState)
  }

  /**
   * Trigger a one-shot weapon animation action (`fire`, `reload`, `inspect`,
   * `equip`, `unequip`) on the equipped weapon representations. No-op until
   * the weapon view is loaded.
   *
   * @param {string} action One of `WEAPON_ANIMATION_ACTIONS`.
   */
  playWeaponAction(action) {
    this.#assertNotDisposed()
    if (!this.weaponView || !this.weaponView.loaded) return
    this.weaponView.playAction(action)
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
    this.player = new Player({ id: 1, events: this.events })
    this.movementSystem = new PlayerMovementSystem({ player: this.player })
    this.cameraController = this.cameraManager
      ? new CameraController({
          player: this.player,
          cameraManager: this.cameraManager,
        })
      : null
    this.weaponState = createWeaponState()
    if (this.modelFactory && this.sceneManager) {
      const view = new PlayerCharacterView({ modelFactory: this.modelFactory })
      this.characterView = view
      this.sceneManager.add(view.group)
      this.characterReady = view.load().catch((error) => {
        this.characterLoadError = error
      })
      const weaponView = new PlayerWeaponView({
        modelFactory: this.modelFactory,
      })
      this.weaponView = weaponView
      this.sceneManager.add(weaponView.group)
      this.weaponReady = weaponView
        .load()
        .then(() => {
          if (this.weaponView !== weaponView || !weaponView.loaded) return
          view.setArmsVisible(false)
        })
        .catch((error) => {
          this.weaponLoadError = error
        })
    }
  }

  #teardownRun() {
    this.weaponView?.dispose()
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
    this.characterView?.dispose()
    this.characterView = null
    this.characterReady = null
    this.cameraController = null
    this.movementSystem = null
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
