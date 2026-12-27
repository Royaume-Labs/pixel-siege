import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MAX_GAMES, MAX_ROOMS, type GameStore, type GameStoreOptions, openGameStore } from './game-store.ts'
import { TABLES } from './postgres-schema.ts'
import { openPostgresStore } from './postgres-store.ts'

/** A PostgreSQL the tests may use, such as the one of a throwaway container. */
const POSTGRES = process.env.TEST_DATABASE_URL
/** A schema of its own: another file may use the same database at the same time. */
const SCHEMA = 'pixel_siege_store'
const SEARCH_PATH = `-c search_path=${SCHEMA}`

interface Backend {
  /** Makes the store of the next test empty. */
  reset(): Promise<void>
  /** Opens the store of the test, kept across a close when asked; opened again, it still holds what was written. */
  open(options?: GameStoreOptions & { kept?: boolean }): Promise<GameStore>
  done(): Promise<void>
}

const sqlite = (): Backend => {
  let folder = ''

  return {
    reset: async () => {
      if (folder) rmSync(folder, { recursive: true })
      folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    },
    // A file takes its time over each write: memory unless the test restarts the store.
    open: ({ kept, ...options } = {}) => Promise.resolve(openGameStore(kept ? join(folder, 'games.sqlite') : ':memory:', options)),
    done: async () => rmSync(folder, { recursive: true }),
  }
}

const postgres = (url: string): Backend => {
  let fresh = false

  return {
    reset: async () => void (fresh = false),
    open: async (options) => {
      const store = await openPostgresStore(url, { ...options, schema: SCHEMA })

      // The database is shared: the first store of a test empties it.
      if (!fresh) {
        const client = new Client({ connectionString: url, options: SEARCH_PATH })

        await client.connect()
        await client.query(`TRUNCATE ${Object.keys(TABLES).join(', ')}`)
        await client.end()
        fresh = true
      }

      return store
    },
    done: async () => undefined,
  }
}

const backends: [string, Backend][] = [['SQLite', sqlite()], ...(POSTGRES ? ([['PostgreSQL', postgres(POSTGRES)]] as [string, Backend][]) : [])]

