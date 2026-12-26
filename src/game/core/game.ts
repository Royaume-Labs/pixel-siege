import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import type { HudAnnouncement } from '../../shared/types/hud.ts'
import type { SavedGame } from '../../shared/types/saved-game.ts'
import type { Settings } from '../../shared/types/settings.ts'
import type { VoiceScene } from '../../shared/types/voice.ts'
import { DIFFICULTIES, type DifficultyDefinition } from '../data/difficulties.ts'
import { SHOT_EFFECTS } from '../data/shot-effects.ts'
import type { SkinLoadout } from '../data/skins.ts'
import { wearableLook, type SoldierLook } from '../data/wardrobe.ts'
import { AIM_ZOOM } from '../data/weapon-models.ts'
import { PLAYER_VIEWS } from '../entities/player/player-state.ts'
import { Player } from '../entities/player/player.ts'
import type { Session } from '../net/session.ts'
import type { AssetManager } from '../render/asset-manager.ts'
import type { CameraManager } from '../render/camera-manager.ts'
import { createHandsPreview } from '../render/hands-preview.ts'
import type { ModelFactory } from '../render/model-factory.ts'
import type { Renderer } from '../render/renderer.ts'
import type { SceneManager } from '../render/scene-manager.ts'
import { createWardrobePreview } from '../render/wardrobe-preview.ts'
import { Arrival } from '../run/arrival.ts'
import { hudReport } from '../run/hud-report.ts'
import { announceWeapon, giveStartingWeapons } from '../run/kit.ts'
import { updateRespawn, watchedPlayer } from '../run/revival.ts'
import { wireRunEvents } from '../run/run-events.ts'
import { RunSound } from '../run/run-sound.ts'
import { createRunSystems } from '../run/run-systems.ts'
import { RunViews } from '../run/run-views.ts'
import { Squad } from '../run/squad.ts'
import { StationShop } from '../run/station-shop.ts'
import { Supplies } from '../run/supplies.ts'
import { Teammates } from '../run/teammates.ts'
import { AudioSystem } from '../systems/audio/audio-system.ts'
import { Synth } from '../systems/audio/synth.ts'
import { CameraController } from '../systems/camera/camera-controller.ts'
import type { CombatSystem } from '../systems/combat/combat-system.ts'
import type { ExplosionSystem } from '../systems/combat/explosion-system.ts'
import type { ProjectileSystem } from '../systems/combat/projectile-system.ts'
import type { EnemySystem } from '../systems/enemies/enemy-system.ts'
import { GroundWeaponSystem } from '../systems/ground-weapon-system.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'
import { InputSystem } from '../systems/input/input-system.ts'
import type { Checkpoint } from '../systems/multiplayer/checkpoint.ts'
import type { Link } from '../systems/multiplayer/context.ts'
import { PlayerInteractionSystem } from '../systems/player/player-interaction-system.ts'
import type { PlayerMovementSystem } from '../systems/player/player-movement-system.ts'
import { PlayerPhysicsSystem } from '../systems/player/player-physics-system.ts'
import type { LootSystem } from '../systems/progression/loot-system.ts'
import type { ProgressionSystem } from '../systems/progression/progression-system.ts'
import { createWeaponRegistry } from '../weapons/weapon-arsenal.ts'
import type { WeaponRegistry } from '../weapons/weapon-registry.ts'
import { DEFAULT_SEED } from '../world/world-constants.ts'
import { World } from '../world/world.ts'
import { CORE_EVENTS, GAME_STATES, HUD_INTERVAL, type GameState } from './constants.ts'
import { EventBus } from './event-bus.ts'
import { GameLoop } from './game-loop.ts'
import type { GameOptions, Owned, RunOptions } from './game-options.ts'
import { createRenderingStack } from './rendering-stack.ts'
import { hashSeed, SeededRandom } from './rng.ts'
import { TRANSITIONS } from './transitions.ts'

/** Highest pixel ratio of each quality. */
const QUALITY_PIXEL_RATIO = { high: 1.5, medium: 1, low: 0.6 }
/** Seconds a HUD message stays. */
const NOTICE_SECONDS = 2.5
/** States in which a session keeps the run going behind a menu. */
const SESSION_STATES: ReadonlySet<string> = new Set([GAME_STATES.PAUSED, GAME_STATES.MODS, GAME_STATES.SHOP])

