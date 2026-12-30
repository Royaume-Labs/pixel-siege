/*
 * The shop of the progression: `POST /api/shop/crates` opens a crate the
 * player paid for, `POST /api/profile/finish` puts a finish of shot on.
 * The client only names a crate: this server decides the price, the payment,
 * the draw and what is written down as owned. The draw is made only once the
 * bank said `paid`, and nothing is written when it refuses.
 */
import { randomFillSync } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { BoostId } from "@/game/data/boosts"
import { CRATES, openCrate, type CrateDrop, type CrateId } from "@/game/data/crates"
import { ALL_WEAPONS } from "@/game/data/skins"
import type { GameStore } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createBurst, objectIn, playerOf, replyWith, type UserOf } from "./profile-player.ts"
import type { RoyConfig } from "./roy.ts"
import { createShopTill, type ShopTill } from "./shop-till.ts"

/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 20

/** A number from 0 to 1, from the crypto generator: the draw of a crate. */
const draw = () => randomFillSync(new Uint32Array(1))[0]! / 2 ** 32

/** The crate an id names, `null` for any other name. */
const crateOf = (id: unknown) => CRATES.find(({ id: known }) => known === id) ?? null

const markerOf = (drop: CrateDrop) => `${drop.kind}:${drop.weapon ?? ""}:${drop.id}`

/** The fields of the JSON object sent, `null` when it is not one. */
const orderOf = async (request: IncomingMessage) => {
  try {
    return objectIn(JSON.parse((await readBody(request)) ?? ""))
  } catch {
    return null
  }
}

export const createCratesApi = (
  store: GameStore,
  userOf: UserOf,
  signInConfigured: boolean,
  roy: RoyConfig | null,
  {
    fetch: send = fetch,
    till = createShopTill(store, send),
    roll = draw,
  }: {
    fetch?: typeof fetch
    till?: ShopTill
    /** The draw of the crates, replaced to replay an opening. */
    roll?: () => number
  } = {},
) => {
  // Nothing is sold without a ROY key, and past test purchases never count.
  const currency = roy ? "roy" : "test"
  const tooMany = createBurst(WINDOW_MS, BURST)

  /** What the player holds, as a crate asks: a universal skin once, under `*`. */
  const ownedBy = async (key: string) => {
    const skins = new Set((await store.skins(key, currency)).filter((row) => row.owned).map(({ weapon, skin }) => `${weapon}:${skin}`))
    const pieces = new Set((await store.wardrobe(key, currency)).filter((row) => row.owned).map(({ piece }) => piece))
    const finishes = new Set((await store.finishes(key, currency)).filter((row) => row.owned).map(({ finish }) => finish))

    return (drop: CrateDrop) =>
      drop.kind === "skin" ? skins.has(`${drop.weapon ?? ALL_WEAPONS}:${drop.id}`) : drop.kind === "piece" ? pieces.has(drop.id) : finishes.has(drop.id)
  }

  /** Gives what came out of a paid crate; a duplicate is already a boost. */
  const give = async (key: string, drops: readonly CrateDrop[], transaction: string) => {
    for (const drop of drops) {
      if (drop.kind === "skin") {
        if (!(await store.saveSkin(key, currency, { weapon: drop.weapon ?? ALL_WEAPONS, skin: drop.id, price: 0, transaction, owned: true }))) throw new Error(
          "Store full",
        )
      } else if (drop.kind === "piece") {
        if (!(await store.saveWardrobePiece(key, currency, { piece: drop.id, price: 0, transaction, owned: true }))) throw new Error("Store full")
      } else if (drop.kind === "finish") {
        if (!(await store.saveFinish(key, currency, { finish: drop.id, price: 0, transaction, owned: true }))) throw new Error("Store full")
      } else await store.addBoost(key, drop.id as BoostId, 1)
    }
  }

  const open = async (settings: RoyConfig, key: string, discordId: string, crate: CrateId) => {
    const { price, name } = crateOf(crate)!
    const paid = await till.pay(settings, { key, discordId }, `crate:${crate}`, price, `Pixel Siege : ${name}`)

    if (paid.result !== "paid") return { ...paid, drops: null }

    const before = await ownedBy(key)
    /** What the opening gave so far: the same cosmetic twice is a boost the second time. */
    const given = new Set<string>()
    const drops = openCrate(crate, roll, (drop) => {
      if (drop.kind === "boost") return false

      const marker = markerOf(drop)
      const known = given.has(marker) || before(drop)

      if (!known) given.add(marker)
      return known
    })

    await give(key, drops, paid.transaction)
    await store.shopForgetOrder(key)
    log("crate opened", { discord: discordId, crate, drops: drops.map(markerOf).join(" ") })
    return { ...paid, drops }
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const reply = replyWith(response)
    const player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/profile/finish" && request.method === "POST") {
      if (!player) return reply(401)
      // A JSON type cannot be sent by another site without its consent.
      if (request.headers["content-type"] !== "application/json") return reply(415)

      const { finish } = (await orderOf(request)) ?? {}
      const worn =
        typeof finish === "string" ? ((await store.finishes(player.key, currency)).find((row) => row.owned && row.finish === finish)?.finish ?? null) : null

      if (finish !== null && worn === null) return reply(403, { error: "not-owned" })

      await store.wearFinish(player.key, worn)
      return reply(204)
    }

    if (pathname !== "/api/shop/crates" || request.method !== "POST") return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const { crate } = (await orderOf(request)) ?? {}
    const known = crateOf(crate)

    if (!known) return reply(400, { error: "unknown-crate" })
    if (!roy) return reply(503, { error: "no-roy" })
    if (!player.discordId) return reply(401)

    const member = { key: player.key, discordId: player.discordId }

    if (!till.enter(member)) return reply(409, { error: "under-way" })

    try {
      const outcome = await open(roy, member.key, member.discordId, known.id)

      if (outcome.result === "insufficient") return reply(402, { error: "insufficient" })
      if (outcome.drops === null) return reply(404, { error: "unknown-player" })

      return reply(200, { drops: outcome.drops, balance: outcome.balance })
    } finally {
      till.leave(member)
    }
  }

  /** @returns False when the request is not about the shop of the progression. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/shop/crates" && pathname !== "/api/profile/finish") return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Shop request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle }
}
