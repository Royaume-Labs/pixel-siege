/* Builds the systems of a run, in the order they depend on each other. */
import type { Game } from "@/game/core/game"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { CombatSystem } from "@/game/systems/combat/combat-system"
import { ExplosionSystem } from "@/game/systems/combat/explosion-system"
import { ProjectileSystem } from "@/game/systems/combat/projectile-system"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import type { Player } from "@/game/entities/player/player"
import { PlayerMovementSystem } from "@/game/systems/player/player-movement-system"
import { LootSystem } from "@/game/systems/progression/loot-system"
import { ProgressionSystem } from "@/game/systems/progression/progression-system"
import { FixturesSystem } from "@/game/systems/world/fixtures-system"

/** The draws of a run outside combat, a stream each: the enemies, the waves and the loot never shift one another. */
export interface RunStreams {
  enemies: SeededRandom
  waves: SeededRandom
  loot: SeededRandom
}

const streamsOf = (seed: string): RunStreams => ({
  enemies: new SeededRandom(hashSeed(`enemy:${seed}`)),
  waves: new SeededRandom(hashSeed(`waves:${seed}`)),
  loot: new SeededRandom(hashSeed(`loot:${seed}`)),
})

/** The player must exist, with the weapons of the run. */
export const createRunSystems = (game: Game, seed: string) => {
  game.streams = streamsOf(seed)
  game.movementSystem = new PlayerMovementSystem({
    player: game.player!,
    input: game.input,
    physics: game.physics,
    events: game.events,
    bodies: () => game.enemySystem?.enemies ?? [],
  })
  const fixtures = game.world.map?.fixtures
  game.fixtures = fixtures ? new FixturesSystem(game, fixtures) : null
  createCombatSystems(game)
  createProgression(game)
  registerInteractions(game)
}

/**
 * Build the run-scoped combat stack. Order matters: the explosion
 * and projectile systems are created first so the combat system can route
 * every payload to its owner, and the projectile system resolves impacts
 * through the combat system.
 */
/** The local player and the stand-ins, refilled at each call: the systems read it within a frame. */
const squadOf = (game: Game) => {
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

const createCombatSystems = (game: Game) => {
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
        type: "round",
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
  game.enemySystem = new EnemySystem({
    events,
    world: game.world,
    getPlayer: () => game.player,
    getPlayers: squad,
    random: () => game.streams!.enemies.next(),
    difficulty: game.difficulty,
    // A zombie that walks into a door pushes it open.
    pushDoor: (x, z) => game.fixtures?.push(x, z),
  })
}

const createProgression = (game: Game) => {
  const { difficulty } = game
  const squad = squadOf(game)
  const progression = new ProgressionSystem({
    events: game.events,
    world: game.world,
    enemies: game.enemySystem!,
    getPlayer: () => game.player,
    getTarget: () => game.link?.others.find(({ alive }) => alive) ?? null,
    getPlayers: squad,
    playerCount: () => 1 + (game.link?.others.length ?? 0),
    difficulty,
    random: () => game.streams!.waves.next(),
    unlockedMods: game.runUnlocks.mods,
  })
  game.progression = progression
  game.loot = new LootSystem({
    events: game.events,
    world: game.world,
    difficulty,
    random: () => game.streams!.loot.next(),
    unlockedWeapons: game.runUnlocks.weapons,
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
const registerInteractions = (game: Game) => {
  const stationNear = (player: Player) => (game.shop.calling ? null : game.shop.stations.near(player.position, player.yaw))

  game.interaction.register("station", {
    action: INPUT_ACTIONS.USE_STATION,
    enabled: ({ player }) => Boolean(stationNear(player)),
    interact: ({ player }) => {
      const station = stationNear(player)

      if (!station) return false

      game.views.stations?.use(station.kind)
      game.openShop()
      return true
    },
  })
  game.interaction.register("loot-chest", {
    enabled: ({ player }) => Boolean(game.loot?.chestNear(player.position, player.yaw)),
    interact: ({ player }) => {
      const chest = game.loot?.chestNear(player.position, player.yaw)
      return chest ? game.loot!.open(chest) : false
    },
  })
  game.interaction.register("fixture", {
    enabled: ({ player }) => Boolean(game.fixtures?.prompt(player)),
    interact: ({ player }) => game.fixtures?.use(player) ?? false,
  })
}

export const disposeRunSystems = (game: Game) => {
  game.interaction.unregister("station")
  game.interaction.unregister("loot-chest")
  game.interaction.unregister("fixture")
  game.fixtures?.dispose()
  game.fixtures = null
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
