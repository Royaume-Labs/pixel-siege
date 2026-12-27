import type { StationOrder } from '../../shared/types/hud.ts'
import type { PaymentResult, Wallet } from '../../shared/types/wallet.ts'
import { GAME_STATES } from '../core/constants.ts'
import type { Game } from '../core/game.ts'
import { hashSeed, SeededRandom } from '../core/rng.ts'
import { KINGDOM_ARMS } from '../data/kingdom-arms.ts'
import { RARITIES } from '../data/rarities.ts'
import { STATION, STATIONS, SUPPLIES, TUNE_LEVELS } from '../data/stations.ts'
import type { Player } from '../entities/player/player.ts'
import { StationSystem, type Station } from '../systems/progression/station-system.ts'
import { Collider } from '../world/collision/collider.ts'
import { announceWeapon, KNIFE_ID } from './kit.ts'

const PAYMENT_NOTICES: Readonly<Record<PaymentResult, string>> = {
  paid: 'ACHAT EFFECTUÉ',
  insufficient: 'FONDS INSUFFISANTS',
  'unknown-player': 'COMPTE ROY INTROUVABLE : PASSEZ PAR LE CASINO',
  unavailable: 'PAIEMENT INDISPONIBLE',
}

/** The box a station stops bodies with. */
function stationBox({ kind, x, y, z, yaw }: Station) {
  const { width, depth, height } = STATIONS[kind]
  const cos = Math.abs(Math.cos(yaw))
  const sin = Math.abs(Math.sin(yaw))
  const halfX = (width * cos + depth * sin) / 2
  const halfZ = (width * sin + depth * cos) / 2
  return {
    minx: x - halfX,
    maxx: x + halfX,
    miny: y,
    maxy: y + height,
    minz: z - halfZ,
    maxz: z + halfZ,
  }
}

/** The stations of the break, what they sell and what pays for it. */
export class StationShop {
  readonly stations = new StationSystem()
  readonly #game: Game
  readonly #account: Wallet | undefined
  #paying = false
  #lastPhase: string | null = null
  /** Choices of weapons paid for again during the current break. */
  #rerolls = { wave: 0, count: 0 }
  #walls: Collider[] = []

  constructor(game: Game, account?: Wallet) {
    this.#game = game
    this.#account = account
  }

  /** `null` while ROY is not set up: nothing can then be bought. */
  get wallet() {
    return this.#account?.enabled ? this.#account : null
  }

  /** ROY the player can spend. */
  get balance() {
    return this.wallet?.balance ?? null
  }

  /** Stand the stations up for the break, take them away for the wave. */
  update(player: Player) {
    const open = Boolean(this.#game.world.kingdom) && this.#game.progression?.phase === 'break'
    const standing = this.stations.stations.length > 0

    if (open && !standing && player.alive) {
      this.stations.deploy(this.#game.world, player.position, player.yaw)
      this.#walls = this.stations.stations.map((station) => {
        const wall = new Collider(stationBox(station))
        this.#game.world.addCollider(wall)
        return wall
      })
    } else if (!open && standing) {
      this.close()
    }
  }

