import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { HudAnnouncement } from "@/shared/types/hud"
import type { SavedGame } from "@/shared/types/saved-game"
import type { Settings } from "@/shared/types/settings"
import { DIFFICULTIES, difficultyAbove, type DifficultyDefinition } from "@/game/data/difficulties"
import type { SkinLoadout } from "@/game/data/skins"
import { finishOf } from "@/game/data/shot-finishes"
import { ownedLook, type SoldierLook } from "@/game/data/wardrobe"
import { Player, type PlayerView } from "@/game/entities/player/player"
import { PLAYER_VIEWS } from "@/game/entities/player/player-state"
import type { Wallet } from "@/shared/types/wallet"
import type { Session } from "@/game/net/session"
import type { AssetManager } from "@/game/render/asset-manager"
import type { CameraManager } from "@/game/render/camera-manager"
import type { GpuInfo } from "@/game/render/gpu-tier"
import type { ModelFactory } from "@/game/render/model-factory"
import { QUALITY, type Quality } from "@/game/render/quality"
import type { Renderer } from "@/game/render/renderer"
import type { SceneManager } from "@/game/render/scene-manager"
import { Arrival } from "@/game/run/arrival"
import { hudReport } from "@/game/run/hud-report"
import { announceWeapon, classChange } from "@/game/run/kit"
import { voiceSceneOf } from "@/game/run/voice-scene"
import { wireRunEvents } from "@/game/run/run-events"
import { updateRun } from "@/game/run/run-frame"
import { RunSound } from "@/game/run/run-sound"
import { enterRun, startWavesOf, teardownRun } from "@/game/run/run-lifecycle"
import { RunViews } from "@/game/run/run-views"
import type { RunStreams } from "@/game/run/run-systems"
import { SecondChance } from "@/game/run/second-chance"
import { Squad } from "@/game/run/squad"
import { Discoveries } from "@/game/run/discoveries"
import { Hunt } from "@/game/run/hunt"
import { StationShop } from "@/game/run/station-shop"
import { Supplies } from "@/game/run/supplies"
import { Teammates } from "@/game/run/teammates"
import { audioOf, type AudioSystem } from "@/game/systems/audio/audio-system"
import { CameraController } from "@/game/systems/camera/camera-controller"
import type { CombatSystem } from "@/game/systems/combat/combat-system"
import type { ExplosionSystem } from "@/game/systems/combat/explosion-system"
import type { ProjectileSystem } from "@/game/systems/combat/projectile-system"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { InputSystem } from "@/game/systems/input/input-system"
import type { Link } from "@/game/systems/multiplayer/context"
import { PlayerInteractionSystem } from "@/game/systems/player/player-interaction-system"
import type { PlayerMovementSystem } from "@/game/systems/player/player-movement-system"
import { PlayerPhysicsSystem } from "@/game/systems/player/player-physics-system"
import type { LootSystem } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { EVERYTHING_OPEN } from "@/game/data/unlocks"
import type { SeededRandom } from "@/game/core/rng"
import type { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import { DEFAULT_SEED } from "@/game/world/world-constants"
import { World } from "@/game/world/world"
import { CORE_EVENTS, GAME_STATES, HUD_INTERVAL, type GameState } from "@/game/core/constants"
import { applySettings } from "@/game/core/apply-settings"
import { EventBus } from "@/game/core/event-bus"
import { GameLoop } from "@/game/core/game-loop"
import { type ClassKit, type GameOptions, type Owned, type RunOptions, type RunProfile } from "@/game/core/game-options"
import { createRenderingStack } from "@/game/core/rendering-stack"
import { TRANSITIONS } from "@/game/core/transitions"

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
  loop: NonNullable<GameOptions["loop"]>
  state: GameState = GAME_STATES.MENU
  /** Seconds of gameplay since the start of the run. */
  time = 0
  disposed = false
  display: Readonly<Settings["display"]> = DEFAULT_SETTINGS.display
  audio: AudioSystem | null
  /** The interface plays a track of the owner: no theme of our own. */
  ownMusic = false
  claimOwnMusic() {
    this.ownMusic = true
  }
  /** The player cut the theme of the menus; the music of a run is not touched. */
  menuMusicOff = false
  input: InputSystem
  world: World
  physics: PlayerPhysicsSystem
  interaction: PlayerInteractionSystem
  cameraController: CameraController | null
  weaponRegistry: WeaponRegistry
  renderer: Renderer | null
  /** What the machine bears, as its WebGL context says: nothing told, the middle tier. */
  gpu: GpuInfo = { renderer: "", tier: "medium" }
  /** What the game draws at: the quality of the tier in play, the highest until the settings say. */
  quality: Quality = QUALITY.high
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
  /** The finish of shot the player wears, kept between runs; `null` is the look of the base. */
  runFinish: string | null = null
  /** First or third person, kept from one run to the next. */
  viewMode: PlayerView = PLAYER_VIEWS.FIRST_PERSON
  /** ROY of the player; `undefined` without a wallet, when nothing can be bought. */
  wallet: Wallet | undefined
  seed: string
  /** The loadout given to the game, or `null` for the one of each difficulty. */
  readonly startingWeapons: readonly string[] | null
  runWeapons: readonly string[]
  /** What the player's level opens: everything without a profile. */
  /** The unlocks and the class of the player, for the next run; a run under way keeps the ones it started with. */
  #unlocks: RunProfile["unlocks"]
  #classKit: ClassKit | null
  get unlocks() {
    return this.#unlocks
  }
  get classKit() {
    return this.#classKit
  }
  /** What the run under way was given at its start. */
  runUnlocks: RunProfile["unlocks"] = EVERYTHING_OPEN
  runClassKit: ClassKit | null = null
  /** For the next run: a run under way keeps the unlocks and the class it started with. */
  readonly setProgression = (profile?: RunProfile, classKit?: ClassKit | null) => {
    if (profile) this.#unlocks = profile.unlocks
    if (classKit !== undefined) this.#classKit = classKit
  }
  /** The main weapon of the current or ended run when it is no more the one of the class; the class itself is not changed. */
  readonly runClassChange = () => classChange(this)
  difficulty: DifficultyDefinition = DIFFICULTIES.normal
  /** Gameplay draws of the current run, `null` outside a run. */
  rng: SeededRandom | null = null
  /** The other draws of the run, a stream each: the enemies, the waves, the loot. */
  streams: RunStreams | null = null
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
  /** Whether the whole map is shown over the run. */
  mapOpen = false
  /** Whether the key of the list of the players was held at the last frame: a change is told to the interface at once. */
  playersListed = false
  /** Zombies the local player killed in the run; `enemySystem.kills` counts the squad. */
  ownKills = 0
  deadTimer = 0
  /** Which of the standing players the camera follows. */
  watching = 0
  /** Mods were offered while a menu was open. */
  pendingMods = false
  readonly views = new RunViews(this)
  readonly sound = new RunSound(this)
  readonly arrival = new Arrival(this)
  readonly squad = new Squad(this)
  readonly discoveries = new Discoveries(this)
  readonly chances = new SecondChance(this)
  readonly hunt = new Hunt(this)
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
    loadout,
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
    profile,
    classKit = null,
  }: GameOptions = {}) {
    this.events = eventBus ?? new EventBus()
    this.loop = loop ?? new GameLoop(this)
    this.shop = new StationShop(this, wallet)
    this.wallet = wallet
    this.#unlocks = profile?.unlocks ?? EVERYTHING_OPEN
    this.#classKit = classKit
    this.audio = audioOf(this.events, sound, Boolean(canvas))
    const stack = createRenderingStack({ canvas, width, height, pixelRatio, renderer, sceneManager, cameraManager, assetManager, modelFactory })
    this.renderer = stack.renderer
    // The machine is read once, from the context the game draws with: a headless game knows nothing of it.
    const cores = typeof navigator !== "undefined" && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 8
    if (this.renderer?.webgl?.getContext) this.gpu = this.renderer.gpu(cores)
    this.sceneManager = stack.sceneManager
    this.cameraManager = stack.cameraManager
    this.assetManager = stack.assetManager
    this.modelFactory = stack.modelFactory
    this.owned = { ...stack.owned, world: !world, weaponRegistry: !weaponRegistry }
    this.drawn = Boolean(canvas)
    this.seed = seed
    this.startingWeapons = loadout ?? null
    this.runWeapons = loadout ?? DIFFICULTIES.normal.start
    this.overview = overview
    this.forcedHour = hour
    this.world = world ?? new World()
    this.input = input ?? new InputSystem({ eventBus: this.events, canvas })
    this.input.attach?.()
    this.physics = physics ?? new PlayerPhysicsSystem({ world: this.world, events: this.events })
    this.interaction = interaction ?? new PlayerInteractionSystem({ input: this.input, events: this.events, world: this.world })
    this.interaction.register?.("ground-weapon", {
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
    teardownRun(this)
    this.interaction?.dispose?.()
    this.physics?.dispose?.()
    this.cameraController?.dispose?.()
    if (this.owned.weaponRegistry) this.weaponRegistry?.dispose()
    this.input?.dispose?.()
    this.audio?.dispose()
    this.shop.dispose()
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
    const track = this.sound.track()
    this.audio?.music(track === "menu" && this.menuMusicOff ? null : track, this.state === GAME_STATES.PAUSED)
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

    // The squad voted, or was left to its own devices: the screen of the vote goes.
    if (this.state === GAME_STATES.MODS && this.progression?.phase !== "choosing") {
      this.closeMods()
      return
    }

    // Everybody sits in their pause menu: the run waits, as in Black Ops II.
    if (this.link?.frozen()) {
      this.link.update(dt)
      return
    }

    if (playing && this.#pressed(INPUT_ACTIONS.OPEN_CHAT)) this.events.emit(CORE_EVENTS.CHAT_REQUESTED, {})
    if (playing && this.#pressed(INPUT_ACTIONS.TOGGLE_VOICE)) this.events.emit(CORE_EVENTS.VOICE_TOGGLE_REQUESTED, {})

    // The list of the players shows and hides with its key at once: the next snapshot of the HUD would make it wait.
    const listed = playing && this.input.isDown(INPUT_ACTIONS.SHOW_PLAYERS)
    if (listed !== this.playersListed) {
      this.playersListed = listed
      this.publishHud()
    }

    // Down with a second chance to buy: jump to take it, reload to give up.
    if (playing && this.chances.offer && this.player) {
      if (this.#pressed(INPUT_ACTIONS.JUMP)) void this.chances.accept()
      else if (this.#pressed(INPUT_ACTIONS.RELOAD)) this.chances.decline()
    }

    if (this.#pressed(INPUT_ACTIONS.TOGGLE_AUDIO)) this.events.emit(CORE_EVENTS.MUTE_TOGGLED, {})
    this.time += dt
    if (playing && this.#pressed(INPUT_ACTIONS.NIGHT_VISION)) this.toggleNightVision()

    if (playing && this.#pressed(INPUT_ACTIONS.OPEN_MAP)) {
      this.mapOpen = !this.mapOpen
      this.publishHud()
    }

    if (this.player && this.arrival.underway) this.arrival.update(dt)
    else if (this.player && !updateRun(this, dt)) return
    this.input?.endFrame?.()
  }

  #pressed(action: string) {
    return this.input?.wasPressed?.(action)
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

  /**
   * Raises the difficulty one step and never lowers it: the enemies to come and the waves take the new one, those standing stay.
   * @returns The difficulty reached, `undefined` on the last one.
   */
  raiseDifficulty(): DifficultyDefinition | undefined {
    const above = difficultyAbove(this.difficulty.id)

    if (!above) return undefined

    this.difficulty = above
    this.enemySystem?.setDifficulty(above)
    this.progression?.setDifficulty(above)
    this.publishHud()
    return above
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

  /** The player's settings, now and in the next runs. */
  applySettings(settings: Readonly<Settings>, devicePixelRatio?: number) {
    this.#assertNotDisposed()
    applySettings(this, settings, devicePixelRatio)
  }

  /** What the player's soldier wears in the next runs: a piece they do not own gives way to the default. */
  setLook(look: SoldierLook, owned: ReadonlySet<string> = new Set()) {
    this.#assertNotDisposed()
    this.look = ownedLook(look, owned)
    if (this.player) this.player.look = this.look
  }

  /** Skins of the player, as the server gave them. */
  setSkins(skins: SkinLoadout) {
    this.#assertNotDisposed()
    this.skins = skins
    this.views.weapon?.setSkins(skins)
    if (this.views.character) this.views.character.skins = skins
  }

  /** The finish of shot the player wears, as the server gave it; a name the game has none for is the look of the base. */
  setFinish(finish: string | null) {
    this.#assertNotDisposed()
    this.runFinish = finishOf(finish ?? "")?.id ?? null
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
  startRun(seed: string = this.seed, options: RunOptions = {}) {
    this.#assertTransition("startRun")
    enterRun(this, seed, options)
  }

  pause() {
    this.#transition("pause")
    this.link?.setPaused(true)
    // The list of the players leaves with the run, though its key stays held: the pause would keep it under its veil.
    this.publishHud()
  }

  resume() {
    this.#transition("resume")
    this.link?.setPaused(false)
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
  readonly voiceScene = () => voiceSceneOf(this)
  /** Switch between the first and third person views; the choice stays for the next runs. */
  toggleView() {
    this.viewMode = this.player?.toggleView() ?? this.viewMode
  }

  /** Gives up a paused run. */
  abandonRun() {
    this.#transition("abandonRun")
    teardownRun(this)
  }

  /** The mods offered at the end of a wave. */
  openMods() {
    this.#transition("openMods")
  }

  /** The player opens a weapon machine: free the pointer for its offers. */
  openShop() {
    this.#transition("openShop")
    this.input?.exitPointerLock?.()
    if (this.player) this.publishHud()
  }

  closeShop() {
    this.#assertTransition("closeShop")
    this.input?.endFrame?.()
    this.applyState(TRANSITIONS.closeShop.to)
    this.input?.requestPointerLock?.()
  }

  /** The beacon calls the next wave: at once alone, through the host of a session otherwise. The screen of the beacon goes. */
  callWave() {
    const beacon = this.shop.stations.stations.find(({ kind }) => kind === "beacon")
    const at = beacon && { x: beacon.x, y: beacon.y, z: beacon.z }

    if (!at || this.progression?.phase !== "break") return

    if (this.link) this.link.call(at)
    else this.progression.call(at)

    if (this.state === GAME_STATES.SHOP) this.closeShop()
  }

  /** Starts the waves of the run, at the one of `save` when there is one. */
  startWaves(save?: SavedGame) {
    this.#assertNotDisposed()
    startWavesOf(this, save)
  }

  /** Keep the run on the server now, before leaving an online game. */
  flushCheckpoint() {
    if (this.player) this.link?.checkpoint?.()
  }

  /** Vote for an offered mod; the break starts once the whole squad voted. */
  chooseMod(id: string) {
    this.#assertTransition("closeMods")
    if (this.link) this.link.vote(id)
    else this.progression!.chooseMod(id)

    // Alone, or once everybody voted, the break starts at once.
    if (this.progression!.phase !== "choosing") this.closeMods()
  }

  closeMods() {
    this.#transition("closeMods")
  }

  /** Ends the run, won or lost. */
  endRun() {
    this.#transition("endRun")
    this.events.emit("run-ended", { victory: this.progression?.phase === "completed" })
    teardownRun(this)
  }

  returnToMenu() {
    this.#transition("returnToMenu")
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
      throw new Error("Cannot use a disposed game")
    }
  }
}
