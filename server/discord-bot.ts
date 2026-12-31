/*
 * The Discord bot, part of the same service. Its commands answer as Components
 * V2 cards: the profile of a player with the outfit they wear and the picture
 * of it, the leaderboard with its tabs, the numbers of the game, a room to
 * join. Every multiplayer room is announced in a channel, and a new version of
 * the game as one card, on each of the channels it is given, whichever server
 * the bot is on. Messages go through the REST API; the commands and the
 * clicks on the cards arrive over the gateway, or over HTTP at
 * `/bot/interactions` when a public endpoint is set, each one signed and
 * verified.
 */
import { createPublicKey, verify as verifySignature, type KeyObject } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import { latestRelease } from "@/shared/changelog"
import { announcedKey, announceRelease, channelsOf } from "./changelog.ts"
import { PLAY_MODES, type PlayMode } from "@/shared/types/telemetry"
import { BOARDS, boardTab, errorCard, helpCard, leaderboardCard, maintenanceCard, noRoomCard, playCard, PROFILE_CUSTOM, profileCard, roomCard, statsCard, type Board } from "./discord-cards.ts"
import { readProfile } from "./discord-profile.ts"
import { createDiscordGateway, type DiscordGateway } from "./discord-gateway.ts"
import type { Bank } from "./bank.ts"
import type { CountersStore, MetaStore, PortraitStore, SkinsStore, WardrobeStore } from "./game-store.ts"
import type { RoomMember } from "./session-relay.ts"
import { log } from "./log.ts"

const API = "https://discord.com/api/v10"
const INTERACTIONS_PATH = "/bot/interactions"
/** Where every room is said: the channel the community gave to the game, and no other. */
export const ANNOUNCE_CHANNEL = "1584032155766497321"
/** Names of Discord users are worth asking for again after this. */
const NAME_MS = 10 * 60 * 1000
/** How many times a message Discord holds back is sent again. */
const RETRIES = 5
/** The avatar, big enough for the card of a profile. */
const AVATAR_PIXELS = 256
const CDN = "https://cdn.discordapp.com"

interface DiscordUser {
  id: string
  username: string
  global_name?: string | null
  avatar?: string | null
}

interface Interaction {
  type: number
  /** Whoever ran the command or clicked a button, in a server or in a direct message. */
  member?: { user?: DiscordUser }
  user?: DiscordUser
  data?: {
    name: string
    options?: {
      name: string
      value: string
    }[]
    resolved?: { users?: Record<string, DiscordUser> }
    /** Of a click on a button of one of the cards. */
    custom_id?: string
    component_type?: number
  }
}

export const COMMANDS = [
  { name: "stats", description: "Le jeu en chiffres : joueurs, parties, zombies" },
  { name: "jouer", description: "Créer une partie et la rejoindre" },
  {
    name: "maintenance",
    description: "Ouvrir ou fermer le jeu",
    options: [
      {
        type: 3,
        name: "état",
        description: "L’état voulu",
        required: true,
        choices: [
          { name: "Activer", value: "on" },
          { name: "Désactiver", value: "off" },
        ],
      },
    ],
  },
  { name: "classement", description: "Les meilleurs joueurs, seul ou en escouade, onglet par onglet" },
  {
    name: "profil",
    description: "La fiche d’un joueur : stats, tenue, skins",
    options: [{ type: 6, name: "membre", description: "Le joueur à regarder, vous sinon" }],
  },
  { name: "aide", description: "Ce que le bot sait faire" },
] as const

const nf = new Intl.NumberFormat("fr-FR")

const option = (interaction: Interaction, name: string) => interaction.data?.options?.find((choice) => choice.name === name)?.value

/** The avatar of a Discord user, bigger than the tiny one of the sign-in. */
const avatarOf = (id: string, hash: string | null | undefined) =>
  hash
    ? `${CDN}/avatars/${id}/${hash}.png?size=${AVATAR_PIXELS}`
    : // Discord's own choice of default picture.
      `${CDN}/embed/avatars/${Number((BigInt(id) >> 22n) % 6n)}.png?size=${AVATAR_PIXELS}`

