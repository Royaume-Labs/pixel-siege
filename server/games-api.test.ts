import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { SavedGame } from '../src/shared/types/saved-game.ts'
import { openGameStore } from './game-store.ts'
import { handleGameRequest, storedSecret } from './games-api.ts'

const game: SavedGame = {
  seed: 'ALPHA',
  difficulty: 'normal',
  wave: 4,
  score: 900,
  weapons: [{ id: 'pistol', rarity: 1, mag: 7, ammo: 30 }],
  mods: ['vampire'],
  guard: 25,
}

let now = 0
const store = openGameStore(':memory:', {
  now: () => now,
  secret: 'test',
})
let server: Server
let url: string

beforeAll(async () => {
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

describe('saved games', () => {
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

  it('leaves other requests alone', async () => {
    expect(await (await send('GET', '/api/maps')).text()).toBe('other')
  })

  it('draws the key of an installation once', () => {
    const folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    const secret = storedSecret(folder)
    expect(secret).toMatch(/^[0-9a-f]{64}$/)
    expect(storedSecret(folder)).toBe(secret)
    rmSync(folder, { recursive: true })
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
