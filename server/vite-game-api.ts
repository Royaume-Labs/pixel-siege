/* Serves the API and the sessions from the Vite dev and preview servers. */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Connect, HttpServer, Plugin } from 'vite'
import { createDiscordAuth, discordConfig } from './discord-auth.ts'
import { createDiscordBot } from './discord-bot.ts'
import { handleGameRequest, openConfiguredStore, serverSecret } from './games-api.ts'
import type { GameStore } from './game-store.ts'
import { createRoyApi, royConfig } from './roy.ts'
import { createSkinsApi } from './skins-api.ts'
import { createStatsApi } from './stats-api.ts'
import { createTelemetryApi } from './telemetry-api.ts'
import { attachSessionRelay, type RoomHooks } from './session-relay.ts'

// Local runs keep their secrets in `.env`, beside the repository.
const ENV_FILE = fileURLToPath(new URL('../.env', import.meta.url))

/** Vitest goes through the dev hooks too: it must neither load secrets nor call Discord. */
const loadLocalEnv = () => {
  if (process.env.VITEST) return

  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
}

type Auth = ReturnType<typeof createDiscordAuth>

function api(auth: Auth, games: GameStore) {
  const signIn = discordConfig(process.env) !== null
  const roy = royConfig(process.env, signIn)
  const handleRoyRequest = createRoyApi(roy, auth.userOf, games)
  const skins = createSkinsApi(games, auth.userOf, signIn, roy)
  const handleStatsRequest = createStatsApi(games, auth.userOf, signIn)
  const handleTelemetryRequest = createTelemetryApi(games, auth.userOf, signIn)
  const bot = createDiscordBot(process.env.BOT_TOKEN, process.env.PUBLIC_URL, games)

  // Nothing depends on the answer: the bot starts on its own.
  if (!process.env.VITEST) void bot.start()

  const relay: RoomHooks = { playerOf: auth.userOf, players: bot.playersChanged, closed: bot.roomClosed }
  const middleware: Connect.NextHandleFunction = (request, response, next) => {
    if (bot.handle(request, response)) return
    if (auth.handle(request, response)) return
    if (handleRoyRequest(request, response)) return
    if (handleStatsRequest(request, response)) return
    if (handleTelemetryRequest(request, response)) return
    if (skins.handle(request, response)) return

    if (!handleGameRequest(games, request, response)) next()
  }
  return { middleware, wornBy: skins.wornBy, relay, bot }
}

const discordAuth = () => createDiscordAuth(discordConfig(process.env), serverSecret())

/** Serves the API and the sessions of a Vite server, once its store answers. */
function attach(server: { middlewares: Connect.Server; httpServer?: HttpServer | null }) {
  loadLocalEnv()
  const auth = discordAuth()
  const opened = openConfiguredStore().then((games) => ({ games, ...api(auth, games) }))

  // A request waits for the store rather than falls through to the pages.
  server.middlewares.use((request, response, next) => {
    void opened.then(
      ({ middleware }) => middleware(request, response, next),
      (error: unknown) => {
        console.error('The store cannot be opened', error)
        response.writeHead(500).end()
      },
    )
  })

  void opened.then(({ games, wornBy, relay, bot }) => {
    if (!server.httpServer) return

    const attached = attachSessionRelay(server.httpServer, auth.allows, games, wornBy, relay)

    bot.setReserve(attached.reserve)
  })
}

export function gameApi(): Plugin {
  return { name: 'pixel-siege-api', configureServer: attach, configurePreviewServer: attach }
}
