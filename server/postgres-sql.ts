/*
 * The PostgreSQL expressions both stores of counters share: the greater of
 * what is kept and of what comes, and a sum over no row read as zero.
 */
import { sql, type SQL } from "drizzle-orm"
import type { AnyPgColumn } from "drizzle-orm/pg-core"

/** SQLite writes it `MAX(a, b)`, an aggregate in PostgreSQL, and Drizzle has no function for it. */
export const greatest = (kept: AnyPgColumn, incoming: number) => sql<number>`greatest(${kept}, ${incoming})`

/** A sum over no row is `0`, not `null`. */
export const totalOf = (summed: SQL<number>) => sql<number>`coalesce(${summed}, 0)`.mapWith(Number)
