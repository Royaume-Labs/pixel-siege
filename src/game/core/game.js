import {
  CORE_EVENTS,
  GAME_STATES,
  HUD_INTERVAL,
  RESPAWN_SECONDS,
} from './constants.js'
import { EventBus } from './event-bus.js'
import { GameLoop } from './game-loop.js'
import { Loadout } from '../components/player/loadout.js'
import { AIM_ZOOM, START_LOADOUT } from '../data/loadout.js'
import { RARITIES } from '../data/rarities.js'
import { Player } from '../entities/player/player.js'
import { CameraController } from '../systems/camera/camera-controller.js'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.js'
import { INPUT_EVENTS, InputSystem } from '../systems/input/input-system.js'
import { PlayerInteractionSystem } from '../systems/player/player-interaction-system.js'
import { PlayerMovementSystem } from '../systems/player/player-movement-system.js'
import { PlayerPhysicsSystem } from '../systems/player/player-physics-system.js'
import { DestructionSystem } from '../systems/destruction-system.ts'
import { MissileSystem } from '../systems/missile-system.ts'
import { TrainSystem } from '../systems/train-system.ts'
import { AssetManager } from '../render/asset-manager.js'
import { ASSET_TYPES, registerKnownAssets } from '../render/asset-registry.js'
import { CameraManager } from '../render/camera-manager.js'
import { PlayerCharacterView } from '../render/character-view.js'
import { ModelFactory } from '../render/model-factory.js'
import { ModelLoader } from '../render/model-loader.js'
import { Renderer } from '../render/renderer.js'
import { SceneManager } from '../render/scene-manager.js'
import { DestructionView } from '../render/destruction-view.ts'
import {
  createModelSource,
  GLOW,
  planModels,
  WIND,
} from '../render/environment-models.ts'
import { LightsView } from '../render/lights-view.ts'
import { MissileView } from '../render/missile-view.ts'
import { SkyView } from '../render/sky-view.ts'
import { createTextureSource } from '../render/surfaces.ts'
import { WorldView } from '../render/world-view.ts'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { atmosphereAt } from '../world/environment/atmosphere.ts'
import { PlayerWeaponView } from '../render/weapon-view.js'
import { World } from '../world/world.js'
import { glassPanes } from '../world/glass-panes.ts'
import { DEFAULT_SEED } from '../world/world-constants.js'

