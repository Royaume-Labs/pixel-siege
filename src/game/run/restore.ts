/*
 * The one way a kept run is put back. A save, kept by the browser, says the
 * run of its player whole; a checkpoint, kept by the server, says the run of
 * the squad as its host published it. Each is read here into what the game
 * has, and the same hands then set the wave, the zombies, the chests, the
 * weapons on the ground and the doors again, on the map it was kept on or
 * from a safe stand on another.
 */
import type { SavedChest, SavedGroundWeapon, SavedProgression, SavedRun } from "@/shared/types/saved-run"
import type { Game } from "@/game/core/game"
import type { Vector3Like } from "@/game/entities/entity"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { chestStyle } from "@/game/data/loot-models"
import type { Checkpoint, CheckpointRun } from "@/game/systems/multiplayer/checkpoint"
import { LootContainer } from "@/game/systems/progression/loot-container"
import type { Chest, Pickup } from "@/game/systems/progression/loot-system"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { WeaponRuntime } from "@/game/weapons/weapon-runtime"
import { weaponBack } from "@/game/weapons/weapon-save"

/** A zombie a kept run says stands, and how its row is read once it stands again. */
export interface KeptEnemy {
  id: number
  kind: string
  at: Vector3Like
  read(enemy: Enemy): void
}

/** A weapon a kept run says lies on the ground; `null` for one the game no longer has. */
export interface KeptGround {
  weapon: WeaponRuntime | null
  x: number
  y: number
  z: number
}

/** The world of a kept run, read into what the game has. */
export interface KeptWorld {
  progression: SavedProgression
  kills: number
  /** The doors, gates and panes as they stand; absent where nothing moves. */
  fixtures?: string
  enemies: readonly KeptEnemy[]
  chests: readonly Chest[]
  pickups: readonly Pickup[]
  ground: readonly KeptGround[]
}

/** A save of the browser: whole, and what the game no longer has is left out. */
export const fromSave = (weapons: WeaponRegistry, saved: SavedRun, kills: number): KeptWorld => ({
  progression: saved.progression,
  kills,
  fixtures: saved.fixtures,
  enemies: saved.enemies.map((row) => ({
    id: row.id,
    kind: row.kind,
    at: { x: row.x, y: row.y, z: row.z },
    read: (enemy) => enemy.restore(row),
  })),
  chests: saved.chests.map((chest) => chestBack(weapons, chest)),
  pickups: saved.pickups.map((pickup) => ({ ...pickup })),
  ground: groundBack(weapons, saved.ground),
})

/**
 * A checkpoint of the server: as its host published it, rounded to the
 * centimetre, and a chest caught opening is done with, for who opened it
 * cannot be paid from here.
 */
export const fromCheckpoint = (weapons: WeaponRegistry, saved: Checkpoint): KeptWorld => ({
  progression: saved.progression,
  kills: saved.kills,
  fixtures: saved.fixtures,
  enemies: saved.enemies.map((row) => ({
    id: row.id,
    kind: String(row.kind),
    at: { x: Number(row.x), y: Number(row.y), z: Number(row.z) },
    read: (enemy) => {
      enemy.follow(row)
      enemy.speed = row.speed
      enemy.summonedBy = row.summonedBy || null
    },
  })),
  chests: saved.chests.map(({ state, ...chest }) => ({ ...chest, style: chestStyle(chest.style), container: publishedChest(state) })),
  pickups: saved.pickups,
  ground: groundBack(weapons, saved.ground),
})

/** The weapons lying on the ground, as a save or a checkpoint keeps them. */
const groundBack = (weapons: WeaponRegistry, ground: readonly SavedGroundWeapon[]): KeptGround[] =>
  ground.map(({ x, y, z, ...weapon }) => ({ weapon: weaponBack(weapons, weapon), x, y, z }))

/** The chest of a save, its clock where it stood: one caught opening goes on opening, and a weapon the game no longer has gives way to ammunition. */
const chestBack = (weapons: WeaponRegistry, { style, content, ...kept }: SavedChest): Chest => {
  const container = new LootContainer(LOOT_CONTAINERS.chest)
  container.restore(kept)
  return {
    ...kept,
    content: { ...(content.weaponId && !weapons.has(content.weaponId) ? { type: "ammo" } : content) },
    style: chestStyle(style),
    container,
  }
}

/** The chest as the host published it: shut, or done with. */
const publishedChest = (state: string): LootContainer => {
  const container = new LootContainer(LOOT_CONTAINERS.chest)
  container.state = state === "closed" ? "closed" : "emptied"
  return container
}

/** Put the world of a kept run back as it was left: the wave, the doors, the zombies, the kills, the chests, the weapons on the ground. */
export const restoreRun = (run: CheckpointRun, kept: KeptWorld) => {
  const { progression, enemies, loot, ground, fixtures } = run
  progression.restore(kept.progression)
  fixtures?.restore(kept.fixtures)

  for (const enemy of [...enemies.enemies]) enemies.release(enemy)

  enemies.kills = kept.kills
  // A kind the game no longer has is left out.
  const known = new Set(enemies.registry.ids())
  const wave = kept.progression.wave || 1

  for (const { id, kind, at, read } of kept.enemies) {
    if (known.has(kind)) read(enemies.adopt(id, kind, at, wave))
  }

  loot.restore([...kept.chests], [...kept.pickups])
  putGroundBack(ground, kept.ground)
}

/**
 * A kept run on a map that no longer holds its ground, or on another version
 * of it: the wave and the kills go on, and nothing of the old ground does.
 * The chests are this map's, laid again for `players`; the ground starts
 * empty; the doors are as the map was built.
 *
 * @returns The kinds of the zombies that stood, to come up again around the player.
 */
export const restoreRunElsewhere = (run: CheckpointRun, kept: KeptWorld, players: number): readonly string[] => {
  const { progression, enemies, loot, ground, fixtures } = run
  progression.restore(kept.progression)

  for (const enemy of [...enemies.enemies]) enemies.release(enemy)

  enemies.kills = kept.kills
  loot.restore([], [])
  loot.placeChests(players)
  putGroundBack(ground, [])
  fixtures?.restore(undefined)
  return kept.enemies.map(({ kind }) => kind)
}

/** The parts of the game a kept run is read from and written to. */
export const runPartsOf = (game: Game): CheckpointRun => ({
  progression: game.progression!,
  enemies: game.enemySystem!,
  loot: game.loot!,
  ground: game.groundWeapons,
  weapons: game.weaponRegistry,
  fixtures: game.fixtures,
})

const putGroundBack = (ground: CheckpointRun["ground"], kept: readonly KeptGround[]) => {
  if (!ground) return

  ground.items.length = 0

  for (const { weapon, x, y, z } of kept) {
    if (weapon) ground.add(weapon, x, y, z)
  }
}
