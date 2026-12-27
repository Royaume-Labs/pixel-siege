import type { Game } from '@/game/core/game'
import { MEDKIT_HEAL } from '@/game/data/stations'
import type { Player } from '@/game/entities/player/player'
import { GrenadeHand } from '@/game/systems/combat/grenade-hand'
import { INPUT_ACTIONS } from '@/game/systems/input/input-bindings'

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
    const pressed = (action: string) => this.#game.input?.wasPressed?.(action)
    this.#useGrenade(player, dt)

    if (player.alive && pressed(INPUT_ACTIONS.MEDKIT) && player.supplies.medkit > 0 && player.hp < player.maxHp) {
      player.supplies.medkit -= 1
      player.heal(Math.round(player.maxHp * MEDKIT_HEAL))
    }
  }

  /**
   * The key takes the grenade in hand; the trigger held shows where it goes,
   * let go throws it.
   */
  #useGrenade(player: Player, dt: number) {
    const hand = this.hand
    const weapon = player.weaponry.current

    if (!player.alive || (hand.phase && weapon !== this.#over)) {
      hand.stow()
    } else if (this.#game.input?.wasPressed?.(INPUT_ACTIONS.GRENADE)) {
      hand.toggle(player.supplies.grenade)

      if (hand.phase) {
        this.#over = weapon
        // The reload under way is dropped with the weapon.
        player.weaponry.reloadT = 0
      }
    }

    const thrown = hand.update(dt, {
      pressed: Boolean(this.#game.input?.wasPressed?.(INPUT_ACTIONS.FIRE)),
      held: Boolean(this.#game.input?.isDown?.(INPUT_ACTIONS.FIRE)),
    })

    if (thrown && this.#game.combatSystem?.throwOnce('grenade')) {
      player.supplies.grenade -= 1
    }

    this.#showGrenade()
  }

  #showGrenade() {
    const { phase } = this.hand
    if (this.#game.combatSystem) this.#game.combatSystem.handsBusy = phase !== null
    this.#game.views.weapon?.grenade(phase)
    const arc = phase === 'aiming' ? this.#game.combatSystem?.throwArc('grenade') : null
    if (arc) this.#game.views.grenadeArc?.show(arc.points, arc.radius)
    else this.#game.views.grenadeArc?.hide()
  }
}
