import { createCrateOpening } from "@/game/render/crate-opening"
import type { Game } from "@/game/core/game"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { mountsOf } from "@/game/weapons/attachments"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { ShopScreenProps } from "@/ui/screens/shop-screen"
import type { LockerScreenProps } from "@/ui/screens/locker-screen"
import type { MenuScreenProps } from "@/ui/screens/menu-screen"
import type { useCrates } from "@/ui/hooks/use-crates"
import type { useProfile } from "@/ui/hooks/use-profile"
import type { useSkins } from "@/ui/hooks/use-skins"
import type { SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import type { WardrobeOwnership } from "@/ui/hooks/use-wardrobe-account"
import type { useProgression } from "@/app/use-progression"
import type { useWardrobeSale } from "@/app/use-wardrobe-sale"

type Preview = (canvas: HTMLCanvasElement) => Promise<ModelShowcase>

/** The casier of the home: the skins worn, the classes, the finishes, the attachments. A level or an attachment bought is read again on the account, the balance shown being the account's. */
export const lockerProps = (
  casier: ReturnType<typeof useProgression>["locker"],
  skins: ReturnType<typeof useSkins>,
  createShowcase?: Preview,
): Omit<LockerScreenProps, "onBack"> => {
  return {
    account: skins.account,
    createShowcase,
    onWear: (weapon, skin) => void skins.wear(weapon, skin),
    onBuyTune: async (order) => {
      const purchase = await casier.onBuyTune(order)
      // The balance shown is the account's: read it again once paid.
      if (purchase === "paid") void skins.refresh()
      return purchase
    },
    finishes: casier.finishes,
    onWearFinish: casier.onWearFinish,
    classes: casier.classes,
    attachments: casier.attachments,
    onMountAttachment: casier.onMountAttachment,
    onBuyAttachment: async (attachment) => {
      const purchase = await casier.onBuyAttachment(attachment)
      if (purchase === "paid") void skins.refresh()
      return purchase
    },
  }
}

/** What the shop of the home sells: the skins of the weapons, the pieces of the soldier, the crates. The arc of an opening is the zap of the tesla. A crate paid for, the ROY of the bar is read again: the casino moves the balance too. */
export const shopProps = ({
  skins,
  crates,
  worn,
  sale,
  account,
  onChange,
  game,
  createHandsPreview,
  createShowcase,
  readRoy,
  carries,
}: {
  skins: ReturnType<typeof useSkins>
  crates: ReturnType<typeof useCrates>
  worn: ReturnType<typeof useWardrobeSale>["worn"]
  sale: ReturnType<typeof useWardrobeSale>["sale"]
  account: WardrobeOwnership
  onChange: (saved: SavedWardrobe) => void
  game: Game | null
  createHandsPreview: ShopScreenProps["weapons"]["createPreview"]
  createShowcase?: Preview
  /** Reads the ROY of the bar again. */
  readRoy: () => void
  /** What the class in use carries on a weapon, for the shop to draw it as the run will; absent, the weapons are bare. */
  carries?: ShopScreenProps["weapons"]["carries"]
}): Omit<ShopScreenProps, "onBack"> => {
  return {
    weapons: {
      account: skins.account,
      createPreview: createHandsPreview,
      carries,
      onBuy: skins.buy,
      onWear: (weapon, skin) => void skins.wear(weapon, skin),
      onRefresh: skins.refresh,
    },
    character: {
      ...sale,
      saved: worn,
      onChange,
      onBuyOutfit: account.buyOutfit,
      onClaimGift: account.claimGift,
      onSeeGifts: () => void account.seeGifts(),
    },
    crates: {
      createScene: createCrateOpening,
      buying: crates.buying,
      error: crates.error,
      onBuy: crates.buyCrate,
      // The opening is over: the hook lets a crate be bought again.
      onCollected: crates.release,
      // A crate paid for: the balance shown is the casino's, read again.
      onPaid: readRoy,
      onArc: () => game?.playInterfaceSound("tesla"),
    },
    createShowcase,
  }
}

/** The tools of the owner: a development build alone, and a player signed in. What they change is read again on the profile, and the ROY of the bar with it: a gift moves the balance. */
export const devToolsProps = (
  player: ReturnType<typeof useProfile>,
  createShowcase?: Preview,
  readRoy?: () => void,
  playDev?: (loadout: { weapon: string; attachments: AttachmentLoadout }) => Promise<void>,
): MenuScreenProps["dev"] => {
  if (!import.meta.env.DEV || !player.profile) return undefined

  const held = player.profile.classes?.[player.profile.classSlot - 1]

  return {
    standing: player.profile.standing,
    refresh: async () => {
      const profile = await player.refresh()

      readRoy?.()
      return profile
    },
    createShowcase,
    weapon: held?.main.id,
    // Every weapon redone with its parts, in the order of the arms.
    weapons: Object.keys(KINGDOM_ARMS).filter((id) => mountsOf(id).length > 0),
    onPlay: playDev,
  }
}
