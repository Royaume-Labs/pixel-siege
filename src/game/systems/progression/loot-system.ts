import { LOOT_CONTAINERS } from '../../data/loot-containers.ts'
import { LootContainer } from './loot-container.ts'
import { HEAVY_DROPS, LOOT, type PickupKind } from '../../data/loot.ts'
import { rollChestContent, rollEnemyDrop } from './loot-rolls.ts'
import { CHEST_REWARDS, PICKUP_REWARDS, type Reward } from './rewards.ts'
import { ENEMY_EVENTS } from '../enemies/enemy-system.ts'
import type { DifficultyDefinition } from '../../data/difficulties.ts'
import type { EventBus } from '../../core/event-bus.ts'
import type { Enemy } from '../../entities/enemy/enemy.ts'
import type { World } from '../../world/world.ts'
import type { ChestContent, Draw } from './loot-rolls.ts'
import type { RewardContext } from './rewards.ts'

export const LOOT_EVENTS = Object.freeze({
  PICKUP_SPAWNED: 'pickup-spawned',
  PICKUP_REMOVED: 'pickup-removed',
  CHEST_SPAWNED: 'chest-spawned',
  CHEST_OPENED: 'chest-opened',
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
  id: number
  x: number
  z: number
  content: ChestContent
  container: LootContainer
}

export type LootWorld = Pick<World, 'heightAt' | 'chestSpots' | 'spawnManager'>

export interface LootSystemOptions {
  events: EventBus
  world: LootWorld
  context: () => RewardContext | null
  difficulty: DifficultyDefinition
  /** Gameplay RNG draw in `[0, 1)`. */
  random: Draw
  /** Current wave, which weighs the weapon rolls. */
  wave: () => number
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
  #nextId = 1
  #reportedAnimation = false
  #unsubscribe: () => void

  constructor(options: LootSystemOptions) {
    this.#options = options
    this.#unsubscribe = options.events.on(
      ENEMY_EVENTS.KILLED,
      ({ enemy }: { enemy: Enemy }) => this.#drop(enemy),
    )
  }

  /** Add a pickup or chest reward type. */
  registerReward(source: 'pickup' | 'chest', type: string, reward: Reward) {
    const rewards =
      source === 'pickup' ? this.#pickupRewards : this.#chestRewards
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

  /** Place the chests of a new run on the world's chest spots. */
  placeChests() {
    const { world, difficulty, random } = this.#options
    const { count, easyBonus, guaranteedWeapons, jitter, attempts } = LOOT.chest
    const spots = world.chestSpots.slice()
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[spots[i], spots[j]] = [spots[j], spots[i]]
    }
    const wanted = count + (difficulty.id === 'easy' ? easyBonus : 0)
    for (const [index, spot] of spots.slice(0, wanted).entries()) {
      let { x, z } = spot
      for (
        let tries = 0;
        tries < attempts &&
        !world.spawnManager.isFreeSpot(x, z, LOOT.chest.spotRadius);
        tries++
      ) {
        x = spot.x + (random() * 2 - 1) * jitter
        z = spot.z + (random() * 2 - 1) * jitter
      }
      this.addChest(x, z, index < guaranteedWeapons)
    }
  }

  addChest(x: number, z: number, weapon = false) {
    const { difficulty, random, wave, events } = this.#options
    const chest: Chest = {
      id: this.#nextId++,
      x,
      z,
      content: rollChestContent(random, {
        loot: difficulty.loot,
        wave: wave(),
        weapon,
      }),
      container: new LootContainer(LOOT_CONTAINERS.chest),
    }
    this.chests.push(chest)
    events.emit(LOOT_EVENTS.CHEST_SPAWNED, { chest })
    return chest
  }

  /** Closest closed chest within reach, or `null`. */
  chestNear({ x, z }: { x: number; z: number }): Chest | null {
    let near: Chest | null = null
    let best = LOOT.chest.openRadius
    for (const chest of this.chests) {
      const distance = Math.hypot(chest.x - x, chest.z - z)
      if (chest.container.state === 'closed' && distance < best) {
        near = chest
        best = distance
      }
    }
    return near
  }

  /** Start opening; the content is granted once the chest is open. */
  open(chest: Chest) {
    const { container, content } = chest
    if (container.state !== 'closed' || !this.#options.context()) return false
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
        const floor =
          this.#options.world.heightAt(pickup.x, pickup.z) + rules.restHeight
        if (pickup.y <= floor) {
          pickup.y = floor
          pickup.grounded = true
        }
      }
      const x = player.position.x - pickup.x
      const z = player.position.z - pickup.z
      const distance = Math.hypot(x, z)
      if (
        player.alive &&
        distance > 0 &&
        distance < rules.magnetRadius &&
        pickup.life < rules.magnetBelowLife
      ) {
        pickup.x += (x / distance) * rules.magnetSpeed * dt
        pickup.z += (z / distance) * rules.magnetSpeed * dt
      }
      if (
        player.alive &&
        distance < rules.collectRadius &&
        Math.abs(player.position.y + rules.collectAim - pickup.y) <
          rules.collectHeight
      ) {
        this.#pickupRewards.get(pickup.kind)!(context, { type: pickup.kind })
        this.#removePickup(i, true)
      } else if (pickup.life <= 0) {
        this.#removePickup(i, false)
      }
    }
  }

  dispose() {
    this.pickups.length = 0
    this.chests.length = 0
    this.#unsubscribe()
  }

  #grant(chest: Chest) {
    const context = this.#options.context()
    if (!context || !chest.container.empty()) return
    this.#chestRewards.get(chest.content.type)!(context, chest.content)
    this.#options.events.emit(LOOT_EVENTS.CHEST_OPENED, { chest })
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
