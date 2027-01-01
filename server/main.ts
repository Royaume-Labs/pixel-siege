/* Production server: the API, the sessions and the built client of `dist/`. */
import { createReadStream, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { createGzip } from "node:zlib"
import { composeApi } from "./compose.ts"
import { log } from "./log.ts"
import { hostOf, turnCredentials, TURN_USERS_FILE, withShippedRelay, writeTurnUsers } from "./turn.ts"
import { webrtcConfig } from "@/shared/voice/ice-servers"

const ROOT = fileURLToPath(new URL("../dist", import.meta.url))

const PORT = Number(process.env.PORT ?? 4173)
const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".woff": "font/woff",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
}

/** `assets/name-hash.ext`, written by Vite. */
const BUNDLE = /^\/assets\/[^/]+-[\w-]{8}\.\w+$/
/** Text and voxel models, which shrink three times or more on the way. */
const COMPRESSED = new Set([".html", ".js", ".css", ".json", ".glb", ".gltf"])

const api = await composeApi()

// The voice relay of the compose file shares the pair this server keeps, and reads it in the data folder.
const turn = await turnCredentials(process.env, api.games)

writeTurnUsers(join(process.env.DATA_DIR ?? ".data", TURN_USERS_FILE), turn)

// A relay run outside the compose file takes the pair from the environment: here it is, the first time.
if (turn.drawn) {
  console.log(`Voice relay drawn for this server: TURN_USERNAME=${turn.username} TURN_CREDENTIALS=${turn.credentials}`)
}

const server = createServer((request, response) => {
  if (api.handle(request, response)) return

  const { pathname } = new URL(request.url ?? "/", "http://localhost")

  if (pathname === "/api/webrtc") {
    // The shipped relay is reached at the address the browser reached the game.
    const ice = webrtcConfig(withShippedRelay(process.env, turn, hostOf(process.env.PUBLIC_URL ?? "") || hostOf(request.headers.host ?? "")))
    response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(ice))
    return
  }
  if (pathname === "/health") {
    response.writeHead(200, { "Content-Type": "text/plain" }).end("ok")
    return
  }
  if (pathname === "/api/maintenance") {
    api.games
      .maintenance()
      .then((enabled) => response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify({ enabled })))
      .catch((error: unknown) => {
        console.error("Maintenance request failed", error)
        response.writeHead(500).end()
      })
    return
  }

  try {
    const path = normalize(join(ROOT, pathname === "/" ? "index.html" : decodeURIComponent(pathname)))
    const stats = statSync(path)

    if (!path.startsWith(ROOT + sep) || !stats.isFile()) {
      throw new Error("Not a file of the build")
    }
    // Vite names its bundles after their content; the rest is checked again.
    const etag = `"${stats.size}-${Math.floor(stats.mtimeMs)}"`
    const headers = {
      "Content-Type": TYPES[extname(path)] ?? "application/octet-stream",
      "Cache-Control": BUNDLE.test(pathname) ? "public, max-age=31536000, immutable" : "no-cache",
      ETag: etag,
    }

    if (request.headers["if-none-match"] === etag) {
      response.writeHead(304, headers).end()
      return
    }

    const gzip = COMPRESSED.has(extname(path)) && /\bgzip\b/.test(request.headers["accept-encoding"] ?? "")
    response.writeHead(200, { ...headers, Vary: "Accept-Encoding", ...(gzip ? { "Content-Encoding": "gzip" } : { "Content-Length": stats.size }) })
    const file = createReadStream(path)
    if (gzip) file.pipe(createGzip()).pipe(response)
    else file.pipe(response)
  } catch {
    response.writeHead(404).end()
  }
})

api.attach(server)
server.listen(PORT, () => {
  log("server listening", { port: PORT })
})
