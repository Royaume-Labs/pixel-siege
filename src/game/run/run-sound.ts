import { GAME_STATES } from '@/game/core/constants'
import type { Game } from '@/game/core/game'
import { BOSS } from '@/game/data/boss'
import type { MusicId } from '@/game/data/music'
import type { Material } from '@/game/data/sounds'
import { PLAYER_DIMENSIONS } from '@/game/entities/player/player-state'
import type { Player } from '@/game/entities/player/player'
import type { Scene } from '@/game/systems/audio/audio-system'
import { directionOf } from '@/game/systems/camera/aim-direction'
import type { Vec3 } from '@/game/weapons/types'

/** What the ground and the walls sound like, all of stone. */
const MATERIAL: Material = 'stone'

/** What the player hears of the run: the music, the scene, the impacts. */
export class RunSound {
  /** Reach of the shot fired this frame, `null` without one. */
  shotReach: number | null = null
  readonly #game: Game
  #scene: Scene | null = null

  constructor(game: Game) {
    this.#game = game
  }

  /** The score follows what the player is going through. */
  track(): MusicId | null {
    const { state, arrival, ownMusic } = this.#game
    const { drop } = arrival

    if (state === GAME_STATES.MENU) return 'menu'
    if (state === GAME_STATES.END) return null
    if (drop && arrival.underway) {
      // The briefing stays quiet; a track of the owner replaces the theme.
      const { stage } = drop.stage(drop.localId)
      const loud = drop.cabinTime >= 0 && drop.light !== 'red'

      if (!loud || stage === 'landed') return 'calm'

      return ownMusic ? null : 'drop'
    }

    let fighting = false

    for (const enemy of this.#game.enemySystem?.enemies ?? []) {
      if (!enemy.alive) continue
      if (enemy.kind === BOSS.king) return 'boss'

      fighting = true
    }

    return fighting ? 'combat' : 'calm'
  }

  update(dt: number) {
    const { audio, player } = this.#game

    if (!audio || !player) return

    const scene = (this.#scene ??= this.#createScene(player))
    const sky = this.#game.views.atmosphere

    if (sky) {
      scene.hour = sky.hour
    }

    scene.enemies = this.#game.enemySystem?.enemies ?? []
    scene.aiming = this.#game.views.weaponState.aiming
    scene.countdown = this.#game.progression?.phase === 'break' ? Math.ceil(this.#game.progression.breakLeft) : null
    audio.update(dt, scene)
  }

  #createScene(player: Player): Scene {
    return {
      listener: player,
      enemies: [],
      material: () => MATERIAL,
      hour: 12,
      aiming: false,
      countdown: null,
    }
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

    return MATERIAL
  }

  /** Sound of the shot on whatever it struck. */
  #hitSurface(pose: Parameters<typeof directionOf>[0], range: number) {
    const { x, y, z } = directionOf(pose)
    const from = pose.position
    const hit = this.#game.world.rayWorld(from.x, from.y, from.z, x, y, z, range)

    if (!hit) return

    const point = { x: from.x + x * hit.t, y: from.y + y * hit.t, z: from.z + z * hit.t }
    this.#game.events.emit('surface-hit', { ...point, material: MATERIAL })
  }

  /** Where the shot of this frame lands, from the eye of the camera. */
  strike() {
    const pose = this.#game.cameraController?.pose

    if (this.shotReach === null || !pose) return
    if (this.shotReach === Infinity) return this.#hitSurface(pose, 120)
    // The camera may stand behind the player: a swing reaches from the body.
    const { x, y, z } = this.#game.player!.position
    const toBody = Math.hypot(pose.position.x - x, pose.position.y - y - PLAYER_DIMENSIONS.eyeHeight, pose.position.z - z)
    this.#hitSurface(pose, toBody + this.shotReach)
  }

  reset() {
    this.#game.audio?.reset()
    this.#scene = null
  }
}
