/* The API and the sessions of the Vite dev and preview servers. `vite-game-api.ts` opens them for a server once it runs. */
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import type { Connect, HttpServer } from "vite"
import { createDiscordAuth, discordConfig } from "./discord-auth.ts"
import { createDiscordBot } from "./discord-bot.ts"
import { createDevProgressionApi } from "./dev-progression.ts"
import { createAttachmentsApi } from "./attachments-api.ts"
import { createBoostsApi } from "./boosts-api.ts"
import { createCratesApi } from "./crates-api.ts"
import { gamePlayerOf, handleGameRequest, openConfiguredStore, serverSecret } from "./games-api.ts"
import type { GameStore } from "./game-store.ts"
import { createPortraitApi } from "./portrait-api.ts"
import { createProfileApi } from "./profile-api.ts"
import { createQuestsApi, type QuestReports } from "./quests-api.ts"
import { createRoyApi, royConfig } from "./roy.ts"
import { createSkinsApi } from "./skins-api.ts"
import { createShopTill } from "./shop-till.ts"
import { createStatsApi } from "./stats-api.ts"
import { createTunesApi } from "./tunes-api.ts"
import { createTelemetryApi } from "./telemetry-api.ts"
import { attachSessionRelay, type RoomHooks } from "./session-relay.ts"
import { handleSessionList, type SessionRelay } from "./session-list.ts"
import { createUpdateNotice } from "./update-notice.ts"
import { createWardrobeApi } from "./wardrobe-api.ts"

// Local runs keep their secrets in `.env`, beside the repository.
const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url))

const loadLocalEnv = () => {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
}

type Auth = ReturnType<typeof createDiscordAuth>

const api = (auth: Auth, games: GameStore) => {
  const signIn = discordConfig(process.env) !== null
  const roy = royConfig(process.env, signIn)
  const handleRoyRequest = createRoyApi(roy, auth.userOf, games)
  const skins = createSkinsApi(games, auth.userOf, signIn, roy)
  const wardrobe = createWardrobeApi(games, auth.userOf, signIn, roy)
  const till = createShopTill(games)
  const crates = createCratesApi(games, auth.userOf, signIn, roy, { till })
  const boosts = createBoostsApi(games, auth.userOf, signIn, roy, { till })
  const attachments = createAttachmentsApi(games, auth.userOf, signIn, roy, { till })
  let onWaveCleared: QuestReports["waveCleared"] | undefined
  const profile = createProfileApi(games, auth.userOf, signIn, {
    currency: roy ? "roy" : "test",
    onWaveCleared: (player, report) => onWaveCleared!(player, report),
  })
  const quests = createQuestsApi(games, auth.userOf, signIn, profile, { roy })
  onWaveCleared = quests.reports.waveCleared
  const tunes = createTunesApi(games, auth.userOf, signIn, roy, profile, { till })
  // Development gifts: here and not in `main.ts`, the production server never answers them.
  const gifts = createDevProgressionApi(games, auth.userOf, signIn, roy, profile)
  const handleStatsRequest = createStatsApi(games, auth.userOf, signIn)
  const handleTelemetryRequest = createTelemetryApi(games, auth.userOf, signIn, quests.reports)
  const portraits = createPortraitApi(games)
  // A bot of the development server would take the place of the one in production, on the same token: `DEV_BOT=0` leaves it off.
  const bot = createDiscordBot(process.env.DEV_BOT === "0" ? undefined : process.env.BOT_TOKEN, process.env.PUBLIC_URL, games, { roy })
  const updateNotice = createUpdateNotice()

  // Nothing depends on the answer: the bot starts on its own.
  void bot.start()

  const relay: RoomHooks = { playerOf: auth.userOf, players: bot.playersChanged, closed: bot.roomClosed }
  const middleware: Connect.NextHandleFunction = (request, response, next) => {
    if (bot.handle(request, response)) return
    if (updateNotice.handle(request, response)) return
    // Before the sign-in, which refuses the rest of the API: a portrait is for anyone who looks at a profile.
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
    if (gifts.handle(request, response)) return

    if (!handleGameRequest(games, request, response, gamePlayerOf(auth.userOf, signIn))) next()
  }
  return { middleware, wornBy: skins.wornBy, relay, bot }
}

const discordAuth = () => createDiscordAuth(discordConfig(process.env), serverSecret())

/** Answers the requests of a Vite server once its store answers, and attaches the sessions to its HTTP server. */
export const open = (server: {
  httpServer?: HttpServer | null
}): Promise<{ middleware: Connect.NextHandleFunction }> => {
  // Vitest goes through the dev hooks too: it must neither load secrets, nor call Discord, nor open a store.
  if (process.env.VITEST)
    return Promise.resolve({
      middleware: (_request, _response, next) => next(),
    })

  loadLocalEnv()
  const auth = discordAuth()
  /** The sessions, once their relay is attached to the server of Vite. */
  let sessions: SessionRelay | null = null
  // One attempt: a developer without a database gets the reason at once, not a minute later.
  const opened = openConfiguredStore(process.env, 1).then((games) => {
    const rest = api(auth, games)
    const middleware: Connect.NextHandleFunction = (request, response, next) => {
      // Before the rest, which the sign-in may refuse: a game is there to be found by all.
      if (sessions && handleSessionList(sessions, request, response)) return

      rest.middleware(request, response, next)
    }

    return { games, middleware, wornBy: rest.wornBy, relay: rest.relay, bot: rest.bot }
  })

  void opened.then(({ games, wornBy, relay, bot }) => {
    if (!server.httpServer) return

    sessions = attachSessionRelay(server.httpServer, auth.allows, games, wornBy, relay)

    bot.setReserve(sessions.reserve)
  })

  return opened
}
