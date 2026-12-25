/*
 * Orders taken at the weapon machines before a mega boss: three offers, two
 * purchases at most, each dropped in a crate by a drone. Every player of a
 * session is offered the same three and orders for themselves.
 */
import { hashSeed, SeededRandom } from '../../core/rng.ts'
import { LOOT } from '../../data/loot.ts'
import {
  isOrderWave,
  purchasePrice,
  type PricedWeapon,
} from '../../data/pricing.ts'
import { ORDERS } from '../../data/vending.ts'
import type { PaymentResult } from '../../../shared/types/wallet.ts'
import type {
  SavedOrders,
  SupplyContent,
} from '../../../shared/types/saved-game.ts'
import { pickWeaponId, rollRarity } from './loot-rolls.ts'
import { CHEST_REWARDS, type RewardContext } from './rewards.ts'

export interface Offer {
  content: SupplyContent
  price: number
  taken: boolean
}

export interface Delivery {
  id: number
  content: SupplyContent
  x: number
  z: number
  /** Seconds since the order. */
  age: number
}

export interface SupplyOrdersOptions {
  seed: string
  wave: () => number
  loot: number
  /**
   * Takes the money of a weapon: fictive ROY at `price`, or real ones at the
   * price the server works out from the same description.
   */
  pay(
    item: 'weapon',
    price: number,
    weapon?: PricedWeapon,
  ): Promise<PaymentResult>
  isFreeSpot(x: number, z: number): boolean
}

export const landed = ({ age }: Delivery) =>
  age >= ORDERS.flightSeconds + ORDERS.fallSeconds

const pricedWeapon = ({ weaponId, rarity }: SupplyContent) =>
  weaponId ? { id: weaponId, rarity: rarity! } : undefined

export class SupplyOrders {
  readonly deliveries: Delivery[] = []
  #options: SupplyOrdersOptions
  /** Block of waves the purchases below belong to. */
  #block = -1
  #taken: number[] = []
  #upgrades = 0
  #nextId = 0

  constructor(options: SupplyOrdersOptions) {
    this.#options = options
  }

  /** Whether the next wave brings a mega boss. */
  get open() {
    return isOrderWave(this.#options.wave())
  }

  /** The wave during which orders open next. */
  get opensAt() {
    const wave = this.#options.wave()
    return wave + ((ORDERS.every - 1 - (wave % ORDERS.every)) % ORDERS.every)
  }

  /** Purchases still allowed. */
  get left() {
    this.#turnOver()
    return ORDERS.limit - this.#taken.length
  }

  /** Upgrades still allowed. */
  get upgradesLeft() {
    this.#turnOver()
    return ORDERS.upgrades - this.#upgrades
  }

  /**
   * Hold one upgrade while it is paid for.
   *
   * @returns How to give it back, or `null` when none can be bought.
   */
  holdUpgrade() {
    if (!this.open || this.upgradesLeft <= 0) return null
    const block = this.#block
    this.#upgrades++
    return () => {
      if (block === this.#block) this.#upgrades--
    }
  }

  /** Two weapons and a supply pack, the same for a seed and a block. */
  offers(): Offer[] {
    if (!this.open) return []
    this.#turnOver()
    const { seed, wave, loot } = this.#options
    const random = new SeededRandom(hashSeed(`orders:${seed}:${this.#block}`))
    const draw = () => random.next()
    const contents: SupplyContent[] = []
    while (contents.length < ORDERS.weapons) {
      const weaponId = pickWeaponId(draw, wave(), 'military')
      if (weaponId === LOOT.starterWeapon.id) continue
      if (contents.some((other) => other.weaponId === weaponId)) continue
      contents.push({
        type: 'weapon',
        weaponId,
        // A weapon ordered for a boss is never a common one.
        rarity: Math.max(1, rollRarity(draw, loot)),
      })
    }
    contents.push({ type: draw() < 0.5 ? 'ammo' : 'shield' })
    return contents.map((content, index) => ({
      content,
      // The supply pack is free: only weapons are paid.
      price:
        content.type === 'weapon'
          ? purchasePrice('weapon', wave(), pricedWeapon(content))!
          : 0,
      taken: this.#taken.includes(index),
    }))
  }

  /**
   * Pay for an offer and send the drone towards `buyer`, who looks along
   * `yaw`.
   *
   * @returns `null` when the offer is not on sale.
   */
  async order(
    index: number,
    buyer: { x: number; z: number },
    yaw: number,
  ): Promise<PaymentResult | null> {
    const offer = this.offers()[index]
    if (!offer || offer.taken || this.left <= 0) return null
    // Held while the payment is under way, so that it cannot be paid twice.
    const taken = this.#taken
    taken.push(index)
    const result =
      offer.content.type === 'weapon'
        ? await this.#options.pay(
            'weapon',
            offer.price,
            pricedWeapon(offer.content),
          )
        : 'paid'
    if (result === 'paid') this.#send(offer.content, buyer, yaw)
    else taken.splice(taken.indexOf(index), 1)
    return result
  }

  update(dt: number) {
    for (const delivery of this.deliveries) delivery.age += dt
  }

  /** The landed crate within reach. */
  crateNear({ x, z }: { x: number; z: number }) {
    return (
      this.deliveries.find(
        (delivery) =>
          landed(delivery) &&
          Math.hypot(delivery.x - x, delivery.z - z) < ORDERS.reach,
      ) ?? null
    )
  }

  claim(delivery: Delivery, context: RewardContext) {
    const at = this.deliveries.indexOf(delivery)
    if (at < 0 || !landed(delivery)) return false
    this.deliveries.splice(at, 1)
    const { content } = delivery
    CHEST_REWARDS[content.type](context, content)
    return true
  }

  save(): SavedOrders {
    return {
      block: this.#block,
      taken: [...this.#taken],
      upgrades: this.#upgrades,
      pending: this.deliveries.map(({ content }) => content),
    }
  }

  /** What was paid and not yet taken is delivered again. */
  restore(
    { block, taken, upgrades = 0, pending }: SavedOrders,
    buyer: { x: number; z: number },
    yaw: number,
  ) {
    this.#block = block
    this.#taken = [...taken]
    this.#upgrades = upgrades
    this.deliveries.length = 0
    for (const content of pending) this.#send(content, buyer, yaw)
  }

  #turnOver() {
    const block = Math.floor(this.#options.wave() / ORDERS.every)
    if (block === this.#block) return
    this.#block = block
    this.#taken = []
    this.#upgrades = 0
  }

  /** In front of the buyer, or around them where that spot is taken. */
  #send(content: SupplyContent, buyer: { x: number; z: number }, yaw: number) {
    const id = this.#nextId++
    let spot = { x: buyer.x, z: buyer.z }
    for (let turn = 0; turn < 8; turn++) {
      // Successive crates fan out so that they do not land on each other.
      const angle = yaw + (id + turn) * (Math.PI / 4)
      const x = buyer.x - Math.sin(angle) * ORDERS.dropDistance
      const z = buyer.z - Math.cos(angle) * ORDERS.dropDistance
      if (!this.#options.isFreeSpot(x, z)) continue
      spot = { x, z }
      break
    }
    this.deliveries.push({ id, content, ...spot, age: 0 })
  }
}
