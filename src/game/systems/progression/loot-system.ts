import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import type { ChestStyle } from "@/game/data/loot-models"
import { isFacing } from "@/shared/utils/is-facing"
import { LootContainer } from "@/game/systems/progression/loot-container"
import { HEAVY_DROPS, LOOT, PLACE_LOOT, type PickupKind } from "@/game/data/loot"
import { chestStyleAt } from "@/game/world/royaume/chests"
import { rollChestContent, rollEnemyDrop } from "@/game/systems/progression/loot-rolls"
import { CHEST_REWARDS, PICKUP_REWARDS, type Reward } from "@/game/systems/progression/rewards"
import { ENEMY_EVENTS } from "@/game/systems/enemies/enemy-system"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { EventBus } from "@/game/core/event-bus"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { World } from "@/game/world/world"
import type { ChestContent, Draw } from "@/game/systems/progression/loot-rolls"
import type { RewardContext } from "@/game/systems/progression/rewards"

export const LOOT_EVENTS = Object.freeze({
  PICKUP_SPAWNED: "pickup-spawned",
  PICKUP_REMOVED: "pickup-removed",
  CHEST_SPAWNED: "chest-spawned",
  CHEST_OPENED: "chest-opened",
})

export interface Pickup {
  id: number
  kind: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  grounded: boolean
}

export interface Chest {
  /** Which model holds it. */
  style?: ChestStyle
  id: number
  x: number
  z: number
  content: ChestContent
  container: LootContainer
  /** Who receives the content, when not the local player. */
  claim?: Claim
}

export type Claim = (content: ChestContent) => void

/** In a session, what only the host may decide. */
export interface LootRequests {
  open(chest: Chest): void
  take(pickup: Pickup): void
}

export type LootWorld = Pick<World, "heightAt" | "spawnManager" | "halfExtent" | "spawn">

export interface LootSystemOptions {
  events: EventBus
  world: LootWorld
  context: () => RewardContext | null
  difficulty: DifficultyDefinition
  /** Gameplay RNG draw in `[0, 1)`. */
  random: Draw
  /** Current wave, which weighs the weapon rolls. */
  wave: () => number
  /** The weapons a chest may hold; every one in play by default. */
  unlockedWeapons?: readonly string[]
  /** Whether the chest model has a clip; none has one by default. */
  hasAnimation?: (name: string) => boolean
}

/** Pickups and chests of a run. */
export class LootSystem {
  readonly pickups: Pickup[] = []
  readonly chests: Chest[] = []
  #options: LootSystemOptions
  #pickupRewards = new Map<string, Reward>(Object.entries(PICKUP_REWARDS))
  #chestRewards = new Map<string, Reward>(Object.entries(CHEST_REWARDS))
  /** Set on a player who follows the host. */
  requests: LootRequests | null = null
  #nextId = 1
  #reportedAnimation = false
  #unsubscribe: () => void

  constructor(options: LootSystemOptions) {
    this.#options = options
    this.#unsubscribe = options.events.on(ENEMY_EVENTS.KILLED, ({ enemy }: { enemy: Enemy }) => this.#drop(enemy))
  }

  /** Add a pickup or chest reward type. */
  registerReward(source: "pickup" | "chest", type: string, reward: Reward) {
    const rewards = source === "pickup" ? this.#pickupRewards : this.#chestRewards

    if (rewards.has(type)) {
      throw new RangeError(`Reward "${type}" is already registered`)
    }

    rewards.set(type, reward)
  }

  spawnPickup(kind: PickupKind | (string & {}), x: number, z: number) {
    if (!this.#pickupRewards.has(kind)) {
      throw new RangeError(`Unknown pickup: "${kind}"`)
    }

    const { random, world, events } = this.#options
    const { jumpSpeed, drift, height, life, max } = LOOT.pickup
    const between = (min: number, top: number) => min + random() * (top - min)
    const pickup: Pickup = {
      id: this.#nextId++,
      kind,
      x,
      y: world.heightAt(x, z) + height,
      z,
      vy: between(jumpSpeed.min, jumpSpeed.max),
      vx: between(-drift, drift),
      vz: between(-drift, drift),
      life,
      grounded: false,
    }
    this.pickups.push(pickup)
    events.emit(LOOT_EVENTS.PICKUP_SPAWNED, { pickup })
    if (this.pickups.length > max) this.#removePickup(0, false)
    return pickup
  }

