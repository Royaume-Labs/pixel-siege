/* Production server: the API, the sessions and the built client of `dist/`. */
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize, sep } from "node:path"
import { fileURLToPath } from "node:url"
import { createGzip } from "node:zlib"
import { createDiscordAuth, discordConfig } from "./discord-auth.ts"
import { createDiscordBot } from "./discord-bot.ts"
import { createBoostsApi } from "./boosts-api.ts"
import { createAttachmentsApi } from "./attachments-api.ts"
import { createCratesApi } from "./crates-api.ts"
import { gamePlayerOf, handleGameRequest, openConfiguredStore, serverSecret } from "./games-api.ts"
import { log } from "./log.ts"
import { createPortraitApi } from "./portrait-api.ts"
import { createProfileApi } from "./profile-api.ts"
import { createQuestsApi, type QuestReports } from "./quests-api.ts"
import { createRoyApi, royConfig } from "./roy.ts"
import { createSkinsApi } from "./skins-api.ts"
import { createShopTill } from "./shop-till.ts"
import { createStatsApi } from "./stats-api.ts"
import { createTunesApi } from "./tunes-api.ts"
import { createTelemetryApi } from "./telemetry-api.ts"
import { createWardrobeApi } from "./wardrobe-api.ts"
import { attachSessionRelay } from "./session-relay.ts"
import { handleSessionList } from "./session-list.ts"
import { createUpdateNotice } from "./update-notice.ts"
import { hostOf, turnCredentials, TURN_USERS_FILE, withShippedRelay, writeTurnUsers } from "./turn.ts"
import { webrtcConfig } from "@/ui/voice/ice-servers"

const ROOT = fileURLToPath(new URL("../dist", import.meta.url))
// Local runs keep their secrets in `.env`, beside the repository.
const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url))
/** What the players read of a new version: the bot says it on Discord. */
const CHANGELOG_FILE = fileURLToPath(new URL("../CHANGELOG.md", import.meta.url))

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)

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

const games = await openConfiguredStore()

// The voice relay of the compose file shares the pair this server keeps, and reads it in the data folder.
const turn = await turnCredentials(process.env, games)

writeTurnUsers(join(process.env.DATA_DIR ?? ".data", TURN_USERS_FILE), turn)

// A relay run outside the compose file takes the pair from the environment: here it is, the first time.
if (turn.drawn) {
  console.log(`Voice relay drawn for this server: TURN_USERNAME=${turn.username} TURN_CREDENTIALS=${turn.credentials}`)
}

const signIn = discordConfig(process.env)

if (!signIn) console.warn("Discord sign-in is not configured: open to anyone")

const auth = createDiscordAuth(signIn, serverSecret())
const roy = royConfig(process.env, signIn !== null)
const bot = createDiscordBot(process.env.BOT_TOKEN, process.env.PUBLIC_URL, games, {
  maintenanceAdminId: process.env.MAINTENANCE_ADMIN_ID,
  changelog: existsSync(CHANGELOG_FILE) ? readFileSync(CHANGELOG_FILE, "utf8") : null,
  roy,
})
const portraits = createPortraitApi(games)
const updateNotice = createUpdateNotice()
const handleRoyRequest = createRoyApi(roy, auth.userOf, games, { secret: serverSecret() })
const skins = createSkinsApi(games, auth.userOf, signIn !== null, roy)

const handleStatsRequest = createStatsApi(games, auth.userOf, signIn !== null)
const wardrobe = createWardrobeApi(games, auth.userOf, signIn !== null, roy)

// The shop of the progression pays through one till: a crate and a boost are never paid at once by one player.
const till = createShopTill(games)
const crates = createCratesApi(games, auth.userOf, signIn !== null, roy, { till })
const boosts = createBoostsApi(games, auth.userOf, signIn !== null, roy, { till })
const attachments = createAttachmentsApi(games, auth.userOf, signIn !== null, roy, { till })
// The quests count a cleared wave the profile accepted, and the profile tells the game what they finished: bound once both exist.
let onWaveCleared: QuestReports["waveCleared"] | undefined
const profile = createProfileApi(games, auth.userOf, signIn !== null, {
  currency: roy ? "roy" : "test",
  onWaveCleared: (player, report) => onWaveCleared!(player, report),
})
const quests = createQuestsApi(games, auth.userOf, signIn !== null, profile, { roy })
onWaveCleared = quests.reports.waveCleared
const handleTelemetryRequest = createTelemetryApi(games, auth.userOf, signIn !== null, quests.reports)
const tunes = createTunesApi(games, auth.userOf, signIn !== null, roy, profile, { till })

// Nothing depends on the answer: the bot starts on its own.
void bot.start()

const server = createServer((request, response) => {
  if (bot.handle(request, response)) return
  // Before the sign-in, which refuses the rest of the API: a game is there to be found by all.
  if (handleSessionList(relay, request, response)) return
  if (updateNotice.handle(request, response)) return
  // Before the sign-in, which refuses the rest of the API: a portrait is for anyone who looks at a profile, Discord above all.
  if (portraits.handle(request, response)) return
  if (auth.handle(request, response)) return
  if (handleRoyRequest(request, response)) return
  if (handleStatsRequest(request, response)) return
  if (handleTelemetryRequest(request, response)) return
  if (skins.handle(request, response)) return
  if (wardrobe.handle(request, response)) return
  if (profile.handle(request, response)) return
  if (quests.handle(request, response)) return
  if (crates.handle(request, response)) return
  if (tunes.handle(request, response)) return
  if (attachments.handle(request, response)) return
  if (boosts.handle(request, response)) return
  if (handleGameRequest(games, request, response, gamePlayerOf(auth.userOf, signIn !== null))) return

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
    games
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

const relay = attachSessionRelay(server, auth.allows, games, skins.wornBy, { playerOf: auth.userOf, players: bot.playersChanged, closed: bot.roomClosed })

bot.setReserve(relay.reserve)
server.listen(PORT, () => {
  log("server listening", { port: PORT })
})
