import { generateKeyPairSync, sign, type KeyObject } from "node:crypto"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WebSocketServer, type WebSocket } from "ws"
import { encodeLook, outfitOf } from "@/game/data/wardrobe"
import { createBank } from "./bank.ts"
import { ANNOUNCE_CHANNEL, createDiscordBot } from "./discord-bot.ts"
import { TEST_DATABASE_URL, testStore } from "./test-store.ts"

/** A Discord that answers: the real one is never called by tests. */
const discord = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>()
const { publicKey, privateKey } = generateKeyPairSync("ed25519")
const verifyKey = (publicKey.export({ type: "spki", format: "der" }) as Buffer).subarray(-32).toString("hex")
const nf = new Intl.NumberFormat("fr-FR")

const testing = testStore("discord-bot")

const stops: (() => unknown)[] = []

afterEach(async () => {
  await Promise.all(stops.splice(0).map((stop) => stop()))
  discord.mockReset()
  vi.restoreAllMocks()
})

interface Component {
  type: number
  content?: string
  label?: string
  custom_id?: string
  url?: string
  style?: number
  disabled?: boolean
  media?: { url?: string }
  items?: { media?: { url?: string } }[]
  accent_color?: number
  components?: Component[]
  accessory?: Component
}

/** Every text display of a message, deep in its components. */
const textsOf = (components: Component[] = []): string[] =>
  components.flatMap(({ type, content, components }) => [...(type === 10 && content ? [content] : []), ...textsOf(components ?? [])])

/** Every button of a message, in rows and accessories. */
const buttonsOf = (components: Component[] = []): Component[] =>
  components.flatMap((component) => [
    ...(component.type === 2 ? [component] : []),
    ...buttonsOf(component.accessory && component.accessory.type === 2 ? [component.accessory] : []),
    ...buttonsOf(component.components ?? []),
  ])

/** Every media of a message: the thumbnails and the galleries. */
const mediaOf = (components: Component[] = []): string[] =>
  components.flatMap(({ type, media, items, components, accessory }) => [
    ...(type === 11 && media?.url ? [media.url] : []),
    ...(items ?? []).flatMap((item) => (item.media?.url ? [item.media.url] : [])),
    ...mediaOf(accessory ? [accessory] : []),
    ...mediaOf(components ?? []),
  ])

/** A PNG as the browser of a player draws it, as a data URL. */
const picture = () => `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]).toString("base64")}`

/** A started bot, with its application and its commands declared. */
const startedBot = async ({
  gateway = false,
  maintenanceAdminId = "42",
  roy = null,
}: {
  gateway?:
    | false
    | {
        url?: string
        retryMs?: number
      }
  maintenanceAdminId?: string
  roy?: {
    apiKey: string
    url: string
    dailyReward: number
    bankShare: number
  } | null
} = {}) => {
  const store = await testing.open()

  const bot = createDiscordBot("bot-token", "https://play.example", store, {
    fetch: discord as unknown as typeof fetch,
    reserve: async () => "ABCDE",
    maintenanceAdminId,
    gateway,
    bank: createBank(store, roy, { fetch: discord as unknown as typeof fetch }),
  })

  discord.mockResolvedValueOnce(Response.json({ id: "777", verify_key: verifyKey })).mockResolvedValueOnce(Response.json([]))
  await bot.start()
  stops.push(async () => {
    bot.stop()
    await store.close()
  })
  return { bot, store }
}

/** The server that receives the interactions of the bot. */
const served = async (bot: Awaited<ReturnType<typeof startedBot>>["bot"]) => {
  const server: Server = createServer((request, response) => {
    if (!bot.handle(request, response)) response.writeHead(404).end()
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  stops.push(() => server.close())
  const { port } = server.address() as AddressInfo
  return `http://localhost:${port}/bot/interactions`
}

/** Signed as Discord signs: over the timestamp and the body. */
const ask = (url: string, interaction: object, signature: KeyObject = privateKey) => {
  const body = JSON.stringify(interaction)
  const timestamp = String(Math.floor(Date.now() / 1000))
  const signed = sign(null, Buffer.from(timestamp + body), signature).toString("hex")

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature-ed25519": signed, "x-signature-timestamp": timestamp },
    body,
  })
}

