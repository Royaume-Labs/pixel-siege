import { generateKeyPairSync, sign, type KeyObject } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WebSocketServer, type WebSocket } from 'ws'
import { type GameStore } from './game-store.ts'
import { ANNOUNCE_CHANNEL, createDiscordBot } from './discord-bot.ts'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'

const testing = testStore('discord-bot')

/** A Discord that answers: the real one is never called by tests. */
const discord = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>()
const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const verifyKey = (publicKey.export({ type: 'spki', format: 'der' }) as Buffer).subarray(-32).toString('hex')

const stops: (() => unknown)[] = []

afterEach(async () => {
  await Promise.all(stops.splice(0).map((stop) => stop()))
  discord.mockReset()
  vi.restoreAllMocks()
})

/** A started bot, with its application and its commands declared. */
async function startedBot({
  gateway = false,
  maintenanceAdminId = '42',
}: {
  gateway?:
    | false
    | {
        url?: string
        retryMs?: number
      }
  maintenanceAdminId?: string
} = {}) {
  const store = await testing.open()

  const bot = createDiscordBot('bot-token', 'https://play.example', store, {
    fetch: discord as unknown as typeof fetch,
    reserve: async () => 'ABCDE',
    maintenanceAdminId,
    gateway,
  })

  discord.mockResolvedValueOnce(Response.json({ id: '777', verify_key: verifyKey })).mockResolvedValueOnce(Response.json([]))
  await bot.start()
  stops.push(async () => {
    bot.stop()
    await store.close()
  })
  return { bot, store }
}

/** The server that receives the interactions of the bot. */
async function served(bot: Awaited<ReturnType<typeof startedBot>>['bot']) {
  const server: Server = createServer((request, response) => {
    if (!bot.handle(request, response)) response.writeHead(404).end()
  })
  await new Promise<void>((done) => server.listen(0, done))
  stops.push(() => server.close())
  const { port } = server.address() as AddressInfo
  return `http://localhost:${port}/bot/interactions`
}

/** Signed as Discord signs: over the timestamp and the body. */
const ask = (url: string, interaction: object, signature: KeyObject = privateKey) => {
  const body = JSON.stringify(interaction)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const signed = sign(null, Buffer.from(timestamp + body), signature).toString('hex')

  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-signature-ed25519': signed, 'x-signature-timestamp': timestamp },
    body,
  })
}

const sent = (call: number) => JSON.parse(String(discord.mock.calls[call][1]?.body))

