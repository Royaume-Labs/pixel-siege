/*
 * Everything drawn of a run. Without a scene nothing is created and the updates
 * do nothing, so a headless game runs the same code.
 */
import * as THREE from "three"
import type { Game } from "@/game/core/game"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"
import type { ScopeKind } from "@/game/data/kingdom-arms"
import { KingZombie } from "@/game/entities/enemy/zombies/index"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import type { ArmAnimator } from "@/game/render/arm-clips"
import { AttachmentEffectsView, type WeaponAim } from "@/game/render/attachment-effects-view"
import { DamageNumbersView } from "@/game/render/damage-numbers-view"
import { EnemyView } from "@/game/render/enemy-view"
import { kindsOfWave } from "@/game/systems/progression/zombie-spawner"
import { ExplosionView } from "@/game/render/explosion-view"
import { GrenadeArcView } from "@/game/render/grenade-arc-view"
import { GroundWeaponsView } from "@/game/render/ground-weapons-view"
import { KingdomView } from "@/game/render/kingdom-view"
import { Liberation } from "@/game/render/liberation"
import { LootView } from "@/game/render/loot-view"
import type { ModelFactory } from "@/game/render/model-factory"
import type { GltfResource } from "@/game/render/model-loader"
import { ProjectileView } from "@/game/render/projectile-view"
import { ShotEffectsView } from "@/game/render/shot-effects-view"
import { StormView } from "@/game/render/storm-view"
import type { Quality } from "@/game/render/quality"
import { KINGDOM_SKY, SkyView } from "@/game/render/sky-view"
import { SoldierView } from "@/game/render/soldier-view"
import { StationView } from "@/game/render/station-view"
import { KINGDOM_THEME } from "@/game/render/theme"
import { PlayerWeaponView } from "@/game/render/weapon-view"
import { ZombieShotsView } from "@/game/render/zombie-shots-view"
import { MAX_PLAYERS } from "@/game/net/protocol"
import type { Vec3 } from "@/game/weapons/types"
import type { ProjectileRecord } from "@/game/systems/combat/projectile-system"
import { atmosphereAt } from "@/game/world/environment/atmosphere"

interface View {
  readonly group: THREE.Object3D
  dispose(): void
}

/** Stands for the enemies of a game without a system of them: one list for all. */
const NO_ENEMIES: readonly never[] = Object.freeze([])

const DISPOSED = [
  "loot",
  "chestWeapons",
  "enemies",
  "stations",
  "storm",
  "grenadeArc",
  "explosions",
  "zombieShots",
  "damageNumbers",
  "shots",
  "remoteShots",
  "attachmentEffects",
  "projectiles",
  "sky",
  "weapon",
  "groundWeapons",
  "world",
  "character",
] as const

const createWeaponState = () => ({ action: null, aiming: false, sprinting: false })

const EMPTY_VIEWS: readonly never[] = []

/** A weapon shown with who holds it, as the devices of the attachments read it; filled from frame to frame, never made in the loop. */
class ShownAim implements WeaponAim {
  x = 0
  y = 0
  z = 0
  yaw = 0
  pitch = 0
  attachments: AttachmentLoadout = {}
  moving = false
  airborne = false
  aiming = false
  /** The weapon as drawn, whose parts are located; `null` when none is shown. */
  drawn: { locate(part: string, out: THREE.Vector3): THREE.Vector3 | null } | null = null

  locate(part: string, out: THREE.Vector3) {
    return this.drawn?.locate(part, out) ?? null
  }
}

