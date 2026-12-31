import type { Game } from "@/game/core/game"
import { SHOT_EFFECTS } from "@/game/data/shot-effects"
import { AIM_ZOOM } from "@/game/data/weapon-models"
import type { Player } from "@/game/entities/player/player"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { announceWeapon } from "@/game/run/kit"
import { updateRespawn, watchedPlayer } from "@/game/run/revival"

/**
 * One frame of a run: the player, what they do, the world, the camera, then
 * what is drawn from them. `false` once the run is over.
 */
export const updateRun = (game: Game, dt: number) => {
  const player = game.player!
  const pressed = (action: string) => game.input?.wasPressed?.(action)
  game.sound.shotReach = null

  if (pressed(INPUT_ACTIONS.DROP) && player.alive && game.groundWeapons?.drop(player)) {
    game.events.emit("weapon-dropped", {})
    announceWeapon(game)
  }

  game.movementSystem?.update(dt)
  game.combatSystem?.update(dt)
  game.supplies.update(player, dt)
  game.shop.update(player)
  game.shop.rewardWave()
  game.interaction?.update?.(dt, player)
  game.projectileSystem?.update(dt)
  game.ghostRounds?.update(dt)
  // A guest mirrors the enemies of the host instead of running them.
  if (game.link?.role !== "guest") game.enemySystem?.update(dt)
  game.loot?.update(dt)
  game.link?.update(dt)
  // The session may have ended the run.
  if (!game.player) return false

  game.discoveries.update(dt)
  game.hunt.update(dt)
  game.teammates.update(dt)
  game.views.updateScene(dt)
  updateAim(game, player)
  updateRespawn(game, dt)
  // The death of the player may have ended the run.
  if (!game.player) return false

  if (!game.overview && game.cameraController) {
    if (player.out && pressed(INPUT_ACTIONS.FIRE)) game.watching++
    game.cameraController.update?.(dt, watchedPlayer(game))
    game.sound.strike()
  }

  game.views.updatePlayer(dt)
  game.sound.update(dt)
  game.updateHud(dt)
  if (game.link?.role !== "guest") game.progression?.update(dt)
  else game.progression!.tickShield(player, dt)
  if (game.notice && (game.notice.left -= dt) <= 0) game.notice = null
  if (game.announcement && (game.announcement.left -= dt) <= 0) game.announcement = null
  return true
}

/** Right button: aim down sights, with the zoom of the weapon when it has one. */
const updateAim = (game: Game, player: Player) => {
  const weapon = player.weaponry.current
  const stats = weapon?.definition.stats
  const canAim = weapon && stats && !stats.melee && !stats.thrown && SHOT_EFFECTS[weapon.id]?.aim !== null
  const aiming = Boolean(canAim && !game.supplies.hand.phase && player.alive && game.input?.isDown?.(INPUT_ACTIONS.AIM))
  const zoom = stats?.zoom ?? 1
  const { weaponState } = game.views
  weaponState.aiming = aiming
  weaponState.sprinting = player.movement.sprinting
  player.handling.aiming = aiming
  game.cameraController?.setZoom?.(aiming ? (zoom > 1 ? zoom : AIM_ZOOM) : 1)
}