  /** Spread the chests of a new run over the squares of the map. */
  placeChests(players = 1) {
    const { world, difficulty, random } = this.#options
    const { chunk, perChunk, playersPerExtra, attempts, spotRadius } = LOOT.chest
    const { easyBonus, guaranteedWeapons } = LOOT.chest
    const half = world.halfExtent
    const wanted = perChunk + Math.floor(players / playersPerExtra) + (difficulty.id === "easy" ? easyBonus : 0)
    const side = Math.ceil((half * 2) / chunk)
    const spots: {
      x: number
      z: number
    }[] = []

    for (let square = 0; square < side * side; square++) {
      const west = -half + (square % side) * chunk
      const north = -half + Math.floor(square / side) * chunk
      let held = 0

      for (let i = 0; i < attempts * wanted && held < wanted; i++) {
        const x = west + random() * chunk
        const z = north + random() * chunk

        if (!world.spawnManager.isFreeSpot(x, z, spotRadius)) continue

        spots.push({ x, z })
        held++
      }
    }

    const { x, z } = world.spawn
    const away = (spot: { x: number; z: number }) => Math.hypot(spot.x - x, spot.z - z)
    // Weapons to start with, near where the run begins.
    spots.sort((a, b) => away(a) - away(b))

    let weapons = 0

    for (const spot of spots) {
      const style = chestStyleAt(spot.x, spot.z)
      // The nearest chests that hold weapons, how many the start needs.
      const weapon = weapons < guaranteedWeapons && PLACE_LOOT[style].weapon !== undefined
      if (weapon) weapons++
      this.addChest(spot.x, spot.z, weapon, style)
    }
  }

