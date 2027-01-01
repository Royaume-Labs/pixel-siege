import { useEffect } from "react"
import type { CrateDrop, CrateId, SkinKey } from "@/types/shop"
import type { Outfit } from "@/types/wardrobe"
import type { AttachmentMount } from "@/types/loadout"
import type { ServerState } from "@/engine/server/context"
import type { ProfileClass } from "@/engine/server/profile"
import { ATTACHMENT_REFUSALS, classRefusal, SHOP_REFUSALS } from "@/engine/server/refusals"
import { useToast } from "@/components/ui/toast-provider"
import { WARDROBE } from "@/data/wardrobe-catalogue"

/*
 * The purchases of the shop, asked of the server and answered by it alone:
 * the price, the draw and the balance are never decided here. A refusal is
 * said in the words of the contract; `false` comes back to the screen.
 */

/** What a purchase said: `true` when it went through, else the line of its refusal. */
type Outcome = true | string

const LINES: Readonly<Record<string, string>> = { ...ATTACHMENT_REFUSALS, owned: "Vous le possédez déjà." }

/** The words of the purchases, for a result of the server. */
const paid = (result: string): Outcome => (result === "paid" || result === "claimed" ? true : (LINES[result] ?? SHOP_REFUSALS.failed))

/** The collection an outfit belongs to: by the catalogue's own object, else by its name. */
const collectionOf = (outfit: Outfit) =>
  WARDROBE.find((collection) => collection.outfits.includes(outfit))?.id ??
  WARDROBE.find((collection) => collection.outfits.some((held) => held.number === outfit.number && held.name === outfit.name))?.id ??
  null

const holds = (held: ProfileClass | null | undefined, weapon: string) => held?.main.id === weapon || held?.side.id === weapon

/** Where a weapon stands among the classes of the player: the chosen class first, else the first that holds it. */
const placeOf = (classes: readonly (ProfileClass | null)[], chosen: number, weapon: string) => {
  const index = [chosen - 1, ...classes.keys()].find((at) => holds(classes[at], weapon)) ?? -1
  const held = classes[index]

  return held ? { slot: index + 1, weapon: held.main.id === weapon ? ("main" as const) : ("side" as const) } : null
}

/** A purchase the server refused, in its words. */
export const refusal = (title: string, detail: string) => ({ kicker: "Boutique", title, detail, tone: "danger" as const, icon: "warning" as const })

export const usePurchases = (server: ServerState) => {
  const { toast } = useToast()
  const { crates, boosts, balance, skins, wardrobe, profile } = server

  // A crate or a boost refused is said by its hook, in its words: said here, each time it is.
  useEffect(() => {
    if (crates.error) toast(refusal("Coffre non ouvert", crates.error))
  }, [crates.error, toast])
  useEffect(() => {
    if (boosts.error) toast(refusal("Boost non acheté", boosts.error))
  }, [boosts.error, toast])
  useEffect(() => {
    if (boosts.startError) toast(refusal("Boost non démarré", boosts.startError))
  }, [boosts.startError, toast])

  /** Says a refusal; the screen says what was paid for. */
  const say = (outcome: Outcome, title: string) => {
    if (outcome !== true) toast(refusal(title, outcome))
    return outcome === true
  }

  /** Reads the server again once something was paid for: the balance moved, and maybe what the player holds. */
  const reread = () => {
    void balance.refresh()
    void skins.refresh()
    void wardrobe.refresh()
    void profile.refresh()
  }

  /** Asks a purchase, reads again when it went through, and says when it did not. */
  const order = async (ask: () => Promise<string>, title: string) => {
    const outcome = paid(await ask())
    if (outcome === true) reread()

    return say(outcome, title)
  }

  const buySkin = (key: SkinKey) => {
    const [weapon = "", ...rest] = key.split(":")

    return order(() => server.skins.buy(weapon, rest.join(":")), "Skin non acheté")
  }

  const buyOutfit = (outfit: Outfit) => {
    const collection = collectionOf(outfit)

    return collection ? order(() => wardrobe.buyOutfit(collection, outfit.number), "Tenue non achetée") : Promise.resolve(false)
  }

  const mountAttachment = async (weapon: string, mount: AttachmentMount, id: string | null) => {
    const classes = profile.profile?.classes ?? []
    const place = placeOf(classes, profile.profile?.classSlot ?? 1, weapon)
    if (!place) return false

    const answer = await profile.mountAttachment({ ...place, mount, attachment: id })
    const why = classRefusal(answer)
    if (why) toast(refusal("Accessoire non monté", why))

    return answer !== null && typeof answer === "object"
  }

  const buyAttachment = (id: string) => order(() => profile.buyAttachment(id), "Accessoire non acheté")

  const wearFinish = async (id: string | null) => {
    const worn = await profile.wearFinish(id)
    if (!worn) toast(refusal("Finition non portée", "Vous ne possédez pas cette finition."))

    return worn
  }

  const openCrate = async (crate: CrateId): Promise<readonly CrateDrop[] | null> => {
    const drops = await crates.buyCrate(crate)
    if (drops) reread()

    return drops
  }

  return {
    buySkin,
    buyOutfit,
    buyPiece: (piece: string) => order(() => wardrobe.buy(piece), "Pièce non achetée"),
    mountAttachment,
    buyAttachment,
    wearFinish,
    openCrate,
  }
}

export type Purchases = ReturnType<typeof usePurchases>
