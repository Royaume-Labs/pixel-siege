import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, expect, it } from 'vitest'
import { ServerMap } from '../src/game/world/server-map.ts'
import { handleMapRequest } from './map-api.ts'

describe('map API', { timeout: 60_000 }, () => {
  it('serves a map that the client loads once', async () => {
    const server = createServer((request, response) => {
      if (!handleMapRequest(request, response)) response.writeHead(404).end()
    })
    await new Promise<void>((resolve) => server.listen(0, resolve))
    const origin = `http://localhost:${(server.address() as AddressInfo).port}`
    const maps = new ServerMap((path) => fetch(`${origin}${String(path)}`))
    try {
      await maps.load('TEST')
      expect(maps.generate('TEST').seedStr).toBe('TEST')
      expect(() => maps.generate('TEST')).toThrow('not loaded')
      expect((await fetch(`${origin}/api/map`)).status).toBe(400)
    } finally {
      server.close()
    }
  })
})