describe.skipIf(!TEST_DATABASE_URL)('the Discord bot', () => {
  it('declares its commands at start', async () => {
    await startedBot()
    expect(discord.mock.calls[0][0]).toBe('https://discord.com/api/v10/oauth2/applications/@me')
    expect(discord.mock.calls[1]).toEqual(['https://discord.com/api/v10/applications/777/commands', expect.objectContaining({ method: 'PUT' })])
    const declared = JSON.parse(String(discord.mock.calls[1][1]?.body)) as { name: string }[]
    expect(declared.map(({ name }) => name)).toEqual(['stats', 'jouer', 'maintenance', 'classement', 'profil'])
  })

  it('answers a ping, and refuses a forged interaction', async () => {
    const { bot } = await startedBot()

    const url = await served(bot)

    expect(await (await ask(url, { type: 1 })).json()).toEqual({ type: 1 })

    const other = generateKeyPairSync('ed25519').privateKey
    expect((await ask(url, { type: 1 }, other)).status).toBe(401)
  })

  it('answers the statistics of the game', async () => {
    const { bot, store } = await startedBot()
    await store.recordKills('discord:1', 'zombie-standard', 900)
    await store.recordRun('discord:1', 12, true)
    const url = await served(bot)

    const answer = await ask(url, {
      type: 2,
      data: { name: 'stats' },
    })

    const { data } = (await answer.json()) as { data: { embeds: { fields: { value: string }[] }[] } }
    const values = data.embeds[0]!.fields.map(({ value }) => value)

    expect(values).toEqual(['1', '1', '1', '900'])
  })

  it('answers the leaderboard with the names of Discord', async () => {
    const { bot, store } = await startedBot()
    await store.recordKills('discord:1', 'zombie-standard', 30)
    await store.recordKills('discord:2', 'zombie-standard', 20)
    await store.recordKills('anonymous:9', 'zombie-standard', 99)
    discord.mockImplementation((url) =>
      Promise.resolve(
        url.endsWith('/users/1')
          ? Response.json({ username: 'u', global_name: 'Gaël' })
          : Response.json({ username: 'u', global_name: 'Autre' }),
      ),
    )
    const url = await served(bot)

    const answer = await ask(url, {
      type: 2,
      data: {
        name: 'classement',
        options: [{ name: 'par', value: 'zombies' }],
      },
    })

    const { data } = (await answer.json()) as { data: { embeds: { description: string }[] } }

    // A player nobody signed in is not on the board.
    expect(data.embeds[0]!.description).toBe('1. **Gaël** — 30 zombies\n2. **Autre** — 20 zombies')
  })

  it('keeps the anonymous, who cannot be named, off the board', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bot, store } = await startedBot()

    const url = await served(bot)

    // More of them than places: a player nobody signed in never hides a member.
    for (let player = 1; player <= 12; player++) {
      await store.recordKills(`anonymous:${player}`, 'zombie-standard', 100 - player)
      await store.recordRun(`anonymous:${player}`, 500 - player, true)
    }

    await store.recordKills('discord:1', 'zombie-standard', 1)
    await store.recordRun('discord:1', 2, false)
    discord.mockImplementation(() => Promise.resolve(Response.json({ username: 'u', global_name: 'Gaël' })))

    for (const [by, expected] of [
      ['zombies', '1. **Gaël** — 1 zombies'],
      ['vagues', '1. **Gaël** — vague 2'],
      ['victoires', '1. **Gaël** — 0 victoires'],
    ]) {
      const answer = await ask(url, {
        type: 2,
        data: {
          name: 'classement',
          options: [{ name: 'par', value: by }],
        },
      })

      const { data } = (await answer.json()) as { data: { embeds: { description: string }[] } }

      expect(data.embeds[0]!.description).toBe(expected)
    }
  })

  it('answers a command that came over the gateway', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const gateway = new WebSocketServer({ port: 0 })

    await new Promise<void>((resolve) => gateway.on('listening', resolve))
    const { port } = gateway.address() as AddressInfo
    const connected = new Promise<WebSocket>((resolve) => gateway.once('connection', resolve))
    const { bot } = await startedBot({
      gateway: { url: `ws://localhost:${port}`, retryMs: 20 },
    })

    stops.push(() => {
      gateway.clients.forEach((client) => client.terminate())
      gateway.close()
    })
    const socket = await connected

    const messages: { op: number }[] = []

    socket.on('message', (data) => {
      const payload = JSON.parse(String(data)) as { op: number }

      messages.push(payload)
      if (payload.op === 2) socket.send(
        JSON.stringify({
          op: 0,
          t: 'READY',
          s: 1,
          d: {
            user: { id: '1' },
          },
        }),
      )
    })
    socket.send(
      JSON.stringify({
        op: 10,
        d: { heartbeat_interval: 45_000 },
      }),
    )
    await vi.waitFor(() => expect(messages.map(({ op }) => op)).toEqual([2, 3]))

    discord.mockResolvedValue(Response.json({}))
    socket.send(
      JSON.stringify({
        op: 0,
        t: 'INTERACTION_CREATE',
        s: 2,
        d: {
          id: 'i1',
          token: 'tok',
          type: 2,
          data: { name: 'stats' },
        },
      }),
    )
    await vi.waitFor(() =>
      expect(discord).toHaveBeenCalledWith('https://discord.com/api/v10/interactions/i1/tok/callback', expect.objectContaining({ method: 'POST' })),
    )

    const [, init] = discord.mock.calls.at(-1)!

    expect(JSON.parse(String(init?.body))).toMatchObject({
      type: 4,
      data: {
        embeds: [{ title: 'Pixel Siege — Statistiques' }],
      },
    })
    bot.stop()
  })

  it('lets the owner open and close the game, and nobody else', async () => {
    const { bot, store } = await startedBot({ maintenanceAdminId: '42' })

    const url = await served(bot)

    const askMaintenance = (id: string, state: 'on' | 'off') =>
      ask(url, {
        type: 2,
        member: {
          user: { id, username: 'u', global_name: 'Gaël' },
        },
        data: {
          name: 'maintenance',
          options: [{ name: 'état', value: state }],
        },
      })

    const open = await askMaintenance('42', 'on')

    expect(await open.json()).toMatchObject({
      data: {
        embeds: [{ description: 'Le jeu est fermé.' }],
      },
    })
    expect(await store.maintenance()).toBe(true)

    const close = await askMaintenance('42', 'off')
    expect(await close.json()).toMatchObject({
      data: {
        embeds: [{ description: 'Le jeu est rouvert.' }],
      },
    })
    expect(await store.maintenance()).toBe(false)

    const stranger = await askMaintenance('7', 'on')
    expect(await stranger.json()).toMatchObject({
      data: {
        embeds: [{ description: 'Seul l’administrateur peut faire ça.' }],
      },
    })
    expect(await store.maintenance()).toBe(false)
  })

  it('hands out a room with a button to play', async () => {
    const { bot } = await startedBot()

    const url = await served(bot)

    const answer = await ask(url, {
      type: 2,
      data: { name: 'jouer' },
    })

    const { data: said } = (await answer.json()) as {
      data: {
        embeds: { description: string }[]
        components: {
          components: {
            label: string
            url: string
            style: number
          }[]
        }[]
      }
    }

    expect(said.embeds[0]!.description).toContain('ABCDE')
    expect(said.components[0]!.components[0]).toEqual({ type: 2, style: 5, label: 'Jouer', url: 'https://play.example/?code=ABCDE' })
  })

  it('answers the profile of the one who asked, or of the member named', async () => {
    const { bot, store } = await startedBot()
    await store.recordKills('discord:42', 'zombie-standard', 8)
    await store.recordRun('discord:42', 66, false)
    await store.recordKills('discord:7', 'zombie-standard', 3)
    const url = await served(bot)

    const self = await ask(url, {
      type: 2,
      member: {
        user: { id: '42', username: 'u', global_name: 'Gaël' },
      },
      data: { name: 'profil' },
    })

    const { data: mine } = (await self.json()) as {
      data: {
        embeds: {
          title: string
          fields: { value: string }[]
        }[]
      }
    }
    expect(mine.embeds[0]!.title).toBe('Pixel Siege — Gaël')
    expect(mine.embeds[0]!.fields.map(({ value }) => value)).toEqual(['8', '66', '1', '0'])

    const other = await ask(url, {
      type: 2,
      member: {
        user: { id: '42', username: 'u', global_name: 'Gaël' },
      },
      data: {
        name: 'profil',
        options: [{ name: 'membre', value: '7' }],
        resolved: {
          users: {
            '7': { username: 'u', global_name: 'Autre' },
          },
        },
      },
    })

    const { data: theirs } = (await other.json()) as {
      data: {
        embeds: {
          title: string
          fields: { value: string }[]
        }[]
      }
    }
    expect(theirs.embeds[0]!.title).toBe('Pixel Siege — Autre')
    expect(theirs.embeds[0]!.fields.map(({ value }) => value)).toEqual(['3', '0', '0', '0'])
  })

  it('says a room, keeps it said, and unsays it with the room', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { bot } = await startedBot()

    const member = { id: '1', name: 'Gaël', avatarUrl: 'https://cdn.example/a.png?size=32' }
    const other = { id: '2', name: 'Autre', avatarUrl: 'https://cdn.example/b.png?size=32' }

    discord.mockResolvedValue(Response.json({ id: 'message-1' }))
    bot.playersChanged('ABCDE', [member])
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(3))
    const said = sent(2)
    expect(discord.mock.calls[2][0]).toBe(`https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages`)
    // Components V2: the flag, a container, and the avatars made bigger.
    expect(said.flags).toBe(1 << 15)
    expect(said.components[0].type).toBe(17)
    expect(said.components[0].components.at(-1).items).toEqual([
      {
        media: { url: 'https://cdn.example/a.png?size=128' },
      },
    ])

    bot.playersChanged('ABCDE', [member, other])
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(4))
    expect(discord.mock.calls[3]).toEqual([
      `https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages/message-1`,
      expect.objectContaining({ method: 'PATCH' }),
    ])

    bot.roomClosed('ABCDE')
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(5))
    expect(discord.mock.calls[4]).toEqual([
      `https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages/message-1`,
      expect.objectContaining({ method: 'DELETE' }),
    ])
  })
})

