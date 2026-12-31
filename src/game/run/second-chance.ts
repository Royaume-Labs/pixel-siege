/*
 * The second chance: a run starts with none, and a player down has a few
 * seconds to buy one, once in a run. Declined or lost, the run is over.
 */
import { MAX_SECOND_WINDS, REVIVE_GRACE } from "@/game/entities/player/player"
import { GAME_STATES } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { secondChancePrice } from "@/game/data/pricing"
import { modLevel } from "@/game/weapons/weapon-modifiers"
import type { PaymentResult } from "@/shared/types/wallet"
import type { SavedRun } from "@/shared/types/saved-run"

/** Seconds a player down has to make up their mind. */
export const CHANCE_SECONDS = 20
/** Seconds of immunity a level of Dernier souffle adds. */
const LASTSTAND_GRACE = 2

const NOTICE: Readonly<Record<PaymentResult, string>> = {
  paid: "SECOND SOUFFLE",
  insufficient: "FONDS INSUFFISANTS",
  "unknown-player": "COMPTE ROY INTROUVABLE : PASSEZ PAR LE CASINO",
  unavailable: "PAIEMENT INDISPONIBLE",
}

export interface ChanceOffer {
  left: number
  price: number
  paying: boolean
}

export class SecondChance {
  /** The offer open to the player down, `null` the rest of the time. */
  offer: ChanceOffer | null = null
  #bought = 0
  /** The player gave the chance up: it will not be offered again in this run. */
  #givenUp = false
  readonly #game: Game

  constructor(game: Game) {
    this.#game = game
  }

  /** Second chances bought in the run. */
  get bought() {
    return this.#bought
  }

  /** Second chances that can still be bought in this run. */
  get left() {
    return this.#givenUp ? 0 : MAX_SECOND_WINDS - this.#bought
  }

  reset() {
    this.offer = null
    this.#bought = 0
    this.#givenUp = false
  }

  /** The chances as a save keeps them: those bought, the one given up, and the offer under way. */
  save(): SavedRun["chances"] {
    return {
      bought: this.#bought,
      givenUp: this.#givenUp,
      offerLeft: this.offer?.left ?? null,
    }
  }

  /** Take them up where a save left them; an offer stands only to a player still down. */
  restore(saved: SavedRun["chances"]) {
    const { player, progression } = this.#game

    this.#bought = saved.bought
    this.#givenUp = saved.givenUp
    this.offer =
      saved.offerLeft !== null && player && !player.alive ? { left: saved.offerLeft, price: secondChancePrice(progression?.wave ?? 1), paying: false } : null
    if (this.offer) this.#freePointer()
  }

  /** While the player is down with nothing left: the offer, then its end. */
  update(dt: number) {
    const game = this.#game
    const player = game.player!

    if (this.offer) {
      this.offer.left -= dt
      // Resumed behind it, the screen must still have its mouse.
      if (game.input?.pointerLocked) this.#freePointer()

      if (this.offer.left <= 0) this.decline()
      else game.publishHud()
      return
    }

    if (this.left <= 0) return

    // Down for good unless the player decides otherwise in time.
    player.pending = true
    this.offer = { left: CHANCE_SECONDS, price: secondChancePrice(game.progression?.wave ?? 1), paying: false }
    this.#freePointer()
    game.publishHud()
  }

  /**
   * The buttons of the offer need the mouse: the canvas lets the pointer go.
   * Losing the lock opens the pause screen, unless an offer stands
   * (`run/run-events.ts`).
   */
  #freePointer() {
    this.#game.input?.exitPointerLock?.()
  }

  /** The player gives up, or did not make up their mind in time: lost for the run. */
  decline() {
    const game = this.#game

    this.#givenUp = true
    this.offer = null
    if (game.player) game.player.pending = false
    game.publishHud()
  }

  /** Pay for one more second wind, and get back up at once. */
  async accept() {
    const game = this.#game
    const player = game.player
    const offer = this.offer

    if (!offer || offer.paying || !player?.pending || this.left <= 0) return

    offer.paying = true
    game.publishHud()

    const result: PaymentResult = game.wallet?.enabled ? await game.wallet.pay("second-chance", game.progression?.wave ?? 1) : "unavailable"

    // The run may have ended while the server answered.
    if (game.player !== player || this.offer !== offer) return

    offer.paying = false

    if (result !== "paid") {
      game.notify(NOTICE[result])
      game.publishHud()
      return
    }

    this.#bought += 1
    this.offer = null
    player.winds += 1
    player.revive()
    player.invuln = REVIVE_GRACE + LASTSTAND_GRACE * Math.max(0, modLevel(player.mods, "laststand") - 1)
    game.deadTimer = 0
    game.notify(NOTICE.paid)
    game.publishHud()

    // Back in the run, as from the pause screen: the canvas takes the pointer again.
    if (game.state === GAME_STATES.PLAYING) game.input?.requestPointerLock?.()
  }
}
