import type { Game } from "@/game/core/game"
import { MEDKIT_HEAL } from "@/game/data/stations"
import { GRENADE_ID } from "@/game/data/weapons"
import type { Player } from "@/game/entities/player/player"
import { GrenadeHand } from "@/game/systems/combat/grenade-hand"

/** The grenades and medkits the player carries, and their keys. */
export class Supplies {
  readonly hand = new GrenadeHand()
  readonly #game: Game
  /** Weapon the grenade was taken out over; switching puts it away. */
  #over: unknown = null

  constructor(game: Game) {
    this.#game = game
  }

  /** The grenade and medkit keys. */
  update(player: Player, dt: number) {
    this.#useGrenade(player, dt)

    if (player.alive && this.#game.asks.medkit && player.supplies.medkit > 0 && player.hp < player.maxHp) {
      player.supplies.medkit -= 1
      player.heal(Math.round(player.maxHp * MEDKIT_HEAL))
    }
  }

  /**
   * The key takes the grenade in hand; the trigger held shows where it goes,
   * let go throws it.
   */
  #useGrenade(player: Player, dt: number) {
    const game = this.#game
    const { asks } = game
    const hand = this.hand
    const weapon = player.weaponry.current

    if (!player.alive || (hand.phase && weapon !== this.#over)) {
      hand.stow()
    } else if (asks.grenade) {
      hand.toggle(player.supplies.grenade)

      if (hand.phase) {
        this.#over = weapon
        // The reload under way is dropped with the weapon.
        player.weaponry.reloadT = 0
      }
    }

    const thrown = hand.update(dt, { pressed: asks.fire, held: asks.fireHeld })

    if (thrown && game.combatSystem?.throwOnce(GRENADE_ID)) {
      player.supplies.grenade -= 1
    }

    this.#showGrenade()
  }

  #showGrenade() {
    const game = this.#game
    const { phase } = this.hand
    if (game.combatSystem) game.combatSystem.handsBusy = phase !== null
    game.views.weapon?.grenade(phase)
    const arc = phase === "aiming" ? game.combatSystem?.throwArc(GRENADE_ID) : null
    if (arc) game.views.grenadeArc?.show(arc.points, arc.radius)
    else game.views.grenadeArc?.hide()
  }
}
