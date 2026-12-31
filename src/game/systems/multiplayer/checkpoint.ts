/*
 * The state of an online run, kept by the server: the run freezes on it once
 * everybody left, and a player who takes over as host goes on from it.
 */
import type { SavedKit } from "@/shared/types/saved-game"
import type { Player } from "@/game/entities/player/player"
import type { Row } from "@/game/net/world-delta"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { chestStyle } from "@/game/data/loot-models"
import { KingZombie } from "@/game/entities/enemy/zombies/index"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import { LootContainer } from "@/game/systems/progression/loot-container"
import type { Chest, LootSystem, Pickup } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"
import type { SavedProgression } from "@/shared/types/saved-run"
import { kitOf, sentKit } from "@/game/systems/multiplayer/kit"
import { applyEnemyRow, enemyRow, round } from "@/game/systems/multiplayer/rows"
import { count } from "@/shared/utils/math"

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
}

export interface Checkpoint {
  difficulty: string
  progression: SavedProgression
  kills: number
  /** Whether the whole squad sat in its pause menu: the list of the games says so. */
  paused?: boolean
  enemies: Row[]
  chests: (Omit<Chest, "container" | "claim"> & { state: string })[]
  pickups: Pickup[]
  ground: {
    weapon: string
    rarity: number
    tunes: Record<string, number>
    attachments: Record<string, string>
    tags: Record<string, number | string>
    mag: number | null
    ammo: number | null
    x: number
    y: number
    z: number
  }[]
  /** By seat, those who left included. */
  players: [number, Parked][]
}

/** The parts of a run a checkpoint reads and writes. */
export interface CheckpointRun {
  progression: ProgressionSystem
  enemies: EnemySystem
  loot: LootSystem
  ground: GroundWeaponSystem | null
  weapons: WeaponRegistry
}

export const parkedPlayer = (player: Player): Parked => {
  const { x, y, z } = player.position
  return {
    // A stand-in carries the kit its machine sent; the player of this machine, its own.
    kit: player.kit === null ? kitOf(player) : sentKit(player),
    x: round(x),
    y: round(y),
    z: round(z),
    yaw: round(player.yaw),
    hp: Math.ceil(player.hp),
    winds: player.winds,
    alive: player.alive,
  }
}

export const placePlayer = (player: Player, place: Parked) => {
  player.position.x = place.x
  player.position.y = place.y
  player.position.z = place.z
  player.yaw = place.yaw
  player.hp = place.hp
  player.winds = place.winds
  player.alive = place.alive
}

export const captureRun = (run: CheckpointRun, difficulty: string, players: [number, Parked][]): Checkpoint => {
  const { progression, enemies, loot, ground } = run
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
        guardT: enemy instanceof KingZombie ? round(Math.max(0, enemy.guardT)) : 0,
      })),
    chests: loot.chests.map(({ id, x, z, content, style, container }) => ({ id, x, z, content, style, state: container.state })),
    pickups: loot.pickups.map((pickup) => ({ ...pickup })),
    ground: (ground?.items ?? []).map(({ runtime, x, y, z }) => ({
      weapon: runtime.id,
      rarity: runtime.rarityIdx,
      tunes: { ...runtime.tunes },
      attachments: { ...runtime.attachments },
      tags: { ...runtime.tags },
      mag: count(runtime.mag),
      ammo: count(runtime.ammo),
      x,
      y,
      z,
    })),
    players,
  }
}

/** Put the enemies, the waves and the loot of `saved` in the run. */
export const restoreRun = (run: CheckpointRun, saved: Checkpoint) => {
  const { progression, enemies, loot, ground, weapons } = run
  progression.restore(saved.progression)

  for (const enemy of [...enemies.enemies]) enemies.release(enemy)

  enemies.kills = saved.kills
  const wave = saved.progression.wave || 1

  for (const row of saved.enemies) {
    const enemy = enemies.adopt(Number(row.id), String(row.kind), { x: Number(row.x), y: Number(row.y), z: Number(row.z) }, wave)
    applyEnemyRow(enemy, row)
    enemy.speed = Number(row.speed)
    enemy.summonedBy = Number(row.summonedBy) || null

    if (enemy instanceof KingZombie) {
      enemy.guardT = Number(row.guardT)
    }
  }

  loot.restore(
    saved.chests.map(({ state, ...chest }) => {
      const container = new LootContainer(LOOT_CONTAINERS.chest)
      // One caught while opening has already paid out.
      container.state = state === "closed" ? "closed" : "emptied"
      // A checkpoint of before the chests of the owner names a style of then.
      return {
        ...chest,
        style: chestStyle(chest.style),
        container,
      }
    }),
    saved.pickups,
  )

  if (!ground) return

  ground.items.length = 0

  for (const { weapon, rarity, tunes, attachments, tags, mag, ammo, x, y, z } of saved.ground) {
    const runtime = weapons.createInstance(weapon, { rarityIdx: rarity })
    // A weapon found again keeps what was put into it.
    runtime.tunes = { ...(tunes ?? {}) }
    runtime.attachments = { ...(attachments ?? {}) }
    runtime.tags = { ...(tags ?? {}) }
    runtime.magSize = runtime.magazine([])
    runtime.mag = mag ?? Infinity
    runtime.ammo = ammo ?? Infinity
    ground.add(runtime, x, y, z)
  }
}