/**
 * Orchestrator and state machine of the game: it owns the event bus, the loop,
 * the rendering stack and what lives as long as the page. What a run adds is
 * split in `run/`, each part reading the others through the game.
 *
 * Without a canvas the game stays headless and runs in plain Node.
 */
export class Game {
  events: EventBus
  loop: NonNullable<GameOptions['loop']>
  state: GameState = GAME_STATES.MENU
  /** Seconds of gameplay since the start of the run. */
  time = 0
  disposed = false
  display: Readonly<Settings['display']> = DEFAULT_SETTINGS.display
  audio: AudioSystem | null
  /** The interface plays a track of the owner: no theme of our own. */
  ownMusic = false
  input: InputSystem
  world: World
  physics: PlayerPhysicsSystem
  interaction: PlayerInteractionSystem
  cameraController: CameraController | null
  weaponRegistry: WeaponRegistry
  renderer: Renderer | null
  sceneManager: SceneManager | null
  cameraManager: CameraManager | null
  assetManager: AssetManager | null
  modelFactory: ModelFactory | null
  owned: Owned
  /** Whether there is a canvas, so models worth loading. */
  readonly drawn: boolean
  readonly overview: boolean
  /** Hour the sky stays at, for development. */
  readonly forcedHour: number | undefined
  /** What the player wears and carries on the weapons, kept between runs. */
  look: SoldierLook = {}
  skins: SkinLoadout = {}

  seed: string
  readonly startingWeapons: readonly string[]
  runWeapons: readonly string[]
  difficulty: DifficultyDefinition = DIFFICULTIES.normal
  /** Gameplay draws of the current run, `null` outside a run. */
  rng: SeededRandom | null = null
  player: Player | null = null
  movementSystem: PlayerMovementSystem | null = null
  combatSystem: CombatSystem | null = null
  projectileSystem: ProjectileSystem | null = null
  /** Rounds of the other players, shown without their damage. */
  ghostRounds: ProjectileSystem | null = null
  explosionSystem: ExplosionSystem | null = null
  enemySystem: EnemySystem | null = null
  progression: ProgressionSystem | null = null
  loot: LootSystem | null = null
  groundWeapons: GroundWeaponSystem | null = null
  /** Session of the current run, `null` in solo. */
  session: Session | null = null
  link: Link | null = null
  nightVision = false
  announcement: (HudAnnouncement & { left: number }) | null = null
  notice: {
    text: string
    left: number
  } | null = null
  hudTimer = 0
  /** Hits taken by the player in the run. */
  hurtCount = 0
  deadTimer = 0
  /** Which of the standing players the camera follows. */
  watching = 0
  /** Mods were offered while a menu was open. */
  pendingMods = false