  close() {
    if (this.#game.state === GAME_STATES.SHOP && this.#game.world.kingdom) this.#game.closeShop()

    for (const wall of this.#walls) this.#game.world.removeCollider(wall)

    this.#walls = []
    this.stations.clear()
  }

  /** Pay the local player when the wave they fought is over. */
  rewardWave() {
    const phase = this.#game.progression?.phase ?? null
    const cleared = this.#lastPhase === 'fighting' && (phase === 'break' || phase === 'choosing')
    this.#lastPhase = phase

    if (!cleared || !this.#game.world.kingdom) return

    const wallet = this.wallet

    if (!wallet) return

    const { wave } = this.#game.progression!
    void wallet.reward(wave).then((amount) => {
      if (amount > 0) this.#game.notify(`+${amount} ROY`)
    })
  }

  /** Buy at the station the player stands at; the screen stays open. */
  async buy(order: StationOrder) {
    const { player, progression } = this.#game

    if (this.#game.state !== GAME_STATES.SHOP || !player || !progression) return
    if (this.#paying) return

    const deal = this.deal(player, order)

    if (!deal) return

    this.#paying = true
    const result = await this.#charge(deal.item, deal.weapon)
    this.#paying = false
    // The run may have ended while the server answered.
    if (this.#game.player !== player) return

    if (result === 'paid') {
      deal.give()
      this.#game.audio?.play('purchase')
      if (order.type !== 'reroll') announceWeapon(this.#game)
    }

    this.#game.notify(result === 'paid' ? 'ACHETÉ' : PAYMENT_NOTICES[result])
    this.#game.publishHud()
  }

  /** Charges the ROY API, which alone decides the price. */
  async #charge(
    item: string,
    weapon?: {
      id: string
      rarity: number
    },
  ): Promise<PaymentResult> {
    const wallet = this.wallet

    if (!wallet) return 'unavailable'

    return wallet.pay(item, this.#game.progression!.wave, weapon)
  }

  /** What an order hands over, `null` when it cannot be had. */
  deal(player: Player, order: StationOrder) {
    if (order.type === 'tune') {
      const weapon = player.weaponry.weapons[order.slot]
      const level = weapon?.tunes[order.stat] ?? 0

      if (!weapon || level >= TUNE_LEVELS) return null

      return {
        item: `tune-${order.stat}`,
        weapon: { id: weapon.id, rarity: weapon.rarityIdx },
        give: () => weapon.tune(order.stat, player.mods),
      }
    }
    if (order.type === 'rarity') {
      const weapon = player.weaponry.weapons[order.slot]

      if (!weapon || weapon.rarityIdx >= RARITIES.length - 1) return null

      const priced = { id: weapon.id, rarity: weapon.rarityIdx }
      return {
        item: 'forge',
        weapon: priced,
        give: () => weapon.upgradeRarity(priced.rarity + 1),
      }
    }
    if (order.type === 'weapon') {
      const offer = this.armoryOffers(player)[order.index]
      // Thrown on the ground, it is for whoever picks it up.
      if (!offer || (offer.owned && !order.drop)) return null

      return {
        item: 'armory',
        weapon: { id: offer.id, rarity: offer.rarity },
        give: () => {
          const options = { rarityIdx: offer.rarity, ammoFactor: this.#game.difficulty.startAmmo, mods: player.mods }

          if (order.drop) {
            const { x, y, z } = player.position
            this.#game.groundWeapons?.add(this.#game.weaponRegistry.createInstance(offer.id, options), x, y, z)
          } else {
            player.weaponry.giveWeapon(this.#game.weaponRegistry, offer.id, options)
          }
        },
      }
    }
    if (order.type === 'reroll') {
      const { wave } = this.#game.progression!
      return {
        item: 'reroll',
        weapon: undefined,
        give: () => {
          this.#rerolls = { wave, count: this.#rerollCount(wave) + 1 }
        },
      }
    }

    const kind = order.type
    const { carried } = SUPPLIES[kind]

    if (kind === 'ammo') {
      const weapon = player.weaponry.current

      if (!weapon || weapon.ammoMax === Infinity) return null
      if (weapon.ammo >= weapon.ammoMax) return null

      return {
        item: kind,
        weapon: undefined,
        give: () => void weapon.addAmmo(weapon.ammoMax),
      }
    }
    if (player.supplies[kind] >= carried!) return null

    return {
      item: kind,
      weapon: undefined,
      give: () => void (player.supplies[kind] += 1),
    }
  }

  #rerollCount(wave: number) {
    return this.#rerolls.wave === wave ? this.#rerolls.count : 0
  }

  /** The weapons on sale during this break, the same for the whole of it. */
  armoryOffers(player: Player) {
    const wave = this.#game.progression!.wave
    const random = new SeededRandom(hashSeed(`armory:${this.#game.seed}:${wave}:${this.#rerollCount(wave)}`))
    const ids = Object.keys(KINGDOM_ARMS).filter((id) => id !== KNIFE_ID)

    const best = Math.min(RARITIES.length - 1, Math.floor(wave / 10))
    return Array.from({ length: STATION.offers }, () => {
      const [id] = ids.splice(Math.floor(random.next() * ids.length), 1)
      return {
        id: id!,
        rarity: Math.floor(random.next() * (best + 1)),
        owned: player.weaponry.weapons.some((weapon) => weapon?.id === id),
      }
    })
  }

  reset() {
    this.#walls = []
    this.stations.clear()
  }
}
