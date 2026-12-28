/*
 * The Discord bot, part of the same service. Slash commands answer the public
 * statistics of the game, every multiplayer room is announced in a channel,
 * built with Components V2, and a new version of the game as one card grouped
 * by section. Messages go through the REST API; the commands arrive over the
 * gateway, or over HTTP at `/bot/interactions` when a public endpoint is set,
 * each one signed and verified.
 */
import { createPublicKey, verify as verifySignature, type KeyObject } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { latestRelease } from '../src/shared/changelog.ts'
import { announceRelease } from './changelog.ts'
import { createDiscordGateway, type DiscordGateway } from './discord-gateway.ts'
import type { GameStore } from './game-store.ts'
import type { RoomMember } from './session-relay.ts'
import { log } from './log.ts'

const API = 'https://discord.com/api/v10'
const INTERACTIONS_PATH = '/bot/interactions'
/** Where every room is said: the channel the community gave to the game, and no other. */
export const ANNOUNCE_CHANNEL = '1584032155766497321'
/** The Discord flag that switches a message to Components V2. */
const IS_COMPONENTS_V2 = 1 << 15
/** Members of a room shown in the gallery: Discord caps a gallery at ten items. */
const GALLERY = 10
/** Names of Discord users are worth asking for again after this. */
const NAME_MS = 10 * 60 * 1000
/** How many times a message Discord holds back is sent again. */
const RETRIES = 5

interface DiscordUser {
  id: string
  username: string
  global_name?: string | null
}

interface Interaction {
  type: number
  /** Whoever ran the command, in a server or in a direct message. */
  member?: { user?: DiscordUser }
  user?: DiscordUser
  data?: {
    name: string
    options?: {
      name: string
      value: string
    }[]
    resolved?: { users?: Record<string, DiscordUser> }
  }
}

const COMMANDS = [
  { name: 'stats', description: 'Les statistiques publiques de Pixel Siege' },
  { name: 'jouer', description: 'Créer une partie et la rejoindre' },
  {
    name: 'maintenance',
    description: 'Ouvrir ou fermer le jeu',
    options: [
      {
        type: 3,
        name: 'état',
        description: 'L’état voulu',
        required: true,
        choices: [
          { name: 'Activer', value: 'on' },
          { name: 'Désactiver', value: 'off' },
        ],
      },
    ],
  },
  {
    name: 'classement',
    description: 'Les meilleurs joueurs de Pixel Siege',
    options: [
      {
        type: 3,
        name: 'par',
        description: 'Le classement voulu',
        required: true,
        choices: [
          { name: 'Vagues', value: 'vagues' },
          { name: 'Zombies', value: 'zombies' },
          { name: 'Victoires', value: 'victoires' },
        ],
      },
    ],
  },
  {
    name: 'profil',
    description: 'Les statistiques d’un joueur',
    options: [{ type: 6, name: 'membre', description: 'Le joueur à regarder, vous sinon' }],
  },
] as const

const nf = new Intl.NumberFormat('fr-FR')

const option = (interaction: Interaction, name: string) => interaction.data?.options?.find((choice) => choice.name === name)?.value

/** The avatar, bigger than the tiny one of the sign-in. */
const bigAvatar = (url: string) => url.replace('size=32', 'size=128')

const refused = (response: ServerResponse) => {
  response.writeHead(500).end()
}

