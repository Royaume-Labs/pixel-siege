/* Builds the systems of a run, in the order they depend on each other. */
import type { Game } from '../core/game.ts'
import { hashSeed, SeededRandom } from '../core/rng.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'
import { CombatSystem } from '../systems/combat/combat-system.ts'
import { ExplosionSystem } from '../systems/combat/explosion-system.ts'
import { ProjectileSystem } from '../systems/combat/projectile-system.ts'
import { EnemySystem } from '../systems/enemies/enemy-system.ts'
import type { Player } from '../entities/player/player.ts'
import { PlayerMovementSystem } from '../systems/player/player-movement-system.ts'
import { LootSystem } from '../systems/progression/loot-system.ts'
import { ProgressionSystem } from '../systems/progression/progression-system.ts'

/** The player must exist, with the weapons of the run. */
export function createRunSystems(game: Game, seed: string) {
  game.movementSystem = new PlayerMovementSystem({
    player: game.player!,
    input: game.input,
    physics: game.physics,
    events: game.events,
    bodies: () => game.enemySystem?.enemies ?? [],
  })
  createCombatSystems(game, seed)
  createProgression(game, seed)
  registerInteractions(game)
}

/**
 * Build the run-scoped combat stack. Order matters: the explosion
 * and projectile systems are created first so the combat system can route
 * every payload to its owner, and the projectile system resolves impacts
 * through the combat system.
 */
/** The local player and the stand-ins, refilled at each call: the systems read it within a frame. */
function squadOf(game: Game) {
  const squad: Player[] = []

  return () => {
    const { player } = game
    squad.length = 0

    if (player) {
      squad.push(player)
      const others = game.link?.others

      if (others) for (const other of others) squad.push(other)
    }

    return squad
  }
}

function createCombatSystems(game: Game, seed: string) {
  const events = game.events
  const squad = squadOf(game)
  game.explosionSystem = new ExplosionSystem({
    events,
    getEnemies: () => game.enemySystem?.enemies ?? [],
    getPlayer: () => game.player,
  })
  game.projectileSystem = new ProjectileSystem({
    events,
    world: game.world,
    getEnemyViews: () => game.combatSystem?.collectEnemyViews() ?? [],
    onImpact: (projectile, record) => game.combatSystem?.handleProjectileImpact(projectile, record),
    onSpawn: (round) => {
      // What it hits and how much it hurts stay on this machine.
      const { definitionId: _definition, weaponId, source: _source, payloads: _payloads, ...path } = round
      game.link?.act({
        type: 'round',
        round: { ...path, weaponId: weaponId ?? undefined },
      })
    },
  })
  game.ghostRounds = new ProjectileSystem({
    world: game.world,
    getEnemyViews: () => game.combatSystem?.collectEnemyViews() ?? [],
  })
  game.combatSystem = new CombatSystem({
    player: game.player!,
    input: game.input,
    world: game.world,
    registry: game.weaponRegistry,
    events,
    explosions: game.explosionSystem,
    projectiles: game.projectileSystem,
    getEnemies: () => game.enemySystem?.enemies ?? [],
    random: () => game.rng!.next(),
  })
  // Its own stream: enemies never shift the weapon draws of a seed.
  const enemyRng = new SeededRandom(hashSeed(`enemy:${seed}`))
  game.enemySystem = new EnemySystem({
    events,
    world: game.world,
    getPlayer: () => game.player,
    getPlayers: squad,
    random: () => enemyRng.next(),
    difficulty: game.difficulty,
  })
}

function createProgression(game: Game, seed: string) {
  const { difficulty } = game
  const squad = squadOf(game)
  const waveRng = new SeededRandom(hashSeed(`waves:${seed}`))
  const lootRng = new SeededRandom(hashSeed(`loot:${seed}`))
  const progression = new ProgressionSystem({
    events: game.events,
    world: game.world,
    enemies: game.enemySystem!,
    getPlayer: () => game.player,
    getTarget: () => game.link?.others.find(({ alive }) => alive) ?? null,
    getPlayers: squad,
    playerCount: () => 1 + (game.link?.others.length ?? 0),
    difficulty,
    random: () => waveRng.next(),
  })
  game.progression = progression
  game.loot = new LootSystem({
    events: game.events,
    world: game.world,
    difficulty,
    random: () => lootRng.next(),
    // Every chest model has its opening clip.
    hasAnimation: () => true,
    wave: () => progression.wave,
    context: () =>
      game.player && {
        player: game.player,
        weapons: game.weaponRegistry,
        ammoFactor: difficulty.startAmmo,
        addScore: (points) => progression.addScore(points),
        drop: (weapon) => {
          const { x, y, z } = game.player!.position
          game.groundWeapons?.add(weapon, x, y, z)
        },
      },
  })
}

/** What keys open what: the stations have their own, apart from picking up. */
function registerInteractions(game: Game) {
  game.interaction.register?.('station', {
    action: INPUT_ACTIONS.USE_STATION,
    enabled: ({ player }) => Boolean(game.shop.stations.near(player.position, player.yaw)),
    interact: ({ player }) => {
      const station = game.shop.stations.near(player.position, player.yaw)

      if (!station) return false

      game.views.stations?.use(station.kind)
      game.openShop()
      return true
    },
  })
  game.interaction.register?.('loot-chest', {
    enabled: ({ player }) => Boolean(game.loot?.chestNear(player.position, player.yaw)),
    interact: ({ player }) => {
      const chest = game.loot?.chestNear(player.position, player.yaw)
      return chest ? game.loot!.open(chest) : false
    },
  })
}

export function disposeRunSystems(game: Game) {
  game.interaction.unregister?.('station')
  game.interaction.unregister?.('loot-chest')
  game.combatSystem?.dispose()
  game.combatSystem = null
  game.projectileSystem?.dispose()
  game.projectileSystem = null
  game.ghostRounds?.dispose()
  game.ghostRounds = null
  game.explosionSystem?.dispose()
  game.explosionSystem = null
  game.loot?.dispose()
  game.loot = null
  game.progression?.dispose()
  game.progression = null
  game.enemySystem?.dispose()
  game.enemySystem = null
  game.movementSystem?.dispose()
  game.movementSystem = null
}