/** The body of what the bot answered to an interaction, as an object. */
const answered = async (answer: Response) =>
  (await answer.json()) as {
    type: number
    data: {
      flags: number
      components: Component[]
    }
  }

const sent = (call: number) => JSON.parse(String(discord.mock.calls[call][1]?.body))

describe.skipIf(!TEST_DATABASE_URL)("the Discord bot", () => {
  // Every test starts on an empty store, whatever the one before left.
  beforeEach(() => testing.empty())

  it("declares its commands at start", async () => {
    await startedBot()
    expect(discord.mock.calls[0][0]).toBe("https://discord.com/api/v10/oauth2/applications/@me")
    expect(discord.mock.calls[1]).toEqual(["https://discord.com/api/v10/applications/777/commands", expect.objectContaining({ method: "PUT" })])
    const declared = JSON.parse(String(discord.mock.calls[1][1]?.body)) as { name: string }[]
    expect(declared.map(({ name }) => name)).toEqual(["stats", "jouer", "maintenance", "classement", "profil", "aide"])
  })

  it("answers a ping, and refuses a forged interaction", async () => {
    const { bot } = await startedBot()

    const url = await served(bot)

    expect(await (await ask(url, { type: 1 })).json()).toEqual({ type: 1 })

    const other = generateKeyPairSync("ed25519").privateKey
    expect((await ask(url, { type: 1 }, other)).status).toBe(401)
  })

  it("answers the numbers of the game as one card, with its best players alone", async () => {
    const { bot, store } = await startedBot()
    await store.recordKills("discord:1", "solo", "zombie-standard", 900)
    await store.recordRun("discord:1", "solo", 12, true)
    await store.recordKills("discord:2", "multiplayer", "zombie-standard", 5000)
    discord.mockImplementation((url) => Promise.resolve(url.endsWith("/users/1") ? Response.json({ username: "u", global_name: "Gaël" }) : Response.json({})))
    const url = await served(bot)

    const { type, data } = await answered(
      await ask(url, {
        type: 2,
        data: { name: "stats" },
      }),
    )

    const texts = textsOf(data.components)

    expect(type).toBe(4)
    expect(data.flags).toBe(1 << 15)
    // Every mode counts in the numbers, and no victory is shown: a chapter is too long to be won yet.
    expect(texts[0]).toBe("## 📊 Pixel Siege en chiffres")
    expect(texts[1]).toBe("-# Tous modes confondus")
    expect(texts[2]).toBe(`👥 Joueurs : **2**\n🕹️ Parties : **1**\n🧟 Zombies tués : **${nf.format(5900)}**`)
    expect(texts[3]).toBe("### 🏅 Les meilleurs, en solo\n🎯 Tueur : **Gaël** — 🧟 900 zombies\n🏅 Vagues : **Gaël** — 🌊 vague 12")
  })

  it("answers the leaderboard, and switches its board or its mode when a tab is clicked", async () => {
    const { bot, store } = await startedBot()
    await store.recordKills("discord:1", "solo", "zombie-standard", 30)
    await store.recordKills("discord:2", "solo", "zombie-standard", 20)
    await store.recordKills("discord:2", "multiplayer", "zombie-standard", 400)
    await store.recordRun("discord:2", "solo", 55, false)
    await store.reachWave("discord:1", "multiplayer", 300)
    discord.mockImplementation((url) =>
      Promise.resolve(
        url.endsWith("/users/1")
          ? Response.json({ username: "u", global_name: "Gaël" })
          : Response.json({ username: "u", global_name: "Autre" }),
      ),
    )
    const url = await served(bot)

    const first = await answered(
      await ask(url, {
        type: 2,
        data: { name: "classement" },
      }),
    )

    const texts = textsOf(first.data.components).join("\n")

    // Alone first: it is what a player proves on their own.
    expect(texts).toContain("## 🏆 Classement")
    expect(texts).toContain("-# 🧟 Zombies · ⚔️ Solo")
    expect(texts).toContain(`🥇 **Gaël** — 🧟 30 zombies\n🥈 **Autre** — 🧟 20 zombies`)
    expect(buttonsOf(first.data.components).map(({ label, disabled }) => ({ label, disabled }))).toEqual([
      { label: "Zombies", disabled: true },
      { label: "Vagues", disabled: false },
      { label: "Solo", disabled: true },
      { label: "Multijoueur", disabled: false },
      { label: "Mon profil", disabled: false },
    ])

    // A click on a tab: the message becomes the board asked for.
    const switched = await answered(
      await ask(url, {
        type: 3,
        member: {
          user: { id: "1", username: "u", global_name: "Gaël" },
        },
        data: { component_type: 2, custom_id: "classement:solo:vagues:board" },
      }),
    )
    expect(switched.type).toBe(7)
    expect(textsOf(switched.data.components).join("\n")).toContain("-# 🌊 Vagues · ⚔️ Solo")
    expect(textsOf(switched.data.components).join("\n")).toContain("🥇 **Autre** — 🌊 vague 55")

    // A click on the mode: a wave reached in a squad is not one reached alone.
    const squad = await answered(
      await ask(url, {
        type: 3,
        member: {
          user: { id: "1", username: "u", global_name: "Gaël" },
        },
        data: { component_type: 2, custom_id: "classement:multiplayer:zombies:mode" },
      }),
    )

    const inSquad = textsOf(squad.data.components).join("\n")
    expect(inSquad).toContain("-# 🧟 Zombies · 🤝 Multijoueur")
    expect(inSquad).toContain("🥇 **Autre** — 🧟 400 zombies")
    expect(inSquad).not.toContain("Gaël** — 🧟 30 zombies")

    // A click on the profile button: a new message, the profile of whoever clicked.
    const mine = await answered(
      await ask(url, {
        type: 3,
        member: {
          user: { id: "1", username: "u", global_name: "Gaël" },
        },
        data: { component_type: 2, custom_id: "profil:moi" },
      }),
    )
    expect(mine.type).toBe(4)
    expect(textsOf(mine.data.components)[0]).toBe("## 🪖 Gaël")
  })

  it("answers the profile of the one who asked, or of the member named, with what they wear and did in each mode", async () => {
    const { bot, store } = await startedBot()
    await store.recordKills("discord:42", "solo", "zombie-standard", 8)
    await store.recordRun("discord:42", "solo", 66, false)
    await store.recordKills("discord:42", "multiplayer", "zombie-standard", 80)
    await store.reachWave("discord:42", "multiplayer", 400)
    await store.recordKills("discord:7", "solo", "zombie-standard", 3)
    await store.wearLook("discord:42", encodeLook(outfitOf("pirates", 1)!.pieces))
    await store.savePortrait("discord:42", picture())
    await store.wearSkin("discord:42", "rifle", "ancient-forest")
    const url = await served(bot)

    const self = await answered(
      await ask(url, {
        type: 2,
        member: {
          user: { id: "42", username: "u", global_name: "Gaël", avatar: "hash" },
        },
        data: { name: "profil" },
      }),
    )

    const texts = textsOf(self.data.components).join("\n")

    expect(self.data.flags).toBe(1 << 15)
    // The accent of the card is the rarity of the outfit: the pirates are rare.
    expect(self.data.components[0]!.accent_color).toBe(0x2d7fe0)
    expect(texts).toContain("## 🪖 Gaël")
    // Alone, and in a squad: two statistics, never one mixed.
    expect(texts).toContain("### ⚔️ Solo\n🧟 Zombies tués : **8** · N° 1\n🌊 Meilleure vague : **66** · N° 1\n🎮 Parties : **1**")
    expect(texts).toContain("### 🤝 Multijoueur\n🧟 Zombies tués : **80** · N° 1\n🌊 Meilleure vague : **400** · N° 1\n🎮 Parties : **0**")
    expect(texts).not.toContain("Victoires")
    expect(texts).toContain("**Corsaire** — Rare")
    expect(texts).toContain("Casque : Tricorne de corsaire")
    expect(texts).toContain("**M4A1** — Forêt Ancienne (Rare)")
    // The avatar and the portrait, as the two pictures of the card.
    expect(mediaOf(self.data.components)).toContain("https://cdn.discordapp.com/avatars/42/hash.png?size=256")
    expect(mediaOf(self.data.components).some((media) => media.startsWith("https://play.example/api/portraits/42.png?v="))).toBe(true)

    const other = await answered(
      await ask(url, {
        type: 2,
        member: {
          user: { id: "42", username: "u", global_name: "Gaël" },
        },
        data: {
          name: "profil",
          options: [{ name: "membre", value: "7" }],
          resolved: {
            users: {
              "7": { username: "u", global_name: "Autre" },
            },
          },
        },
      }),
    )

    const theirs = textsOf(other.data.components).join("\n")

    expect(theirs).toContain("## 🪖 Autre")
    // Autre killed three zombies alone, and never played in a squad: only what they did is said.
    expect(theirs).toContain("### ⚔️ Solo\n🧟 Zombies tués : **3** · N° 2\n🌊 Meilleure vague : **0**\n🎮 Parties : **0**")
    expect(theirs).not.toContain("### 🤝 Multijoueur")
    expect(theirs).toContain("Tenue de base du Royaume")
    expect(theirs).toContain("Toutes les armes au skin Standard.")
  })

  it("says the balance of the bank on a profile, when it answers in time", async () => {
    const { bot } = await startedBot({
      roy: { apiKey: "k", url: "", dailyReward: 0, bankShare: 0 },
    })
    discord.mockImplementation((url) => Promise.resolve(url.includes("/players/42") ? Response.json({ balance: 1234 }) : Response.json({})))
    const url = await served(bot)

    const profile = await answered(
      await ask(url, {
        type: 2,
        member: {
          user: { id: "42", username: "u", global_name: "Gaël" },
        },
        data: { name: "profil" },
      }),
    )

    const texts = textsOf(profile.data.components).join("\n")

    // A soldier who never fought, with money on the bank.
    expect(texts).toContain("Ce soldat n’a pas encore combattu.")
    expect(texts).toContain(`## 🪙 ${nf.format(1234)} ROY`)
  })

  it("answers failure quietly, to the runner alone", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { bot, store } = await startedBot()
    vi.spyOn(store, "telemetryTotals").mockRejectedValue(new Error("The store is down"))
    const url = await served(bot)

    const failed = await answered(
      await ask(url, {
        type: 2,
        data: { name: "stats" },
      }),
    )

    expect(failed.data.flags).toBe((1 << 15) | (1 << 6))
    expect(textsOf(failed.data.components).join("\n")).toContain("Le serveur n’a pas répondu")
  })

  it("hands out a room with a button to play", async () => {
    const { bot } = await startedBot()

    const url = await served(bot)

    const { data } = await answered(
      await ask(url, {
        type: 2,
        data: { name: "jouer" },
      }),
    )

    expect(textsOf(data.components).join("\n")).toContain("ABCDE")
    expect(buttonsOf(data.components)).toContainEqual({
      type: 2,
      style: 5,
      label: "Rejoindre la partie",
      url: "https://play.example/?code=ABCDE",
      emoji: { name: "🎮" },
    })
  })

  it("names the commands of the bot as clickable mentions when Discord gave their ids", async () => {
    const store = await testing.open()

    const bot = createDiscordBot("bot-token", "https://play.example", store, {
      fetch: discord as unknown as typeof fetch,
      gateway: false,
      bank: createBank(store, null),
    })
    stops.push(async () => {
      bot.stop()
      await store.close()
    })

    const ids = { stats: "101", jouer: "102", maintenance: "103", classement: "104", profil: "105", aide: "106" }
    discord
      .mockResolvedValueOnce(Response.json({ id: "777", verify_key: verifyKey }))
      .mockResolvedValueOnce(Response.json(Object.entries(ids).map(([name, id]) => ({ id, name }))))
    await bot.start()

    const url = await served(bot)

    const help = await answered(
      await ask(url, {
        type: 2,
        data: { name: "aide" },
      }),
    )

    const text = textsOf(help.data.components).join("\n")

    expect(text).toContain("</profil:105>")
    expect(text).toContain("</classement:104>")
    expect(text).toContain("</stats:101>")
    expect(text).toContain("</jouer:102>")
    expect(text).toContain("</aide:106>")

    // Without their ids, the commands keep their names.
    const plain = await startedBot()

    const fallback = await answered(
      await ask(await served(plain.bot), {
        type: 2,
        data: { name: "aide" },
      }),
    )
    expect(textsOf(fallback.data.components).join("\n")).toContain("/profil `[membre]`")
  })

  it("answers a command that came over the gateway", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {})
    const gateway = new WebSocketServer({ port: 0 })

    await new Promise<void>((resolve) => gateway.on("listening", resolve))
    const { port } = gateway.address() as AddressInfo
    const connected = new Promise<WebSocket>((resolve) => gateway.once("connection", resolve))
    const { bot } = await startedBot({
      gateway: { url: `ws://localhost:${port}`, retryMs: 20 },
    })

    stops.push(() => {
      gateway.clients.forEach((client) => client.terminate())
      gateway.close()
    })
    const socket = await connected

    const messages: { op: number }[] = []

    socket.on("message", (data) => {
      const payload = JSON.parse(String(data)) as { op: number }

      messages.push(payload)
      if (payload.op === 2) socket.send(
        JSON.stringify({
          op: 0,
          t: "READY",
          s: 1,
          d: {
            user: { id: "1" },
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
        t: "INTERACTION_CREATE",
        s: 2,
        d: {
          id: "i1",
          token: "tok",
          type: 2,
          data: { name: "stats" },
        },
      }),
    )
    await vi.waitFor(() =>
      expect(discord).toHaveBeenCalledWith("https://discord.com/api/v10/interactions/i1/tok/callback", expect.objectContaining({ method: "POST" })),
    )

    const [, init] = discord.mock.calls.at(-1)!

    expect(JSON.parse(String(init?.body))).toMatchObject({
      type: 4,
      data: { flags: 1 << 15 },
    })
    bot.stop()
  })

  it("lets the owner open and close the game, and nobody else", async () => {
    const { bot, store } = await startedBot({ maintenanceAdminId: "42" })

    const url = await served(bot)

    const askMaintenance = (id: string, state: "on" | "off") =>
      ask(url, {
        type: 2,
        member: {
          user: { id, username: "u", global_name: "Gaël" },
        },
        data: {
          name: "maintenance",
          options: [{ name: "état", value: state }],
        },
      })

    const open = await answered(await askMaintenance("42", "on"))
    expect(textsOf(open.data.components).join("\n")).toContain("Le jeu est fermé.")
    expect(await store.maintenance()).toBe(true)

    const close = await answered(await askMaintenance("42", "off"))
    expect(textsOf(close.data.components).join("\n")).toContain("Le jeu est rouvert.")
    expect(await store.maintenance()).toBe(false)

    const stranger = await answered(await askMaintenance("7", "on"))
    expect(textsOf(stranger.data.components).join("\n")).toContain("Seul l’administrateur peut faire ça.")
    expect(await store.maintenance()).toBe(false)
  })

  it("says a room, keeps it said, and unsays it with the room", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { bot } = await startedBot()

    const member = { id: "1", name: "Gaël", avatarUrl: "https://cdn.example/a.png?size=32" }
    const other = { id: "2", name: "Autre", avatarUrl: "https://cdn.example/b.png?size=32" }

    discord.mockResolvedValue(Response.json({ id: "message-1" }))
    bot.playersChanged("ABCDE", [member])
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(3))
    const said = sent(2)
    expect(discord.mock.calls[2][0]).toBe(`https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages`)
    // Components V2: the flag, a container, the avatars made bigger, and the way in.
    expect(said.flags).toBe(1 << 15)
    const [container] = said.components as Component[]
    expect(container.type).toBe(17)
    expect(mediaOf(said.components)).toEqual(["https://cdn.example/a.png?size=128"])
    expect(container.components!.at(-1)).toEqual({
      type: 1,
      components: [
        {
          type: 2,
          style: 5,
          label: "Rejoindre la partie",
          url: "https://play.example/?code=ABCDE",
          emoji: { name: "🎮" },
        },
      ],
    })

    bot.playersChanged("ABCDE", [member, other])
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(4))
    expect(discord.mock.calls[3]).toEqual([
      `https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages/message-1`,
      expect.objectContaining({ method: "PATCH" }),
    ])

    bot.roomClosed("ABCDE")
    await vi.waitFor(() => expect(discord).toHaveBeenCalledTimes(5))
    expect(discord.mock.calls[4]).toEqual([
      `https://discord.com/api/v10/channels/${ANNOUNCE_CHANNEL}/messages/message-1`,
      expect.objectContaining({ method: "DELETE" }),
    ])
  })
})
