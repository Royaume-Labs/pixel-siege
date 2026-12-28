/* What the interface is told of the run, a few times a second. */
import type { HudBoss, HudProgress, HudUpdate } from "@/shared/types/hud"
import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import { RESPAWN_SECONDS } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { BOSS } from "@/game/data/boss"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { MOD_RARITIES, MODS, type ModDefinition } from "@/game/data/mods"
import { SIDEARMS } from "@/game/data/sidearms"
import { WAVES } from "@/game/data/waves"
import { WEAPONS } from "@/game/data/weapons"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { hasMod, modLevel } from "@/game/weapons/weapon-modifiers"
import { KingZombie } from "@/game/entities/enemy/zombies/index"
import { minimapAround, minimapPoints, wholeMap } from "@/game/world/hud-minimap"
import { watchedPlayer } from "@/game/run/revival"
import { stationHud } from "@/game/run/station-hud"

const bestOf = (measure: (weapon: (typeof WEAPONS)[number]) => number) => Math.max(...WEAPONS.map(measure).filter(Number.isFinite))

const WEAPON_MEASURES = (
  [
    ["Dégâts", (w) => w.dmg * Math.max(1, w.pellets)],
    ["Cadence", (w) => 1 / w.cd],
    ["Chargeur", (w) => w.mag],
    ["Recul", (w) => w.recoil],
    ["Dispersion", (w) => w.spread],
    ["Rechargement", (w) => w.reload],
  ] satisfies [string, (weapon: (typeof WEAPONS)[number]) => number][]
).map(([label, measure]) => ({ label, measure, best: bestOf(measure) }))

/** Bars of the inventory: each characteristic against the whole arsenal. */
function weaponStats(id: string) {
  const weapon = WEAPONS.find((entry) => entry.id === id)!
  return WEAPON_MEASURES.map(({ label, measure, best }) => ({ label, value: Math.min(1, measure(weapon) / best || 0) }))
}

const isBoss = (enemy: Enemy): enemy is KingZombie =>
  // Nothing is shown of the king before he stands up.
  enemy instanceof KingZombie && !enemy.dormant

function describeBoss(boss: KingZombie | undefined): HudBoss | null {
  if (!boss) return null

  return {
    kind: boss.kind,
    name: boss.definition.label,
    health: Math.ceil(boss.hp),
    maxHealth: Math.ceil(boss.maxHp),
    stage: boss.stage + 1,
    stages: BOSS.stages.length,
    guarded: boss.guardT > 0,
  }
}