export function createDiscordBot(
  token: string | undefined,
  /** Where the game is played, without a trailing slash: the `Jouer` button points there. */
  publicUrl: string | undefined,
  store: GameStore,
  {
    fetch: send = fetch,
    now = Date.now,
    reserve = () => Promise.resolve(''),
    /** The Discord id of the one who may toggle maintenance. */
    maintenanceAdminId = process.env.MAINTENANCE_ADMIN_ID ?? '504392983244832780',
    gateway: gatewayOptions = {},
    changelog = null,
    changelogChannelId = process.env.CHANGELOG_CHANNEL_ID,
    sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms)),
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
    /** The channel a new version is announced on: nobody is told without it. */
    changelogChannelId?: string
    sleep?: (ms: number) => Promise<void>
  } = {},
) {
  /** Reserves an empty room: wired to the relay once it is up. */
  let reserveRoom = reserve
  let gateway: DiscordGateway | null = null
  /** The application, once started: its id and the key its interactions are signed with. */
  let app: {
    id: string
    key: KeyObject
  } | null = null
  /** The announcement of each room that has one, by its code. */
  const announced = new Map<string, string>()
  /** One announcement change at a time per room: two joins must not race a post. */
  const underWay = new Map<string, Promise<void>>()
  /** The names of Discord users, asked again after a while. */
  const names = new Map<
    string,
    {
      name: string
      at: number
    }
  >()

  const call = (path: string, init: RequestInit = {}) =>
    send(`${API}${path}`, {
      ...init,
      headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    })

  /** Answers a command that came over the gateway, through the interaction callback. */
  async function answerInteraction(raw: unknown) {
    const interaction = raw as Interaction & {
      id: string
      token: string
    }

    if (interaction.type !== 2) return

    const answer = await call(`/interactions/${interaction.id}/${interaction.token}/callback`, {
      method: 'POST',
      body: JSON.stringify({ type: 4, data: await command(interaction) }),
    })

    if (!answer.ok) console.error(`Interaction answer refused: ${answer.status}`)
  }

  /** Fetches the application, then declares the commands. Never throws. */
  async function start() {
    if (!token) {
      console.warn('BOT_TOKEN is not set: the Discord bot is off')
      return
    }

    if (!publicUrl) console.warn('PUBLIC_URL is not set: the jouer command will have no Jouer button')

    try {
      const answer = await call('/oauth2/applications/@me')

      if (!answer.ok) throw new Error(`Application refused: ${answer.status}`)

      const { id, verify_key: verifyKey } = (await answer.json()) as {
        id: string
        verify_key: string
      }
      const key = createPublicKey({
        key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(verifyKey, 'hex').toString('base64url') },
        format: 'jwk',
      })
      const declared = await call(`/applications/${id}/commands`, { method: 'PUT', body: JSON.stringify(COMMANDS) })

      if (!declared.ok) throw new Error(`Commands refused: ${declared.status}`)

      app = { id, key }
      console.log(`Discord bot ready: application ${id}, commands declared`)

      await announceChangelog()

      if (gatewayOptions !== false) {
        gateway = createDiscordGateway(token, { ...gatewayOptions, onInteraction: answerInteraction })
      }
    } catch (error) {
      console.error('The Discord bot cannot start', error)
    }
  }

  /** Posts a message on a channel, waiting out a rate limit. @returns False when Discord refuses it. */
  async function post(channel: string, message: object): Promise<boolean> {
    const body = JSON.stringify(message)

    for (let held = 0; ; held++) {
      const answer = await call(`/channels/${channel}/messages`, { method: 'POST', body }).catch(() => null)

      const retryAfter = answer?.status === 429 ? ((await answer.json().catch(() => null)) as { retry_after?: number } | null)?.retry_after : undefined

      if (answer?.ok) return true
      if (retryAfter === undefined || held >= RETRIES) {
        console.error(`Discord refused a message (${answer?.status ?? 'unreachable'}): ${body.slice(0, 80)}`)
        return false
      }

      await sleep(retryAfter * 1000)
    }
  }

  /** Says the latest release of the game on its channel, unless it was said already. */
  async function announceChangelog() {
    if (!changelogChannelId || !changelog) return

    const release = latestRelease(changelog)
    const changelogUrl = publicUrl ? `${publicUrl.replace(/\/+$/, '')}/?updates` : undefined
    const sent = await announceRelease(store, release, (message) => post(changelogChannelId!, message), changelogUrl)

    if (sent) console.log(`Announced Pixel Siege ${release!.version} on Discord: ${sent} message(s)`)
  }

  /** The display name of a Discord user, kept for a while. */
  async function nameOf(id: string) {
    const known = names.get(id)

    if (known && now() - known.at < NAME_MS) return known.name

    const answer = await call(`/users/${id}`).catch(() => null)

    const user = answer?.ok
      ? ((await answer.json()) as {
          username: string
          global_name?: string | null
        })
      : null
    const name = user?.global_name || user?.username || 'Joueur inconnu'

    names.set(id, { name, at: now() })
    return name
  }

  const embed = (
    title: string,
    description: string,
    fields: {
      name: string
      value: string
    }[],
  ) => ({
    embeds: [{ title, description, color: 0x3ba55d, fields }],
  })

  async function command(interaction: Interaction): Promise<object> {
    const name = interaction.data?.name ?? ''
    const member = interaction.member?.user ?? interaction.user

    log('bot command', { command: name, discord: member?.id })

    if (name === 'maintenance') {
      if (member?.id !== maintenanceAdminId) {
        log('maintenance refused', { discord: member?.id })
        return embed('Pixel Siege — Maintenance', 'Seul l’administrateur peut faire ça.', [])
      }

      const enabled = option(interaction, 'état') === 'on'
      await store.setMaintenance(enabled)
      log('maintenance', { closed: enabled, discord: member.id })

      return embed('Pixel Siege — Maintenance', enabled ? 'Le jeu est fermé.' : 'Le jeu est rouvert.', [])
    }
    if (name === 'jouer') {
      const code = await reserveRoom()

      if (!code) return embed('Pixel Siege', 'Le serveur ne peut pas créer de partie pour le moment.', [])

      const play = `${(publicUrl ?? '').replace(/\/+$/, '')}/?code=${code}`

      return {
        ...embed('Pixel Siege — Partie créée', `Le salon \`${code}\` attend ses joueurs : rejoignez-le depuis le jeu, ou cliquez.`, []),
        ...(publicUrl && {
          components: [
            {
              type: 1,
              components: [{ type: 2, style: 5, label: 'Jouer', url: play }],
            },
          ],
        }),
      }
    }
    if (name === 'stats') {
      const { players, runs, victories, kills } = await store.telemetryTotals()

      return embed('Pixel Siege — Statistiques', 'Ce que la communauté a fait, parties après parties.', [
        { name: 'Joueurs', value: nf.format(players) },
        { name: 'Parties', value: nf.format(runs) },
        { name: 'Victoires', value: nf.format(victories) },
        { name: 'Zombies tués', value: nf.format(kills) },
      ])
    }
    if (name === 'profil') {
      // The member asked about, the one who ran the command otherwise.
      const asked = option(interaction, 'membre')
      const self = interaction.member?.user ?? interaction.user
      const id = asked ?? self?.id ?? ''
      const resolved = interaction.data?.resolved?.users?.[id]
      const shown = resolved?.global_name || resolved?.username || self?.global_name || self?.username || (await nameOf(id))
      const { kills, runs, victories, bestWave } = await store.playerCounters(`discord:${id}`)

      return embed(`Pixel Siege — ${shown}`, 'Les statistiques publiques du joueur.', [
        { name: 'Zombies tués', value: nf.format(kills) },
        { name: 'Meilleure vague', value: nf.format(bestWave) },
        { name: 'Parties', value: nf.format(runs) },
        { name: 'Victoires', value: nf.format(victories) },
      ])
    }
    // classement, the only command left.
    const by = option(interaction, 'par')
    const board = by === 'zombies' ? store.topKills : by === 'victoires' ? store.topVictories : store.topWaves
    const members = await board(10)

    const lines = await Promise.all(
      members.map(async ({ player, ...counters }, index) => {
        const name = await nameOf(player.slice('discord:'.length))

        const score =
          'kills' in counters
            ? `${nf.format(counters.kills)} zombies`
            : 'victories' in counters
              ? `${nf.format(counters.victories)} victoires`
              : `vague ${nf.format(counters.wave)}`
        return `${index + 1}. **${name}** — ${score}`
      }),
    )

    const title = by === 'zombies' ? 'Classement — Zombies' : by === 'victoires' ? 'Classement — Victoires' : 'Classement — Vagues'

    return embed(`Pixel Siege — ${title}`, lines.length ? lines.join('\n') : 'Personne encore : soyez les premiers.', [])
  }

  /** The announcement of a room, as the members change. */
  function roomMessage(code: string, members: RoomMember[]) {
    return {
      flags: IS_COMPONENTS_V2,
      components: [
        {
          type: 17,
          accent_color: 0x3ba55d,
          components: [
            {
              type: 10,
              content: `## 🚁 Rejoignez le salon \`${code}\`\n**${nf.format(members.length)}** joueur(s) en ligne — créé par **${members[0]?.name ?? 'un inconnu'}**`,
            },
            { type: 14, divider: true },
            ...(members.length > 0
              ? [
                  {
                    type: 12,
                    items: members.slice(0, GALLERY).map((member) => ({
                      media: { url: bigAvatar(member.avatarUrl) },
                    })),
                  },
                ]
              : []),
          ],
        },
      ],
    }
  }

  /** Says the room in the channel, then keeps it said as the members change. */
  async function playersChanged(code: string, members: RoomMember[]) {
    // A room nobody signed in to is nothing to say.
    if (members.length === 0 && !announced.has(code)) return

    const known = announced.get(code)
    const message = roomMessage(code, members)

    if (known) {
      await call(`/channels/${ANNOUNCE_CHANNEL}/messages/${known}`, { method: 'PATCH', body: JSON.stringify(message) })
      return
    }

    const answer = await call(`/channels/${ANNOUNCE_CHANNEL}/messages`, { method: 'POST', body: JSON.stringify(message) })

    if (!answer.ok) throw new Error(`Announcement refused: ${answer.status}`)

    announced.set(code, ((await answer.json()) as { id: string }).id)
  }

  /** Announces without blocking the relay, one change after the other. */
  function announce(code: string, change: () => Promise<void>) {
    const chained = underWay.get(code) ?? Promise.resolve()
    const run = chained
      .then(change)
      .catch((error: unknown) => console.error('The room cannot be announced', error))
      .then(() => {
        if (underWay.get(code) === run) underWay.delete(code)
      })

    underWay.set(code, run)
  }

  /** The room is gone for good: the announcement goes with it. */
  async function forget(code: string) {
    const known = announced.get(code)

    announced.delete(code)
    if (known) await call(`/channels/${ANNOUNCE_CHANNEL}/messages/${known}`, { method: 'DELETE' }).catch(() => null)
  }

  /** @returns False when the request is not for the bot. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')

    if (pathname !== INTERACTIONS_PATH) return false

    void (async () => {
      const reply = (status: number, body?: object) => {
        response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(body && JSON.stringify(body))
      }

      if (!token || !app) return reply(503)
      if (request.method !== 'POST') return reply(405)

      let body = ''

      for await (const chunk of request) body += chunk

      const signature = request.headers['x-signature-ed25519']
      const timestamp = request.headers['x-signature-timestamp']

      if (typeof signature !== 'string' || typeof timestamp !== 'string') return reply(401)
      if (Math.abs(now() / 1000 - Number(timestamp)) > 300) return reply(401)
      if (!verifySignature(null, Buffer.from(timestamp + body), app.key, Buffer.from(signature, 'hex'))) return reply(401)

      const interaction = JSON.parse(body) as Interaction

      if (interaction.type === 1) return reply(200, { type: 1 })

      return reply(200, { type: 4, data: await command(interaction) })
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
