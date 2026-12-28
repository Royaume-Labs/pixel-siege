// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ALL_PIECES, DEFAULT_LOOK, OUTFIT_DISCOUNTS, outfitDeal, outfitOf, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import { formatNumber } from "@/ui/screens/hud-format"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WardrobeShopScreen, type WardrobeShopScreenProps } from "@/ui/screens/wardrobe-shop-screen"

const KNIGHTS = WARDROBE_COLLECTIONS.find(({ id }) => id === "chevaliers")!
const BOTS = WARDROBE_COLLECTIONS.find(({ id }) => id === "bots")!
/** The second skin of the knights, every piece of it for sale. */
const BLACK = outfitOf("chevaliers", 2)!

const props = (): WardrobeShopScreenProps => ({
  slots: WARDROBE_SLOTS,
  collections: [KNIGHTS, BOTS],
  defaults: DEFAULT_LOOK,
  createPreview: () => new Promise<never>(() => {}),
  account: {
    currency: "roy",
    balance: 9000,
    owned: ["ch_casque_02"],
    gifts: [],
  },
  owned: new Set(["ch_casque_02"]),
  onBuy: vi.fn(async () => "paid" as const),
  onBuyOutfit: vi.fn(async () => "paid" as const),
  onClaimGift: vi.fn(async () => "claimed" as const),
  onSeeGifts: vi.fn(),
  onRefresh: () => {},
  saved: {
    look: {},
  },
  onChange: vi.fn(),
  onBack: vi.fn(),
})

const click = (element: Element) => act(() => (element as HTMLElement).click())

const button = (text: string) => [...document.querySelectorAll("button")].find((entry) => entry.textContent === text)!
// The button of a purchase says what it costs.
const buyFor = () => [...document.querySelectorAll("button")].find((entry) => entry.textContent!.startsWith("ACHETER POUR"))!

const press = (key: string) =>
  act(() => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
  })

const names = (selector: string) => [...document.querySelectorAll(selector)].map((name) => name.textContent)

const card = (text: string) => [...document.querySelectorAll(".outfit")].find((entry) => entry.querySelector(".outfit__name")!.textContent === text)!

const collection = (title: string) => [...document.querySelectorAll(".shop-pieces__collection")].find((entry) => entry.getAttribute("aria-label") === title)!

const cardsOf = (title: string, slot: string) =>
  [...collection(title)!.querySelectorAll("h3")].find((heading) => heading.textContent === slot)!.nextElementSibling!.querySelectorAll(".ui-card")