  readonly views = new RunViews(this)
  readonly sound = new RunSound(this)
  readonly arrival = new Arrival(this)
  readonly squad = new Squad(this)
  readonly teammates = new Teammates(this)
  readonly supplies = new Supplies(this)
  readonly shop: StationShop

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
    loadout = DIFFICULTIES.normal.start,
    world,
    overview = false,
    hour,
    input,
    physics,
    interaction,
    cameraController,
    camera = null,
    weaponRegistry = null,
    sound,
    wallet,
  }: GameOptions = {}) {
    this.events = eventBus ?? new EventBus()
    this.loop = loop ?? new GameLoop(this)
    this.shop = new StationShop(this, wallet)

    const output = sound === undefined ? (canvas ? new Synth() : null) : sound
    // Its own stream: the gameplay RNG is never consumed by sound.
    const noise = new SeededRandom(hashSeed('audio'))
    this.audio =
      output &&
      new AudioSystem({
        events: this.events,
        output,
        random: () => noise.next(),
      })

    const stack = createRenderingStack({ canvas, width, height, pixelRatio, renderer, sceneManager, cameraManager, assetManager, modelFactory })
    this.renderer = stack.renderer
    this.sceneManager = stack.sceneManager
    this.cameraManager = stack.cameraManager
    this.assetManager = stack.assetManager
    this.modelFactory = stack.modelFactory
    this.owned = { ...stack.owned, world: !world, weaponRegistry: !weaponRegistry }
    this.drawn = Boolean(canvas)

    this.seed = seed
    this.startingWeapons = loadout
    this.runWeapons = loadout
    this.overview = overview
    this.forcedHour = hour
    this.world = world ?? new World()
    this.input = input ?? new InputSystem({ eventBus: this.events, canvas })
    this.input.attach?.()
    this.physics = physics ?? new PlayerPhysicsSystem({ world: this.world, events: this.events })
    this.interaction = interaction ?? new PlayerInteractionSystem({ input: this.input, events: this.events, world: this.world })
    this.interaction.register?.('ground-weapon', {
      enabled: ({ player }) => this.groundWeapons?.nearest(player.position, player.yaw),
      interact: ({ player }) => {
        if (!this.groundWeapons?.pickUp(player)) return false

        announceWeapon(this)
        return true
      },
    })
    this.cameraController =
      cameraController ?? (this.cameraManager || camera ? new CameraController({ world: this.world, cameraManager: this.cameraManager, camera }) : null)
    this.weaponRegistry = weaponRegistry ?? createWeaponRegistry()
    wireRunEvents(this)
  }

  /** Runs the loop; the state decides what it updates. */
  start() {
    this.#assertNotDisposed()
    this.loop.start()
  }

  stop() {
    this.loop.stop()
  }

  /** Releases the run and what the game created itself; for good. */
  dispose() {
    if (this.disposed) return

    this.loop.stop()
    this.#teardownRun()
    this.interaction?.dispose?.()
    this.physics?.dispose?.()
    this.cameraController?.dispose?.()
    if (this.owned.weaponRegistry) this.weaponRegistry?.dispose()
    this.input?.dispose?.()
    this.audio?.dispose()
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
   * Advances the run by `dt` seconds. Nothing moves outside the playing state,
   * but in a session, where the others play on behind a menu.
   */
  update(dt: number) {
    if (this.disposed) return
    // The pause menu lets the music die down, and keeps its place.
    this.audio?.music(this.sound.track(), this.state === GAME_STATES.PAUSED)
    const playing = this.state === GAME_STATES.PLAYING

    if (!playing && !(this.link && SESSION_STATES.has(this.state))) return
    if (playing && this.pendingMods) {
      this.pendingMods = false
      this.openMods()
      return
    }

    if (playing && (this.#pressed(INPUT_ACTIONS.PAUSE) || this.#pressed(INPUT_ACTIONS.TOGGLE_PAUSE))) {
      this.pause()
      return
    }

    if (playing && this.#pressed(INPUT_ACTIONS.OPEN_CHAT)) this.events.emit(CORE_EVENTS.CHAT_REQUESTED, {})
    if (playing && this.#pressed(INPUT_ACTIONS.TOGGLE_VOICE)) this.events.emit(CORE_EVENTS.VOICE_TOGGLE_REQUESTED, {})
    if (this.#pressed(INPUT_ACTIONS.TOGGLE_AUDIO)) this.events.emit(CORE_EVENTS.MUTE_TOGGLED, {})
    this.time += dt
    if (playing && this.#pressed(INPUT_ACTIONS.NIGHT_VISION)) this.toggleNightVision()

    if (this.player && this.arrival.underway) this.arrival.update(dt)
    else if (this.player && !this.#updateRun(dt)) return

    this.input?.endFrame?.()
  }

  #pressed(action: string) {
    return this.input?.wasPressed?.(action)
  }

  /**
   * One frame of a run: the player, what they do, the world, the camera, then
   * what is drawn from them. `false` once the run is over.
   */
  #updateRun(dt: number) {
    const player = this.player!
    this.sound.shotReach = null

    if (this.#pressed(INPUT_ACTIONS.DROP) && player.alive && this.groundWeapons?.drop(player)) {
      this.events.emit('weapon-dropped', {})
      announceWeapon(this)
    }

    this.movementSystem?.update(dt)
    this.combatSystem?.update(dt)
    this.supplies.update(player, dt)
    this.shop.update(player)
    this.shop.rewardWave()
    this.interaction?.update?.(dt, player)
    this.projectileSystem?.update(dt)
    this.ghostRounds?.update(dt)
    // A guest mirrors the enemies of the host instead of running them.
    if (this.link?.role !== 'guest') this.enemySystem?.update(dt)
    this.loot?.update(dt)
    this.link?.update(dt)
    // The session may have ended the run.
    if (!this.player) return false

    this.teammates.update(dt)
    this.views.updateScene(dt)
    this.#updateAim(player)
    updateRespawn(this, dt)
    // The death of the player may have ended the run.
    if (!this.player) return false

    if (!this.overview && this.cameraController) {
      if (player.out && this.#pressed(INPUT_ACTIONS.FIRE)) this.watching++
      this.cameraController.update?.(dt, watchedPlayer(this))
      this.sound.strike()
    }

    this.views.updatePlayer(dt)
    this.sound.update(dt)
    this.updateHud(dt)
    if (this.link?.role !== 'guest') this.progression?.update(dt)
    else this.progression!.tickShield(player, dt)
    if (this.notice && (this.notice.left -= dt) <= 0) this.notice = null
    if (this.announcement && (this.announcement.left -= dt) <= 0) this.announcement = null
    return true
  }

  /** Right button: aim down sights, with the zoom of the weapon when it has one. */
  #updateAim(player: Player) {
    const weapon = player.weaponry.current
    const stats = weapon?.definition.stats
    const canAim = weapon && stats && !stats.melee && !stats.thrown && SHOT_EFFECTS[weapon.id]?.aim !== null
    const aiming = Boolean(canAim && !this.supplies.hand.phase && player.alive && this.input?.isDown?.(INPUT_ACTIONS.AIM))
    const zoom = stats?.zoom ?? 1
    const { weaponState } = this.views
    weaponState.aiming = aiming
    weaponState.sprinting = player.movement.sprinting
    player.handling.aiming = aiming
    this.cameraController?.setZoom?.(aiming ? (zoom > 1 ? zoom : AIM_ZOOM) : 1)
  }

  /** Publishes the HUD at its own pace, or at once when something changed. */
  updateHud(dt: number) {
    this.hudTimer -= dt

    if (this.hudTimer > 0) return

    this.hudTimer = HUD_INTERVAL
    this.publishHud()
  }

  publishHud() {
    this.events.emit(CORE_EVENTS.HUD_UPDATED, hudReport(this))
  }

  /** A short message over the run. */
  notify(text: string) {
    this.notice = { text, left: NOTICE_SECONDS }
    this.hudTimer = 0
  }

  toggleNightVision() {
    if (!this.world?.kingdom || !this.player) return

    this.nightVision = !this.nightVision
    this.publishHud()
  }

  /** Sound of a menu: `ui-click`, `ui-hover`, `ui-back` or `ui-change`. */
  playInterfaceSound(id: string) {
    this.audio?.play(id)
  }

  /**
   * Apply the player's settings, now and in the next runs.
   *
   * @param devicePixelRatio Ratio of the screen, capped by the quality.
   */
  applySettings({ controls, display, audio }: Readonly<Settings>, devicePixelRatio = 1) {
    this.#assertNotDisposed()
    const viewChanged = display.view !== this.display.view
    this.display = display
    this.audio?.setMix(audio)
    this.input.setControls?.(controls)
    this.loop.maxFps = display.maxFps
    this.renderer?.setQuality(Math.min(devicePixelRatio, QUALITY_PIXEL_RATIO[display.quality]), display.quality !== 'low')
    this.#applyCameraSettings()
    if (this.views.enemies) this.views.enemies.gore.bloody = display.blood
    if (viewChanged) this.#applyView()
  }

  #applyCameraSettings() {
    if (!this.cameraController) return

    this.cameraController.fov = this.display.fov
    this.cameraController.shakeScale = this.display.screenShake / 100
    this.cameraController.headBob = this.display.headBob
  }

  #applyView() {
    const { player } = this

    if (!player) return

    if ((player.view === PLAYER_VIEWS.FIRST_PERSON) !== (this.display.view === 'first')) {
      player.toggleView()
    }
  }

  /** What the player's soldier wears in the next runs. */
  setLook(look: SoldierLook) {
    this.#assertNotDisposed()
    this.look = wearableLook(look)
    if (this.player) this.player.look = this.look
  }

  /** Skins of the player, as the server gave them. */
  setSkins(skins: SkinLoadout) {
    this.#assertNotDisposed()
    this.skins = skins
    this.views.weapon?.setSkins(skins)
    if (this.views.character) this.views.character.skins = skins
  }

  /** A weapon in the hands of the player, drawn for the locker and the shop. */
  createHandsPreview(canvas: HTMLCanvasElement) {
    if (!this.modelFactory) throw new Error('No models to show')

    return createHandsPreview(canvas, this.modelFactory)
  }

  /** The soldier of the wardrobe, drawn on a canvas of its own. */
  createWardrobePreview(canvas: HTMLCanvasElement) {
    if (!this.modelFactory) {
      return Promise.reject(new Error('No models to show'))
    }

    return createWardrobePreview(canvas, this.modelFactory)
  }

  /** Draws the frame, in every state. */
  render() {
    if (this.disposed) return
    if (!this.renderer || !this.cameraManager) return

    this.renderer.render(this.cameraManager)
  }

  /** The viewport changed size, in CSS pixels. */
  resize(width: number, height: number, pixelRatio?: number) {
    this.#assertNotDisposed()
    if (this.renderer) this.renderer.resize(width, height, pixelRatio)
    if (this.cameraManager) this.cameraManager.resize(width, height)
  }

  /** Starts a run from the menu, on the world of `seed`. */
  startRun(seed: string = this.seed, { weapons, difficulty = 'normal', session = null, drop = null }: RunOptions = {}) {
    this.#assertTransition('startRun')
    this.seed = seed
    this.#teardownRun()
    this.session = session
    this.time = 0
    this.difficulty = DIFFICULTIES[difficulty]
    this.notice = null
    this.announcement = null
    this.runWeapons = weapons ?? this.startingWeapons
    this.#prepareRun(seed)
    this.arrival.arm(seed, drop)
    if (this.views.enemies) this.views.enemies.gore.bloody = this.display.blood
    this.#applyCameraSettings()
    this.#applyView()
    this.applyState(TRANSITIONS.startRun.to)
  }

  #prepareRun(seed: string) {
    this.squad.clear()
    if (this.world.generator) this.world.regenerate(seed)
    const { x = 0, z = 0 } = this.world.spawn ?? {}
    this.rng = new SeededRandom(hashSeed(`combat:${seed}`))
    const player = new Player({
      id: 1,
      events: this.events,
      position: { x, y: this.world.heightAt(x, z), z },
    })
    player.look = this.look
    this.player = player
    giveStartingWeapons(this)
    if (this.world.kingdom) this.groundWeapons = new GroundWeaponSystem(this.world)
    createRunSystems(this, seed)
    this.cameraController?.reset?.()
    this.cameraController?.setWorld?.(this.world)
    this.cameraController?.setPlayer?.(player)
    this.views.create()
    this.squad.join()
    this.hudTimer = 0
    this.deadTimer = 0
  }

  pause() {
    this.#transition('pause')
  }

  resume() {
    this.#transition('resume')
  }

  /**
   * While a text is typed over the run, the keyboard and mouse leave the
   * character alone and the pointer is free. The run goes on.
   */
  setTyping(typing: boolean) {
    const playing = this.state === GAME_STATES.PLAYING
    this.input?.setActive?.(!typing && playing)

    if (typing) {
      this.input?.release?.()
      this.input?.exitPointerLock?.()
    } else if (playing) {
      this.input?.requestPointerLock?.()
    }
  }

  /** Where the local player hears from, and where the others speak from. */
  voiceScene(): VoiceScene {
    const { player, link } = this

    if (!player || !link) return {
      listener: null,
      speakers: [],
    }

    return {
      listener: { ...player.position, yaw: player.yaw },
      // A remote player is numbered after its place in the session, from 1.
      speakers: link.others.map((other) => ({ id: other.id - 1, ...other.position })),
    }
  }

  /** Switch between the first and third person views. */
  toggleView() {
    this.player?.toggleView()
  }

  /** Gives up a paused run. */
  abandonRun() {
    this.#transition('abandonRun')
    this.#teardownRun()
  }

  /** The mods offered at the end of a wave. */
  openMods() {
    this.#transition('openMods')
  }

  /** The player opens a weapon machine: free the pointer for its offers. */
  openShop() {
    this.#transition('openShop')
    this.input?.exitPointerLock?.()
    if (this.player) this.publishHud()
  }

  closeShop() {
    this.#assertTransition('closeShop')
    this.input?.endFrame?.()
    this.applyState(TRANSITIONS.closeShop.to)
    this.input?.requestPointerLock?.()
  }

  /** Starts the waves of the run, at the one of `save` when there is one. */
  startWaves(save?: SavedGame) {
    this.#assertNotDisposed()
    // The waves of a guest are those of its host.
    if (this.link?.role === 'guest') return
    if (!this.progression || this.progression.phase !== 'idle') return
    // A run everybody had left is taken up where it stood.
    const checkpoint = this.link && this.session?.takeCheckpoint()

    if (checkpoint) return this.squad.resume(checkpoint as Checkpoint)
    // The first wave waits for the squad to be on the ground.
    if (this.arrival.underway) {
      this.arrival.wavesDue = { save }
      return
    }

    this.loot!.placeChests(1 + (this.link?.others.length ?? 0))
    if (save) this.squad.restore(save)
    this.progression.start(save?.wave)
  }

  /** Keep the run on the server now, before leaving an online game. */
  flushCheckpoint() {
    if (this.player) this.link?.checkpoint?.()
  }

  /** Take an offered mod; the break before the next wave starts. */
  chooseMod(id: string) {
    this.#assertTransition('closeMods')

    if (this.link?.role === 'guest') {
      this.progression!.applyMod(id)
      this.progression!.offer = []
    } else {
      this.progression!.chooseMod(id)
    }

    this.closeMods()
  }

  closeMods() {
    this.#transition('closeMods')
  }

  /** Ends the run, won or lost. */
  endRun() {
    this.#transition('endRun')
    this.events.emit('run-ended', { victory: this.progression?.phase === 'completed' })
    this.#teardownRun()
  }

  returnToMenu() {
    this.#transition('returnToMenu')
  }

  #teardownRun() {
    this.squad.leave()
    this.arrival.reset()
    this.nightVision = false
    this.teammates.clear()
    this.pendingMods = false
    this.sound.reset()
    this.interaction.unregister?.('station')
    this.interaction.unregister?.('loot-chest')
    this.shop.reset()
    this.supplies.hand.stow()
    this.views.dispose()
    this.combatSystem?.dispose()
    this.combatSystem = null
    this.projectileSystem?.dispose()
    this.projectileSystem = null
    this.ghostRounds?.dispose()
    this.ghostRounds = null
    this.explosionSystem?.dispose()
    this.explosionSystem = null
    this.loot?.dispose()
    this.loot = null
    this.progression?.dispose()
    this.progression = null
    this.enemySystem?.dispose()
    this.enemySystem = null
    this.movementSystem?.dispose()
    this.movementSystem = null
    this.groundWeapons = null
    this.rng = null
    this.player?.dispose()
    this.player = null
    this.cameraController?.reset?.()
  }

  #transition(name: keyof typeof TRANSITIONS) {
    this.#assertTransition(name)
    this.applyState(TRANSITIONS[name].to)
  }

  #assertTransition(name: keyof typeof TRANSITIONS) {
    this.#assertNotDisposed()

    if (this.state !== TRANSITIONS[name].from) {
      throw new Error(`Invalid game state transition: cannot ${name} from state "${this.state}"`)
    }
  }

  /** Enters a state without checking where the game comes from. */
  applyState(nextState: GameState) {
    const previousState = this.state
    this.state = nextState
    this.input?.setActive?.(nextState === GAME_STATES.PLAYING)

    this.events.emit(CORE_EVENTS.GAME_STATE_CHANGED, { state: nextState, previousState })
  }

  #assertNotDisposed() {
    if (this.disposed) {
      throw new Error('Cannot use a disposed game')
    }
  }
}
