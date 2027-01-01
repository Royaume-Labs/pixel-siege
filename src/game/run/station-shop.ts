import type { StationOrder } from "@/shared/types/hud"
import type { PaymentResult, Wallet } from "@/shared/types/wallet"
import { GAME_STATES, CORE_EVENTS } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { weaponPrice } from "@/game/data/pricing"
import { RARITIES } from "@/game/data/rarities"
import { STATION, STATIONS, SUPPLIES, tuneCap, tunesOf, type StationKind, type SupplyKind } from "@/game/data/stations"
import { hasFeature, isUnlocked } from "@/game/data/unlocks"
import { WAVES } from "@/game/data/waves"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { gildedInWave } from "@/game/data/zombies/spawn-rules"
import { ZOMBIES } from "@/game/data/zombies/index"
import type { Player } from "@/game/entities/player/player"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"
import { StationSystem, type Station } from "@/game/systems/progression/station-system"
import { Collider } from "@/game/world/collision/collider"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import type { SavedRun, SavedStation } from "@/shared/types/saved-run"
import type { FeatureId } from "@/game/data/progression"
import { KNIFE_ID } from "@/game/data/weapons"
import { announceWeapon } from "@/game/run/kit"

/** What a supply needs to be open before it is sold. */
export const SUPPLY_FEATURE: Readonly<Partial<Record<SupplyKind, FeatureId>>> = { medkit: "medkits", grenade: "grenades" }

const NOTICE: Readonly<Record<PaymentResult | "bought back", string>> = {
  paid: "ACHETÉ",
  "bought back": "REVENDU",
  insufficient: "FONDS INSUFFISANTS",
  "unknown-player": "COMPTE ROY INTROUVABLE : PASSEZ PAR LE CASINO",
  unavailable: "PAIEMENT INDISPONIBLE",
}

/** What a purchase comes to: whether it was paid, and the proof of it. */
interface Outcome {
  result: PaymentResult
  /** Signed by the server for a weapon, which can then be sold back. */
  receipt: string | null
}

/** What an order hands over. */
interface Deal {
  item: string
  weapon?: {
    id: string
    rarity: number
  }
  /** The receipt of the purchase a sale gives back. */
  receipt?: string | null
  give(receipt: string | null): void
}

/** Seconds the stations stay after the lightning of a call, for its light to be seen going. */
const CALLED_LINGER = 1