beforeAll(async () => {
  if (!POSTGRES) return

  const client = new Client({ connectionString: POSTGRES })

  await client.connect()
  await client.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`)
  await client.end()
})

beforeEach(async () => {
  for (const [, backend] of backends) await backend.reset()
})

afterAll(async () => {
  for (const [, backend] of backends) await backend.done()
})

describe.each(backends)('%s store', (_name, backend) => {
  it('gives the least recently used game way when full', { timeout: 120_000 }, async () => {
    let at = 0
    const store = await backend.open({
      now: () => at,
    })

    const ids: string[] = []

    for (let index = 0; index < MAX_GAMES; index++) {
      at = index
      ids.push(await store.create('{}'))
    }

    at = MAX_GAMES
    const late = await store.create('{}')

    // A full store makes room instead of refusing the save.
    expect(await store.read(ids[0]!)).toBeNull()
    expect(await store.read(ids[1]!)).toBe('{}')
    expect(await store.read(late)).toBe('{}')
    await store.close()
  })

  it('gives the least recently used room way when full', { timeout: 60_000 }, async () => {
    let at = 0
    const store = await backend.open({
      now: () => at,
    })

    for (let index = 0; index < MAX_ROOMS; index++) {
      at = index
      await store.saveRoom(`room-${index}`, '{}')
    }

    at = MAX_ROOMS
    await store.saveRoom('room-new', '{}')

    expect(await store.loadRoom('room-0')).toBeNull()
    expect(await store.loadRoom('room-1')).toBe('{}')
    expect(await store.loadRoom('room-new')).toBe('{}')
    await store.close()
  })

  it('keeps the maintenance switch across restarts', async () => {
    const store = await backend.open({ kept: true })

    expect(await store.maintenance()).toBe(false)
    await store.setMaintenance(true)
    await store.close()

    const reopened = await backend.open({ kept: true })
    expect(await reopened.maintenance()).toBe(true)
    await reopened.close()
  })

  it('counts the kills and the runs of every player', async () => {
    const store = await backend.open()

    await store.recordKills('discord:1', 'zombie-standard', 7)
    await store.recordKills('discord:1', 'zombie-standard', 3)
    await store.recordKills('discord:1', 'zombie-runner', 5)
    await store.recordKills('discord:2', 'zombie-standard', 5)
    await store.recordRun('discord:1', 40, false)
    await store.recordRun('discord:1', 50, true)
    await store.recordRun('discord:2', 99, false)

    expect(await store.telemetryTotals()).toEqual({ players: 2, runs: 3, victories: 1, kills: 20 })
    expect(await store.topKills(2)).toEqual([
      { player: 'discord:1', kills: 15 },
      { player: 'discord:2', kills: 5 },
    ])
    expect(await store.topWaves(2)).toEqual([
      { player: 'discord:2', wave: 99 },
      { player: 'discord:1', wave: 50 },
    ])
    expect(await store.topVictories(1)).toEqual([{ player: 'discord:1', victories: 1 }])
    expect(await store.playerCounters('discord:1')).toEqual({ kills: 15, runs: 2, victories: 1, bestWave: 50 })
    await store.close()
  })

  it('keeps the skins, the worn ones and the ROY caps', async () => {
    const store = await backend.open()

    const row = { weapon: 'rifle', skin: 'sakura', price: 900, transaction: 'tx-1', owned: false }

    expect(await store.saveSkin('discord:1', 'roy', row)).toBe(true)
    expect(await store.skins('discord:1', 'roy')).toEqual([row])
    // A refused payment goes, a bought skin stays.
    await store.dropSkin('discord:1', 'roy', 'rifle', 'sakura')
    expect(await store.skins('discord:1', 'roy')).toEqual([])
    await store.saveSkin('discord:1', 'roy', { ...row, owned: true })
    await store.saveSkin('discord:1', 'roy', row)
    expect(await store.skins('discord:1', 'roy')).toEqual([{ ...row, owned: true }])
    await store.dropSkin('discord:1', 'roy', 'rifle', 'sakura')
    expect(await store.skins('discord:1', 'roy')).toEqual([{ ...row, owned: true }])

    const piece = { piece: 'helmet-blue', price: 1200, transaction: 'tx-2', owned: false }

    expect(await store.saveWardrobePiece('discord:1', 'roy', piece)).toBe(true)
    expect(await store.wardrobe('discord:1', 'roy')).toEqual([piece])
    await store.dropWardrobePiece('discord:1', 'roy', 'helmet-blue')
    expect(await store.wardrobe('discord:1', 'roy')).toEqual([])
    await store.saveWardrobePiece('discord:1', 'roy', { ...piece, owned: true })
    await store.dropWardrobePiece('discord:1', 'roy', 'helmet-blue')
    expect(await store.wardrobe('discord:1', 'roy')).toEqual([{ ...piece, owned: true }])

    await store.wearSkin('discord:1', 'rifle', 'sakura')
    expect(await store.wornSkins('discord:1')).toEqual({ rifle: 'sakura' })
    await store.wearSkin('discord:1', 'rifle', null)
    expect(await store.wornSkins('discord:1')).toEqual({})

    await store.royEarn('2026-12-27', 'discord:1', 100)
    await store.royEarn('2026-12-27', 'discord:1', 50)
    expect(await store.royEarned('2026-12-27', 'discord:1')).toBe(150)
    expect(await store.royEarned('2026-12-26', 'discord:1')).toBe(0)
    expect(await store.royBudget('2026-12-27')).toBeNull()
    await store.roySpendBudget('2026-12-27', 1900)
    expect(await store.royBudget('2026-12-27')).toBe(1900)

    await store.royTrackRun('discord:1', 3, 3, 1000)
    expect(await store.royRun('discord:1')).toEqual({ tracked: 3, reached: 3, advancedAt: 1000, rewardedAt: 0 })
    await store.royRewardedAt('discord:1', 2000)
    await store.royTrackRun('discord:1', 2, 3, 1000)
    expect(await store.royRun('discord:1')).toEqual({ tracked: 2, reached: 3, advancedAt: 1000, rewardedAt: 2000 })
    expect(await store.royRun('discord:2')).toBeNull()

    await store.royRememberOrder('discord:1', 'key', 'tx')
    expect(await store.royOrder('discord:1')).toEqual({ key: 'key', transaction: 'tx' })
    await store.royForgetOrder('discord:1')
    expect(await store.royOrder('discord:1')).toBeNull()

    const paid = { transaction: 'tx-4', player: 'discord:1', item: 'armory', price: 200, wave: 3, at: 1000 }

    await store.savePurchase(paid)
    expect(await store.purchase('tx-4')).toEqual({ ...paid, refundedAt: 0 })
    expect(await store.purchase('none')).toBeNull()
    expect(await store.setPurchaseRefunded('none', 1)).toBe(false)
    expect(await store.setPurchaseRefunded('tx-4', 2000)).toBe(true)
    expect(await store.purchase('tx-4')).toEqual({ ...paid, refundedAt: 2000 })
    await store.close()
  })

  it('keeps the progress and the games of a player', async () => {
    const store = await backend.open()

    await store.recordProgress('royaume', 'discord:1', 7, false)
    await store.recordProgress('royaume', 'discord:1', 3, false)
    await store.recordProgress('royaume', 'discord:1', 500, true)
    await store.recordProgress('royaume', 'discord:2', 7, false)
    expect(await store.chapterStats('royaume')).toEqual({
      players: 2,
      completed: 1,
      waves: [
        [7, 1],
        [500, 1],
      ],
    })

    const id = await store.create('{"wave":4}')
    expect(await store.read(id)).toBe('{"wave":4}')
    expect(await store.update(id, '{"wave":5}')).toBe(true)
    expect(await store.read(id)).toBe('{"wave":5}')
    await store.remove(id)
    expect(await store.read(id)).toBeNull()
    expect(await store.update(id, '{}')).toBe(false)
    await store.close()
  })

  it('evicts the least recently used room however many calls come at once', { timeout: 120_000 }, async () => {
    let at = 0
    const store = await backend.open({
      now: () => at,
    })

    await Promise.all(
      Array.from({ length: MAX_ROOMS + 50 }, (_, index) => {
        at = index
        return store.saveRoom(`room-${index}`, '{}')
      }),
    )

    expect(await store.loadRoom('room-0')).toBeNull()
    expect(await store.loadRoom(`room-${MAX_ROOMS + 49}`)).toBe('{}')
    await store.close()
  })
})
