/*
 * What the host publishes of the run: the tables every machine mirrors, and
 * the one row of the run the guests follow (waves, score, vote, gate, doors).
 */
import { seatOf } from "@/game/net/seats"
import { emptyState, type Row, type WorldState } from "@/game/net/world-delta"
import { chestStyle } from "@/game/data/loot-models"
import type { Player } from "@/game/entities/player/player"
import type { LinkContext } from "@/game/systems/multiplayer/context"
import { enemyRow, playerRow, round } from "@/game/systems/multiplayer/rows"

/** The run as the host stands it: every table of the world, and the row of the run. */
export const worldStateOf = (context: LinkContext, others: readonly Player[]): WorldState => {
  const { session, player } = context
  const world = emptyState()
  const table = <T>(name: keyof WorldState, items: readonly T[], id: (item: T, index: number) => number, row: (item: T) => Row) => {
    const rows: Record<string, Row> = {}
    items.forEach((item, index) => (rows[id(item, index)] = row(item)))
    Object.assign(world, { [name]: rows })
  }
  const enemies = context.enemies()
  const loot = context.loot()
  const progression = context.progression()

  table("players", [player, ...others], (other) => (other === player ? session.id : seatOf(other.id)), playerRow)
  table(
    "enemies",
    enemies.enemies.filter((enemy) => enemy.alive),
    (enemy) => enemy.id,
    enemyRow,
  )
  table(
    "chests",
    loot.chests,
    (chest) => chest.id,
    ({ x, z, content, container, style }) => ({
      x: round(x),
      z: round(z),
      content: content.type,
      weapon: content.weaponId ?? "",
      style: chestStyle(style),
      state: container.state,
    }),
  )
  table(
    "pickups",
    loot.pickups,
    (pickup) => pickup.id,
    ({ kind, x, y, z }) => ({ kind, x: round(x), y: round(y), z: round(z) }),
  )

  return Object.assign(world, {
    run: {
      0: {
        wave: progression.wave,
        score: progression.score,
        phase: progression.phase,
        breakLeft: Math.ceil(progression.breakLeft),
        pending: progression.pending,
        kills: enemies.kills,
        fixtures: context.fixturesState?.() ?? "",
        gate: context.gateSeconds?.() ?? -1,
        ...progression.voteRow(),
      },
    },
  })
}
