/* `GET /api/map?seed=`: generates a map and sends it compressed. */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { gzipSync } from 'node:zlib'
import { encodeMap } from '../src/game/world/map-codec.ts'
import { ScenarioGenerator } from '../src/game/world/scenario/scenario-generator.ts'
import { MAP_ENDPOINT } from '../src/game/world/server-map.ts'
import { MAX_SEED_LENGTH } from '../src/game/world/world-constants.ts'

/** Maps kept in memory: replays and retries do not regenerate. */
const CACHE_SIZE = 4

const generator = new ScenarioGenerator()
const cache = new Map<string, Buffer>()

function compressedMap(seed: string): Buffer {
  let body = cache.get(seed)
  if (!body) {
    // ponytail: generation blocks the event loop for a second or two; move it
    // to a worker thread once several players share a server.
    body = gzipSync(encodeMap(generator.generate(seed)), { level: 1 })
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!)
    cache.set(seed, body)
  }
  return body
}

/** @returns False when the request is not for the map API. */
export function handleMapRequest(
  request: IncomingMessage,
  response: ServerResponse,
): boolean {
  const url = new URL(request.url ?? '/', 'http://localhost')
  if (url.pathname !== MAP_ENDPOINT) return false
  const seed = url.searchParams.get('seed') ?? ''
  if (request.method !== 'GET' || !seed || seed.length > MAX_SEED_LENGTH) {
    response.writeHead(400).end()
    return true
  }
  try {
    const body = compressedMap(seed)
    response
      .writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'gzip',
        'Content-Length': body.length,
      })
      .end(body)
  } catch (error) {
    console.error('Cannot generate the map', error)
    response.writeHead(500).end()
  }
  return true
}
