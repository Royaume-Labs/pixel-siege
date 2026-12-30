import { describe, expect, it } from "vitest"
import { MIGRATE_TABLES } from "./postgres-schema.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

/*
 * A database born before the ids of the game were English: what it holds in
 * French is renamed in place, what it holds in English stays, and a second
 * start changes nothing.
 */
const testing = testStore("renamed-ids")

/** Rows as a database born before the English names holds them. */
const OLD: Record<string, (string | number)[][]> = {
  worn: [
    ["player", "hache", "lame-du-roi"],
    ["other", "rifle", "requin"],
    ["third", "rifle", "roulette"],
  ],
  skins: [
    ["player", "roy", "hache", "lame-du-roi", 0, "tx", 1],
    ["player", "roy", "rifle", "requin", 0, "tx", 1],
    ["player", "roy", "*", "toxique", 0, "tx", 0],
    ["player", "roy", "rifle", "roulette", 0, "tx", 1],
  ],
  wardrobe: [
    ["player", "roy", "gn_casque_01", 0, "tx", 1],
    ["player", "roy", "casque_01", 0, "tx", 1],
    ["player", "roy", "gj_ecusson_01", 0, "tx", 1],
    ["player", "roy", "bots_helmet_01", 0, "tx", 1],
  ],
  wardrobe_gifts: [
    ["player", "roy", "royaume:1", "2026-01-01"],
    ["player", "roy", "chevaliers:2", "2026-01-01"],
    ["player", "roy", "bots:2", "2026-01-01"],
  ],
  worn_look: [
    ["player", "casque_02,visage_01,haut_01,pantalon_01,gants_01,bottes_01,dos_01,ecusson_01"],
    ["other", "helmet_02,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01"],
  ],
  shop_orders: [
    ["player", "crate:royaume", "tx"],
    ["other", "crate:noble", "tx"],
  ],
  roy_orders: [
    ["player", "crate:royaume", "tx"],
    ["other", "attachment:laser", "tx"],
  ],
  kill_details: [
    ["2026-01-01", "player", "kill", "hache", "zone", 0, 3],
    ["2026-01-01", "player", "kill", "rifle", "zone", 0, 5],
  ],
  player_classes: [["player", 1, "Assaut", "rifle", 0, "{}", "{}", "hache", 0, "{}", "{}"]],
  games: [["game", '{"weapons":[{"id":"hache"}],"other":"une hache dans le texte"}', 0, "player", "token"]],
  rooms: [["room", '{"weapons":[{"id":"rifle"}]}', 0]],
}

/** The same rows once the server has started on them. */
const NEW: Record<string, (string | number | null)[][]> = {
  worn: [
    ["player", "battle-axe", "kings-blade"],
    ["other", "rifle", "shark"],
    ["third", "rifle", "roulette"],
  ],
  skins: [
    ["player", "roy", "battle-axe", "kings-blade", 0, "tx", 1],
    ["player", "roy", "rifle", "shark", 0, "tx", 1],
    ["player", "roy", "*", "toxic", 0, "tx", 0],
    ["player", "roy", "rifle", "roulette", 0, "tx", 1],
  ],
  wardrobe: [
    ["player", "roy", "gendarmerie_helmet_01", 0, "tx", 1],
    ["player", "roy", "helmet_01", 0, "tx", 1],
    ["player", "roy", "yellow_vests_patch_01", 0, "tx", 1],
    ["player", "roy", "bots_helmet_01", 0, "tx", 1],
  ],
  wardrobe_gifts: [
    ["player", "roy", "kingdom:1", "2026-01-01", null, null],
    ["player", "roy", "knights:2", "2026-01-01", null, null],
    ["player", "roy", "bots:2", "2026-01-01", null, null],
  ],
  worn_look: [
    ["player", "helmet_02,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01"],
    ["other", "helmet_02,face_01,top_01,pants_01,gloves_01,boots_01,back_01,patch_01"],
  ],
  shop_orders: [
    ["player", "crate:kingdom", "tx"],
    ["other", "crate:noble", "tx"],
  ],
  roy_orders: [
    ["player", "crate:kingdom", "tx"],
    ["other", "attachment:laser", "tx"],
  ],
  kill_details: [
    ["2026-01-01", "player", "kill", "battle-axe", "zone", 0, 3],
    ["2026-01-01", "player", "kill", "rifle", "zone", 0, 5],
  ],
  player_classes: [["player", 1, "Assaut", "rifle", 0, "{}", "{}", "battle-axe", 0, "{}", "{}"]],
  // Only the quoted id moves: a word of the text is not a weapon.
  games: [["game", '{"weapons":[{"id":"battle-axe"}],"other":"une hache dans le texte"}', 0, "player", "token"]],
  rooms: [["room", '{"weapons":[{"id":"rifle"}]}', 0]],
}

const literal = (value: unknown): string => (typeof value === "number" ? String(value) : `'${String(value).replaceAll("'", "''")}'`)

describe.skipIf(!TEST_DATABASE_URL)("the ids a database holds in French", () => {
  it("are renamed in place at the first start, the English ones stay, and a second start changes nothing", async () => {
    const store = await testing.open()
    await store.close()
    const client = testing.client()
    await client.connect()

    try {
      for (const [table, rows] of Object.entries(OLD)) {
        for (const row of rows) await client.query(`INSERT INTO ${table} VALUES (${row.map(literal).join(", ")})`)
      }

      // PostgreSQL hands a BIGINT back as text: every cell is read as one.
      const cells = (list: unknown[][]) => list.map((row) => JSON.stringify(row.map((cell) => String(cell)))).sort()
      const held = async (table: string) => {
        const { rows } = await client.query<Record<string, unknown>>(`SELECT * FROM ${table}`)

        return cells(rows.map((row) => Object.values(row)))
      }

      await client.query(MIGRATE_TABLES)

      for (const [table, rows] of Object.entries(NEW)) {
        expect(await held(table), table).toEqual(cells(rows))
      }

      await client.query(MIGRATE_TABLES)

      for (const [table, rows] of Object.entries(NEW)) {
        expect(await held(table), `${table}, twice`).toEqual(cells(rows))
      }
    } finally {
      await client.end().catch(() => undefined)
    }
  })
})
