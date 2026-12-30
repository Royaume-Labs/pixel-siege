/*
 * What a part of the PostgreSQL store needs from the whole: the database and
 * the queue every call goes through. `postgres-store.ts` opens them and hands
 * them to `telemetry-store.ts` and `progression-store.ts`.
 */
import { sql, type SQL } from "drizzle-orm"
import type { NodePgDatabase } from "drizzle-orm/node-postgres"
import type { AnyPgColumn } from "drizzle-orm/pg-core"

export interface StoreContext {
  db: NodePgDatabase
  now: () => number
  /** The hash that stands for each id on disk. */
  key: (id: string) => string
  /** Runs `task` once every call asked before it is answered. */
  alone<T>(task: () => PromiseLike<T>): Promise<T>
  /** A call that only writes. */
  write(task: () => PromiseLike<unknown>): Promise<void>
  /** A call answered by how many rows it changed. */
  changed(task: () => PromiseLike<{ rowCount: number | null }>): Promise<number>
}

/** The greater of what is kept and of what comes: PostgreSQL has no two-argument `max`, so its `greatest` is written by hand. */
export const greatest = (kept: AnyPgColumn, incoming: number) => sql<number>`greatest(${kept}, ${incoming})`

/** A sum over no row is `0`, not `null`. */
export const totalOf = (summed: SQL<number>) => sql<number>`coalesce(${summed}, 0)`.mapWith(Number)
