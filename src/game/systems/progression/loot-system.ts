import { LOOT_CONTAINERS } from '../../data/loot-containers.ts'
import type { ChestStyle } from '../../data/loot-models.ts'
import { isFacing } from '../../../shared/utils/is-facing.ts'
import type { ChestSpot } from '../../world/scenario/types.ts'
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

export type LootWorld = Pick<
  World,
  'heightAt' | 'chestSpots' | 'spawnManager'
> & {
  /** A generated map, the only one with squares to fill. */
  layout?: unknown
  /** The fixed map has squares to fill too. */
  kingdom?: unknown
  halfExtent?: number
  spawn?: { x: number; z: number }
}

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

/**
 * The loot spots that hold a chest this run: about half those of a building,
 * so that a large one holds more, and none of the camps'.
 */
function pickSpots(spots: readonly ChestSpot[], random: Draw) {
  const buildings = new Map<string, ChestSpot[]>()
  for (const spot of spots) {
    if (spot.table) continue
    const key = spot.structureId ?? `${spot.x},${spot.z}`
    const group = buildings.get(key)
    if (group) group.push(spot)
    else buildings.set(key, [spot])
  }
  const picked: ChestSpot[] = []
  for (const group of buildings.values()) {
    let wanted =
      group.length === 1
        ? 1
        : Math.floor(group.length * LOOT.chest.buildingShare + random())
    while (wanted-- > 0 && group.length > 0) {
      picked.push(...group.splice(Math.floor(random() * group.length), 1))
    }
  }
  // Drawn in a random order: a map short of room keeps any of them.
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[picked[i], picked[j]] = [picked[j], picked[i]]
  }
  return picked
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

  /**
   * Place the chests of a new run. Camps and loot sites always have theirs;
   * every other one is drawn: some of the spots of each building, then spots
   * in the open until each square of the map has its share.
   */
  placeChests(players = 1) {
    const { world, difficulty, random } = this.#options
    for (const spot of world.chestSpots) {
      if (spot.table) this.addChest(spot.x, spot.z, false, spot)
    }
    const picked = pickSpots(world.chestSpots, random)
    const { count, easyBonus, guaranteedWeapons } = LOOT.chest
    const bonus = difficulty.id === 'easy' ? easyBonus : 0
    if (world.layout || world.kingdom) {
      this.#fillChunks(picked, players, bonus)
    } else {
      // A map without squares holds a handful.
      picked.length = Math.min(picked.length, count + bonus)
    }
    const { x, z } = world.spawn ?? { x: 0, z: 0 }
    const away = (spot: ChestSpot) => Math.hypot(spot.x - x, spot.z - z)
    // Weapons to start with, near where the run begins.
    picked.sort((a, b) => away(a) - away(b))
    for (const [index, spot] of picked.entries()) {
      const at = this.#freeAround(spot)
      this.addChest(at.x, at.z, index < guaranteedWeapons, spot)
    }
  }

  /** Spots in the open for the squares that lack chests. */
  #fillChunks(picked: ChestSpot[], players: number, bonus: number) {
    const { world, random } = this.#options
    const { chunk, perChunk, playersPerExtra, attempts, spotRadius } =
      LOOT.chest
    const half = world.halfExtent!
    const wanted = perChunk + Math.floor(players / playersPerExtra) + bonus
    const side = Math.ceil((half * 2) / chunk)
    const held = new Array<number>(side * side).fill(0)
    const index = (at: number) =>
      Math.min(side - 1, Math.floor((at + half) / chunk))
    for (const { x, z } of picked) held[index(z) * side + index(x)] += 1
    for (let square = 0; square < held.length; square++) {
      const west = -half + (square % side) * chunk
      const north = -half + Math.floor(square / side) * chunk
      for (
        let tries = 0;
        tries < attempts * wanted && held[square] < wanted;
        tries++
      ) {
        const x = west + random() * chunk
        const z = north + random() * chunk
        if (!world.spawnManager.isFreeSpot(x, z, spotRadius)) continue
        picked.push({ x, z, inside: false, style: 'farm' })
        held[square] += 1
      }
    }
  }

  /** The spot itself, or a free place right by it. */
  #freeAround(spot: ChestSpot) {
    const { world, random } = this.#options
    const { jitter, attempts, spotRadius } = LOOT.chest
    let { x, z } = spot
    for (
      let tries = 0;
      tries < attempts && !world.spawnManager.isFreeSpot(x, z, spotRadius);
      tries++
    ) {
      x = spot.x + (random() * 2 - 1) * jitter
      z = spot.z + (random() * 2 - 1) * jitter
    }
    return { x, z }
  }

  addChest(
    x: number,
    z: number,
    weapon = false,
    { table, style }: { table?: string; style?: ChestStyle } = {},
  ) {
    const { difficulty, random, wave, events } = this.#options
    const chest: Chest = {
      id: this.#nextId++,
      x,
      z,
      content: rollChestContent(random, {
        loot: difficulty.loot,
        wave: wave(),
        weapon,
        table,
        style,
      }),
      container: new LootContainer(LOOT_CONTAINERS.chest),
      style,
    }
    this.chests.push(chest)
    events.emit(LOOT_EVENTS.CHEST_SPAWNED, { chest })
    return chest
  }

  /** Closest closed chest within reach, or `null`. */
  chestNear({ x, z }: { x: number; z: number }, yaw?: number): Chest | null {
    let near: Chest | null = null
    let best = LOOT.chest.openRadius
    for (const chest of this.chests) {
      const distance = Math.hypot(chest.x - x, chest.z - z)
      if (
        chest.container.state === 'closed' &&
        distance < best &&
        isFacing(yaw, chest.x - x, chest.z - z)
      ) {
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
    if (container.state !== 'closed' || !this.#options.context()) return false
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

  /** Hand a pickup to another player of the session. */
  take(id: number) {
    const index = this.pickups.findIndex((pickup) => pickup.id === id)
    if (index < 0) return null
    const { kind } = this.pickups[index]
    this.#removePickup(index, true)
    return kind
  }

  /** Apply to the local player what the host granted. */
  receive(source: 'pickup' | 'chest', content: ChestContent) {
    const context = this.#options.context()
    const rewards =
      source === 'pickup' ? this.#pickupRewards : this.#chestRewards
    if (context) rewards.get(content.type)?.(context, content)
  }

  /** The chests and pickups of a run taken up again. */
  restore(chests: readonly Chest[], pickups: readonly Pickup[]) {
    this.chests.splice(0, this.chests.length, ...chests)
    this.pickups.splice(0, this.pickups.length, ...pickups)
    this.#nextId =
      1 + Math.max(0, ...[...chests, ...pickups].map(({ id }) => id))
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
