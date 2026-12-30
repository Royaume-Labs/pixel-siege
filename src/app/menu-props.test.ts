import { expect, test, vi } from "vitest"
import type { Game } from "@/game/core/game"
import type { DiscordProfile } from "@/ui/hooks/use-discord-session"
import type { TuneOrder } from "@/ui/hooks/use-profile"
import { devToolsProps, lockerProps, shopProps } from "@/app/menu-props"

test("a level bought at the casier is read again on the account, and nothing is read again otherwise", async () => {
  const casier = {
    onBuyTune: vi.fn(async (_order: TuneOrder): Promise<"paid" | "maxed"> => "paid"),
    finishes: {
      owned: ["rifle:ember"],
      worn: "rifle:ember",
    },
    onWearFinish: vi.fn(),
    classes: undefined,
  }
  const skins = {
    account: {
      currency: "roy" as const,
      balance: 100,
      owned: [],
      equipped: {},
    },
    refresh: vi.fn(),
    buy: vi.fn(),
    wear: vi.fn(),
  }

  const locker = lockerProps(casier as never, skins as never, undefined)
  expect(locker.account).toBe(skins.account)
  expect(locker.finishes).toBe(casier.finishes)
  expect(await locker.onBuyTune!({ slot: 1, weapon: "main", stat: "damage" })).toBe("paid")
  expect(skins.refresh).toHaveBeenCalledOnce()

  casier.onBuyTune.mockResolvedValue("maxed")
  expect(await locker.onBuyTune!({ slot: 1, weapon: "main", stat: "damage" })).toBe("maxed")
  expect(skins.refresh).toHaveBeenCalledOnce()

  locker.onWear("rifle", "sakura")
  expect(skins.wear).toHaveBeenCalledWith("rifle", "sakura")
})

test("the shop sells the weapons' skins, the soldier's pieces and the crates; the arc of an opening is the zap of the tesla", () => {
  const play = vi.fn()
  const sale = {
    slots: ["head"],
    collections: [],
    defaults: {},
    createPreview: vi.fn(),
  }
  const worn = {
    look: { head: "helmet" },
  }
  const account = {
    account: null,
    owned: new Set<string>(),
    buy: vi.fn(),
    buyOutfit: vi.fn(),
    claimGift: vi.fn(),
    seeGifts: vi.fn(),
    refresh: vi.fn(),
    selling: {},
  }
  const onChange = vi.fn()
  const crates = { buying: false, error: "", buyCrate: vi.fn(), release: vi.fn() }
  const createPreview = vi.fn()
  const readRoy = vi.fn()
  const shop = shopProps({
    skins: { account: null, buy: vi.fn(), wear: vi.fn(), refresh: vi.fn() } as never,
    crates: crates as never,
    worn: worn as never,
    sale: sale as never,
    account: account as never,
    onChange,
    game: { playInterfaceSound: play } as unknown as Game,
    createHandsPreview: createPreview as never,
    readRoy,
  })

  expect(shop.weapons.createPreview).toBe(createPreview)
  expect(shop.character.slots).toEqual(["head"])
  expect(shop.character.saved).toBe(worn)
  expect(shop.character.onChange).toBe(onChange)
  expect(shop.crates.onBuy).toBe(crates.buyCrate)
  expect(shop.crates.onCollected).toBe(crates.release)
  // A crate paid for: the ROY of the bar is read again, by the one way the app has.
  expect(shop.crates.onPaid).toBe(readRoy)

  shop.crates.onArc!()
  expect(play).toHaveBeenCalledWith("tesla")

  // No game yet: nothing to play, and nothing broken.
  expect(() =>
    shopProps({
      skins: { account: null, buy: vi.fn(), wear: vi.fn(), refresh: vi.fn() } as never,
      crates: crates as never,
      worn: worn as never,
      sale: sale as never,
      account: account as never,
      onChange,
      game: null,
      createHandsPreview: createPreview as never,
      readRoy,
    }).crates.onArc!(),
  ).not.toThrow()
})

test("the tools of development come in a development build alone, and to a signed-in player alone; what they change is read again on the profile and on the ROY of the bar", async () => {
  const standing = { level: 7, prestige: 0, into: 100, needed: 500, ready: false }
  const refresh = vi.fn(async () => null)
  const readRoy = vi.fn()
  const createShowcase = vi.fn()
  const player = { profile: { standing } as unknown as DiscordProfile, refresh }

  expect(devToolsProps({ profile: null, refresh } as never, createShowcase, readRoy)).toBeUndefined()
  const tools = devToolsProps(
    {
      ...player,
      profile: { ...player.profile, standing },
    } as never,
    createShowcase,
    readRoy,
  )!

  expect(tools.standing).toBe(standing)
  expect(tools.createShowcase).toBe(createShowcase)
  // A gift through the tools moves the balance: the profile and the bar are both read again.
  await tools.refresh()
  expect(refresh).toHaveBeenCalledOnce()
  expect(readRoy).toHaveBeenCalledOnce()
})
