/* Production server: the map API, the sessions and the built client of `dist/`. */
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleMapRequest } from './map-api.ts'
import { attachSessionRelay } from './session-relay.ts'

const ROOT = fileURLToPath(new URL('../dist', import.meta.url))
const PORT = Number(process.env.PORT ?? 4173)
const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const server = createServer((request, response) => {
  if (handleMapRequest(request, response)) return
  const { pathname } = new URL(request.url ?? '/', 'http://localhost')
  try {
    const path = normalize(
      join(
        ROOT,
        pathname === '/' ? 'index.html' : decodeURIComponent(pathname),
      ),
    )
    if (!path.startsWith(ROOT + sep) || !statSync(path).isFile()) {
      throw new Error('Not a file of the build')
    }
    response.writeHead(200, {
      'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream',
    })
    createReadStream(path).pipe(response)
  } catch {
    response.writeHead(404).end()
  }
})
attachSessionRelay(server)
server.listen(PORT, () => {
  console.log(`Pixel Siege server listening on http://localhost:${PORT}`)
})