export function hudReport(game: Game): HudUpdate {
  const player = game.player!
  const { x, z } = player.position
  const degrees = (-player.yaw * 180) / Math.PI
  const pickup = game.groundWeapons?.nearest(player.position, player.yaw)
  return {
    scope: game.views.scope,
    drop: game.arrival.hud(),
    nightVision: game.nightVision,
    pickup: pickup ? WEAPONS.find(({ id }) => id === pickup.runtime.id)!.name : null,
    dashCooldown: player.movement.dashCd,
    fps: game.loop.fps ?? 0,
    run: runHud(game),
    chestInReach: Boolean(game.loot?.chestNear(player.position, player.yaw)),
    credits: game.shop.balance,
    supplies: game.world.kingdom ? { ...player.supplies } : null,
    station: stationHud(game, player),
    life: {
      winds: player.winds,
      reviveIn: player.alive || player.out ? null : Math.max(0, RESPAWN_SECONDS - game.deadTimer),
      out: player.out,
      watching: watchedPlayer(game) !== player,
      offer: game.chances.offer && {
        seconds: Math.max(0, Math.ceil(game.chances.offer.left)),
        price: game.chances.offer.price,
        paying: game.chances.offer.paying,
      },
    },
    swaps: Boolean(pickup && player.weaponry.weapons[SIDEARMS.has(pickup.runtime.id) ? SIDE_SLOT : MAIN_SLOT]),
    minimap: minimapAround(game.world, player.position),
    wholeMap: game.mapOpen
      ? wholeMap(
          game.world,
          player.position,
          degrees,
          game.link?.others.map((other) => other.position) ?? [],
          (game.enemySystem?.enemies.filter((enemy) => enemy.alive) ?? []).map(({ kind, position }) => ({ kind, ...position })),
          [...(game.loot?.chests.filter((chest) => chest.container.state === "closed") ?? []), ...game.shop.stations.stations].map((at) => ({
            ...at,
            content: "content" in at ? at.content.type : "supply",
          })),
        )
      : null,
    position: { x: Math.round(x), z: Math.round(z) },
    heading: ((degrees % 360) + 360) % 360,
    health: { current: Math.ceil(player.hp), max: player.maxHp },
    guard: Math.ceil(player.guard),
    stamina: { current: Math.ceil(player.movement.stamina), max: player.movement.config.staminaMax },
    hurt: game.hurtCount,
    dead: !player.alive,
    weapons: {
      activeSlot: player.weaponry.curW,
      items: player.weaponry.weapons.map((weapon) => {
        if (!weapon) return null

        const { name, type } = WEAPONS.find(({ id }) => id === weapon.id)!
        // The melee weapon has no ammunition counter.
        const counted = weapon.mag !== Infinity
        return {
          name,
          type,
          model: KINGDOM_ARMS[weapon.id]?.model ?? weapon.id,
          stats: weaponStats(weapon.id),
          rarity: { name: weapon.rarity.name, color: weapon.rarity.css },
          magazine: counted ? weapon.mag : undefined,
          reserve: counted ? weapon.ammo : undefined,
        }
      }),
    },
    mapLimit: Math.floor(game.world.halfExtent),
  }
}

function runHud(game: Game): HudProgress | null {
  const { progression, enemySystem, loot, player } = game

  if (!progression || progression.phase === "idle") return null

  const describe = ({ id, name, desc, col, rarity }: ModDefinition, level: number) => ({
    id,
    name,
    desc,
    col,
    rarity: { name: MOD_RARITIES[rarity].name, color: MOD_RARITIES[rarity].css },
    level,
    levels: MOD_RARITIES[rarity].levels,
  })
  const enemies = enemySystem!.enemies.filter((enemy) => enemy.alive)

  const vote =
    game.link && progression.phase === "choosing"
      ? {
          tally: progression.tally,
          voted: progression.voted,
          voters: progression.voters,
          players: 1 + game.link.others.length,
          seconds: Math.max(0, Math.ceil(progression.choiceLeft)),
        }
      : null
  return {
    wave: progression.wave,
    waveCount: WAVES.total,
    score: progression.score,
    kills: enemySystem!.kills,
    ownKills: game.ownKills,
    remaining: progression.pending + enemies.length,
    difficulty: game.difficulty.label,
    seed: game.seed,
    victory: progression.phase === "completed",
    mods: MODS.filter(({ id }) => hasMod(player!.mods, id)).map((mod) => describe(mod, modLevel(player!.mods, mod.id))),
    offer: progression.offer.map((mod) => describe(mod, progression.offerLevel(mod.id))),
    vote,
    notice: game.notice?.text ?? null,
    announcement: game.announcement && { wave: game.announcement.wave, total: game.announcement.total, headline: game.announcement.headline },
    breakSeconds: progression.phase === "break" ? Math.ceil(progression.breakLeft) : null,
    boss: describeBoss(enemies.find(isBoss)),
    chests: [
      ...minimapPoints(
        loot!.chests.filter((chest) => chest.container.state === "closed"),
        player!.position,
      ).map(({ point, x, y }) => ({ x, y, content: point.content.type === "weapon" ? ("weapon" as const) : ("supply" as const) })),
      ...minimapPoints(game.shop.stations.stations, player!.position).map(({ x, y }) => ({ x, y, content: "supply" as const })),
    ],
    enemies: minimapPoints(
      enemies.map(({ kind, position }) => ({ kind, ...position })),
      player!.position,
    ).map(({ point, x, y }) => ({ x, y, type: point.kind })),
  }
}