export class RunViews {
  world: KingdomView | null = null
  sky: SkyView | null = null
  /** Hour and light of the sky, as last drawn. */
  atmosphere: ReturnType<typeof atmosphereAt> | null = null
  character: SoldierView | null = null
  characterReady: Promise<unknown> | null = null
  characterLoadError: unknown = null
  weapon: PlayerWeaponView | null = null
  weaponReady: Promise<unknown> | null = null
  weaponLoadError: unknown = null
  /** What the animations of the weapon in hand follow. */
  weaponState = createWeaponState()
  /** Scope over the screen, as last drawn. */
  scope: ScopeKind | null = null
  enemies: EnemyView | null = null
  zombieShots: ZombieShotsView | null = null
  loot: LootView | null = null
  chestWeapons: GroundWeaponsView | null = null
  groundWeapons: GroundWeaponsView | null = null
  stations: StationView | null = null
  /** The light and the lightning of the beacon. */
  storm: StormView | null = null
  projectiles: ProjectileView | null = null
  grenadeArc: GrenadeArcView | null = null
  explosions: ExplosionView | null = null
  damageNumbers: DamageNumbersView | null = null
  shots: ShotEffectsView | null = null
  /** The same effects for the shots of the other players. */
  remoteShots: ShotEffectsView | null = null
  /** The beams of the lasers and the cones and the light of the lamps mounted on the weapons shown. */
  attachmentEffects: AttachmentEffectsView | null = null
  /** The weapon on screen, whose barrel the shot effects start from. */
  readonly shownWeapon = {
    locate: (part: string, out: THREE.Vector3) => this.weapon?.locate(part, out) ?? this.character?.locate(part, out) ?? null,
  }
  /** Where the player and the other players look, and what their weapons carry, a weapon a seat: the devices of the attachments are drawn from it. */
  readonly #aims: ShownAim[] = Array.from({ length: MAX_PLAYERS }, () => new ShownAim())
  readonly #game: Game
  #liberation = new Liberation()
  /** The rounds in flight, filled afresh each frame: one made per frame would be garbage at once. */
  readonly #rounds: ProjectileRecord[] = []
  /** The world and the sky the liberation paints, as they are: kept from one frame to the next. */
  readonly #painted: (KingdomView | SkyView | null)[] = [null, null]

  constructor(game: Game) {
    this.#game = game
  }

  /** Builds the views of the run that is starting. */
  create() {
    this.weaponState = createWeaponState()
    const { sceneManager, modelFactory, world, drawn } = this.#game

    if (!sceneManager) return

    const heightAt = (x: number, z: number) => world.heightAt(x, z)
    const quality = this.#game.quality
    this.#liberation = new Liberation()
    this.loot = this.#show(new LootView({ load: this.modelsOf("loot"), heightAt }))
    this.enemies = this.#show(new EnemyView({ load: this.modelsOf("enemies"), heightAt }))
    this.enemies.setQuality(quality)
    this.stations = this.#show(new StationView(quality))
    this.storm = this.#show(
      new StormView({
        heightAt,
        onStrike: (strikes) => {
          const game = this.#game
          const first = strikes[0]

          if (first) game.audio?.play("thunder", { x: first.x, y: heightAt(first.x, first.z), z: first.z }, 1.3)
          game.cameraController?.addShake(0.6)
        },
      }),
    )
    this.grenadeArc = this.#show(new GrenadeArcView())
    this.explosions = this.#show(new ExplosionView())
    this.zombieShots = this.#show(new ZombieShotsView())

    if (typeof document !== "undefined") {
      const surfaceAt = (from: Vec3, to: Vec3) => this.#game.sound.surfaceStruck(from, to)
      this.shots = this.#show(new ShotEffectsView({ surfaceAt, heightAt, quality }))
      this.remoteShots = this.#show(new ShotEffectsView({ surfaceAt, heightAt, quality }))
      this.damageNumbers = this.#show(new DamageNumbersView())
      this.attachmentEffects = this.#show(new AttachmentEffectsView())
    }

    this.#showWorld()
    if (drawn) this.projectiles = this.#show(new ProjectileView())

    if (modelFactory) {
      this.chestWeapons = this.#show(new GroundWeaponsView(modelFactory))
      if (this.#game.groundWeapons) this.groundWeapons = this.#show(new GroundWeaponsView(modelFactory))
      this.#showPlayer(modelFactory)
    }

    // The start of the run stands the lights of the arrival next: compiled before them, every program would be built again on the first frame.
    queueMicrotask(() => this.warmUp())
  }

  /**
   * The quality in play, from the settings between two frames: each view does
   * what it asks of it. The arrival stands its own view; it is told here, as
   * the settings reach the run through us.
   */
  setQuality(quality: Quality) {
    this.shots?.setQuality(quality)
    this.remoteShots?.setQuality(quality)
    this.stations?.setQuality(quality)
    this.enemies?.setQuality(quality)
    this.world?.setDrawDistance(quality.drawDistance)
    this.#game.arrival.view?.setQuality(quality)
    this.warmUp()
  }

  /** The wave whose models were last asked for: the next one is asked for once, during the break before it. */
  #preloaded = -1

  /**
   * The models of the zombies the next wave may bring are loaded during the
   * break, not at their first spawn in the fight: a kind's first model
   * costs some sixty milliseconds to parse and join.
   */
  #preloadNextWave() {
    const { progression } = this.#game

