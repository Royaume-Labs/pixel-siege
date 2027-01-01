/*
 * Everything drawn of a run. Without a scene nothing is created and the updates
 * do nothing, so a headless game runs the same code.
 */
import type * as THREE from "three"
import type { Game } from "@/game/core/game"
import type { ScopeKind } from "@/game/data/kingdom-arms"
import { GroundWeaponsView } from "@/game/render/ground-weapons-view"
import { Liberation } from "@/game/render/liberation"
import type { MapView } from "@/game/render/map-view"
import { mapViewOf, type MapViewMaker } from "@/game/render/map-views"
import { ProjectileView } from "@/game/render/projectile-view"
import { ShotEffectsView, type HeldWeapon } from "@/game/render/shot-effects-view"
import { SoldierView } from "@/game/render/soldier-view"
import { PlayerWeaponView } from "@/game/render/weapon-view"
import type { Quality } from "@/game/render/quality"
import type { SkyView } from "@/game/render/sky-view"
import type { Player } from "@/game/entities/player/player"
import type { ProjectileRecord } from "@/game/systems/combat/projectile-system"
import type { ArmAnimator } from "@/game/render/arm-clips"
import type { Vec3 } from "@/game/weapons/types"
import { followField, preloadNextWave, standField, type FieldViews } from "@/game/run/view-field"
import { movingShadows, tellQuality, warmUp as warmScene } from "@/game/run/view-quality"
import { showDevices, shownAims } from "@/game/run/view-aims"
import { showPlayer, type PlayerViews } from "@/game/run/view-player"
import { closeRange, focusWorld, followSurroundings, liberate, rangePrompt, rangeShot, showWorld, type WorldState, type WorldViews } from "@/game/run/view-world"

/** How the map of an id is drawn: the registry of the drawings, unless a test hands its own. */
export type MapDraw = (id: string) => MapViewMaker | null

/** Stands for what a game without it has none of: things on the ground, rounds in flight. */
const NONE: readonly never[] = Object.freeze([])

const createWeaponState = () => ({ action: null, aiming: false, sprinting: false })

/** The map of no run: nowhere focused, nothing filmed. */
const noWorld = (): WorldState => {
  const focus = {
    x: 0,
    y: 0,
    z: 0,
    hall: { length: 0, x: 0, z: 1 },
  }
  return {
    run: null,
    range: null,
    focus,
    liberation: new Liberation(focus),
    painted: [null],
  }
}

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

export class RunViews implements WorldViews, PlayerViews, FieldViews {
  world: MapView | null = null
  worldReady: Promise<unknown> | null = null
  worldShown = false
  worldLoadError: unknown = null
  sky: SkyView | null = null
  /** Hour and light of the sky, as last drawn. */
  atmosphere: WorldViews["atmosphere"] = null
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
  enemies: FieldViews["enemies"] = null
  zombieShots: FieldViews["zombieShots"] = null
  loot: FieldViews["loot"] = null
  chestWeapons: GroundWeaponsView | null = null
  groundWeapons: GroundWeaponsView | null = null
  stations: FieldViews["stations"] = null
  storm: FieldViews["storm"] = null
  projectiles: ProjectileView | null = null
  grenadeArc: FieldViews["grenadeArc"] = null
  explosions: FieldViews["explosions"] = null
  damageNumbers: FieldViews["damageNumbers"] = null
  shots: ShotEffectsView | null = null
  /** The same effects for the shots of the other players. */
  remoteShots: ShotEffectsView | null = null
  attachmentEffects: FieldViews["attachmentEffects"] = null
  /** The weapon on screen, whose barrel the shot effects start from: the one in the hands, or the one of the soldier. */
  readonly shownWeapon: HeldWeapon = {
    locate: (part: string, out: THREE.Vector3) => this.weapon?.locate(part, out) ?? this.character?.locate(part, out) ?? null,
  }
  readonly #aims = shownAims()
  readonly #game: Game
  readonly #map = noWorld()
  /** The rounds in flight, filled afresh each frame: one made per frame would be garbage at once. */
  readonly #rounds: ProjectileRecord[] = []
  /** The wave whose models were last asked for: the next one is asked for once, during the break before it. */
  readonly #preloaded = { wave: -1 }
  readonly #draw: MapDraw

