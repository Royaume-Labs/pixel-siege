/*
 * The skin shop. `GET /api/skins` tells what the player owns and wears,
 * `POST /api/skins/purchases` buys one, `PUT /api/skins/worn` puts one on.
 * The client only names a weapon and a skin: this server decides who is
 * asking, the price, the payment, the ownership and what others get to see.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import { ALL_WEAPONS, COMMON_SKIN, SKIN_RARITIES, skinKey, skinOf, skinPrice } from "@/game/data/skins"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { SkinAccount, SkinPurchase } from "@/shared/types/skins"
import type { Bank } from "./bank.ts"
import type { SkinsStore } from "./game-store.ts"
import { log } from "./log.ts"
import { bodyIn, freshPlayer, playerOf, replyWith, type Player, type UserOf } from "./route-scaffold.ts"

export const createSkinsApi = (store: SkinsStore, userOf: UserOf, signInConfigured: boolean, bank: Bank) => {
  // Past test purchases never count.
  const currency = bank.currency

  const ownedBy = async (key: string) => (await store.skins(key, currency)).filter((row) => row.owned).map((row) => `${row.weapon}:${row.skin}`)

  /** What a player wears and really owns: what the others are shown. */
  const wornBy = async (request: IncomingMessage): Promise<Record<string, string>> => {
    const player = playerOf(request, userOf, signInConfigured)

    if (!player) return {}

    const owned = new Set(await ownedBy(player.key))
    return Object.fromEntries(Object.entries(await store.wornSkins(player.key)).filter(([weapon, skin]) => owned.has(skinKey(weapon, skin))))
  }

  const account = async (request: IncomingMessage, player: Player): Promise<SkinAccount> => {
    const balance = bank.selling ? await bank.balanceOf(player.discordId!) : null
    const equipped = await wornBy(request)
    return {
      currency,
      balance,
      owned: await ownedBy(player.key),
      equipped,
    }
  }

  const buy = async (player: Player, weapon: string, skin: string): Promise<SkinPurchase | null> => {
    const price = skinPrice(weapon, skin)

    if (price === null) return null
    // A universal skin belongs to no weapon in particular.
    const item = skinOf(weapon, skin)!.universal ? ALL_WEAPONS : weapon
    const known = (await store.skins(player.key, currency)).find((row) => row.weapon === item && row.skin === skin)

    if (known?.owned) return "owned"
    const { name } = skinOf(weapon, skin)!
    const rarity = SKIN_RARITIES[skinOf(weapon, skin)!.rarity].name

    // The pending row is the order of the purchase protocol: written down
    // before the bank is asked, sent again with its transaction if its answer
    // is lost, dropped when the bank refuses.
    const paid = await bank.settle(player, {
      price: known?.price ?? price,
      reason: `Pixel Siege : skin ${name} (${rarity})`,
      transaction: known?.transaction ?? null,
      remember: async (transaction) => {
        if (!(await store.saveSkin(player.key, currency, { weapon: item, skin, price: known?.price ?? price, transaction, owned: false }))) throw new Error(
          "Store full",
        )
      },
      forget: () => store.dropSkin(player.key, currency, item, skin),
    })

    log("skin purchase", { discord: player.discordId, skin: `${item}:${skin}`, price: known?.price ?? price, result: paid.result })

    if (paid.result === "paid") {
      await store.saveSkin(player.key, currency, { weapon: item, skin, price: known?.price ?? price, transaction: paid.transaction, owned: true })
      return "paid"
    }

    return paid.result === "insufficient" ? "insufficient" : "unknown-player"
  }

  /** `ALL_WEAPONS` puts a universal skin on every weapon at once. */
  const wear = async ({ key }: Player, weapon: string, skin: string) => {
    const every = weapon === ALL_WEAPONS
    const weapons = every ? Object.keys(KINGDOM_ARMS) : [weapon]
    const found = skinOf(weapons[0]!, skin)

    if (!found || (every && !found.universal && skin !== COMMON_SKIN)) {
      return false
    }

    const common = skin === COMMON_SKIN

    if (!common && !(await ownedBy(key)).includes(skinKey(weapons[0]!, skin))) {
      return false
    }

    for (const id of weapons) await store.wearSkin(key, id, common ? null : skin)

    return true
  }

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)
    let player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/skins" && request.method === "GET") {
      if (!player && !signInConfigured) player = freshPlayer(headers)

      return player ? reply(200, await account(request, player)) : reply(401)
    }

    const purchase = pathname === "/api/skins/purchases" && request.method === "POST"
    const worn = pathname === "/api/skins/worn" && request.method === "PUT"

    if (!purchase && !worn) return reply(404)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") {
      return reply(415)
    }

    const { weapon, skin } = (await bodyIn(request)) ?? {}

    if (typeof weapon !== "string" || typeof skin !== "string") {
      return reply(400)
    }
    if (worn) return reply((await wear(player, weapon, skin)) ? 204 : 403)
    if (!bank.selling) return reply(403)
    if (!bank.enter(player)) return reply(409)

    try {
      const result = await buy(player, weapon, skin)
      return result ? reply(200, { result }) : reply(400)
    } finally {
      bank.leave(player)
    }
  }

  /** @returns False when the request is not about skins. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/skins" && !pathname.startsWith("/api/skins/")) {
      return false
    }

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Skin shop request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  return { handle, wornBy }
}
