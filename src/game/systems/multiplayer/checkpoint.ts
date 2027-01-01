/*
 * The state of an online run, kept by the server: the run freezes on it once
 * everybody left, and a player who takes over as host goes on from it
 * (`run/restore.ts`).
 */
import type { SavedGroundWeapon, SavedMap, SavedProgression } from "@/shared/types/saved-run"
import type { SavedKit } from "@/shared/types/saved-game"
import type { Player } from "@/game/entities/player/player"
import type { Row } from "@/game/net/world-delta"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { GroundWeaponSystem } from "@/game/systems/ground-weapon-system"
import type { Chest, LootSystem, Pickup } from "@/game/systems/progression/loot-system"
import type { ProgressionSystem } from "@/game/systems/progression/progression-system"
import { kitOf, sentKit } from "@/game/systems/multiplayer/kit"
import { enemyRow, round } from "@/game/systems/multiplayer/rows"
import { savedWeapon } from "@/game/weapons/weapon-save"
import type { FixturesSystem } from "@/game/systems/world/fixtures-system"
import { isStagedBoss } from "@/game/entities/enemy/staged-boss"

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

/** A zombie as the host published it, and what going on from it needs besides: its number, its pace, who called it and the guard of a king. */
export type KeptRow = Row & {
  id: number
  speed: number
  summonedBy: number
  guardT: number
}

export interface Checkpoint {
  difficulty: string
  progression: SavedProgression
  kills: number
  /** Whether the whole squad sat in its pause menu: the list of the games says so. */
  paused?: boolean
  /** The map the run stands on, and its version: a checkpoint kept on another one is taken up from a safe place. */
  map?: SavedMap
  /** The doors, gates and panes as they stand, in the map's own words. */
  fixtures?: string
  enemies: KeptRow[]
  /** A chest as it stands: shut, or done with. */
  chests: (Omit<Chest, "container" | "claim"> & { state: string })[]
  pickups: Pickup[]
  ground: SavedGroundWeapon[]
  /** By seat, those who left included. */
  players: [number, Parked][]
}

/** The parts of a run a checkpoint reads, and a kept run writes. */
export interface CheckpointRun {
  progression: ProgressionSystem
  enemies: EnemySystem
  loot: LootSystem
  ground: GroundWeaponSystem | null
  weapons: WeaponRegistry
  /** What moves in the buildings of the map; absent where nothing does. */
  fixtures?: Pick<FixturesSystem, "state" | "restore"> | null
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
  // Standing on the ground they are set on, not falling from wherever they were.
  player.vy = 0
  player.movement.onGround = true
}

export const captureRun = (run: CheckpointRun, difficulty: string, players: [number, Parked][], map?: SavedMap): Checkpoint => {
  const { progression, enemies, loot, ground, fixtures } = run
  return {
    difficulty,
    progression: progression.save(),
    kills: enemies.kills,
    ...(map && { map }),
    ...(fixtures && { fixtures: fixtures.state() }),
    enemies: enemies.enemies
      .filter((enemy) => enemy.alive)
      .map((enemy) => ({
        ...enemyRow(enemy),
        id: enemy.id,
        speed: enemy.speed,
        summonedBy: enemy.summonedBy ?? 0,
        guardT: isStagedBoss(enemy) ? round(Math.max(0, enemy.guardT)) : 0,
      })),
    chests: loot.chests.map(({ id, x, z, content, style, container }) => ({ id, x, z, content, style, state: container.state })),
    pickups: loot.pickups.map((pickup) => ({ ...pickup })),
    ground: (ground?.items ?? []).map(({ runtime, x, y, z }) => ({ ...savedWeapon(runtime), x, y, z })),
    players,
  }
}
