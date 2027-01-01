/* What the interface is told of the run, a few times a second. */
import type { HudBlip, HudBoss, HudPlayer, HudProgress, HudUpdate } from "@/shared/types/hud"
import { seatOf } from "@/game/net/seats"
import { MAIN_SLOT, SIDE_SLOT } from "@/game/components/player/weaponry"
import { GAME_STATES, RESPAWN_SECONDS } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { BOSS } from "@/game/data/boss"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { MOD_RARITIES, MODS, type ModDefinition } from "@/game/data/mods"
import { SIDEARMS } from "@/game/data/sidearms"
import { COMMON_SKIN } from "@/game/data/skins"
import { tuneCap } from "@/game/data/stations"
import { WAVES } from "@/game/data/waves"
import { weaponName, weaponOf } from "@/game/data/weapons"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { Player } from "@/game/entities/player/player"
import { hasMod, modLevel } from "@/game/weapons/weapon-modifiers"
import { KingZombie } from "@/game/entities/enemy/zombies/index"
import { blipsOf } from "@/game/run/hud-blips"
import { minimapPoints, wholeMap } from "@/game/world/hud-minimap"
import { watchedPlayer } from "@/game/run/revival"
import { stationHud } from "@/game/run/station-hud"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"

/** The king once he stands: nothing is shown of him before. */
const risen = (enemy: Enemy): enemy is KingZombie => enemy instanceof KingZombie && !enemy.dormant

/** The blips of each game's mini-carte, written again at each snapshot. */
const blips = new WeakMap<Game, HudBlip[]>()
const blipsOfGame = (game: Game): HudBlip[] => {
  let list = blips.get(game)
  if (!list) blips.set(game, (list = []))

  return list
}

/** A player as the list of the players says them: their health and where they stand. */
const playerOf = (seat: number, player: Player, session: Game["session"]): HudPlayer => ({
  seat,
  name: session ? session.nameOf(seat) : null,
  health: { current: Math.ceil(player.hp), max: player.maxHp },
  state: player.alive ? "up" : player.out ? "out" : "down",
})

/** The players of the session, the local one first, then the others as they arrived; `null` outside a run. */
const playersOf = (game: Game): HudPlayer[] | null => {
  const { player, progression, link, session } = game

  if (!player || !progression || progression.phase === "idle") return null

  // The others are seated one below their number as entities.
  return [playerOf(session?.id ?? 0, player, session), ...(link?.others ?? []).map((other) => playerOf(seatOf(other.id), other, session))]
}

const describeBoss = (boss: KingZombie | undefined): HudBoss | null => {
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

export const hudReport = (game: Game): HudUpdate => {
  const player = game.player!
  const { x, z } = player.position
  const degrees = (-player.yaw * 180) / Math.PI
  const pickup = game.groundWeapons?.nearest(player.position, player.yaw)
  const reach = game.fixtures?.prompt(player)
  return {
    scope: game.views.scope,
    drop: game.arrival.hud(),
    nightVision: game.nightVision,
    pickup: pickup ? weaponName(pickup.runtime.id) : null,
    dashCooldown: player.movement.dashCd,
    fps: game.loop.fps ?? 0,
    run: runHud(game),
    chestInReach: Boolean(game.loot?.chestNear(player.position, player.yaw)),
    fixture: reach ? { kind: reach.kind, open: reach.open } : null,
    range: game.views.rangePrompt(player),
    gate: game.gateHold.hud(),
    credits: game.shop.balance,
    supplies: game.onMap ? { ...player.supplies } : null,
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
    minimap: blipsOf({
      player: player.position,
      others: game.link?.others ?? [],
      enemies: game.enemySystem?.enemies ?? [],
      king: game.enemySystem?.enemies.find(risen),
      stations: game.shop.stations.stations,
      into: blipsOfGame(game),
    }),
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
    zone: game.world.zoneAt(x, z),
    heading: ((degrees % 360) + 360) % 360,
    health: { current: Math.ceil(player.hp), max: player.maxHp },
    guard: Math.ceil(player.guard),
    stamina: { current: Math.ceil(player.movement.stamina), max: player.movement.config.staminaMax },
    hurt: game.hurtCount,
    dead: !player.alive,
    weapons: {
      activeSlot: player.weaponry.curW,
      items: player.weaponry.weapons.map((weapon) => {
        // The melee weapon has no ammunition counter.
        if (!weapon) return null

        const row = weaponOf(weapon.id)
        const counted = weapon.mag !== Infinity
        return {
          id: weapon.id,
          name: row?.name ?? weapon.id,
          type: row?.type ?? "",
          model: KINGDOM_ARMS[weapon.id]?.model ?? weapon.id,
          rarity: { name: weapon.rarity.name, color: weapon.rarity.css },
          magazine: counted ? weapon.mag : undefined,
          reserve: counted ? weapon.ammo : undefined,
          skin: game.skins[weapon.id] ?? COMMON_SKIN,
          // Read wherever the player stands, not only at the workbench.
          tunes: { ...weapon.tunes },
          attachments: { ...weapon.attachments },
          tuneLevels: tuneCap(weapon.rarityIdx),
        }
      }),
    },
    mapLimit: Math.floor(game.world.halfExtent),
    players: playersOf(game),
    playersShown: game.state === GAME_STATES.PLAYING && game.input.isDown(INPUT_ACTIONS.SHOW_PLAYERS),
  }
}

const runHud = (game: Game): HudProgress | null => {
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
    boss: describeBoss(enemies.find(risen)),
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