  addChest(x: number, z: number, weapon = false, style: ChestStyle = "ordinary") {
    const { difficulty, random, wave, events } = this.#options
    const chest: Chest = {
      id: this.#nextId++,
      x,
      z,
      content: rollChestContent(random, { loot: difficulty.loot, wave: wave(), weapon, style, unlocked: this.#options.unlockedWeapons }),
      container: new LootContainer(LOOT_CONTAINERS.chest),
      style,
    }
    this.chests.push(chest)
    events.emit(LOOT_EVENTS.CHEST_SPAWNED, { chest })
    return chest
  }

  /** Closest closed chest within reach, or `null`. */
  chestNear(
    {
      x,
      z,
    }: {
      x: number
      z: number
    },
    yaw?: number,
  ): Chest | null {
    let near: Chest | null = null
    let best = LOOT.chest.openRadius

    for (const chest of this.chests) {
      const distance = Math.hypot(chest.x - x, chest.z - z)

      if (chest.container.state === "closed" && distance < best && isFacing(yaw, chest.x - x, chest.z - z)) {
        near = chest
        best = distance
      }
    }

    return near
  }

  /**
   * Start opening; the content is granted once the chest is open, to `claim`
   * when another player of the session opened it.
   */
  open(chest: Chest, claim?: Claim) {
    const { container, content } = chest

    if (container.state !== "closed" || !this.#options.context()) return false
    if (this.requests) {
      this.requests.open(chest)
      return true
    }

    chest.claim = claim

    if (!this.#chestRewards.has(content.type)) {
      throw new RangeError(`Unknown chest reward: "${content.type}"`)
    }

    const { openAnimation } = container.definition
    const animated = this.#options.hasAnimation?.(openAnimation) ?? false

    if (!animated && !this.#reportedAnimation) {
      this.#reportedAnimation = true
      console.warn(`No "${openAnimation}" clip: chests open at once`)
    }

    container.open(animated)
    this.#grant(chest)
    return true
  }

  update(dt: number) {
    const context = this.#options.context()

    if (!context) return
    if (this.requests) {
      this.#requestTouched()
      return
    }

    for (const chest of this.chests) {
      chest.container.update(dt)
      this.#grant(chest)
    }

    const { player } = context
    const rules = LOOT.pickup

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i]
      pickup.life -= dt

      if (!pickup.grounded) {
        pickup.vy -= rules.gravity * dt
        pickup.x += pickup.vx * dt
        pickup.y += pickup.vy * dt
        pickup.z += pickup.vz * dt
        const floor = this.#options.world.heightAt(pickup.x, pickup.z) + rules.restHeight

        if (pickup.y <= floor) {
          pickup.y = floor
          pickup.grounded = true
        }
      }

      const x = player.position.x - pickup.x
      const z = player.position.z - pickup.z
      const distance = Math.hypot(x, z)

      if (player.alive && distance > 0 && distance < rules.magnetRadius && pickup.life < rules.magnetBelowLife) {
        pickup.x += (x / distance) * rules.magnetSpeed * dt
        pickup.z += (z / distance) * rules.magnetSpeed * dt
      }

      if (player.alive && distance < rules.collectRadius && Math.abs(player.position.y + rules.collectAim - pickup.y) < rules.collectHeight) {
        this.#pickupRewards.get(pickup.kind)!(context, { type: pickup.kind })
        this.#removePickup(i, true)
      } else if (pickup.life <= 0) {
        this.#removePickup(i, false)
      }
    }
  }

  /** Hand a pickup to another player of the session. */
  take(id: number) {
    const index = this.pickups.findIndex((pickup) => pickup.id === id)

    if (index < 0) return null

    const { kind } = this.pickups[index]
    this.#removePickup(index, true)
    return kind
  }

  /** Apply to the local player what the host granted. */
  receive(source: "pickup" | "chest", content: ChestContent) {
    const context = this.#options.context()
    const rewards = source === "pickup" ? this.#pickupRewards : this.#chestRewards
    if (context) rewards.get(content.type)?.(context, content)
  }

  /** The chests and pickups of a run taken up again. */
  restore(chests: readonly Chest[], pickups: readonly Pickup[]) {
    this.chests.splice(0, this.chests.length, ...chests)
    this.pickups.splice(0, this.pickups.length, ...pickups)
    this.#nextId = 1 + Math.max(0, ...[...chests, ...pickups].map(({ id }) => id))
  }

  dispose() {
    this.pickups.length = 0
    this.chests.length = 0
    this.#unsubscribe()
  }

  #grant(chest: Chest) {
    const context = this.#options.context()

    if (!context || !chest.container.empty()) return
    if (chest.claim) return chest.claim(chest.content)

    this.#chestRewards.get(chest.content.type)!(context, chest.content)
    this.#options.events.emit(LOOT_EVENTS.CHEST_OPENED, { chest })
  }

  #requestTouched() {
    const { player } = this.#options.context()!
    const { collectRadius } = LOOT.pickup

    for (const pickup of this.pickups) {
      const x = player.position.x - pickup.x
      const z = player.position.z - pickup.z

      if (player.alive && Math.hypot(x, z) < collectRadius) {
        this.requests!.take(pickup)
      }
    }
  }

  #removePickup(index: number, collected: boolean) {
    const [pickup] = this.pickups.splice(index, 1)
    this.#options.events.emit(LOOT_EVENTS.PICKUP_REMOVED, { pickup, collected })
  }

  #drop(enemy: Enemy) {
    const { x, z } = enemy.position
    const { random, difficulty } = this.#options
    const kind = rollEnemyDrop(random, difficulty.loot)
    if (kind) this.spawnPickup(kind, x, z)
    if (!enemy.definition.heavy) return

    for (const drop of HEAVY_DROPS) {
      this.spawnPickup(drop.kind, x + drop.offset, z)
    }
  }
}
