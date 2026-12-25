/*
 * The machines that sell weapons, ammunition and shield once chests run out,
 * and the credits that pay them. Credits come from the score of the run, so
 * every player of a session earns them alike and spends their own.
 */
import { hashSeed, SeededRandom } from '../../core/rng.ts'
import {
  machinePrice,
  MACHINES,
  VENDING,
  type MachineKind,
} from '../../data/vending.ts'
import type { PaymentResult, Wallet } from '../../../shared/types/wallet.ts'
import { isFacing } from '../../../shared/utils/is-facing.ts'
import { pickWeaponId, rollRarity } from './loot-rolls.ts'
import { CHEST_REWARDS, type RewardContext } from './rewards.ts'

export interface Machine {
  id: number
  kind: MachineKind
  x: number
  z: number
}

export interface VendingWorld {
  spawn: { x: number; z: number }
  halfExtent: number
  spawnManager: { isFreeSpot(x: number, z: number, radius: number): boolean }
}

export interface VendingOptions {
  seed: string
  world: VendingWorld
  score: () => number
  wave: () => number
  loot: number
}

const KINDS = Object.keys(MACHINES) as MachineKind[]

export class VendingSystem {
  readonly machines: Machine[] = []
  #spent = 0
  #options: VendingOptions
  #random: SeededRandom

  constructor(options: VendingOptions) {
    this.#options = options
    this.#random = new SeededRandom(hashSeed(`vending:${options.seed}`))
    this.#place()
  }

  /** Credits paid out so far. */
  get spent() {
    return this.#spent
  }

  /** A resumed game has already spent these. */
  set spent(credits: number) {
    this.#spent = credits
  }

  get credits() {
    const earned = Math.floor(this.#options.score() / VENDING.scorePerCredit)
    return earned - this.#spent
  }

  price(kind: MachineKind) {
    return machinePrice(kind, this.#options.wave())
  }

  /** The machine within reach that the player designates. */
  near({ x, z }: { x: number; z: number }, yaw?: number): Machine | null {
    let best: Machine | null = null
    let distance = VENDING.reach
    for (const machine of this.machines) {
      const dx = machine.x - x
      const dz = machine.z - z
      const away = Math.hypot(dx, dz)
      if (away < distance && isFacing(yaw, dx, dz)) {
        best = machine
        distance = away
      }
    }
    return best
  }

  /** @returns False when the credits do not cover the price. */
  buy(machine: Machine, context: RewardContext) {
    const price = this.price(machine.kind)
    if (this.credits < price) return false
    this.#spent += price
    this.#deliver(machine, context)
    return true
  }

  /** The same purchase, paid in ROY: delivered once the payment is in. */
  async buyWithWallet(
    wallet: Wallet,
    machine: Machine,
    context: RewardContext,
  ): Promise<PaymentResult> {
    const result = await wallet.pay(machine.kind, this.#options.wave())
    if (result === 'paid') this.#deliver(machine, context)
    return result
  }

  #deliver(machine: Machine, context: RewardContext) {
    const { player } = context
    if (machine.kind === 'shield') {
      player.addGuard(VENDING.shield)
    } else if (machine.kind === 'ammo') {
      for (const weapon of player.weaponry.weapons) {
        if (!weapon || weapon.ammoMax === Infinity) continue
        weapon.addAmmo(Math.round(weapon.ammoMax * VENDING.ammoRatio))
      }
    } else {
      const draw = () => this.#random.next()
      CHEST_REWARDS.weapon(context, {
        type: 'weapon',
        weaponId: pickWeaponId(draw, this.#options.wave(), 'military'),
        rarity: rollRarity(draw, this.#options.loot),
      })
    }
  }

  /** One of each by the start, then one in each square of the map. */
  #place() {
    const { spawn, halfExtent } = this.#options.world
    const { spawnRing, square } = VENDING
    for (const [index, kind] of KINDS.entries()) {
      const angle = (index / KINDS.length) * Math.PI * 2
      this.#add(
        kind,
        spawn.x + Math.cos(angle) * spawnRing,
        spawn.z + Math.sin(angle) * spawnRing,
        4,
      )
    }
    let turn = 0
    for (let z = -halfExtent; z < halfExtent; z += square) {
      for (let x = -halfExtent; x < halfExtent; x += square) {
        const middle = square / 2
        this.#add(
          KINDS[turn++ % KINDS.length],
          x + middle,
          z + middle,
          middle / 2,
        )
      }
    }
  }

  /** On the first free spot around `(x, z)`, if any. */
  #add(kind: MachineKind, x: number, z: number, spread: number) {
    const { world } = this.#options
    for (let attempt = 0; attempt < VENDING.attempts; attempt++) {
      const reach = attempt === 0 ? 0 : spread
      const at = {
        x: x + this.#random.range(-1, 1) * reach,
        z: z + this.#random.range(-1, 1) * reach,
      }
      if (!world.spawnManager.isFreeSpot(at.x, at.z, VENDING.radius)) continue
      this.machines.push({ id: this.machines.length, kind, ...at })
      return
    }
  }
}
