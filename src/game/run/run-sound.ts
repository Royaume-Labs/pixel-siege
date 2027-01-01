import { GAME_STATES } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { BOSS } from "@/game/data/boss"
import type { MusicId } from "@/game/data/music"
import { SHOT_HEARD_TO, type Material } from "@/game/data/sounds"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"
import type { Scene } from "@/game/systems/audio/audio-system"
import { mapSoundOf, type MapSound } from "@/game/systems/audio/map-sounds"
import { directionOf } from "@/game/systems/camera/aim-direction"
import type { Vec3 } from "@/game/weapons/types"

/** What the ground and the walls sound like where no map says otherwise. */
const STONE: Material = "stone"

/** Resolves once the browser drew what it was asked: a frame goes by, then a task. Without frames, the next task. */
const afterPaint = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => setTimeout(resolve, 0))
    else setTimeout(resolve, 0)
  })

/** What the player hears of the run: the music, the scene, the impacts, and the sound of the map when it brings one. */
export class RunSound {
  readonly #game: Game
  #scene: Scene | null = null
  #map: MapSound | null = null
  /** Whether the sounds of the map were asked for: computed once a page. */
  #prepared = false
  /** The ear of the map's sound, filled at each frame. */
  readonly #ear = { x: 0, y: 0, z: 0 }

  constructor(game: Game) {
    this.#game = game
  }

  /** The score follows what the player is going through. */
  track(): MusicId | null {
    const { state, arrival, ownMusic } = this.#game
    const { drop } = arrival

    if (state === GAME_STATES.MENU) return "menu"
    if (state === GAME_STATES.END) return null
    if (drop && arrival.underway) {
      // The briefing stays quiet; a track of the owner replaces the theme.
      const { stage } = drop.stage(drop.localId)
      const loud = drop.cabinTime >= 0 && drop.light !== "red"

      if (!loud || stage === "landed") return "calm"

      return ownMusic ? null : "drop"
    }

    let fighting = false

    for (const enemy of this.#game.enemySystem?.enemies ?? []) {
      if (!enemy.alive) continue
      if (enemy.kind === BOSS.king) return "boss"

      fighting = true
    }

    return fighting ? "combat" : "calm"
  }

  /**
   * Computes every sound of the map behind the loading screen, once a page:
   * a tick after the screen is shown, since it takes about a second.
   */
  prepare = async () => {
    const definition = this.#definition()

    if (this.#prepared || !definition) return

    this.#prepared = true
    await afterPaint()
    definition.prepare()
  }

  update(dt: number) {
    const { audio, player } = this.#game

    if (!audio || !player) return

    const sound = (this.#map ??= this.#start())
    const scene = (this.#scene ??= this.#createScene(player, sound))
    const sky = this.#game.views.atmosphere

    if (sky) {
      scene.hour = sky.hour
    }

    scene.enemies = this.#game.enemySystem?.enemies ?? []
    scene.aiming = this.#game.views.weaponState.aiming
    scene.countdown = this.#game.progression?.phase === "break" ? Math.ceil(this.#game.progression.breakLeft) : null
    audio.update(dt, scene)

    if (!sound) return

    const { x, y, z } = player.position
    this.#ear.x = x
    this.#ear.y = y + PLAYER_DIMENSIONS.eyeHeight
    this.#ear.z = z
    sound.update(dt, this.#ear, player.yaw)
    sound.walk(dt, x, y, z, player.alive && player.grounded)
  }

  #createScene(player: Player, sound: MapSound | null): Scene {
    return {
      listener: player,
      enemies: [],
      material: (at, feetY) => this.#material(at.x, feetY, at.z),
      hour: 12,
      aiming: false,
      countdown: null,
      // One footstep and one wind: those of the map when it brings its sound.
      bed: !sound,
    }
  }

  /** The sound of the map on the audio of the game, told of what moves in its buildings; `null` without a map sound or without a device. */
  #start(): MapSound | null {
    const { audio } = this.#game
    const definition = this.#definition()
    const output = audio?.mapOutput()

    if (!definition || !output) return null

    const sound = definition.create(output)
    sound.start()
    // What the fixtures do is heard where it happens, on the machine that decides as on the one that replays.
    const fixtures = this.#game.world.map?.fixtures
    if (fixtures) fixtures.onEvent = (what, at) => sound.play(what, at)

    return sound
  }

  #definition() {
    const map = this.#game.world.map

    return map ? mapSoundOf(map.id) : null
  }

  #material(x: number, feetY: number, z: number): Material {
    const definition = this.#definition()

    return definition ? definition.materialAt(x, feetY, z) : STONE
  }

  /** Scenery a drawn round ends against, `null` when it ends elsewhere. */
  surfaceStruck(from: Vec3, to: Vec3): Material | null {
    const x = to.x - from.x
    const y = to.y - from.y
    const z = to.z - from.z
    const reach = Math.hypot(x, y, z)

    if (!reach) return null

    const hit = this.#game.world.rayWorld(from.x, from.y, from.z, x / reach, y / reach, z / reach, reach + 0.4)

    if (!hit || hit.t < reach - 0.5) return null

    return this.#material(to.x, this.#feet(), to.z)
  }

  /** Sound of the shot on whatever it struck. */
  #hitSurface(pose: Parameters<typeof directionOf>[0], range: number) {
    const { x, y, z } = directionOf(pose)
    const from = pose.position
    const hit = this.#game.world.rayWorld(from.x, from.y, from.z, x, y, z, range)

    if (!hit) return

    const point = { x: from.x + x * hit.t, y: from.y + y * hit.t, z: from.z + z * hit.t }
    this.#game.events.emit("surface-hit", { ...point, material: this.#material(point.x, this.#feet(), point.z) })
  }

  /** Where the feet of the player are: a shot is heard against the ground of the one who fired. */
  #feet() {
    return this.#game.player?.position.y ?? 0
  }

  /**
   * Sounds the surface the shot of the frame meets, from the eye of the camera.
   * `reach` is how far the weapon reaches: the range of a blade, `Infinity`
   * for a bullet or a throw, `null` without a shot.
   */
  strike(reach: number | null) {
    const pose = this.#game.cameraController?.pose
    const player = this.#game.player

    if (reach === null || !pose || !player) return
    if (reach === Infinity) return this.#hitSurface(pose, SHOT_HEARD_TO)
    // The camera may stand behind the player: a swing reaches from the body.
    const { x, y, z } = player.position
    const toBody = Math.hypot(pose.position.x - x, pose.position.y - y - PLAYER_DIMENSIONS.eyeHeight, pose.position.z - z)
    this.#hitSurface(pose, toBody + reach)
  }

  reset() {
    this.#map?.dispose()
    this.#map = null
    const fixtures = this.#game.world.map?.fixtures
    if (fixtures) fixtures.onEvent = () => {}
    this.#game.audio?.reset()
    this.#scene = null
  }
}
