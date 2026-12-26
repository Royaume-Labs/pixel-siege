/*
 * The state of an online run, kept by the server: the run freezes on it once
 * everybody left, and a player who takes over as host goes on from it.
 */
import type { SavedBlast, SavedKit } from '../../../shared/types/saved-game.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Row } from '../../net/world-delta.ts'
import type { WeaponRegistry } from '../../weapons/weapon-registry.ts'
import { LOOT_CONTAINERS } from '../../data/loot-containers.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import { KingZombie } from '../../entities/enemy/zombies/index.ts'
import type { DestructionSystem } from '../destruction-system.ts'
import type { EnemyOrb, EnemySystem } from '../enemies/enemy-system.ts'
import type { GroundWeaponSystem } from '../ground-weapon-system.ts'
import { LootContainer } from '../progression/loot-container.ts'
import type { Chest, LootSystem, Pickup } from '../progression/loot-system.ts'
import type {
  ProgressionSystem,
  SavedProgression,
} from '../progression/progression-system.ts'
import { kitOf, sentKit } from './kit.ts'
import { applyEnemyRow, enemyRow, round } from './rows.ts'

/** What a player had and where they stood. */
export interface Parked {
  kit: SavedKit | null
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  winds: number
  alive: boolean
}

/** Given back to who takes a seat again. */
export interface Rejoin {
  kit: SavedKit | null
  place: Parked | null
  blasts: SavedBlast[]
}

export interface Checkpoint {
  difficulty: string
  progression: SavedProgression
  kills: number
  enemies: Row[]
  orbs: (Omit<EnemyOrb, 'owner'> & { owner: number })[]
  chests: (Omit<Chest, 'container' | 'claim'> & { state: string })[]
  pickups: Pickup[]
  ground: {
    weapon: string
    rarity: number
    mag: number | null
    ammo: number | null
    x: number
    y: number
    z: number
  }[]
  blasts: SavedBlast[]
  /** By seat, those who left included. */
  players: [number, Parked][]
}

/** The parts of a run a checkpoint reads and writes. */
export interface CheckpointRun {
  progression: ProgressionSystem
  enemies: EnemySystem
  loot: LootSystem
  ground: GroundWeaponSystem | null
  destruction: DestructionSystem | null
  weapons: WeaponRegistry
}

export function parkedPlayer(player: Player): Parked {
  const { x, y, z } = player.position
  return {
    // A stand-in carries the kit its machine sent.
    kit: player.kit === undefined ? kitOf(player) : sentKit(player),
    x: round(x),
    y: round(y),
    z: round(z),
    yaw: round(player.yaw),
    hp: Math.ceil(player.hp),
    winds: player.winds,
    alive: player.alive,
  }
}

export function placePlayer(player: Player, place: Parked) {
  player.position.x = place.x
  player.position.y = place.y
  player.position.z = place.z
  player.yaw = place.yaw
  player.hp = place.hp
  player.winds = place.winds
  player.alive = place.alive
}

/** JSON has no infinity. */
const count = (value: number) => (Number.isFinite(value) ? value : null)

export function captureRun(
  run: CheckpointRun,
  difficulty: string,
  players: [number, Parked][],
): Checkpoint {
  const { progression, enemies, loot, ground, destruction } = run
  return {
    difficulty,
    progression: progression.save(),
    kills: enemies.kills,
    enemies: enemies.enemies
      .filter((enemy) => enemy.alive)
      .map((enemy) => ({
        ...enemyRow(enemy),
        id: enemy.id,
        speed: enemy.speed,
        summonedBy: enemy.summonedBy ?? 0,
        guardT:
          enemy instanceof MegaBoss || enemy instanceof KingZombie
            ? round(Math.max(0, enemy.guardT))
            : 0,
      })),
    orbs: enemies.orbs.map(({ owner, ...orb }) => ({
      ...orb,
      owner: owner.id,
    })),
    chests: loot.chests.map(({ id, x, z, content, style, container }) => ({
      id,
      x,
      z,
      content,
      style,
      state: container.state,
    })),
    pickups: loot.pickups.map((pickup) => ({ ...pickup })),
    ground: (ground?.items ?? []).map(({ runtime, x, y, z }) => ({
      weapon: runtime.id,
      rarity: runtime.rarityIdx,
      mag: count(runtime.mag),
      ammo: count(runtime.ammo),
      x,
      y,
      z,
    })),
    blasts: [...(destruction?.history ?? [])],
    players,
  }
}

/** Put the enemies, the waves and the loot of `saved` in the run. */
export function restoreRun(run: CheckpointRun, saved: Checkpoint) {
  const { progression, enemies, loot, ground, weapons } = run
  progression.restore(saved.progression)
  for (const enemy of [...enemies.enemies]) enemies.release(enemy)
  enemies.kills = saved.kills
  const wave = saved.progression.wave || 1
  for (const row of saved.enemies) {
    const enemy = enemies.adopt(
      Number(row.id),
      String(row.kind),
      { x: Number(row.x), y: Number(row.y), z: Number(row.z) },
      wave,
    )
    applyEnemyRow(enemy, row)
    enemy.speed = Number(row.speed)
    enemy.summonedBy = Number(row.summonedBy) || null
    if (enemy instanceof MegaBoss || enemy instanceof KingZombie) {
      enemy.guardT = Number(row.guardT)
    }
  }
  enemies.orbs.length = 0
  for (const orb of saved.orbs) {
    const owner = enemies.enemies.find((enemy) => enemy.id === orb.owner)
    if (owner) enemies.orbs.push({ ...orb, owner })
  }
  loot.restore(
    saved.chests.map(({ state, ...chest }) => {
      const container = new LootContainer(LOOT_CONTAINERS.chest)
      // One caught while opening has already paid out.
      container.state = state === 'closed' ? 'closed' : 'emptied'
      return { ...chest, container }
    }),
    saved.pickups,
  )
  if (!ground) return
  ground.items.length = 0
  for (const { weapon, rarity, mag, ammo, x, y, z } of saved.ground) {
    const runtime = weapons.createInstance(weapon, { rarityIdx: rarity })
    runtime.mag = mag ?? Infinity
    runtime.ammo = ammo ?? Infinity
    ground.add(runtime, x, y, z)
  }
}
