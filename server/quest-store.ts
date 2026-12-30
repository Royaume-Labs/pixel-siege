/*
 * The quests of the store in PostgreSQL: the quests drawn to a player, with
 * how far each went, and the kills of the wave under way that the quests of
 * waves count on. A part of `postgres-store.ts`.
 */

import { eq, lt, sql } from "drizzle-orm"
import type { QuestDrawRow, QuestTally, GameStore } from "./game-store.ts"
import { kills, questDraws, questTally } from "./schema.ts"
import type { StoreContext } from "./store-tools.ts"

type Quests = Pick<GameStore, "questDraws" | "addQuestDraws" | "saveQuestDraw" | "forgetQuestDraws" | "questTally" | "saveQuestTally" | "killedKinds">

const tallyOf = (text: string): QuestTally => JSON.parse(text) as QuestTally

export function questStore({ db, alone, write, changed }: StoreContext): Quests {
  return {
    questDraws: (player) =>
      alone(async () =>
        (
          await db
            .select({
              series: questDraws.series,
              quest: questDraws.quest,
              tier: questDraws.tier,
              goal: questDraws.goal,
              progress: questDraws.progress,
              drawnAt: questDraws.drawnAt,
              doneAt: questDraws.doneAt,
              saidAt: questDraws.saidAt,
              claimedAt: questDraws.claimedAt,
            })
            .from(questDraws)
            .where(eq(questDraws.player, player))
            .orderBy(questDraws.drawnAt, questDraws.series)
        ).map(({ tier, ...row }): QuestDrawRow => ({ ...row, tier: tier as QuestDrawRow["tier"] })),
      ),
    addQuestDraws: (player, rows) =>
      write(() => db.insert(questDraws).values(rows.map((row) => ({ player, ...row, progress: 0, doneAt: 0, saidAt: 0, claimedAt: 0 })))),
    saveQuestDraw: (player, row) =>
      write(() =>
        db
          .insert(questDraws)
          .values({ player, ...row })
          .onConflictDoUpdate({
            target: [questDraws.player, questDraws.series, questDraws.quest],
            set: { progress: row.progress, doneAt: row.doneAt, saidAt: row.saidAt, claimedAt: row.claimedAt },
          }),
      ),
    forgetQuestDraws: (before) => changed(() => db.delete(questDraws).where(lt(questDraws.drawnAt, before))),
    questTally: (player) =>
      alone(async () => {
        const row = (await db.select({ tally: questTally.tally }).from(questTally).where(eq(questTally.player, player)))[0]

        return row ? tallyOf(row.tally) : null
      }),
    saveQuestTally: (player, tally) =>
      write(() =>
        db
          .insert(questTally)
          .values({ player, tally: JSON.stringify(tally) })
          .onConflictDoUpdate({
            target: questTally.player,
            set: { tally: JSON.stringify(tally) },
          }),
      ),
    killedKinds: (player) =>
      alone(async () =>
        Object.fromEntries(
          (
            await db
              .select({ kind: kills.kind, killed: sql<number>`sum(${kills.count})`.mapWith(Number) })
              .from(kills)
              .where(eq(kills.player, player))
              .groupBy(kills.kind)
          ).map(({ kind, killed }) => [kind, killed]),
        ),
      ),
  }
}
