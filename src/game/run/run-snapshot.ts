/*
 * A run kept whole by the browser: the player, the wave, the world and the
 * draws to come, as a resumed game puts them all back (`run/restore.ts`). A
 * run kept on another map, or on another version of it, keeps what the player
 * earned and takes a fresh stand on the map of the day: nothing of the old
 * ground is trusted.
 */
import type { Game } from "@/game/core/game"
import { chestStyle } from "@/game/data/loot-models"
import { WAVES } from "@/game/data/waves"
import { PLAYER_DIMENSIONS } from "@/game/entities/player/player-state"
import type { Player } from "@/game/entities/player/player"
import { savedWeapon } from "@/game/weapons/weapon-save"
import { round } from "@/shared/utils/math"
import type { SavedRun } from "@/shared/types/saved-run"
import { randomSpotInSight } from "@/game/world/spot-in-sight"
import { isBoss, isKingWave } from "@/game/data/boss"
import { fromSave, restoreRun, restoreRunElsewhere, runPartsOf } from "@/game/run/restore"
import type { MapDefinition } from "@/game/world/map-definition"
import type { Point } from "@/game/world/world-constants"

/** The run as it stands, whole, to be resumed from it later. */
export const snapshotOf = (game: Game): SavedRun => {
  const { player, progression, enemySystem, loot, groundWeapons, rng, streams, shop, chances } = game
  const voting = progression!.phase === "choosing"
  const map = game.world.map

  return {
    time: game.time,
    hurt: game.hurtCount,
    ownKills: game.ownKills,
    nightVision: game.nightVision,
    deadTimer: game.deadTimer,
    ...(map && {
      map: { id: map.id, version: map.version },
    }),
    ...(game.fixtures && { fixtures: game.fixtures.state() }),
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

/** Whether a kept run was played on the map the world holds: another map, or another version of it, is taken up from a safe place. */
export const fitsTheMap = (map: MapDefinition | null, kept: SavedRun["map"] | undefined): boolean =>
  map !== null && kept !== undefined && kept.id === map.id && kept.version === map.version

/** Put the player, the wave, the world and the draws of `saved` back in the run, as they were left; `kills` is the squad's, kept in the envelope of the save. */
export const takeUpRun = (game: Game, saved: SavedRun, kills: number) => {
  game.time = saved.time
  game.hurtCount = saved.hurt
  game.ownKills = saved.ownKills
  game.nightVision = saved.nightVision
  game.deadTimer = saved.deadTimer
  game.player!.restore(saved.player)
  restoreRun(runPartsOf(game), fromSave(game.weaponRegistry, saved, kills))
  game.shop.restore(saved.shop, saved.stations)
  game.chances.restore(saved.chances)
  // Last: the zombies put back came up as spawns do, and drew as they came.
  takeUpDraws(game, saved)
}

/**
 * A run kept on another map, or on another version of it: the wave, the score,
 * the kills, the mods, the tunes, the kit and its attachments are kept, and
 * nothing of the old ground is. The player stands on safe ground of this map,
 * the chests are laid again, the stations and the ground loot start over, and
 * the zombies of the wave come up around the player.
 */
export const takeUpOnAnotherMap = (game: Game, saved: SavedRun, at: Readonly<Point>, kills: number) => {
  game.time = saved.time
  game.hurtCount = saved.hurt
  game.ownKills = saved.ownKills
  game.nightVision = saved.nightVision
  game.deadTimer = saved.deadTimer
  game.player!.restore({ ...saved.player, x: at.x, y: game.world.heightAt(at.x, at.z), z: at.z, vy: 0 })
  const kinds = restoreRunElsewhere(runPartsOf(game), fromSave(game.weaponRegistry, saved, kills), 1 + (game.link?.others.length ?? 0))
  game.shop.restore(saved.shop, [])
  game.chances.restore(saved.chances)
  takeUpDraws(game, saved)
  respawnWave(game, kinds)
}

/** Where each draw of the run stands again, so that it goes on with the same ones. */
const takeUpDraws = (game: Game, saved: SavedRun) => {
  game.rng!.state = saved.random.combat
  game.streams!.enemies.state = saved.random.enemies
  game.streams!.waves.state = saved.random.waves
  game.streams!.loot.state = saved.random.loot
}

/**
 * Where a player is set down rather than where they fell: inside the walls
 * once a wave is on or the gate is shut, at the arrival before.
 */
export const safeStandOf = (game: Game, phase: string): Readonly<Point> => {
  const map = game.world.map
  const shut = Boolean(map?.fixtures && !map.fixtures.entranceOpen)

  return (phase !== "idle" || shut) && map ? map.resumeInside : game.world.spawn
}

/**
 * Sets `player` down inside the walls, on their feet: where nobody is left
 * outside the shut gate. Several are set side by side, `rank` by `rank`.
 */
export const standInside = (game: Game, player: Player, rank = 0) => {
  const inside = game.world.map?.resumeInside ?? game.world.spawn
  const { position } = player
  let { x, z } = inside

  for (let step = 0; step < rank; step++) {
    x = inside.x + Math.cos(step * 2.4) * (rank * 0.9)
    z = inside.z + Math.sin(step * 2.4) * (rank * 0.9)

    if (!game.world.collideCircle({ x, z }, 0.4, game.world.heightAt(x, z), 2).hit) break
  }

  position.x = x
  position.z = z
  position.y = game.world.heightAt(x, z)
  // Standing on the ground they are set on, not falling from wherever they were.
  player.vy = 0
  player.movement.onGround = true
}

/** The zombies of a wave brought back on fresh ground: the bosses of the king's wave on their seats again, the others up around the player. */
export const respawnWave = (game: Game, kinds: readonly string[]) => {
  const { enemySystem, player, progression } = game
  const { position } = player!
  const wave = progression!.wave || 1

  if (isKingWave(wave) && kinds.some(isBoss)) progression!.enthrone()

  const known = new Set(enemySystem!.registry.ids())
  let brought = 0

  for (const kind of kinds) {
    if (isBoss(kind) || !known.has(kind) || brought === WAVES.liveCap) continue

    const spot = randomSpotInSight(
      game.world,
      () => game.streams!.enemies.next(),
      position,
      position.y + PLAYER_DIMENSIONS.eyeHeight,
      WAVES.spawnDistance,
      WAVES.sightAttempts,
    )

    if (!spot) continue

    enemySystem!.spawn(kind, spot, wave)
    brought++
  }
}