/**
 * Weapon flags read by the weapon animation resolver. The game drives
 * `aiming`; a future combat system will drive `action` and `sprinting`.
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
  openTargeting: Object.freeze({
    from: GAME_STATES.PLAYING,
    to: GAME_STATES.TARGETING,
  }),
  closeTargeting: Object.freeze({
    from: GAME_STATES.TARGETING,
    to: GAME_STATES.PLAYING,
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
 * camera, WebGL renderer and asset pipeline) together with the run-scoped
 * player stack started by `startRun()`:
 *
 * - `InputSystem` produces input state and actions;
 * - `Player` holds the logical player state;
 * - `PlayerPhysicsSystem` applies gravity, support, jumps, landings and
 *   collision resolution through the `World` collision API;
 * - `PlayerMovementSystem` turns input into look, view, dash, jump and
 *   horizontal movement;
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
   * @param {string} [dependencies.seed] World seed of the next runs.
   * @param {World} [dependencies.world] World instance; a scenario map is
   *   generated by default.
   * @param {boolean} [dependencies.overview] Look at the whole map from above
   *   instead of following the player.
   * @param {{ hour?: number, weather?: string }} [dependencies.sky] Freezes
   *   the time of day or the weather.
   * @param {InputSystem} [dependencies.input]
   * @param {PlayerPhysicsSystem} [dependencies.physics]
   * @param {PlayerInteractionSystem} [dependencies.interaction]
   * @param {CameraController} [dependencies.cameraController]
   * @param {object} [dependencies.camera] Camera object driven by the camera
   *   controller when no `CameraManager` is supplied.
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
    seed = DEFAULT_SEED,
    world,
    overview = false,
    sky = {},
    input,
    physics,
    interaction,
    cameraController,
    camera = null,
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
    this.owned.world = !world
    this.world = world ?? new World({ generator: new ScenarioGenerator() })
    this.worldView = null
    /** Environment models and textures, loaded in the browser only. */
    this.assets = canvas
      ? { model: createModelSource(), texture: createTextureSource() }
      : null
    this.forcedSky = sky
    this.skyView = null
    this.lightsView = null
    /** Run-scoped breaking of glass and props. */
    this.destructionSystem = null
    this.destructionView = null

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

    /** Run-scoped missile launcher, `null` on a map without one. */
    this.missileSystem = null
    this.missileView = null
    this.hudTimer = 0
    this.deadTimer = 0
    this.interaction.register?.('missile-launcher', {
      enabled: ({ player }) =>
        this.missileSystem?.phase === 'ready' &&
        this.missileSystem.isNear(player.position),
      interact: () => {
        this.openTargeting()
        return true
      },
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

    /** Run-scoped player, `null` outside a run. */
    this.player = null
    /** Run-scoped movement system, `null` outside a run. */
    this.movementSystem = null
    this.trainSystem = null
    this.characterView = null
    this.characterReady = null
    this.characterLoadError = null
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
    /** Run-scoped weapons of the player, `null` outside a run. */
    this.loadout = null

    // Legacy: losing the pointer lock during a run opens the pause screen.
    this.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
      if (this.state === GAME_STATES.PLAYING) this.pause()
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
      // The shooter watches the liftoff: no walking, no shooting.
      const filming = this.missileSystem?.phase === 'liftoff'
      this.trainSystem?.update(this.time)
      if (!filming) {
        this.movementSystem?.update(dt)
        this.interaction?.update?.(dt, this.player)
      }
      this.missileSystem?.update(dt)
      this.#updateRespawn(dt)
      if (!filming) this.#updateWeapons()
      if (filming && this.cameraManager) {
        this.missileView?.film(this.cameraManager.camera)
      } else if (!this.overview && this.cameraController) {
        this.cameraController.update?.(dt, this.player)
        this.destructionSystem?.update(
          dt,
          this.input?.isDown?.(INPUT_ACTIONS.FIRE) ?? false,
          this.cameraController.pose,
        )
      }
      this.destructionView?.update(dt)
      this.missileView?.update(dt)
      this.characterView?.update?.(dt, this.player)
      this.worldView?.update(this.cameraManager?.camera.position)
      this.#updateSky(dt)
      if (this.weaponView) this.weaponView.group.visible = !filming
      this.weaponView?.update(
        dt,
        this.player,
        this.weaponState,
        this.cameraManager?.camera,
      )
      this.hudTimer -= dt
      if (this.hudTimer <= 0) {
        this.hudTimer = HUD_INTERVAL
        this.#publishHud()
      }
    }
    this.input?.endFrame?.()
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

  /** The player is at the launcher: freeze the run and free the pointer. */
  openTargeting() {
    this.#transition('openTargeting')
    this.input?.exitPointerLock?.()
  }

  /**
   * Leave the coordinate prompt, launching at `target` when given.
   *
   * @param {{ x: number, z: number }} [target]
   * @returns {boolean} False when the launcher refused the coordinates; the
   *   prompt then stays open.
   */
  closeTargeting(target) {
    this.#assertTransition('closeTargeting')
    if (target && !this.missileSystem?.launch(target.x, target.z)) return false
    this.input?.endFrame?.()
    this.#applyState(TRANSITIONS.closeTargeting.to)
    this.input?.requestPointerLock?.()
    return true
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

    const { x = 0, z = 0 } = this.world?.spawn ?? {}
    this.player = new Player({
      id: 1,
      events: this.events,
      position: { x, y: this.world?.heightAt?.(x, z) ?? 0, z },
    })
    this.trainSystem = this.world?.layout
      ? new TrainSystem({ world: this.world, player: this.player })
      : null
    this.movementSystem = new PlayerMovementSystem({
      player: this.player,
      input: this.input,
      physics: this.physics,
      events: this.events,
    })

    this.cameraController?.reset?.()
    this.cameraController?.setWorld?.(this.world)
    this.cameraController?.setPlayer?.(this.player)
    this.#showWorld()
    this.#armDestruction()
    this.weaponState = createWeaponState()
    this.#armMissile()
    this.loadout = new Loadout()
    this.hudTimer = 0
    this.deadTimer = 0

    if (this.modelFactory && this.sceneManager) {
      const view = new PlayerCharacterView({ modelFactory: this.modelFactory })
      this.characterView = view
      this.sceneManager.add(view.group)
      this.characterReady = view.load().catch((error) => {
        this.characterLoadError = error
      })
      const weaponView = new PlayerWeaponView({
        modelFactory: this.modelFactory,
        modelIds: START_LOADOUT.map(({ assetId }) => assetId),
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

  #showWorld() {
    if (!this.sceneManager) return
    this.worldView = new WorldView(this.world, this.assets ?? undefined)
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

  #armDestruction() {
    const { layout } = this.world ?? {}
    if (!layout) return
    const placed = planModels(this.world.structures, layout.biome.id)
    this.destructionSystem = new DestructionSystem({
      world: this.world,
      events: this.events,
      panes: glassPanes(placed, layout.decor),
    })
    if (!this.worldView) return
    this.destructionView = new DestructionView({
      events: this.events,
      world: this.worldView,
      lights: () => this.lightsView,
      heightAt: (x, z) => this.world.heightAt(x, z),
    })
    this.sceneManager.add(this.destructionView.group)
  }

  #armMissile() {
    const launcher = this.world?.layout?.launcher
    if (!launcher) return
    const heightAt = (x, z) => this.world.heightAt(x, z)
    this.missileSystem = new MissileSystem({
      launcher,
      halfExtent: this.world.halfExtent,
      heightAt,
      events: this.events,
      actors: () => [this.player],
      destruction: this.destructionSystem,
    })
    if (!this.sceneManager || !this.assets) return
    this.missileView = new MissileView({
      system: this.missileSystem,
      events: this.events,
      heightAt,
    })
    this.sceneManager.add(this.missileView.group)
  }

  // ponytail: comes back at the spawn, until the end screen exists.
  #updateRespawn(dt) {
    if (this.player.alive) return
    this.deadTimer += dt
    if (this.deadTimer < RESPAWN_SECONDS) return
    this.deadTimer = 0
    const { x = 0, z = 0 } = this.world.spawn ?? {}
    this.player.reset({ position: { x, y: this.world.heightAt(x, z), z } })
  }

  /** Weapon switching and aiming, before the camera reads the zoom. */
  #updateWeapons() {
    const { input, loadout } = this
    const slot = input?.consumeWeaponSlot?.() ?? null
    const steps = input?.consumeWheelSteps?.() ?? 0
    let switched = false
    if (slot !== null) switched = loadout.select(slot - 1)
    else if (steps !== 0) switched = loadout.cycle(steps)
    else if (input?.wasPressed?.(INPUT_ACTIONS.SWITCH_WEAPON)) {
      switched = loadout.cycle(1)
    }
    if (switched) {
      this.weaponView?.equip(loadout.current.assetId)
      this.hudTimer = 0
    }

    const { definition } = loadout.current
    const aiming =
      this.player.alive &&
      !definition.melee &&
      (input?.isDown?.(INPUT_ACTIONS.AIM) ?? false)
    this.weaponState.aiming = aiming
    this.cameraController?.setZoom?.(aiming ? (definition.zoom ?? AIM_ZOOM) : 1)
  }

  #publishHud() {
    const { player, missileSystem: missile } = this
    const { x, z } = player.position
    const degrees = (-player.yaw * 180) / Math.PI
    this.events.emit(CORE_EVENTS.HUD_UPDATED, {
      position: { x: Math.round(x), z: Math.round(z) },
      heading: ((degrees % 360) + 360) % 360,
      health: { current: Math.ceil(player.hp), max: player.maxHp },
      dead: !player.alive,
      weapons: {
        activeSlot: this.loadout.activeSlot,
        items: this.loadout.items.map(
          ({ definition, model, magazine, reserve }) => ({
            name: definition.name,
            type: definition.type,
            model,
            // Every starting weapon is common until loot exists.
            rarity: { name: RARITIES[0].name, color: RARITIES[0].css },
            // The melee weapon has no ammunition counter.
            magazine: definition.melee ? undefined : magazine,
            reserve: definition.melee ? undefined : reserve,
          }),
        ),
      },
      mapLimit: Math.floor(this.world.halfExtent),
      launcher: missile && {
        x: Math.round(missile.launcher.x),
        z: Math.round(missile.launcher.z),
        phase: missile.phase,
        rearmSeconds: Math.ceil(missile.rearmLeft),
        inRange: missile.isNear(player.position),
      },
    })
  }

  #updateSky(dt) {
    // No sky over the map seen from above: it would hide it in fog.
    if (!this.renderer?.sunLight || !this.cameraManager || this.overview) return
    if (!this.world.layout) return
    if (!this.skyView) {
      this.skyView = new SkyView()
      this.sceneManager.add(this.skyView.group)
    }
    const sky = atmosphereAt(
      this.seed,
      this.world.layout.biome.id,
      this.time,
      this.forcedSky,
    )
    this.skyView.update(
      sky,
      this.renderer,
      this.cameraManager.camera,
      dt,
      this.time,
    )
    WIND.time.value = this.time
    WIND.strength.value = sky.wind
    this.#updateLights(sky, dt)
  }

  #updateLights(sky, dt) {
    if (!this.lightsView) {
      this.lightsView = new LightsView(this.worldView?.emitters ?? [])
      this.sceneManager.add(this.lightsView.group)
      // The character loads later than the world and casts a shadow too.
      this.characterReady?.then(() =>
        this.characterView?.group.traverse((node) => {
          node.castShadow = node.receiveShadow = true
        }),
      )
    }
    // ponytail: the flash follows the held trigger; the weapon system will
    // drive it from real shots.
    const { position, yaw } = this.player
    const muzzle = this.input?.isDown?.(INPUT_ACTIONS.FIRE)
      ? {
          x: position.x - Math.sin(yaw) * 0.9,
          y: position.y + 1.4,
          z: position.z - Math.cos(yaw) * 0.9,
        }
      : null
    this.lightsView.update(sky.hour, position, muzzle, dt)
    GLOW.hour.value = sky.hour
    this.worldView?.switchPanes(sky.hour)
    // Fades sooner than the lamps light up: thin lines glare on a dim sky.
    this.worldView?.dim(Math.min(1, Math.max(0, 1 - sky.sun * 2)))
  }

  #teardownRun() {
    this.lightsView?.dispose()
    this.lightsView = null
    this.destructionView?.dispose()
    this.destructionView = null
    this.destructionSystem = null
    this.missileView?.dispose()
    this.missileView = null
    this.missileSystem = null
    this.skyView?.dispose()
    this.skyView = null
    this.weaponView?.dispose()
    this.weaponView = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
    this.loadout = null
    this.movementSystem?.dispose?.()
    this.movementSystem = null
    this.trainSystem = null
    this.worldView?.dispose()
    this.worldView = null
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