/** The box a station stops bodies with. */
const stationBox = ({ kind, x, y, z, yaw }: Station) => {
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
  /** Kills of the local player in the wave, by kind of zombie. */
  #killed = new Map<string, number>()
  /** Game time until which the stations stand after the beacon called the wave. */
  #calledUntil = 0
  readonly #stopKills: () => void

  constructor(game: Game, account?: Wallet) {
    this.#game = game
    this.#account = account
    this.#stopKills = game.events.on(CORE_EVENTS.PLAYER_KILL, ({ kind }: { kind: string }) => this.killed(kind))
    game.events.on(PROGRESSION_EVENTS.WAVE_STARTED, () => this.#killed.clear())
  }

  /** `null` while ROY is not set up: nothing can then be bought. */
  get wallet() {
    return this.#account?.enabled ? this.#account : null
  }

  /** ROY the player can spend. */
  get balance() {
    return this.wallet?.balance ?? null
  }

  /** The beacon called the wave: its light rises from the stations still standing, which serve nothing more. */
  get calling() {
    return this.#game.time < this.#calledUntil
  }

  /** Stand the stations up for the break, take them away for the wave. */
  update(player: Player) {
    const open = this.#game.onMap && this.#game.progression?.phase === "break"
    const standing = this.stations.stations.length > 0

    if (open && !standing && player.alive) {
      this.stations.deploy(this.#game.world, player.position, player.yaw)
      this.#raise(this.stations.stations)
    } else if (!open && standing && !this.calling) {
      this.close()
    }
  }

  /** The beacon was used: the stations stay until its lightning lands, then go. */
  called() {
    this.#calledUntil = this.#game.time + WAVES.callStrikeDelay + CALLED_LINGER
  }

  /** Stands the stations up, with what stops bodies at them. */
  #raise(stations: Station[]) {
    this.stations.stations = stations
    this.#walls = stations.map((station) => {
      const wall = new Collider(stationBox(station))
      this.#game.world.addCollider(wall)
      return wall
    })
  }

  /** The break as a save keeps it: what the wave is worth, whether it was paid, and the choices paid for again. */
  save(): SavedRun["shop"] {
    return {
      killed: Object.fromEntries(this.#killed),
      unpaid: this.#lastPhase === "fighting",
      rerolls: { ...this.#rerolls },
    }
  }

  /** Take the break up where a save left it, its stations standing where they stood. */
  restore(saved: SavedRun["shop"], stations: readonly SavedStation[]) {
    this.#killed.clear()

    for (const [kind, count] of Object.entries(saved.killed)) this.#killed.set(kind, count)

    this.#rerolls = { ...saved.rerolls }
    // The wave was paid as the fighting ended, or waits for the phase after it.
    this.#lastPhase = saved.unpaid ? "fighting" : (this.#game.progression?.phase ?? null)
    if (stations.length) this.#raise(stations.map(({ kind, x, y, z, yaw }) => ({ kind: kind as StationKind, x, y, z, yaw })))
  }

  close() {
    if (this.#game.state === GAME_STATES.SHOP && this.#game.onMap) this.#game.closeShop()

    for (const wall of this.#walls) this.#game.world.removeCollider(wall)

    this.#walls = []
    this.stations.clear()
  }

  /** Pay the local player when the wave they fought is over, loot of the kills included. */
  rewardWave() {
    const phase = this.#game.progression?.phase ?? null
    const cleared = this.#lastPhase === "fighting" && (phase === "break" || phase === "choosing")
    this.#lastPhase = phase

    if (!cleared || !this.#game.onMap) return

    const wallet = this.wallet

    if (!wallet) return

    const { wave } = this.#game.progression!
    const loot = this.lootOf(wave)

    // What the kills are worth is the server's roll: 1, 5, 10, and rarely 500 for the gilded body.
    void wallet.reward(wave, loot).then((amount) => {
      if (amount > 0) this.#game.notify(`+${amount} ROY`)
    })
  }

  /** What the player killed in `wave`, as the server pays it: real kills, and of a kind the wave holds a number of, exactly that many. */
  lootOf(wave: number) {
    const report: Record<string, number> = {}
    const held: Readonly<Record<string, number>> = { [GOLD_ZOMBIE_KIND]: gildedInWave(wave) }

    for (const [kind, count] of this.#killed) {
      if (!Object.hasOwn(ZOMBIES, kind)) continue
      // More fell than the wave holds: no count of kills, and nothing to pay.
      if (held[kind] === undefined || held[kind] === count) report[kind] = count
    }

    return report
  }

  /** A zombie the local player killed: worth ROY once the wave is over. */
  killed(kind: string) {
    this.#killed.set(kind, (this.#killed.get(kind) ?? 0) + 1)

    if (kind === GOLD_ZOMBIE_KIND) this.#game.notify("CORPS DORÉ : BUTIN DE LA VAGUE À LA CLÉ")
  }

  /** Buy at the station the player stands at; the screen stays open. */
  async buy(order: StationOrder) {
    const { player, progression } = this.#game

    if (this.#game.state !== GAME_STATES.SHOP || !player || !progression) return
    if (this.#paying) return

    const deal = this.deal(player, order)

    if (!deal) return

    this.#paying = true
    const outcome = await this.#pay(deal)
    this.#paying = false
    // The run may have ended while the server answered.
    if (this.#game.player !== player) return

    const paid = outcome.result === "paid"

    if (paid) {
      deal.give(outcome.receipt)
      this.#game.audio?.play("purchase")
      if (order.type !== "reroll" && order.type !== "sell") announceWeapon(this.#game)
    }

    this.#game.notify(NOTICE[paid && order.type === "sell" ? "bought back" : outcome.result])
    this.#game.publishHud()
  }

  /** Charges the ROY API, which alone decides the price; a sale is paid back. */
  async #pay(deal: Deal): Promise<Outcome> {
    const wallet = this.wallet
    const failed: Outcome = { result: "unavailable", receipt: null }

    if (!wallet) return failed

    if (deal.item === "resell") {
      return {
        result: deal.receipt && wallet.refund ? await wallet.refund(deal.receipt) : "unavailable",
        receipt: null,
      }
    }

    const weapon = deal.weapon
    const wave = this.#game.progression!.wave

    // A server of an older version signs nothing: the weapon can still be bought.
    if (!wallet.buy)
      return {
        result: await wallet.pay(deal.item, wave, weapon),
        receipt: null,
      }

    const purchase = await wallet.buy(deal.item, wave, weapon)

    return { result: purchase.result, receipt: purchase.receipt }
  }

  /**
   * A weapon bought at the armoury during this break, as it was bought: what
   * selling it gives back. `null` once the next wave started, or once the
   * weapon was worked on.
   */
  resalePrice(weapon: WeaponRuntime, wave: number) {
    const { boughtWave, boughtPrice, boughtRarity, boughtReceipt } = weapon.tags

    if (boughtWave !== wave || typeof boughtPrice !== "number" || typeof boughtReceipt !== "string") return null
    if (boughtRarity !== weapon.rarityIdx || Object.keys(weapon.tunes).length > 0) return null

    return boughtPrice
  }

  /** What an order hands over, `null` when it cannot be had. */
  deal(player: Player, order: StationOrder): Deal | null {
    if (order.type === "sell") {
      const weapon = player.weaponry.weapons[order.slot]

      if (!weapon || this.resalePrice(weapon, this.#game.progression!.wave) === null) return null

      return {
        item: "resell",
        receipt: String(weapon.tags.boughtReceipt),
        give: () => this.#takeBack(player, order.slot),
      }
    }
    if (order.type === "tune") {
      const weapon = player.weaponry.weapons[order.slot]
      const level = weapon?.tunes[order.stat] ?? 0
      const { runUnlocks: unlocks } = this.#game

      // The knife is a start, not a weapon to work on; each rarity opens a tier.
      if (!weapon || weapon.id === KNIFE_ID || !isUnlocked(unlocks, weapon.id)) return null
      if (!unlocks.tunes.includes(order.stat) || !tunesOf(weapon).includes(order.stat) || level >= tuneCap(weapon.rarityIdx)) return null

      return {
        item: `tune-${order.stat}`,
        weapon: { id: weapon.id, rarity: weapon.rarityIdx },
        give: () => void weapon.tune(order.stat, player.mods),
      }
    }
    if (order.type === "rarity") {
      const weapon = player.weaponry.weapons[order.slot]

      // Forging is a feature of the level, as selling the levels is.
      if (!weapon || weapon.id === KNIFE_ID || weapon.rarityIdx >= RARITIES.length - 1) return null
      if (!hasFeature(this.#game.runUnlocks, "forge") || !isUnlocked(this.#game.runUnlocks, weapon.id)) return null

      const priced = { id: weapon.id, rarity: weapon.rarityIdx }
      return {
        item: "forge",
        weapon: priced,
        give: () => void weapon.upgradeRarity(priced.rarity + 1),
      }
    }
    if (order.type === "weapon") {
      const offer = this.armoryOffers(player)[order.index]
      // Thrown on the ground, it is for whoever picks it up.
      if (!offer || (offer.owned && !order.drop)) return null

      const { wave } = this.#game.progression!
      const price = weaponPrice(offer, wave)

      return {
        item: "armory",
        weapon: { id: offer.id, rarity: offer.rarity },
        give: (receipt) => {
          const options = { rarityIdx: offer.rarity, ammoFactor: this.#game.difficulty.startAmmo, mods: player.mods }
          const { x, y, z } = player.position

          if (order.drop) {
            this.#game.groundWeapons?.add(this.#game.weaponRegistry.createInstance(offer.id, options), x, y, z)
            return
          }

          const outcome = player.weaponry.giveWeapon(this.#game.weaponRegistry, offer.id, options)

          // Said on the weapon itself: it is still known once it is picked up again.
          if (outcome.added) {
            outcome.weapon.tags = {
              ...outcome.weapon.tags,
              boughtWave: wave,
              boughtPrice: price,
              boughtRarity: offer.rarity,
              ...(receipt ? { boughtReceipt: receipt } : {}),
            }
          }
          // The weapon it replaces is left on the ground, not lost.
          if (outcome.dropped) this.#game.groundWeapons?.add(outcome.dropped, x, y, z)
        },
      }
    }
    if (order.type === "reroll") {
      const { wave } = this.#game.progression!

      if (!hasFeature(this.#game.runUnlocks, "armory-reroll")) return null

      return {
        item: "reroll",
        give: () => {
          this.#rerolls = { wave, count: this.#rerollCount(wave) + 1 }
        },
      }
    }

    const kind = order.type
    const { carried } = SUPPLIES[kind]

    // Medkits and grenades open with the level; ammunition is always sold.
    if (SUPPLY_FEATURE[kind] && !hasFeature(this.#game.runUnlocks, SUPPLY_FEATURE[kind]!)) return null

    if (kind === "ammo") {
      const weapon = player.weaponry.current

      if (!weapon || weapon.ammoMax === Infinity) return null
      if (weapon.ammo >= weapon.ammoMax) return null

      return {
        item: kind,
        give: () => void weapon.addAmmo(weapon.ammoMax),
      }
    }
    if (player.supplies[kind] >= carried!) return null

    return {
      item: kind,
      give: () => void (player.supplies[kind] += 1),
    }
  }

  /** The weapon goes back to the armoury; the one next to it comes in hand. */
  #takeBack(player: Player, slot: number) {
    player.weaponry.weapons[slot] = null

    const next = player.weaponry.weapons.findIndex(Boolean)

    if (next >= 0) player.weaponry.select(next)
    announceWeapon(this.#game)
  }

  #rerollCount(wave: number) {
    return this.#rerolls.wave === wave ? this.#rerolls.count : 0
  }

  /** The weapons on sale during this break, the same for the whole of it: the open ones alone. */
  armoryOffers(player: Player) {
    const wave = this.#game.progression!.wave
    const random = new SeededRandom(hashSeed(`armory:${this.#game.seed}:${wave}:${this.#rerollCount(wave)}`))
    const ids = Object.keys(KINGDOM_ARMS).filter((id) => id !== KNIFE_ID && isUnlocked(this.#game.runUnlocks, id))

    const best = Math.min(RARITIES.length - 1, Math.floor(wave / 10))
    return Array.from({ length: Math.min(STATION.offers, ids.length) }, () => {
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
    this.#calledUntil = 0
    this.stations.clear()
    this.#killed.clear()
  }

  dispose() {
    this.#stopKills()
  }
}