const refused = (response: ServerResponse) => {
  response.writeHead(500).end()
}

export const createDiscordBot = (
  token: string | undefined,
  /** Where the game is played, without a trailing slash: the buttons point there. */
  publicUrl: string | undefined,
  store: CountersStore & MetaStore & PortraitStore & SkinsStore & WardrobeStore,
  {
    fetch: send = fetch,
    now = Date.now,
    reserve = () => Promise.resolve(""),
    /** The Discord id of the one who may toggle maintenance. */
    maintenanceAdminId = process.env.MAINTENANCE_ADMIN_ID ?? "504392983244832780",
    gateway: gatewayOptions = {},
    changelog = null,
    changelogChannels = channelsOf(process.env.CHANGELOG_CHANNEL_ID),
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
    /** The bank, for the balance of a profile; the shop currency follows it. */
    bank,
  }: {
    fetch?: typeof fetch
    now?: () => number
    reserve?: () => Promise<string>
    maintenanceAdminId?: string
    /** A local gateway in tests, or `false` to stay off the gateway. */
    gateway?:
      | false
      | {
          url?: string
          retryMs?: number
        }
    /** `CHANGELOG.md` as written for the players, `null` where there is none. */
    changelog?: string | null
    /** The channels a new version is announced on, each wherever the bot is: nobody is told without one. */
    changelogChannels?: string[]
    sleep?: (ms: number) => Promise<void>
    bank: Bank
  },
) => {
  const gameUrl = publicUrl?.replace(/\/+$/, "")
  /** Reserves an empty room: wired to the relay once it is up. */
  let reserveRoom = reserve
  let gateway: DiscordGateway | null = null
  /** The application, once started: its id, the key its interactions are signed with, its commands by name. */
  let app: {
    id: string
    key: KeyObject
    commands: ReadonlyMap<string, string>
  } | null = null
  /** The announcement of each room that has one, by its code. */
  const announced = new Map<string, string>()
  /** One announcement change at a time per room: two joins must not race a post. */
  const underWay = new Map<string, Promise<void>>()
  /** The names and avatars of Discord users, asked again after a while. */
  const names = new Map<
    string,
    {
      user: {
        name: string
        avatarUrl: string
      }
      at: number
    }
  >()

  const call = (path: string, init: RequestInit = {}) =>
    send(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
    })

  /** Answers a command or a click that came over the gateway, through the interaction callback. */
  const answerInteraction = async (raw: unknown) => {
    const interaction = raw as Interaction & {
      id: string
      token: string
    }

    if (interaction.type !== 2 && interaction.type !== 3) return

    const answer = await call(`/interactions/${interaction.id}/${interaction.token}/callback`, {
      method: "POST",
      body: JSON.stringify(await answerOf(interaction)),
    })

    if (!answer.ok) console.error(`Interaction answer refused: ${answer.status}`)
  }

  /** Fetches the application, then declares the commands. Never throws. */
  const start = async () => {
    if (!token) {
      console.warn("BOT_TOKEN is not set: the Discord bot is off")
      return
    }

    if (!gameUrl) console.warn("PUBLIC_URL is not set: the jouer command will have no Jouer button")

    try {
      const answer = await call("/oauth2/applications/@me")

      if (!answer.ok) throw new Error(`Application refused: ${answer.status}`)

      const { id, verify_key: verifyKey } = (await answer.json()) as {
        id: string
        verify_key: string
      }
      const key = createPublicKey({
        key: { kty: "OKP", crv: "Ed25519", x: Buffer.from(verifyKey, "hex").toString("base64url") },
        format: "jwk",
      })
      const declared = await call(`/applications/${id}/commands`, { method: "PUT", body: JSON.stringify(COMMANDS) })

      if (!declared.ok) throw new Error(`Commands refused: ${declared.status}`)

      const listed = (await declared.json().catch(() => [])) as unknown
      const commands = new Map(
        (Array.isArray(listed)
          ? (listed as {
              id?: unknown
              name?: unknown
            }[])
          : []
        )
          .filter((entry) => typeof entry.id === "string" && typeof entry.name === "string")
          .map((entry) => [entry.name as string, entry.id as string] as const),
      )

      app = { id, key, commands }
      console.log(`Discord bot ready: application ${id}, commands declared`)

      await announceChangelog()

      if (gatewayOptions !== false) {
        gateway = createDiscordGateway(token, { ...gatewayOptions, onInteraction: answerInteraction })
      }
    } catch (error) {
      console.error("The Discord bot cannot start", error)
    }
  }

  /** A command of the bot as a card names it: its clickable mention when its id is known, its name otherwise. */
  const command = (name: string) => {
    const id = app?.commands.get(name)

    return id ? `</${name}:${id}>` : `/${name}`
  }

  /** Posts a message on a channel, waiting out a rate limit. @returns False when Discord refuses it. */
  const post = async (channel: string, message: object): Promise<boolean> => {
    const body = JSON.stringify(message)

    for (let held = 0; ; held++) {
      const answer = await call(`/channels/${channel}/messages`, { method: "POST", body }).catch(() => null)

      const retryAfter = answer?.status === 429 ? ((await answer.json().catch(() => null)) as { retry_after?: number } | null)?.retry_after : undefined

      if (answer?.ok) return true
      if (retryAfter === undefined || held >= RETRIES) {
        console.error(`Discord refused a message on ${channel} (${answer?.status ?? "unreachable"}): ${body.slice(0, 80)}`)
        return false
      }

      await sleep(retryAfter * 1000)
    }
  }

  /**
   * Says the latest release of the game on each of its channels, unless it was
   * said there already. A channel is looked up by its id alone, so it may stand
   * on any server the bot is on; one the bot cannot speak on is named in the
   * log, and the others are told all the same. A release said while the bot was
   * given one channel alone is not said again on the first of them.
   */
  const announceChangelog = async () => {
    const release = changelog ? latestRelease(changelog) : null

    if (!release || changelogChannels.length === 0) return

    const changelogUrl = gameUrl ? `${gameUrl}/?updates` : undefined
    // A release said while the bot was given one channel was said on the first of them.
    const saidBefore = (await store.meta(announcedKey(release.version))) !== null
    let sent = 0

    for (const [place, channel] of changelogChannels.entries()) {
      if (saidBefore && place === 0) continue

      const found = await call(`/channels/${channel}`).catch(() => null)

      if (!found?.ok) {
        console.warn(
          `Pixel Siege ${release.version} is not announced on ${channel}: Discord answers ${found?.status ?? "nothing"}. Is the bot on that server, and may it speak there?`,
        )
        continue
      }

      const { name } = (await found.json().catch(() => ({}))) as { name?: string }
      const went = await announceRelease(store, release, (message) => post(channel, message), changelogUrl, channel)

      // Nothing goes where the release was said already.
      if (went) console.log(`Announced Pixel Siege ${release.version} on #${name ?? channel} (${channel})`)
      sent += went
    }

    if (sent) console.log(`Announced Pixel Siege ${release.version} on Discord: ${sent} message(s)`)
  }

  /** The name and avatar of a Discord user, kept for a while. */
  const userOf = async (id: string) => {
    const known = names.get(id)

    if (known && now() - known.at < NAME_MS) return known.user

    const answer = await call(`/users/${id}`).catch(() => null)

    const user = answer?.ok
      ? ((await answer.json()) as {
          username: string
          global_name?: string | null
          avatar?: string | null
        })
      : null
    const found = { name: user?.global_name || user?.username || "Joueur inconnu", avatarUrl: avatarOf(id, user?.avatar) }

    names.set(id, { user: found, at: now() })
    return found
  }

  /** The board of a mode: its best members, as many as asked. */
  const boardOf = (mode: PlayMode, by: Board) => (players: number) => (by === "zombies" ? store.topKills(players, mode) : store.topWaves(players, mode))

  const scoreOf = (
    by: Board,
    counters: {
      kills?: number
      wave?: number
    },
  ) => (by === "zombies" ? `${nf.format(counters.kills ?? 0)} zombies` : `vague ${nf.format(counters.wave ?? 0)}`)
  /** The mark of the first three of a board: beyond, their rank. */
  const markOf = (rank: number) => ["🥇", "🥈", "🥉"][rank] ?? `${rank + 1}.`
  const iconOf = (by: Board) => (by === "zombies" ? "🧟" : "🌊")

  /** The card of one leaderboard, its members named. */
  const classementOf = async (mode: PlayMode, by: Board): Promise<object> => {
    const members = await boardOf(mode, by)(10)

    const lines = await Promise.all(
      members.map(async ({ player, ...counters }, index) => {
        const { name } = await userOf(player.slice("discord:".length))
        return `${markOf(index)} **${name}** — ${iconOf(by)} ${scoreOf(by, counters)}`
      }),
    )

    return leaderboardCard(mode, by, lines)
  }

  /** The card of the profile of one player, what Discord knows of them said first. */
  const profileFor = async (id: string, given?: DiscordUser | null): Promise<object> => {
    const name = given?.global_name || given?.username
    const who = name ? { name, avatarUrl: avatarOf(id, given?.avatar) } : await userOf(id)
    const profile = await readProfile(store, bank, gameUrl, id, who)

    return profileCard(profile, gameUrl, command)
  }

  /** The best of one board in a mode, as a line of the numbers of the game. */
  const bestLine = async (mode: PlayMode, by: Board): Promise<string | null> => {
    const [first] = await boardOf(mode, by)(1)

    if (!first) return null

    const { name } = await userOf(first.player.slice("discord:".length))

    const who = by === "zombies" ? "🎯 Tueur" : "🏅 Vagues"
    return `${who} : **${name}** — ${iconOf(by)} ${scoreOf(by, first)}`
  }

  const answerCommand = async (interaction: Interaction): Promise<object> => {
    const name = interaction.data?.name ?? ""
    const member = interaction.member?.user ?? interaction.user

    log("bot command", { command: name, discord: member?.id })

    if (name === "maintenance") {
      if (member?.id !== maintenanceAdminId) {
        log("maintenance refused", { discord: member?.id })
        return maintenanceCard("Seul l’administrateur peut faire ça.")
      }

      const enabled = option(interaction, "état") === "on"
      await store.setMaintenance(enabled)
      log("maintenance", { closed: enabled, discord: member.id })

      return maintenanceCard(enabled ? "Le jeu est fermé." : "Le jeu est rouvert.")
    }
    if (name === "jouer") {
      const code = await reserveRoom()

      return code ? playCard(code, gameUrl) : noRoomCard()
    }
    if (name === "stats") {
      const totals = await store.telemetryTotals()
      const bests = (await Promise.all(BOARDS.map((by) => bestLine("solo", by)))).flatMap((line) => (line ? [line] : []))

      return statsCard(totals, bests, gameUrl)
    }
    if (name === "aide") return helpCard(gameUrl, command)
    if (name === "profil") {
      // The member asked about, the one who ran the command otherwise.
      const asked = option(interaction, "membre")
      const self = interaction.member?.user ?? interaction.user
      const id = asked ?? self?.id ?? ""
      const resolved = interaction.data?.resolved?.users?.[id]

      return profileFor(id, resolved ?? self)
    }
    // classement, the only command left: alone first, since it is what a player proves on their own.
    return classementOf("solo", "zombies")
  }

  /** A click on one of the cards: the tabs of the leaderboard, the profile of whoever clicked. */
  const answerComponent = async (
    interaction: Interaction,
  ): Promise<{
    type: number
    data: object
  } | null> => {
    const customId = interaction.data?.custom_id ?? ""
    const member = interaction.member?.user ?? interaction.user
    const clicked = PLAY_MODES.flatMap((mode) => BOARDS.map((by) => ({ mode, by, id: boardTab(mode, by) }))).find(({ id }) => customId.startsWith(`${id}:`))

    if (clicked) {
      log("bot command", { command: `classement:${clicked.mode}:${clicked.by}`, discord: member?.id })
      // The message clicked becomes the board asked for.
      return {
        type: 7,
        data: await classementOf(clicked.mode, clicked.by),
      }
    }
    if (customId === PROFILE_CUSTOM && member) {
      log("bot command", { command: "profil:moi", discord: member.id })
      return {
        type: 4,
        data: await profileFor(member.id, member),
      }
    }

    return null
  }

  /** What answers an interaction, be it a command or a click: never throws. */
  const answerOf = async (
    interaction: Interaction,
  ): Promise<{
    type: number
    data: object
  }> => {
    try {
      if (interaction.type === 3) {
        const answer = await answerComponent(interaction)

        if (answer) return answer
      }

      if (interaction.type === 2) return {
        type: 4,
        data: await answerCommand(interaction),
      }

      return {
        type: 4,
        data: helpCard(gameUrl),
      }
    } catch (error) {
      console.error("The bot cannot answer", error)
      return {
        type: 4,
        data: errorCard(),
      }
    }
  }

  /** Says the room in the channel, then keeps it said as the members change. */
  const playersChanged = async (code: string, members: RoomMember[]) => {
    // A room nobody signed in to is nothing to say.
    if (members.length === 0 && !announced.has(code)) return

    const known = announced.get(code)
    const message = roomCard(code, members, gameUrl)

    if (known) {
      await call(`/channels/${ANNOUNCE_CHANNEL}/messages/${known}`, { method: "PATCH", body: JSON.stringify(message) })
      return
    }

    const answer = await call(`/channels/${ANNOUNCE_CHANNEL}/messages`, { method: "POST", body: JSON.stringify(message) })

    if (!answer.ok) throw new Error(`Announcement refused: ${answer.status}`)

    announced.set(code, ((await answer.json()) as { id: string }).id)
  }

  /** Announces without blocking the relay, one change after the other; without a token, the bot is off and nothing is said. */
  const announce = (code: string, change: () => Promise<void>) => {
    if (!token) return

    const chained = underWay.get(code) ?? Promise.resolve()
    const run = chained
      .then(change)
      .catch((error: unknown) => console.error("The room cannot be announced", error))
      .then(() => {
        if (underWay.get(code) === run) underWay.delete(code)
      })

    underWay.set(code, run)
  }

  /** The room is gone for good: the announcement goes with it. */
  const forget = async (code: string) => {
    const known = announced.get(code)

    announced.delete(code)
    if (known) await call(`/channels/${ANNOUNCE_CHANNEL}/messages/${known}`, { method: "DELETE" }).catch(() => null)
  }

  /** @returns False when the request is not for the bot. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== INTERACTIONS_PATH) return false

    void (async () => {
      const reply = (status: number, body?: object) => {
        response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(body && JSON.stringify(body))
      }

      if (!token || !app) return reply(503)
      if (request.method !== "POST") return reply(405)

      let body = ""

      for await (const chunk of request) body += chunk

      const signature = request.headers["x-signature-ed25519"]
      const timestamp = request.headers["x-signature-timestamp"]

      if (typeof signature !== "string" || typeof timestamp !== "string") return reply(401)
      if (Math.abs(now() / 1000 - Number(timestamp)) > 300) return reply(401)
      if (!verifySignature(null, Buffer.from(timestamp + body), app.key, Buffer.from(signature, "hex"))) return reply(401)

      const interaction = JSON.parse(body) as Interaction

      if (interaction.type === 1) return reply(200, { type: 1 })

      return reply(200, await answerOf(interaction))
    })().catch(() => refused(response))

    return true
  }

  return {
    start,
    handle,
    stop: () => gateway?.stop(),
    /** Wires the reserve of the relay: the rooms the `jouer` command hands out. */
    setReserve: (reserve: () => Promise<string>) => void (reserveRoom = reserve),
    /** The members of a room changed: the announcement follows. */
    playersChanged: (code: string, members: RoomMember[]) => void announce(code, () => playersChanged(code, members)),
    /** The room is gone for good: the announcement goes with it. */
    roomClosed: (code: string) => void announce(code, () => forget(code)),
  }
}
