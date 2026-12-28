/*
 * The store of the server for the tests that need one: a PostgreSQL schema of
 * its own for each file, dropped when the file is over. The database is the one
 * `TEST_DATABASE_URL` names, empty when there is none: the tests then skip
 * themselves, as `vitest.global-setup.ts` starts a container when Docker is
 * there.
 */
import { Client } from "pg"
import { afterAll } from "vitest"
import type { GameStore, GameStoreOptions } from "./game-store.ts"
import { openPostgresStore } from "./postgres-store.ts"

/** A PostgreSQL the tests may use, such as the one of a throwaway container: empty when there is none. */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? ""

export interface TestStore {
  /** The schema of the file, where every table of its stores lives. */
  readonly schema: string
  /**
   * Opens the store of the file. It is empty, as one kept in memory was, unless
   * `kept` says that what was written is still there.
   */
  open(options?: GameStoreOptions & { kept?: boolean }): Promise<GameStore>
  /** Empties every table of the schema: what was written is gone. */
  empty(): Promise<void>
  /** A client of the schema, for what the store does not do. */
  client(): Client
  /** Closes what is still open and drops the schema: called when the file is over. */
  drop(): Promise<void>
}

/** A client on its own, heard when the database drops its connection: unheard, that would fail the whole file. */
const clientOf = (options: {
  connectionString: string
  options?: string
}) => {
  const client = new Client(options)

  client.on("error", () => undefined)
  return client
}

/** The store of one test file, under a schema that no other file touches: files run together. */
export const testStore = (name: string): TestStore => {
  const schema = `pixel_siege_${name.replaceAll("-", "_")}`
  const searchPath = `-c search_path=${schema}`
  /** The stores opened and not closed: a file may forget some. */
  const alive = new Set<GameStore>()
  let prepared = false

  /** Runs `task` on a connection opened for it and closed after it: none is left idle between two tests. */
  const admin = async <T>(task: (client: Client) => Promise<T>): Promise<T> => {
    if (!TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is not set: these tests need a PostgreSQL")

    const client = clientOf({ connectionString: TEST_DATABASE_URL })

    await client.connect()

    try {
      return await task(client)
    } finally {
      await client.end().catch(() => undefined)
    }
  }

  /** The schema, born empty: a run interrupted before its end leaves nothing behind. */
  const prepare = async () => {
    if (prepared) return

    await admin((client) => client.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`))
    prepared = true
  }

  const empty = async () => {
    await prepare()
    await admin(async (client) => {
      const { rows } = await client.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname = $1", [schema])

      if (rows.length > 0) await client.query(`TRUNCATE ${rows.map(({ tablename }) => `${schema}.${tablename}`).join(", ")}`)
    })
  }

  const open = async ({ kept = false, ...options }: GameStoreOptions & { kept?: boolean } = {}) => {
    await prepare()
    if (!kept) await empty()

    const store = await openPostgresStore(TEST_DATABASE_URL, { ...options, schema })

    const opened: GameStore = {
      ...store,
      // However many times it is asked, once is enough: the file closes it too.
      close: async () => {
        if (!alive.delete(opened)) return

        await store.close()
      },
    }

    alive.add(opened)
    return opened
  }

  const drop = async () => {
    // Together, and whatever comes of it: nothing is asked of these stores any more.
    await Promise.all([...alive].map((store) => store.close().catch(() => undefined)))
    alive.clear()

    if (!prepared) return

    await admin((client) => client.query(`DROP SCHEMA ${schema} CASCADE`))
    prepared = false
  }

  afterAll(drop)

  return {
    schema,
    open,
    empty,
    client: () => clientOf({ connectionString: TEST_DATABASE_URL, options: searchPath }),
    drop,
  }
}
