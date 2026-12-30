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
import { KINGDOM_SKY, SkyView } from "@/game/render/sky-view"
import { SoldierView } from "@/game/render/soldier-view"
import { StationView } from "@/game/render/station-view"
import { KINGDOM_THEME } from "@/game/render/theme"
import { PlayerWeaponView } from "@/game/render/weapon-view"
import { ZombieShotsView } from "@/game/render/zombie-shots-view"
import { MAX_PLAYERS } from "@/game/net/protocol"
import type { Vec3 } from "@/game/weapons/types"
import { atmosphereAt } from "@/game/world/environment/atmosphere"

interface View {
  readonly group: THREE.Object3D
  dispose(): void
}

const DISPOSED = [
  "loot",
  "chestWeapons",
  "enemies",
  "stations",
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

  constructor(game: Game) {
    this.#game = game
  }

  /** Builds the views of the run that is starting. */
  create() {
    this.weaponState = createWeaponState()
    const { sceneManager, modelFactory, world, drawn } = this.#game

    if (!sceneManager) return

    const heightAt = (x: number, z: number) => world.heightAt(x, z)
    this.#liberation = new Liberation()
    this.loot = this.#show(new LootView({ load: this.modelsOf("loot"), heightAt }))
    this.enemies = this.#show(new EnemyView({ load: this.modelsOf("enemies"), heightAt }))
    this.stations = this.#show(new StationView())
    this.grenadeArc = this.#show(new GrenadeArcView())
    this.explosions = this.#show(new ExplosionView())
    this.zombieShots = this.#show(new ZombieShotsView())

    if (typeof document !== "undefined") {
      const surfaceAt = (from: Vec3, to: Vec3) => this.#game.sound.surfaceStruck(from, to)
      this.shots = this.#show(new ShotEffectsView({ surfaceAt, heightAt }))
      this.remoteShots = this.#show(new ShotEffectsView({ surfaceAt, heightAt }))
      this.damageNumbers = this.#show(new DamageNumbersView())
      this.attachmentEffects = this.#show(new AttachmentEffectsView())
    }

    this.#showWorld()
    if (drawn) this.projectiles = this.#show(new ProjectileView())

    if (!modelFactory) return

    this.chestWeapons = this.#show(new GroundWeaponsView(modelFactory))
    if (this.#game.groundWeapons) this.groundWeapons = this.#show(new GroundWeaponsView(modelFactory))
    this.#showPlayer(modelFactory)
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
    this.characterReady = character.load().then(
      () =>
        character.group.traverse((node) => {
          node.castShadow = node.receiveShadow = true
        }),
      (error) => {
        this.characterLoadError = error
      },
    )
    const weapon = this.#show(
      new PlayerWeaponView({ modelFactory, weaponId: player!.weaponry.current!.id, attachments: player!.weaponry.current!.attachments }),
    )
    weapon.setSkins(skins)
    weapon.setLook(player!.look)
    this.weapon = weapon
    this.weaponReady = weapon.load().catch((error) => {
      this.weaponLoadError = error
    })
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
    this.enemies?.update(dt, enemySystem!.enemies, this.#game.hunt.glow)
    this.zombieShots?.update(dt, enemySystem!.enemies)
    this.stations?.update(dt, shop.stations.stations)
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
    const rounds = [...(game.projectileSystem?.projectiles ?? []), ...(game.ghostRounds?.projectiles ?? [])]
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

    const enemies = this.#game.enemySystem?.enemies ?? []
    this.#liberation.update(
      dt,
      enemies.some((enemy) => enemy instanceof KingZombie && enemy.alive),
      camera,
      [this.world, this.sky],
    )
    return this.#liberation.filming
  }

  #showWorld() {
    if (!this.#game.sceneManager) return

    const { kingdom } = this.#game.world

    if (!kingdom) return

    this.world = new KingdomView(kingdom)
    this.#game.sceneManager.add(this.world.group)
    this.#game.renderer?.applyTheme?.(KINGDOM_THEME)

    if (this.#game.cameraManager) {
      // The far side of the dome must not be clipped.
      this.#game.cameraManager.camera.far = this.#game.world.halfExtent * 2
      this.#game.cameraManager.camera.updateProjectionMatrix()
    }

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

  #updateSky() {
    // No sky over the map seen from above: it would hide it in fog.
    if (!this.#game.renderer?.sunLight || !this.#game.cameraManager || this.#game.overview) return
    if (!this.#game.world.kingdom) return

    if (!this.sky) {
      this.sky = new SkyView(KINGDOM_SKY)
      this.#game.sceneManager!.add(this.sky.group)
    }

    const sky = atmosphereAt(this.#game.time, this.#game.forcedHour)
    this.atmosphere = sky
    this.sky.update(sky, this.#game.renderer, this.#game.cameraManager.camera, this.#game.time)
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
  }
}
