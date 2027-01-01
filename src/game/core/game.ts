import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { HudAnnouncement } from "@/shared/types/hud"
import type { SavedGame } from "@/shared/types/saved-game"
import type { Settings } from "@/shared/types/settings"
import { DIFFICULTIES, difficultyAbove, type DifficultyDefinition } from "@/game/data/difficulties"
import type { SkinLoadout } from "@/game/data/skins"
import { finishOf } from "@/game/data/shot-finishes"
import { ownedLook, type SoldierLook } from "@/game/data/wardrobe"
import type { Player, PlayerView } from "@/game/entities/player/player"
import { PLAYER_VIEWS } from "@/game/entities/player/player-state"
import type { Link } from "@/game/systems/multiplayer/context"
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
import { GateHold } from "@/game/run/gate-hold"
import { hudReport } from "@/game/run/hud-report"
import { announceWeapon, classChange } from "@/game/run/kit"
import { voiceSceneOf } from "@/game/run/voice-scene"
import { wireRunEvents } from "@/game/run/run-events"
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
import type { CameraController } from "@/game/systems/camera/camera-controller"
import type { CombatSystem } from "@/game/systems/combat/combat-system"
import type { ExplosionSystem } from "@/game/systems/combat/explosion-system"
import type { ProjectileSystem } from "@/game/systems/combat/projectile-system"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { PlayerInteractionSystem } from "@/game/systems/player/player-interaction-system"
import type { PlayerMovementSystem } from "@/game/systems/player/player-movement-system"
import type { PlayerPhysicsSystem } from "@/game/systems/player/player-physics-system"
import type { LootSystem } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"
import type { FixturesSystem } from "@/game/systems/world/fixtures-system"
import type { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import { EVERYTHING_OPEN } from "@/game/data/unlocks"
import type { SeededRandom } from "@/game/core/rng"
import { DEFAULT_SEED } from "@/game/world/world-constants"
import { isMapDefinition } from "@/game/world/map-definition"
import type { World } from "@/game/world/world"
import { CORE_EVENTS, GAME_STATES, HUD_INTERVAL, type GameState } from "@/game/core/constants"
import { applySettings } from "@/game/core/apply-settings"
import type { EventBus } from "@/game/core/event-bus"
import { GameLoop } from "@/game/core/game-loop"
import { createFrameAsks, type FrameAsks, type GameInput } from "@/game/core/game-input"
import type { ClassKit, GameOptions, Owned, RunOptions, RunProfile } from "@/game/core/game-options"
import { createGameParts, disposeParts } from "@/game/core/game-parts"
import { updateGame } from "@/game/core/game-frame"
import { assertAlive, assertTransition, enterState, transition } from "@/game/core/game-states"

/** Seconds a HUD message stays. */
const NOTICE_SECONDS = 2.5

/**
 * Orchestrator and state machine of the game: it owns the event bus, the loop, the rendering stack and what lives as
 * long as the page. What a run adds is split in `run/`, each part reading the others through the game. Without a canvas
 * the game stays headless and runs in plain Node.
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
  readonly claimOwnMusic = () => void (this.ownMusic = true)
  /** The player cut the theme of the menus; the music of a run is not touched. */
  menuMusicOff = false
  input: GameInput
  world: World
  physics: PlayerPhysicsSystem
  interaction: PlayerInteractionSystem
  cameraController: CameraController | null
  weaponRegistry: WeaponRegistry
  renderer: Renderer | null
  /** What the machine bears, as its WebGL context says: nothing told, the middle tier. */
  gpu: GpuInfo
  /** What the game draws at: the quality of the tier in play, the highest until the settings say. */
  quality: Quality = QUALITY.high
  sceneManager: SceneManager | null
  cameraManager: CameraManager | null
  assetManager: AssetManager | null
  modelFactory: ModelFactory | null
  owned: Owned
  /** Whether there is a canvas, so models worth loading. */
  readonly drawn: boolean
  /** The world is one of the maps of the registry: the stations, the ground weapons, the arrival by air, the gate and the supplies of the HUD are a map's, and a bare world has none. Told once: a game never changes its world. */
  readonly onMap: boolean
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
  /** The unlocks and the class of the player, for the next run; a run under way keeps the ones it started with. */
  #unlocks: RunProfile["unlocks"]
  #classKit: ClassKit | null
  get unlocks() {
    return this.#unlocks
  }
  get classKit() {
    return this.#classKit
  }
  /** What the run under way was given at its start: every system of the run reads these, never the next run's. */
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
  /** The doors, gates and panes of the map, `null` on a map where nothing moves. */
  fixtures: FixturesSystem | null = null
  /** Session of the current run, `null` in solo. */
  session: Session | null = null
  link: Link | null = null
  nightVision = false
  announcement: (HudAnnouncement & { left: number }) | null = null
  notice: {
    text: string
    left: number
  } | null = null
  /** Seconds left before the next publication of the HUD at its own pace; `republishNow()` brings it to the next frame. */
  #hudIn = 0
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
  /** What the keys asked during the frame, read once at its start. */
  readonly asks: FrameAsks = createFrameAsks()
  readonly views: RunViews
  readonly sound = new RunSound(this)
  readonly arrival = new Arrival(this)
  readonly gateHold = new GateHold(this)
  readonly squad = new Squad(this)
  readonly discoveries = new Discoveries(this)
  readonly chances = new SecondChance(this)
  readonly hunt = new Hunt(this)
  readonly teammates = new Teammates(this)
  readonly supplies = new Supplies(this)
  readonly shop: StationShop
  constructor(options: GameOptions = {}) {
    const parts = createGameParts(options)
    this.events = parts.events
    this.loop = parts.loop ?? new GameLoop(this)
    this.views = new RunViews(this, options.mapDraw)
    this.shop = new StationShop(this, options.wallet)
    this.wallet = options.wallet
    this.#unlocks = options.profile?.unlocks ?? EVERYTHING_OPEN
    this.#classKit = options.classKit ?? null
    this.audio = audioOf(this.events, options.sound, Boolean(options.canvas))
    this.renderer = parts.renderer
    this.sceneManager = parts.sceneManager
    this.cameraManager = parts.cameraManager
    this.assetManager = parts.assetManager
    this.modelFactory = parts.modelFactory
    this.owned = parts.owned
    this.drawn = Boolean(options.canvas)
    this.onMap = isMapDefinition(parts.world.generator)
    this.seed = options.seed ?? DEFAULT_SEED
    this.startingWeapons = options.loadout ?? null
    this.runWeapons = options.loadout ?? DIFFICULTIES.normal.start
    this.overview = options.overview ?? false
    this.forcedHour = options.hour
    this.world = parts.world
    this.input = parts.input
    this.physics = parts.physics
    this.interaction = parts.interaction
    this.cameraController = parts.cameraController
    this.weaponRegistry = parts.weaponRegistry
    this.gpu = parts.gpu

    this.input.attach()
    this.interaction.register("ground-weapon", {
      enabled: ({ player }) => this.groundWeapons?.nearest(player.position, player.yaw),
      interact: ({ player }) => {
        if (!this.groundWeapons?.pickUp(player)) return false

        announceWeapon(this)
        return true
      },
    })
    wireRunEvents(this)
  }

  /** Runs the loop; the state decides what it updates. */
  start() {
    assertAlive(this)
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
    disposeParts(this)
    this.audio?.dispose()
    this.shop.dispose()
    this.events.clear()
    this.disposed = true
  }

  /** Advances the run by `dt` seconds: `core/game-frame.ts` says what a frame does. */
  update(dt: number) {
    if (this.disposed) return

    updateGame(this, dt)
  }

  /** Publishes the HUD at its own pace. */
  updateHud(dt: number) {
    this.#hudIn -= dt

    if (this.#hudIn > 0) return

    this.#hudIn = HUD_INTERVAL
    this.publishHud()
  }

  /** Something changed: the HUD is published on the next frame, whatever the pace. */
  republishNow() {
    this.#hudIn = 0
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
    this.republishNow()
  }

  toggleNightVision() {
    if (!this.onMap || !this.player) return

    this.nightVision = !this.nightVision
    this.publishHud()
  }

  /** Sound of a menu: `ui-click`, `ui-hover`, `ui-back` or `ui-change`. */
  playInterfaceSound(id: string) {
    this.audio?.play(id)
  }

  /** The player's settings, now and in the next runs. */
  applySettings(settings: Readonly<Settings>, devicePixelRatio?: number) {
    assertAlive(this)
    applySettings(this, settings, devicePixelRatio)
  }

  /** What the player's soldier wears in the next runs: a piece they do not own gives way to the default. */
  setLook(look: SoldierLook, owned: ReadonlySet<string> = new Set()) {
    assertAlive(this)
    this.look = ownedLook(look, owned)
    if (this.player) this.player.look = this.look
  }

  /** Skins of the player, as the server gave them. */
  setSkins(skins: SkinLoadout) {
    assertAlive(this)
    this.skins = skins
    this.views.weapon?.setSkins(skins)
    if (this.views.character) this.views.character.skins = skins
  }

  /** The finish of shot the player wears, as the server gave it; a name the game has none for is the look of the base. */
  setFinish(finish: string | null) {
    assertAlive(this)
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
    assertAlive(this)
    if (this.renderer) this.renderer.resize(width, height, pixelRatio)
    if (this.cameraManager) this.cameraManager.resize(width, height)
  }

  /** Starts a run from the menu, on the world of `seed`. */
  startRun(seed: string = this.seed, options: RunOptions = {}) {
    assertTransition(this, "startRun")
    enterRun(this, seed, options)
  }

  pause() {
    transition(this, "pause")
    this.link?.setPaused(true)
    // The list of the players leaves with the run, though its key stays held: the pause would keep it under its veil.
    this.publishHud()
  }

  resume() {
    transition(this, "resume")
    this.link?.setPaused(false)
  }

  /**
   * While a text is typed over the run, the keyboard and mouse leave the
   * character alone and the pointer is free. The run goes on.
   */
  setTyping(typing: boolean) {
    const playing = this.state === GAME_STATES.PLAYING
    this.input.setActive(!typing && playing)

    if (typing) {
      this.input.release()
      this.input.exitPointerLock()
    } else if (playing) {
      this.input.requestPointerLock()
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
    transition(this, "abandonRun")
    teardownRun(this)
  }

  /** The mods offered at the end of a wave. */
  openMods() {
    transition(this, "openMods")
  }

  /** The player opens a weapon machine: free the pointer for its offers. */
  openShop() {
    transition(this, "openShop")
    this.input.exitPointerLock()
    if (this.player) this.publishHud()
  }

  closeShop() {
    assertTransition(this, "closeShop")
    this.input.endFrame()
    this.applyState(GAME_STATES.PLAYING)
    this.input.requestPointerLock()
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
    assertAlive(this)
    startWavesOf(this, save)
  }

  /** Keep the run on the server now, before leaving an online game. */
  flushCheckpoint() {
    if (this.player) this.link?.checkpoint?.()
  }

  /** Vote for an offered mod; the break starts once the whole squad voted. */
  chooseMod(id: string) {
    assertTransition(this, "closeMods")
    if (this.link) this.link.vote(id)
    else this.progression!.chooseMod(id)

    // Alone, or once everybody voted, the break starts at once.
    if (this.progression!.phase !== "choosing") this.closeMods()
  }

  closeMods() {
    transition(this, "closeMods")
  }

  /** Ends the run, won or lost. */
  endRun() {
    transition(this, "endRun")
    this.events.emit(CORE_EVENTS.RUN_ENDED, { victory: this.progression?.phase === "completed" })
    teardownRun(this)
  }

  returnToMenu() {
    transition(this, "returnToMenu")
  }

  /** Enters a state without checking where the game comes from. */
  applyState(state: GameState) {
    enterState(this, state)
  }
}
