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
  spent: 20,
  weapons: [{ id: 'pistol', rarity: 1, mag: 7, ammo: 30 }],
  mods: ['vampire'],
  guard: 25,
  streak: { count: 3, charges: ['vision'] },
}

let now = 0
const store = openGameStore(':memory:', { now: () => now, secret: 'test' })
let server: Server
let url: string

beforeAll(async () => {
  server = createServer((request, response) => {
    if (!handleGameRequest(store, request, response)) response.end('other')
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
  store.close()
})

const send = (method: string, path: string, body?: unknown) =>
  fetch(url + path, { method, body: body ? JSON.stringify(body) : undefined })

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

  it('deletes the games unused for too long', () => {
    now = 0
    const old = store.create('{}')!
    const kept = store.create('{}')!
    now = 40 * 24 * 60 * 60 * 1000
    store.read(kept)
    expect(store.purge(30)).toBe(1)
    expect(store.read(old)).toBeNull()
    expect(store.read(kept)).toBe('{}')
  })
})
