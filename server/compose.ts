/*
 * The one root of the API: the store, the sign-in and every API of the game
 * wired together, their routes tried in one order. `main.ts` serves it behind
 * the built client and the voice relay, `dev-api.ts` behind the Vite servers,
 * both thin options around this factory.
 */
import { existsSync, readFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import { fileURLToPath } from "node:url"
import { createAttachmentsApi } from "./attachments-api.ts"
import { createBank, royConfig } from "./bank.ts"
import { createBoostsApi } from "./boosts-api.ts"
import { createCratesApi } from "./crates-api.ts"
import { createDevProgressionApi } from "./dev-progression.ts"
import { createDiscordAuth, discordConfig } from "./discord-auth.ts"
import { createDiscordBot } from "./discord-bot.ts"
import { gamePlayerOf, handleGameRequest, openConfiguredStore, serverSecret } from "./games-api.ts"
import type { GameStore } from "./game-store.ts"
import { createPortraitApi } from "./portrait-api.ts"
import { createProfileApi } from "./profile-api.ts"
import { createQuestsApi } from "./quests-api.ts"
import { createRoyApi } from "./roy.ts"
import { createQueue } from "./route-scaffold.ts"
import { createSkinsApi } from "./skins-api.ts"
import { createStatsApi } from "./stats-api.ts"
import type { SessionRelay } from "./session-list.ts"
import { handleSessionList } from "./session-list.ts"
import { attachSessionRelay, type UpgradeServer } from "./session-relay.ts"
import { createTelemetryApi } from "./telemetry-api.ts"
import { createTunesApi } from "./tunes-api.ts"
import { createUpdateNotice } from "./update-notice.ts"
import { createWardrobeApi } from "./wardrobe-api.ts"

// Local runs keep their secrets in `.env`, beside the repository: loaded once, before anything reads them.
const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url))
/** What the players read of a new version: the bot says it on Discord. */
const CHANGELOG_FILE = fileURLToPath(new URL("../CHANGELOG.md", import.meta.url))

export interface ComposeOptions {
  /**
   * The environment the server reads. Left out, the `.env` beside the
   * repository is loaded into `process.env`, which is then the environment: a
   * caller that brings its own loads no secrets.
   */
  env?: Record<string, string | undefined>
  /** A store already opened; one is opened from the environment otherwise. */
  store?: GameStore
  /** The transport of the bank and the bot, `fetch` by default. */
  fetch?: typeof fetch
  /** The development root: the gifts of the owner answered, and its bot off unless `DEV_BOT` says otherwise. */
  dev?: boolean
  /** How many times opening the store is tried; a developer server gives up at once. */
  connectAttempts?: number
}

/** The API of the game, wired: its routes in one order, its store, and the sessions of its relay. */
export interface Composition {
  /** The store everything writes to. */
  games: GameStore
  /** Answers a request of the API; `false` when it is none of its routes. */
  handle(request: IncomingMessage, response: ServerResponse): boolean
  /** Attaches the sessions to the HTTP server that upgrades them: the relay they live in. */
  attach(server: UpgradeServer): SessionRelay
}

export const composeApi = async (options: ComposeOptions = {}): Promise<Composition> => {
  if (options.env === undefined && existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE)
  const env = options.env ?? process.env

  const games = options.store ?? (await openConfiguredStore(env, options.connectAttempts))
  const signIn = discordConfig(env)

  if (!signIn) console.warn("Discord sign-in is not configured: open to anyone")

  const secret = serverSecret(env)
  const auth = createDiscordAuth(signIn, secret)
  const roy = royConfig(env, signIn !== null)
  // Every payment and every payout of the game goes through the bank, and the rules of money are decided there.
  const bank = createBank(games, roy, { fetch: options.fetch })
  // A bot of the development server would take the place of the one in production, on the same token.
  const bot = createDiscordBot(options.dev && env.DEV_BOT === "0" ? undefined : env.BOT_TOKEN, env.PUBLIC_URL, games, {
    fetch: options.fetch,
    maintenanceAdminId: env.MAINTENANCE_ADMIN_ID,
    changelog: options.dev ? null : existsSync(CHANGELOG_FILE) ? readFileSync(CHANGELOG_FILE, "utf8") : null,
    bank,
  })
  const portraits = createPortraitApi(games)
  const updateNotice = createUpdateNotice(env.UPDATE_NOTICE_SECRET)
  // The calls of one player go one after the other, every API together: the quests a cleared wave reports and the ledger a claim goes through never wait for themselves.
  const queue = createQueue()
  const handleRoyRequest = createRoyApi(bank, auth.userOf, games, { secret, queue })
  const skins = createSkinsApi(games, auth.userOf, signIn !== null, bank)
  const handleStatsRequest = createStatsApi(games, auth.userOf, signIn !== null)
  const wardrobe = createWardrobeApi(games, auth.userOf, signIn !== null, bank)
  const crates = createCratesApi(games, auth.userOf, signIn !== null, bank)
  const boosts = createBoostsApi(games, auth.userOf, signIn !== null, bank, { queue })
  const attachments = createAttachmentsApi(games, auth.userOf, signIn !== null, bank, { queue })
  // The quests count a cleared wave the profile accepted, and the profile tells the game what they finished: bound once both exist.
  const profile = createProfileApi(games, auth.userOf, signIn !== null, {
    queue,
    currency: bank.currency,
    onWaveCleared: (player, report) => quests.reports.waveCleared(player, report),
  })
  const quests = createQuestsApi(games, auth.userOf, signIn !== null, profile, { bank, queue })
  const handleTelemetryRequest = createTelemetryApi(games, auth.userOf, signIn !== null, quests.reports)
  const tunes = createTunesApi(games, auth.userOf, signIn !== null, bank, { profile, queue })
  const gifts = options.dev ? createDevProgressionApi(games, auth.userOf, signIn !== null, bank, profile) : null

  // Nothing depends on the answer: the bot starts on its own.
  void bot.start()

  // The sessions, once their relay is attached to the HTTP server that upgrades them: the list is not answered before.
  let relay: SessionRelay | null = null

  // The one order every request meets the APIs in, said once here: before the sign-in what anyone may ask —
  // a game is there to be found by all, a portrait is for anyone who looks at a profile, Discord above all —
  // then the sign-in, which refuses the rest of the API, then the progression, the saved games last.
  const routes: ((request: IncomingMessage, response: ServerResponse) => boolean)[] = [
    bot.handle,
    (request, response) => relay !== null && handleSessionList(relay, request, response),
    updateNotice.handle,
    portraits.handle,
    auth.handle,
    handleRoyRequest,
    handleStatsRequest,
    handleTelemetryRequest,
    skins.handle,
    wardrobe.handle,
    profile.handle,
    quests.handle,
    crates.handle,
    tunes.handle,
    attachments.handle,
    boosts.handle,
    ...(gifts ? [gifts.handle] : []),
    (request, response) => handleGameRequest(games, request, response, gamePlayerOf(auth.userOf, signIn !== null)),
  ]

  return {
    games,
    handle: (request: IncomingMessage, response: ServerResponse) => routes.some((route) => route(request, response)),
    attach: (server: UpgradeServer): SessionRelay => {
      const attached = attachSessionRelay(server, auth.allows, games, skins.wornBy, {
        playerOf: auth.userOf,
        players: bot.playersChanged,
        closed: bot.roomClosed,
      })

      bot.setReserve(attached.reserve)
      relay = attached
      return attached
    },
  }
}
