// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ALL_PIECES, DEFAULT_LOOK, OUTFIT_DISCOUNTS, outfitDeal, outfitOf, WARDROBE_COLLECTIONS, WARDROBE_SLOTS } from "@/game/data/wardrobe"
import { formatNumber } from "@/ui/screens/hud-format"
import { renderElement } from "@/ui/test-helpers/render-element"
import { WardrobeShopScreen, type WardrobeShopScreenProps } from "@/ui/screens/wardrobe-shop-screen"

const KNIGHTS = WARDROBE_COLLECTIONS.find(({ id }) => id === "knights")!
const BOTS = WARDROBE_COLLECTIONS.find(({ id }) => id === "bots")!
/** The second skin of the knights, every piece of it for sale. */
const BLACK = outfitOf("knights", 2)!

const props = (): WardrobeShopScreenProps => ({
  slots: WARDROBE_SLOTS,
  collections: [KNIGHTS, BOTS],
  defaults: DEFAULT_LOOK,
  createPreview: () => new Promise<never>(() => {}),
  account: {
    currency: "roy",
    balance: 9000,
    owned: ["knights_helmet_02"],
    gifts: [],
  },
  owned: new Set(["knights_helmet_02"]),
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

/** The line of a piece on the page of a skin. */
const rowOf = (name: string) => [...document.querySelectorAll(".outfit-page__row")].find((entry) => entry.textContent!.includes(name))!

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

    expect(onBuyOutfit).toHaveBeenCalledWith("knights", 2)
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

  it("sells one piece from the contents of a skin on a second click, and nothing whole", async () => {
    const { onBuy, onBuyOutfit } = show()
    const camail = KNIGHTS.pieces.find(({ name }) => name === "Camail noir")!

    click(card("Chevalier Noir")!)
    const row = rowOf("Camail noir")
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

    const buys = [...document.querySelectorAll<HTMLButtonElement>(".outfit-page__row button")].filter((entry) => entry.textContent!.startsWith("ACHETER POUR"))
    expect(buys).toHaveLength(WARDROBE_SLOTS.length)
    expect(buys.every((entry) => entry.disabled)).toBe(true)
  })

  it("says a skin is given, and hands it over in one click", async () => {
    const { onClaimGift, onBuyOutfit, onChange } = show({
      account: {
        currency: "roy",
        balance: 0,
        owned: ["knights_helmet_02"],
        gifts: ["knights:2"],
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
    expect(onClaimGift).toHaveBeenCalledWith("knights:2")
    expect(onBuyOutfit).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    expect(document.querySelector(".purchase-announcement")!.textContent).toContain("Cadeau reçu")
  })
})