describe("WardrobeShopScreen", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  const show = (changes: Partial<WardrobeShopScreenProps> = {}) => {
    const given = props()
    rendered = renderElement(<WardrobeShopScreen {...given} {...changes} />)
    return given
  }

  it("lists every skin for sale by collection, the free ones left out, with the share off", () => {
    const { owned } = show()

    expect(names(".outfits__name")).toEqual(["Chevaliers", "Bots du Royaume"])
    expect(names(".outfit__name")).toEqual([...KNIGHTS.outfits, ...BOTS.outfits].map(({ name }) => name))
    // The helmet owned already is left out of the price.
    const { full, price, missing } = outfitDeal(BLACK, owned)
    expect(missing).toHaveLength(WARDROBE_SLOTS.length - 1)
    expect(card("Chevalier Noir")!.textContent).toContain(formatNumber(full))
    expect(card("Chevalier Noir")!.textContent).toContain(formatNumber(price))
    expect(card("Chevalier Noir")!.textContent).toContain(`−${Math.round(OUTFIT_DISCOUNTS.epic * 100)}`)
  })

  it("sells a whole skin on a second click", async () => {
    const { onBuyOutfit, onChange } = show()

    click(card("Chevalier Noir")!)
    expect(document.body.textContent).toContain("Contenu du skin")
    expect(document.querySelectorAll(".outfit-page__piece")).toHaveLength(WARDROBE_SLOTS.length)
    expect(onBuyOutfit).not.toHaveBeenCalled()

    click(buyFor())
    expect(onBuyOutfit).not.toHaveBeenCalled()

    await act(async () => {
      ;[...document.querySelectorAll('[role="dialog"] button')]
        .find((entry) => entry.textContent === "ACHETER")!
        .dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })

    expect(onBuyOutfit).toHaveBeenCalledWith("chevaliers", 2)
    expect(onChange).not.toHaveBeenCalled()
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Boutique")
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Chevalier Noir")

    press("Escape")
    expect(document.querySelector(".outfits")).not.toBeNull()
  })

  it("puts a skin on once every piece of it is owned", () => {
    const { onChange } = show({ owned: new Set(Object.values(BLACK.pieces)) })

    click(card("Chevalier Noir")!)
    click(button("ÉQUIPER"))

    expect(onChange).toHaveBeenCalledWith({ look: BLACK.pieces })
  })

  it("shows the pieces one by one, sells one on a second click, and puts an owned one on", async () => {
    const { onBuy, onChange } = show()

    click(button("PIÈCES SÉPARÉES"))
    expect(names(".shop-pieces__collection .outfits__name")).toEqual(["Chevaliers", "Bots du Royaume"])
    // The owned piece first, then the others with a padlock and their price.
    const helmets = [...cardsOf("Chevaliers", "Casque")]
    expect(helmets[0]!.textContent).toBe("Heaume noirPossédée")
    expect(helmets.slice(1).every((entry) => entry.classList.contains("wardrobe__card--locked") && entry.textContent!.endsWith("700"))).toBe(true)

    const heaume = helmets.find((entry) => entry.textContent!.startsWith("Heaume du Royaume"))!
    click(heaume)
    expect(document.querySelector(".wardrobe__offer")!.textContent).toContain("Épique")
    expect(onBuy).not.toHaveBeenCalled()

    click(buyFor())
    expect(onBuy).not.toHaveBeenCalled()

    await act(async () => {
      ;[...document.querySelectorAll('[role="dialog"] button')]
        .find((entry) => entry.textContent === "ACHETER")!
        .dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })

    expect(onBuy).toHaveBeenCalledWith("ch_casque_01")
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Achat réussi")

    click(helmets[0]!)
    expect(onChange).toHaveBeenLastCalledWith({
      look: { ...DEFAULT_LOOK, casque: "ch_casque_02" },
    })
  })

  it("sells one piece from the contents of a skin on a second click, and nothing whole", async () => {
    const { onBuy, onBuyOutfit } = show()
    const camail = KNIGHTS.pieces.find(({ name }) => name === "Camail noir")!

    click(card("Chevalier Noir")!)
    const row = [...document.querySelectorAll(".outfit-page__row")].find((entry) => entry.textContent!.includes("Camail noir"))!
    // The way to its page, and its purchase: nothing else on the line.
    expect(row.querySelectorAll("button")).toHaveLength(2)
    const buy = [...row.querySelectorAll("button")].find((entry) => entry.textContent!.startsWith("ACHETER POUR"))!
    expect(buy.disabled).toBe(false)

    click(buy)
    expect(onBuy).not.toHaveBeenCalled()

    await act(async () => {
      ;[...document.querySelectorAll('[role="dialog"] button')]
        .find((entry) => entry.textContent === "ACHETER")!
        .dispatchEvent(new MouseEvent("click", { bubbles: true }))
    })

    expect(onBuy).toHaveBeenCalledWith(camail.id)
    expect(onBuyOutfit).not.toHaveBeenCalled()
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Camail noir")
  })

  it("opens the page of a piece from the contents of a skin", () => {
    show()

    click(card("Chevalier Noir")!)
    const face = document.querySelectorAll(".outfit-page__piece")[1]!
    expect(face.textContent).toContain("Camail noir")
    click(face)

    expect(document.querySelector(".shop-character")).not.toBeNull()
    expect(document.querySelector(".wardrobe__offer")!.textContent).toContain("Camail noir")
    expect(buyFor().textContent).toContain("ACHETER POUR")
  })

  it("says so where nothing is for sale", () => {
    show({
      collections: [],
    })

    expect(rendered!.container.textContent).toContain("Aucune pièce à vendre pour le moment.")
  })

  it("shows prices, and buys nothing, until the server has said what the player owns", () => {
    // As the vestiaire sees it where nothing is sold: everything free.
    show({ account: null, owned: ALL_PIECES })

    expect(names(".outfit__owned")).toEqual([])
    expect(card("Chevalier Noir")!.textContent).toContain(`−${Math.round(OUTFIT_DISCOUNTS.epic * 100)}`)
    click(card("Chevalier Noir")!)
    expect(buyFor().disabled).toBe(true)
  })

  it("offers no skin, and no piece, the balance cannot pay", () => {
    show({
      account: {
        currency: "roy",
        balance: 100,
        owned: [],
        gifts: [],
      },
      owned: new Set(),
    })

    click(card("Chevalier Noir")!)
    expect(buyFor().disabled).toBe(true)
    expect(document.querySelector(".outfit__deal")!.textContent).toContain("Pas assez de ROY.")

    press("Escape")
    click(button("PIÈCES SÉPARÉES"))
    click([...cardsOf("Chevaliers", "Casque")].find((entry) => entry.classList.contains("wardrobe__card--locked"))!)
    expect(buyFor().disabled).toBe(true)
    expect(document.querySelector(".wardrobe__offer")!.textContent).toContain("Pas assez de ROY.")
  })

  it("says a skin is given, and hands it over in one click", async () => {
    const { onClaimGift, onBuyOutfit, onChange } = show({
      account: {
        currency: "roy",
        balance: 0,
        owned: ["ch_casque_02"],
        gifts: ["chevaliers:2"],
      },
    })

    expect(document.querySelector(".shop__gift")!.textContent).toContain("Vous avez un cadeau")
    expect(document.querySelector(".shop__gift")!.textContent).toContain("Chevalier Noir")
    expect(card("Chevalier Noir")!.textContent).toContain("Cadeau")

    click(button("RÉCUPÉRER"))
    expect(document.body.textContent).toContain("Ce skin vous est offert")
    expect(button("ACCEPTER LE CADEAU")).toBeDefined()
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    await act(async () => click(button("ACCEPTER LE CADEAU")))
    expect(onClaimGift).toHaveBeenCalledWith("chevaliers:2")
    expect(onBuyOutfit).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Cadeau reçu")
  })
})
