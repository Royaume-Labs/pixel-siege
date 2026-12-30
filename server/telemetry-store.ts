/*
 * The statistics of the store in PostgreSQL: the kills and the runs of every
 * player, told apart by mode of play, the public counters and the boards. A
 * part of `postgres-store.ts`.
 */
import { union } from "drizzle-orm/pg-core"
import { and, count, desc, eq, gt, like, lt, sql, type SQL } from "drizzle-orm"
import type { KillDetail, ZoneKind } from "@/shared/types/telemetry"
import { DAY, MAX_KILL_ROWS, MAX_PLAYERS, type GameStore } from "./game-store.ts"
import { killDetails, kills, runs } from "./schema.ts"
import { greatest, totalOf, type StoreContext } from "./store-tools.ts"

// Sums over a whole table, named once: `pg` answers a sum as text, so each one is read as a number.
const KILLS = sql<number>`sum(${kills.count})`.mapWith(Number)
const PLAYED = sql<number>`sum(${runs.runs})`.mapWith(Number)
const VICTORIES = sql<number>`sum(${runs.victories})`.mapWith(Number)

type Telemetry = Pick<
  GameStore,
  | "recordKills"
  | "recordRun"
  | "reachWave"
  | "recordKillDetails"
  | "killDetails"
  | "purgeKillDetails"
  | "telemetryTotals"
  | "topKills"
  | "topWaves"
  | "topVictories"
  | "playerCounters"
  | "playerRanks"
>

