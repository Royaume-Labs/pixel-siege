import { generateKeyPairSync } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createDiscordBot } from "./discord-bot.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

/** A Discord that answers: the real one is never called by tests. */
const discord = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>()
const { publicKey } = generateKeyPairSync("ed25519")
const verifyKey = (publicKey.export({ type: "spki", format: "der" }) as Buffer).subarray(-32).toString("hex")

const testing = testStore("discord-changelog")

const stops: (() => unknown)[] = []

afterEach(async () => {
  await Promise.all(stops.splice(0).map((stop) => stop()))
  discord.mockReset()
  vi.restoreAllMocks()
})

describe.skipIf(!TEST_DATABASE_URL)("the changelog on Discord", () => {
  const CHANGELOG = `# Journal des modifications

## [0.2.0] - 2026-12-27

- Reprendre une partie en ligne vous ramène dans votre salon.
- Pause collective : quand tout le monde met pause.

## [0.1.0] - 2026-12-20

- Tchat et vocal.
`
  const CHANNEL = "1584032155766497400"
  const ANNOUNCED = [
    {
      embeds: [
        {
          title: "🆕 Pixel Siege 0.2.0",
          description: "En ligne le 27 décembre 2026 — toutes les nouveautés dans le jeu, page « Mises à jour ».",
          color: 0xbf1722,
          fields: [
            { name: "À retenir", value: "• Reprendre une partie en ligne vous ramène dans votre salon.\n• Pause collective : quand tout le monde met pause." },
          ],
        },
      ],
      components: [
        {
          type: 1,
          components: [{ type: 2, style: 5, label: "Voir le changelog complet", url: "https://play.example/?updates" }],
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

  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {})
    discord.mockImplementation(async () => Response.json({ id: "777", verify_key: verifyKey }))
  })

  // Every test starts on an empty store: what was announced in one stays in it.
  beforeEach(() => testing.empty())

  /** A store of the test, kept from one start to the next: what was announced stays announced. */
  const keptStore = async () => {
    const store = await testing.open({ kept: true })

    stops.push(() => store.close())
    return store
  }

  /** A server that starts on `store`: Discord answers, unless a test says otherwise. */
  const start = (store: Awaited<ReturnType<typeof keptStore>>, changelog: string | null, sleep?: (ms: number) => Promise<void>) => {
    const bot = createDiscordBot("bot-token", "https://play.example", store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog,
      changelogChannelId: CHANNEL,
      sleep,
    })

    stops.push(() => bot.stop())
    return bot.start()
  }

  it("says the latest release once, in one card, then never again", async () => {
    const store = await keptStore()

    const bot = createDiscordBot("bot-token", "https://play.example", store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog: CHANGELOG,
    })

    stops.push(() => bot.stop())

    // Without the channel, nothing is said and nothing is remembered.
    await bot.start()
    expect(contents()).toEqual([])
    expect(await store.meta("announced:0.2.0")).toBeNull()

    await start(store, CHANGELOG)
    expect(contents()).toEqual(ANNOUNCED)
    expect(await store.meta("announced:0.2.0")).toBe("2026-12-27")

    // The next start finds nothing new to say.
    await start(store, CHANGELOG)
    expect(contents()).toEqual(ANNOUNCED)

    // Until the next release has its heading.
    await start(store, `## [0.3.0] - 2027-01-04\n\n- Un fusil.\n${CHANGELOG}`)
    expect(contents().slice(1)).toEqual([
      {
        embeds: [
          {
            title: "🆕 Pixel Siege 0.3.0",
            description: "En ligne le 4 janvier 2027 — toutes les nouveautés dans le jeu, page « Mises à jour ».",
            color: 0xbf1722,
            fields: [{ name: "À retenir", value: "• Un fusil." }],
          },
        ],
        components: [
          {
            type: 1,
            components: [{ type: 2, style: 5, label: "Voir le changelog complet", url: "https://play.example/?updates" }],
          },
        ],
        allowed_mentions: {
          parse: [],
        },
      },
    ])
  })

  it("says nothing without a release, and says it again when Discord refuses", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const store = await keptStore()

    const bot = createDiscordBot("bot-token", "https://play.example", store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      changelog: "# Journal des modifications\n\nBientôt.",
      changelogChannelId: CHANNEL,
    })

    stops.push(() => bot.stop())

    await bot.start()
    expect(contents()).toEqual([])

    // A refusal that is no rate limit gives up: nothing is remembered.
    discord
      .mockResolvedValueOnce(Response.json({ id: "777", verify_key: verifyKey }))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ message: "Missing Access" }, { status: 403 }))
    await start(store, CHANGELOG)
    expect(contents()).toEqual([ANNOUNCED[0]])
    expect(await store.meta("announced:0.2.0")).toBeNull()

    await start(store, CHANGELOG)
    expect(contents()).toEqual([ANNOUNCED[0], ANNOUNCED[0]])
  })

  it("waits out a rate limit, as long as Discord asks", async () => {
    const store = await keptStore()

    const waits: number[] = []

    discord
      .mockResolvedValueOnce(Response.json({ id: "777", verify_key: verifyKey }))
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ retry_after: 0.05 }, { status: 429 }))
      .mockResolvedValueOnce(Response.json({ retry_after: 7 }, { status: 429 }))
    await start(store, CHANGELOG, async (ms) => void waits.push(ms))

    // The same message was held twice, then taken: it went once, in the end.
    expect(waits).toEqual([50, 7000])
    expect(contents()).toEqual([ANNOUNCED[0], ANNOUNCED[0], ANNOUNCED[0]])
    expect(await store.meta("announced:0.2.0")).toBe("2026-12-27")
  })
})