    if (!progression || !this.enemies || progression.phase === "fighting" || progression.wave === this.#preloaded) return

    this.#preloaded = progression.wave
    void this.enemies.preload(kindsOfWave(progression.wave + 1))
  }

  /**
   * Builds the programs of the scene over the frames to come, so that none is
   * built when its material first shows. Nothing outside a run or without a
   * renderer. Fire and forget: a program it fails to build is built when drawn.
   */
  warmUp() {
    const { renderer, cameraManager } = this.#game

    if (!renderer || !cameraManager || !this.enemies) return

    void renderer.webgl?.compileAsync?.(renderer.scene, cameraManager.camera)?.catch(() => {})
  }

  #show<T extends View>(view: T) {
    this.#game.sceneManager!.add(view.group)
    return view
  }

  #showPlayer(modelFactory: ModelFactory) {
    const { player, skins } = this.#game
    const character = this.#show(new SoldierView({ modelFactory, look: player!.look }))
    character.skins = skins
    this.character = character
    const characterReady = character.load().then(
      () =>
        character.group.traverse((node) => {
          node.castShadow = node.receiveShadow = true
        }),
      (error) => {
        this.characterLoadError = error
      },
    )
    this.characterReady = characterReady
    const weapon = this.#show(
      new PlayerWeaponView({ modelFactory, weaponId: player!.weaponry.current!.id, attachments: player!.weaponry.current!.attachments }),
    )
    weapon.setSkins(skins)
    weapon.setLook(player!.look)
    this.weapon = weapon
    const weaponReady = weapon.load().catch((error) => {
      this.weaponLoadError = error
    })
    this.weaponReady = weaponReady
    // Built as their models land, not when first drawn.
    void Promise.all([characterReady, weaponReady]).then(() => this.warmUp())
  }

  /** Loader of the models of a folder, none without a browser. */
  modelsOf(folder: "loot" | "enemies") {
    const { assetManager, drawn } = this.#game

    if (!drawn || !assetManager) return undefined

    return (name: string) => {
      const id = `${folder}:${name}`
      if (!assetManager.has(id)) assetManager.register(id, `models/${folder}/${name}.glb`)
      return assetManager.load(id) as Promise<GltfResource>
    }
  }

  /** What moves around the player. */
  updateScene(dt: number) {
    const { enemySystem, player, loot, shop } = this.#game
    this.#preloadNextWave()
    this.enemies?.update(dt, enemySystem!.enemies, this.#game.hunt.glow, player!.position)
    this.zombieShots?.update(dt, enemySystem!.enemies)
    this.stations?.update(dt, shop.stations.stations)
    this.storm?.update(dt)
    this.explosions?.update(dt)

    if (this.loot) {
      const at = player!.position
      this.loot.update(dt, { chests: loot!.chests, pickups: loot!.pickups }, at)
      this.chestWeapons?.update(dt, this.loot.weapons, at)
    }

    this.damageNumbers?.update(dt)
  }

  /** What follows the camera, once it is in place for the frame. */
  updatePlayer(dt: number) {
    const game = this.#game
    const player = game.player!
    this.groundWeapons?.update(dt, game.groundWeapons!.items, player.position)
    const liberating = this.#liberate(dt)
    const rounds = this.#rounds
    rounds.length = 0
    // The rounds of the other players fly among the local ones: one list for both views.
    const own = game.projectileSystem?.projectiles
    const ghost = game.ghostRounds?.projectiles

    if (own) for (const round of own) rounds.push(round)
    if (ghost) for (const round of ghost) rounds.push(round)

    this.projectiles?.update(dt, rounds, this.shownWeapon.locate("muzzle", this.projectiles.muzzle))

    if (this.character) {
      this.character.relaxed = game.progression?.phase === "break"
      this.character.update(dt, player)
    }

    this.updateSurroundings()

    if (this.weapon) {
      this.weapon.group.visible = !liberating
      this.weapon.update(dt, player, this.weaponState, game.cameraManager?.camera)
    }
    // The scope goes up and down with the sights, not at the HUD's pace.
    const scope = this.weapon?.scope ?? null
    player.scoped = Boolean(scope)

    if (scope !== this.scope) {
      this.scope = scope
      game.hudTimer = 0
    }

    this.shots?.update(dt, this.shownWeapon, rounds)
    // No held weapon: each shot leaves from where it was fired.
    this.remoteShots?.update(dt, null)
    this.#showDevices()
  }

  /** The beams of the lasers and the lamps mounted on the weapons shown: the player's own, which lights the scene, then the other players'. */
  #showDevices() {
    const view = this.attachmentEffects
    if (!view) return

    const player = this.#game.player!
    const aims = this.#aims
    this.#aimAt(aims[0]!, player, this.shownWeapon)
    let count = 1

    for (const [other, soldier] of this.#game.teammates.views) {
      if (count === aims.length) break
      this.#aimAt(aims[count++]!, other, soldier)
    }

    const combat = this.#game.combatSystem
    view.update(aims, count, 0, this.#game.world, combat ? combat.collectEnemyViews() : EMPTY_VIEWS)
  }

  #aimAt(aim: ShownAim, who: Player, drawn: ShownAim["drawn"]) {
    const { x, y, z } = who.position
    aim.x = x
    aim.y = y + PLAYER_DIMENSIONS.eyeHeight
    aim.z = z
    aim.yaw = who.yaw
    aim.pitch = who.pitch
    aim.attachments = who.weaponry.current?.attachments ?? {}
    aim.moving = who.moving
    aim.airborne = !who.grounded
    aim.aiming = who.handling.aiming
    aim.drawn = drawn
  }

  /** The town and the sky around the camera. */
  updateSurroundings() {
    this.world?.update(this.#game.cameraManager?.camera.position)
    this.#updateSky()
  }

  /** Films the freed kingdom once the king is down; `true` while it does. */
  #liberate(dt: number) {
    const camera = this.#game.cameraManager?.camera

    if (!camera || !this.#game.world.kingdom) return false

    // Looked for in place: a list of the enemies, or a closure, made each frame would be garbage at once.
    let king = false

    for (const enemy of this.#game.enemySystem?.enemies ?? NO_ENEMIES) {
      if (enemy instanceof KingZombie && enemy.alive) {
        king = true
        break
      }
    }

    this.#painted[0] = this.world
    this.#painted[1] = this.sky
    this.#liberation.update(dt, king, camera, this.#painted)
    return this.#liberation.filming
  }

  #showWorld() {
    if (!this.#game.sceneManager) return

    const { kingdom } = this.#game.world

    if (!kingdom) return

    this.world = new KingdomView(kingdom)
    this.world.setDrawDistance(this.#game.quality.drawDistance)
    this.#game.sceneManager.add(this.world.group)
    this.#game.renderer?.applyTheme?.(KINGDOM_THEME)

    if (this.#game.cameraManager) {
      // The far side of the dome must not be clipped.
      this.#game.cameraManager.camera.far = this.#game.world.halfExtent * 2
      this.#game.cameraManager.camera.updateProjectionMatrix()
    }

    this.#showSky()

    if (!this.#game.overview || !this.#game.cameraManager) return

    const { camera } = this.#game.cameraManager
    const half = this.#game.world.halfExtent
    camera.position.set(0, half * 1.9, half * 1.25)
    camera.lookAt(0, 0, half * 0.1)
    camera.far = half * 6
    camera.updateProjectionMatrix()
    // The theme fog would hide the map from that far.
    if (this.#game.renderer?.fog) this.#game.renderer.fog.density = 0
  }

  /**
   * The sky is stood with the run and drawn once at once: it sets the tone and
   * turns the shadows on, which every shader is built after, the warm-up included.
   */
  #showSky() {
    // No sky over the map seen from above: it would hide it in fog.
    const { renderer, cameraManager, overview } = this.#game

    if (!renderer?.sunLight || !cameraManager || overview) return

    this.sky = new SkyView(KINGDOM_SKY)
    this.#game.sceneManager!.add(this.sky.group)
    this.#updateSky()
  }

  #updateSky() {
    const { renderer, cameraManager } = this.#game

    if (!this.sky || !renderer || !cameraManager) return

    const sky = atmosphereAt(this.#game.time, this.#game.forcedHour)
    this.atmosphere = sky
    this.sky.update(sky, renderer, cameraManager.camera, this.#game.time)
  }

  /** What animates the arms: in first person, then on the soldier. */
  arms(): ArmAnimator[] {
    return [this.weapon?.animator, this.character?.arms].filter((arms) => !!arms)
  }

  dispose() {
    for (const key of DISPOSED) {
      this[key]?.dispose()
      this[key] = null
    }

    this.atmosphere = null
    this.scope = null
    this.characterReady = null
    this.characterLoadError = null
    this.weaponReady = null
    this.weaponLoadError = null
    this.weaponState = createWeaponState()
    this.#rounds.length = 0
  }
}
