/*
 * A run kept whole: the player, the wave, the world and the draws to come, as
 * a resumed game puts them all back.
 */
import type { Game } from "@/game/core/game"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { chestStyle } from "@/game/data/loot-models"
import type { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { LootContainer } from "@/game/systems/progression/loot-container"
import type { Chest } from "@/game/systems/progression/loot-system"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import { savedWeapon, weaponBack } from "@/game/weapons/weapon-save"
import { round } from "@/shared/utils/math"
import type { SavedChest, SavedRun } from "@/shared/types/saved-run"

/** The run as it stands, whole, to be resumed from it later. */
export const snapshotOf = (game: Game): SavedRun => {
  const { player, progression, enemySystem, loot, groundWeapons, rng, streams, shop, chances } = game
  const voting = progression!.phase === "choosing"

  return {
    time: game.time,
    hurt: game.hurtCount,
    ownKills: game.ownKills,
    nightVision: game.nightVision,
    deadTimer: game.deadTimer,
    player: player!.save(),
    progression: {
      ...progression!.save(),
      // The mods on offer are kept: quitting on them finds the same ones.
      ...(voting && { offer: progression!.offer.map(({ id }) => id), choiceLeft: progression!.choiceLeft }),
    },
    enemies: enemySystem!.enemies.filter((enemy) => enemy.alive).map((enemy) => enemy.save()),
    // The chests are two hundred and never move: centimetres keep the save half its weight.
    chests: loot!.chests.map(({ id, x, z, style, content, container }) => ({
      id,
      x: round(x),
      z: round(z),
      style: chestStyle(style),
      content: { ...content },
      ...container.save(),
    })),
    pickups: loot!.pickups.map(({ id, kind, x, y, z, vx, vy, vz, life, grounded }) => ({ id, kind, x, y, z, vx, vy, vz, life, grounded })),
    ground: (groundWeapons?.items ?? []).map(({ runtime, x, y, z }) => ({ ...savedWeapon(runtime), x, y, z })),
    stations: shop.stations.stations.map(({ kind, x, y, z, yaw }) => ({ kind, x, y, z, yaw })),
    shop: shop.save(),
    chances: chances.save(),
    random: { combat: rng!.state, enemies: streams!.enemies.state, waves: streams!.waves.state, loot: streams!.loot.state },
  }
}

/** Put the player, the wave, the world and the draws of `saved` back in the run, as they were left. */
export const takeUpRun = (game: Game, saved: SavedRun) => {
  const { player, progression, enemySystem, loot, groundWeapons, weaponRegistry, rng, streams, shop, chances } = game

  game.time = saved.time
  game.hurtCount = saved.hurt
  game.ownKills = saved.ownKills
  game.nightVision = saved.nightVision
  game.deadTimer = saved.deadTimer
  player!.restore(saved.player)
  progression!.restore(saved.progression)
  takeUpEnemies(enemySystem!, saved)
  loot!.restore(
    saved.chests.map((chest) => chestBack(weaponRegistry, chest)),
    saved.pickups.map((pickup) => ({ ...pickup })),
  )

  if (groundWeapons) {
    groundWeapons.items.length = 0

    for (const { x, y, z, ...weapon } of saved.ground) {
      const back = weaponBack(weaponRegistry, weapon)

      if (back) groundWeapons.add(back, x, y, z)
    }
  }

  shop.restore(saved.shop, saved.stations)
  chances.restore(saved.chances)
  // Last: the zombies put back came up as spawns do, and drew as they came.
  rng!.state = saved.random.combat
  streams!.enemies.state = saved.random.enemies
  streams!.waves.state = saved.random.waves
  streams!.loot.state = saved.random.loot
}

const takeUpEnemies = (enemies: EnemySystem, saved: SavedRun) => {
  for (const enemy of [...enemies.enemies]) enemies.release(enemy)

  const known = new Set(enemies.registry.ids())
  const wave = saved.progression.wave || 1

  for (const row of saved.enemies) {
    // A kind the game no longer has is left out.
    if (known.has(row.kind)) enemies.adopt(row.id, row.kind, { x: row.x, y: row.y, z: row.z }, wave).restore(row)
  }
}

/** The chest of a save, its clock where it stood: one caught opening goes on opening, and a weapon the game no longer has gives way to ammunition. */
const chestBack = (registry: WeaponRegistry, { style, content, ...kept }: SavedChest): Chest => {
  const container = new LootContainer(LOOT_CONTAINERS.chest)
  container.restore(kept)
  return {
    ...kept,
    content: { ...(content.weaponId && !registry.has(content.weaponId) ? { type: "ammo" } : content) },
    style: chestStyle(style),
    container,
  }
}