export const telemetryStore = ({ db, alone, write, changed, now }: StoreContext): Telemetry => {
  /** Every player the game counted, once: who killed and who ran is one player. */
  const everyPlayer = () => union(db.select({ player: kills.player }).from(kills), db.select({ player: runs.player }).from(runs)).as("players")

  /** The kills and the runs of a player in a mode, and whether the player ever ran in it. */
  const counted = async (player: string, mode: string) => {
    const [killed] = await db
      .select({ kills: totalOf(KILLS) })
      .from(kills)
      .where(and(eq(kills.player, player), eq(kills.mode, mode)))

    const played = (
      await db
        .select({ runs: runs.runs, victories: runs.victories, bestWave: runs.wave })
        .from(runs)
        .where(and(eq(runs.player, player), eq(runs.mode, mode)))
    )[0]

    return {
      kills: killed!.kills,
      runs: played?.runs ?? 0,
      victories: played?.victories ?? 0,
      bestWave: played?.bestWave ?? 0,
      ran: played !== undefined,
    }
  }

  return {
    recordKills: (player, mode, kind, killed) =>
      alone(async () => {
        if (
          (await db.$count(kills, and(eq(kills.player, player), eq(kills.mode, mode), eq(kills.kind, kind)))) === 0 &&
          (await db.$count(kills)) >= MAX_KILL_ROWS
        ) return

        await db
          .insert(kills)
          .values({ player, mode, kind, count: killed })
          .onConflictDoUpdate({
            target: [kills.player, kills.mode, kills.kind],
            set: { count: sql`${kills.count} + ${killed}` },
          })
      }),
    recordRun: (player, mode, wave, victory) =>
      alone(async () => {
        if ((await db.$count(runs, and(eq(runs.player, player), eq(runs.mode, mode)))) === 0 && (await db.$count(runs)) >= MAX_PLAYERS) return

        await db
          .insert(runs)
          .values({ player, mode, runs: 1, victories: Number(victory), wave })
          .onConflictDoUpdate({
            target: [runs.player, runs.mode],
            set: { runs: sql`${runs.runs} + 1`, victories: sql`${runs.victories} + ${Number(victory)}`, wave: greatest(runs.wave, wave) },
          })
      }),
    // The run goes on: only the best wave moves, never the count of runs.
    reachWave: (player, mode, wave) =>
      write(() =>
        db
          .insert(runs)
          .values({ player, mode, runs: 0, victories: 0, wave })
          .onConflictDoUpdate({
            target: [runs.player, runs.mode],
            set: { wave: greatest(runs.wave, wave) },
          }),
      ),
    recordKillDetails: (day, player, details) =>
      write(async () => {
        for (const { kind, weapon, zone, critical, count } of details) {
          await db
            .insert(killDetails)
            .values({ day, player, kind, weapon, zone, critical: Number(critical), count })
            .onConflictDoUpdate({
              target: [killDetails.day, killDetails.player, killDetails.kind, killDetails.weapon, killDetails.zone, killDetails.critical],
              set: { count: sql`${killDetails.count} + ${count}` },
            })
        }
      }),
    killDetails: (day, player) =>
      alone(async () =>
        (
          await db
            .select({ kind: killDetails.kind, weapon: killDetails.weapon, zone: killDetails.zone, critical: killDetails.critical, count: killDetails.count })
            .from(killDetails)
            .where(and(eq(killDetails.day, day), eq(killDetails.player, player)))
        ).map(({ critical, ...row }): KillDetail => ({ ...row, zone: row.zone as ZoneKind, critical: Boolean(critical) })),
      ),
    purgeKillDetails: (days) => {
      const before = new Date(now() - days * DAY).toISOString().slice(0, 10)

      return changed(() => db.delete(killDetails).where(lt(killDetails.day, before)))
    },
    telemetryTotals: () =>
      alone(async () => {
        const [played] = await db.select({ runs: totalOf(PLAYED), victories: totalOf(VICTORIES) }).from(runs)

        const [counted] = await db.select({ players: count() }).from(everyPlayer())

        const [killed] = await db.select({ kills: totalOf(KILLS) }).from(kills)

        return { players: counted!.players, runs: played!.runs, victories: played!.victories, kills: killed!.kills }
      }),
    topKills: (players, mode) =>
      alone(() =>
        db
          .select({ player: kills.player, kills: KILLS })
          .from(kills)
          .where(and(like(kills.player, "discord:%"), eq(kills.mode, mode)))
          .groupBy(kills.player)
          .orderBy(desc(KILLS))
          .limit(players),
      ),
    topWaves: (players, mode) =>
      alone(() =>
        db
          .select({ player: runs.player, wave: runs.wave })
          .from(runs)
          .where(and(gt(runs.wave, 0), like(runs.player, "discord:%"), eq(runs.mode, mode)))
          .orderBy(desc(runs.wave))
          .limit(players),
      ),
    topVictories: (players, mode) =>
      alone(() =>
        db
          .select({ player: runs.player, victories: runs.victories })
          .from(runs)
          .where(and(like(runs.player, "discord:%"), eq(runs.mode, mode)))
          .orderBy(desc(runs.victories))
          .limit(players),
      ),
    playerCounters: (player, mode) =>
      alone(async () => {
        const { ran: _, ...mine } = await counted(player, mode)

        return mine
      }),
    playerRanks: (player, mode) =>
      alone(async () => {
        const { ran, ...mine } = await counted(player, mode)
        /** 1 plus however many Discord players did better than `better` says, in the mode. */
        const rank = (better: SQL) => db.execute(sql`select count(*) + 1 as rank from (${better}) as ahead`).then(({ rows }) => Number(rows[0]!.rank))
        const inMode = sql`mode = ${mode}`

        return {
          kills:
            mine.kills > 0
              ? await rank(sql`select player from kills where player like 'discord:%' and ${inMode} group by player having sum(count) > ${mine.kills}`)
              : 0,
          wave: mine.bestWave > 0 ? await rank(sql`select player from runs where player like 'discord:%' and ${inMode} and wave > ${mine.bestWave}`) : 0,
          victories: ran ? await rank(sql`select player from runs where player like 'discord:%' and ${inMode} and victories > ${mine.victories}`) : 0,
        }
      }),
  }
}