  constructor(game: Game, draw: MapDraw = mapViewOf) {
    this.#game = game
    this.#draw = draw
  }

  /** Builds the views of the run that is starting. */
  create() {
    this.weaponState = createWeaponState()
    const game = this.#game
    const { sceneManager, modelFactory, drawn } = game

    if (!sceneManager) return

    // The models of what a drawn run is made of: a headless game loads none, and boxes stand in.
    standField(this, game, sceneManager, drawn && modelFactory ? modelFactory : undefined)

    const { map } = game.world
    focusWorld(this.#map, game)
    this.#map.liberation = new Liberation(this.#map.focus)
    showWorld(this, this.#map, game, map ? this.#draw(map.id) : null)
    if (drawn) {
      this.projectiles = new ProjectileView(modelFactory)
      sceneManager.add(this.projectiles.group)
    }

    if (modelFactory) {
      this.chestWeapons = new GroundWeaponsView(modelFactory)
      sceneManager.add(this.chestWeapons.group)
      if (game.groundWeapons) {
        this.groundWeapons = new GroundWeaponsView(modelFactory)
        sceneManager.add(this.groundWeapons.group)
      }
      showPlayer(this, game, modelFactory, movingShadows(game))
    }

    // The start of the run stands the lights of the arrival next: compiled before them, every program would be built again on the first frame.
    queueMicrotask(() => this.warmUp())
  }

  /** The quality in play, from the settings between two frames, told to every view; see `tellQuality`. */
  setQuality(quality: Quality) {
    tellQuality(this, this.#game, quality)
  }

  /** Builds the programs of the scene before its materials first show; see `warmScene`. */
  warmUp() {
    warmScene(this.#game, this.enemies)
  }

  /** What moves around the player. */
  updateScene(dt: number) {
    preloadNextWave(this, this.#game, this.#preloaded)
    followField(this, this.#game, dt)
  }

  /** What follows the camera, once it is in place for the frame. */
  updatePlayer(dt: number) {
    const game = this.#game
    const player = game.player
    if (!player) return

    this.groundWeapons?.update(dt, game.groundWeapons?.items ?? NONE, player.position)
    const liberating = liberate(this.#map, game, dt)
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
      game.republishNow()
    }

    this.shots?.update(dt, this.shownWeapon, rounds)
    // No held weapon: each shot leaves from where it was fired.
    this.remoteShots?.update(dt, null)
    if (this.attachmentEffects) showDevices(this.attachmentEffects, game, this.shownWeapon, this.#aims)
  }

  /** The map and the sky around the camera. */
  updateSurroundings() {
    followSurroundings(this, this.#game)
  }

  /** The lever of the shooting range within the reach of the player, as the interface shows it; `null` by none. */
  rangePrompt(player: Player) {
    return rangePrompt(this.#map, player)
  }

  /** The shot of the local player at the targets of the range: its points, 0 for a miss or without a range. */
  rangeShot(from: Vec3, to: Vec3) {
    return rangeShot(this.#map, from, to)
  }

  /** What animates the arms: in first person, then on the soldier. */
  arms(): ArmAnimator[] {
    return [this.weapon?.animator, this.character?.arms].filter((arms) => !!arms)
  }

  dispose() {
    this.#map.run = null
    closeRange(this.#map)

    for (const key of DISPOSED) {
      this[key]?.dispose()
      this[key] = null
    }

    const { renderer } = this.#game

    if (renderer) {
      // Straight to the screen again, and the lights of the day back: nothing is drawn before the next run.
      renderer.post = false
      renderer.showOwnLights?.(true)
    }

    this.worldReady = null
    this.worldShown = false
    this.worldLoadError = null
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
