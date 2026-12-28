import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SavedGame } from '../src/shared/types/saved-game.ts'
import { handleGameRequest, storedSecret } from './games-api.ts'
import type { GameStore } from './game-store.ts'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'

const game: SavedGame = {
  seed: 'ALPHA',
  difficulty: 'normal',
  wave: 4,
  score: 900,
  weapons: [{ id: 'pistol', rarity: 1, mag: 7, ammo: 30 }],
  mods: ['vampire'],
  guard: 25,
}

const testing = testStore('games-api')

describe('the key of an installation', () => {
  it('draws the key of an installation once', () => {
    const folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    const secret = storedSecret(folder)
    expect(secret).toMatch(/^[0-9a-f]{64}$/)
    expect(storedSecret(folder)).toBe(secret)
    rmSync(folder, { recursive: true })
  })
})

describe.skipIf(!TEST_DATABASE_URL)('saved games', () => {
  let now = 0
  let store: GameStore
  let server: Server
  let url: string

  beforeAll(async () => {
    store = await testing.open({
      now: () => now,
      secret: 'test',
    })
    server = createServer((request, response) => {
      if (!handleGameRequest(store, request, response)) response.end('other')
    })
    await new Promise<void>((resolve) => server.listen(0, resolve))
    url = `http://localhost:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    server.close()
    await store.close()
  })

  const send = (method: string, path: string, body?: unknown) => fetch(url + path, { method, body: body ? JSON.stringify(body) : undefined })

  it('keeps a game, updates it and forgets it', async () => {
    const created = await send('POST', '/api/games', game)
    expect(created.status).toBe(201)
    const { id } = (await created.json()) as { id: string }
    const path = `/api/games/${id}`

    await send('PUT', path, { ...game, wave: 5 })
    expect(await (await send('GET', path)).json()).toMatchObject({ wave: 5 })

    expect((await send('DELETE', path)).status).toBe(204)
    expect((await send('GET', path)).status).toBe(404)
  })

  it('refuses what is not a game', async () => {
    const bad = { ...game, wave: 0 }
    expect((await send('POST', '/api/games', bad)).status).toBe(400)
    const huge = { ...game, seed: 'x'.repeat(20_000) }
    expect((await send('POST', '/api/games', huge)).status).toBe(400)
  })

  it('refuses a game larger than 256 KiB', async () => {
    const huge = { ...game, seed: 'x'.repeat(256 * 1024) }
    expect((await send('POST', '/api/games', huge)).status).toBe(400)
  })

  it('leaves other requests alone', async () => {
    expect(await (await send('GET', '/api/maps')).text()).toBe('other')
  })

  it('deletes the games unused for too long', async () => {
    now = 0
    const old = await store.create('{}')

    const kept = await store.create('{}')
    now = 40 * 24 * 60 * 60 * 1000
    await store.read(kept)
    expect(await store.purge(30)).toBe(1)
    expect(await store.read(old)).toBeNull()
    expect(await store.read(kept)).toBe('{}')
  })
})