describe.skipIf(!TEST_DATABASE_URL)('the changelog on Discord', () => {
  const CHANGELOG = `# Journal des modifications

## [0.2.0] - 2026-12-27

- Reprendre une partie en ligne vous ramène dans votre salon.
- Pause collective : quand tout le monde met pause.

## [0.1.0] - 2026-12-20

- Tchat et vocal.
`
  const CHANNEL = '1584032155766497400'
  const ANNOUNCED = [
    {
      embeds: [
        {
          title: '🆕 Pixel Siege 0.2.0',
          description: 'En ligne le 27 décembre 2026 — toutes les nouveautés dans le jeu, page « Mises à jour ».',
          color: 0xbf1722,
          fields: [
            { name: 'À retenir', value: '• Reprendre une partie en ligne vous ramène dans votre salon.\n• Pause collective : quand tout le monde met pause.' },
          ],
        },
      ],
      components: [
        {
          type: 1,
          components: [{ type: 2, style: 5, label: 'Voir le changelog complet', url: 'https://play.example/?updates' }],
        },
      ],
      allowed_mentions: {
        parse: [],
      },
    },
  ]
  const contents = () =>
    discord.mock.calls
      .filter(([url]) => url === `https://discord.com/api/v10/channels/${CHANNEL}/messages`)
      .map(([, init]) => JSON.parse(String(init?.body)) as object)

  /** A server that starts on `store`: Discord answers, unless a test says otherwise. */
  const start = (store: GameStore, changelog: string | null, sleep?: (ms: number) => Promise<void>) => {
    const bot = createDiscordBot('bot-token', 'https://play.example', store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog,
      changelogChannelId: CHANNEL,
      sleep,
    })

    stops.push(() => bot.stop())
    return bot.start()
  }

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    discord.mockImplementation(async () => Response.json({ id: '777', verify_key: verifyKey }))
  })

  it('says the latest release once, in one card, then never again', async () => {
    const store = await testing.open()

    const bot = createDiscordBot('bot-token', 'https://play.example', store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog: CHANGELOG,
    })

    stops.push(async () => {
      bot.stop()
      await store.close()
    })

    // Without the channel, nothing is said and nothing is remembered.
    await bot.start()
    expect(contents()).toEqual([])
    expect(await store.meta('announced:0.2.0')).toBeNull()

    await start(store, CHANGELOG)
    expect(contents()).toEqual(ANNOUNCED)
    expect(await store.meta('announced:0.2.0')).toBe('2026-12-27')

    // The next start finds nothing new to say.
    await start(store, CHANGELOG)
    expect(contents()).toEqual(ANNOUNCED)

    // Until the next release has its heading.
    await start(store, `## [0.3.0] - 2027-01-04\n\n- Un fusil.\n${CHANGELOG}`)
    expect(contents().slice(1)).toEqual([
      {
        embeds: [
          {
            title: '🆕 Pixel Siege 0.3.0',
            description: 'En ligne le 4 janvier 2027 — toutes les nouveautés dans le jeu, page « Mises à jour ».',
            color: 0xbf1722,
            fields: [{ name: 'À retenir', value: '• Un fusil.' }],
          },
        ],
        components: [
          {
            type: 1,
            components: [{ type: 2, style: 5, label: 'Voir le changelog complet', url: 'https://play.example/?updates' }],
          },
        ],
        allowed_mentions: {
          parse: [],
        },
      },
    ])
  })

  it('says nothing without a release, and says it again when Discord refuses', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const store = await testing.open()

    const bot = createDiscordBot('bot-token', 'https://play.example', store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog: '# Journal des modifications\n\nBientôt.',
      changelogChannelId: CHANNEL,
    })

    stops.push(async () => {
      bot.stop()
      await store.close()
    })

    await bot.start()
    expect(contents()).toEqual([])

    // A refusal that is no rate limit gives up: nothing is remembered.
    discord
      .mockResolvedValueOnce(Response.json({ id: '777', verify_key: verifyKey }))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ message: 'Missing Access' }, { status: 403 }))
    await start(store, CHANGELOG)
    expect(contents()).toEqual([ANNOUNCED[0]])
    expect(await store.meta('announced:0.2.0')).toBeNull()

    await start(store, CHANGELOG)
    expect(contents()).toEqual([ANNOUNCED[0], ANNOUNCED[0]])
  })

  it('waits out a rate limit, as long as Discord asks', async () => {
    const store = await testing.open()

    const waits: number[] = []

    discord
      .mockResolvedValueOnce(Response.json({ id: '777', verify_key: verifyKey }))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ retry_after: 0.05 }, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ retry_after: 7 }, { status: 429 }))
    await start(store, CHANGELOG, async (ms) => void waits.push(ms))

    // The same message was held twice, then taken: it went once, in the end.
    expect(waits).toEqual([50, 7000])
    expect(contents()).toEqual([ANNOUNCED[0], ANNOUNCED[0], ANNOUNCED[0]])
    expect(await store.meta('announced:0.2.0')).toBe('2026-12-27')
    await store.close()
  })
})
