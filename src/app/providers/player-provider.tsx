import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import type { Notification, Owned, PlayerProfile, RunInProgress } from "@/types/profile"
import type { BestiaryRecord } from "@/types/bestiary"
import type { QuestSeries } from "@/types/quests"
import type { Outfit, SoldierLook, WardrobeSlot } from "@/types/wardrobe"
import type { CrateDrop, CrateId, SkinKey } from "@/types/shop"
import type { SettingValue, Settings } from "@/types/settings"
import type { AttachmentLoadout, AttachmentMount } from "@/types/loadout"
import type { HudLayout, HudPlaced, HudZone } from "@/types/hud"
import { useServer } from "@/engine/server/context"
import { saveReadNotice, useNotices } from "@/engine/server/notices"
import { forgetProgression } from "@/engine/server/progression"
import { SHOP_REFUSALS } from "@/engine/server/refusals"
import { useBestiary } from "@/engine/server/use-bestiary"
import { saveWardrobe } from "@/engine/server/use-wardrobe"
import { useEngine } from "@/engine/port"
import { useToast } from "@/components/ui/toast-provider"
import { fromServer } from "@/app/providers/from-server"
import { runLiveOf, useLiveRun } from "@/app/providers/live-run"
import { notificationsOf, type EndedBoost } from "@/app/providers/notifications"
import { useCatalogueSettings } from "@/app/providers/catalogue-settings"
import { refusal, usePurchases } from "@/app/providers/purchases"

export interface PlayerState {
  profile: PlayerProfile
  /** The save the player holds on the server, or the run the game holds from its first second; the server keeps one save per player. */
  run: RunInProgress | null
  quests: QuestSeries
  notifications: readonly Notification[]
  look: SoldierLook
  bestiary: BestiaryRecord
  owned: Owned
  /** The skin worn on each weapon, by weapon id; a weapon left out wears the common one. */
  skinLoadout: Readonly<Record<string, string>>
  /** The attachments mounted on each weapon, by weapon id; a weapon left out holds none. */
  attachmentLoadout: Readonly<Record<string, AttachmentLoadout>>
  /** The finish of shot worn on each weapon, by weapon id; a weapon left out wears none. */
  finishLoadout: Readonly<Record<string, string>>
  /** What the player set, by id of the setting; what is left out holds its default. */
  settings: Settings
  /** The zones of the HUD the player moved, sized, hid or stripped; a zone left out stands as the interface places it. */
  hudLayout: HudLayout
  /** Whether the player chose their disposition of the HUD at the first launch. */
  hudChosen: boolean
}

export interface PlayerApi extends PlayerState {
  /** The time on the server, as its last answer told it. */
  clock: () => number
  /** Takes the reward of a quest done; `false` and said when the server refused. */
  claimQuest: (id: string) => Promise<boolean>
  markAllRead: () => void
  /** Reads a notice; a gift read is taken: its pieces are the player's from then on. */
  markRead: (id: string) => void
  /** Leaves the run under way, or waiting at its pause; its save is forgotten. */
  abandonRun: () => void
  wear: (slot: WardrobeSlot, piece: string) => void
  wearOutfit: (outfit: Outfit) => void
  bareAll: () => void
  /** Pays a skin of a weapon; `false` and said when it is held already or cannot be paid. */
  buySkin: (key: SkinKey) => Promise<boolean>
  wearSkin: (weapon: string, skin: string) => void
  /** Pays a whole outfit, its missing pieces at the share off; `false` and said when nothing is missing or it cannot be paid. */
  buyOutfit: (outfit: Outfit) => Promise<boolean>
  buyPiece: (piece: string) => Promise<boolean>
  /** Mounts an attachment on a weapon of the player's classes in place of what the mount held, or takes the mount's off; `false` and said when no class holds the weapon. */
  mountAttachment: (weapon: string, mount: AttachmentMount, id: string | null) => Promise<boolean>
  /** Wears a finish of shot, on every weapon, or takes it off; `false` and said when the player holds it not. */
  wearFinish: (weapon: string, id: string | null) => Promise<boolean>
  /** Pays an attachment once, for every weapon it is made for; `false` and said when it is held already or cannot be paid. */
  buyAttachment: (id: string) => Promise<boolean>
  /** Pays a crate and gives what the server drew in it; `null` and said when it cannot be paid. */
  openCrate: (crate: CrateId) => Promise<readonly CrateDrop[] | null>
  /** Writes a setting; a preset sets its lines, a layout its keys, and a line set by hand leaves the preset. */
  setSetting: (id: string, value: SettingValue) => void
  /** Puts every setting of a category back to what it holds by default. */
  resetSettings: (category: string) => void
  /** Puts a zone of the HUD where the player left it, or back where the interface places it; `null` for a zone left out. */
  placeHud: (zone: HudZone, placed: HudPlaced | null) => void
  /** Puts every zone of the HUD back where the interface places it. */
  resetHud: () => void
  /** Chooses a disposition of the HUD at the first launch: the preset of the settings, and the question answered. */
  chooseHud: (preset: string) => void
  /** Erases what this browser remembers of the progression; the settings and what the server keeps stay. */
  resetProgress: () => void
}

const PlayerContext = createContext<PlayerApi | null>(null)
/** What stands in for what the server has not given yet. */
const NOTHING: readonly string[] = []
/** Why the server gave no reward, as the player reads it. */
const CLAIM_REFUSALS: Readonly<Record<string, string>> = { claimed: "Cette récompense est déjà prise.", "not-done": "Cette quête n’est pas terminée." }

/**
 * The player of the page, as the game's server keeps them and as this browser
 * remembers them: every screen reads here, and nothing here is invented. What
 * is bought, drawn, counted or unlocked is the server's alone.
 */
export const PlayerProvider = ({ children }: { children: ReactNode }) => {
  const server = useServer()
  const engine = useEngine()
  const { toast } = useToast()
  const notices = useNotices()
  const bestiary = useBestiary()
  const catalogue = useCatalogueSettings()
  const purchases = usePurchases(server)
  // The run the game holds, read twice a second while one stands; a run just started has no save yet.
  const live = useLiveRun(engine.runInProgress)

  const { account, savedGames, wardrobe, skins, quests, profile, balance } = server
  const from = useMemo(
    () =>
      fromServer({
        kept: profile.profile,
        skins: skins.account,
        wardrobe: { account: wardrobe.account, selling: wardrobe.selling, owned: wardrobe.owned },
        savedGames,
        quests: quests.quests,
        account,
        balance: balance.balance,
      }),
    [profile.profile, skins.account, wardrobe.account, wardrobe.selling, wardrobe.owned, savedGames, quests.quests, account, balance.balance],
  )

  // A boost that ran and runs no more came to its end while the page was open: said once the server says none runs.
  const running = profile.profile?.boosts.running ?? null
  const [ended, setEnded] = useState<readonly EndedBoost[]>([])
  const lastRunning = useRef<typeof running>(null)
  useEffect(() => {
    const before = lastRunning.current
    lastRunning.current = running
    if (before && profile.profile && (!running || running.id !== before.id || running.endsAt !== before.endsAt)) {
      setEnded((list) => [...list, { id: before.id, at: Date.now() }])
    }
  }, [running, profile.profile])

  const gifts = wardrobe.account?.gifts ?? NOTHING
  const done = useMemo(() => (quests.quests?.slots ?? []).filter(({ done: over, claimed }) => over && !claimed), [quests.quests])
  const notifications = useMemo(
    () => notificationsOf({ gifts, done, drawnAt: quests.quests?.drawnAt ?? null }, notices, ended),
    [gifts, done, quests.quests?.drawnAt, notices, ended],
  )

  /** The run in progress: the one the game holds, else the save the player holds. */
  const run = useMemo(() => (live ? runLiveOf(live, from.run?.id ?? "", from.profile) : from.run), [live, from.run, from.profile])

  const state = useMemo<PlayerState>(
    () => ({
      ...from,
      run,
      notifications,
      look: server.savedWardrobe.look,
      bestiary,
      settings: catalogue.settings,
      hudLayout: catalogue.hudLayout,
      hudChosen: catalogue.hudChosen,
    }),
    [from, run, notifications, server.savedWardrobe.look, bestiary, catalogue.settings, catalogue.hudLayout, catalogue.hudChosen],
  )

  /** What the actions read at each call: the last of the server and of the page. */
  const latest = useRef({ server, purchases, catalogue, notifications })
  useEffect(() => {
    latest.current = { server, purchases, catalogue, notifications }
  })

  const claimQuest = useMemo(
    () => async (id: string) => {
      const answer = await latest.current.server.quests.claim(id)
      if (answer && typeof answer === "object") return true
      toast(refusal("Récompense non récupérée", (answer && CLAIM_REFUSALS[answer]) || SHOP_REFUSALS.failed))

      return false
    },
    [toast],
  )

  const markRead = useMemo(
    () => (id: string) => {
      saveReadNotice(id)
      const gift = id.startsWith("gift:") ? id.slice(5) : ""
      if (gift) void latest.current.server.wardrobe.claimGift(gift)
    },
    [],
  )
  const markAllRead = useMemo(() => () => latest.current.notifications.forEach((notice) => markRead(notice.id)), [markRead])
  const wear = useMemo(() => (slot: WardrobeSlot, piece: string) => saveWardrobe({ look: { ...latest.current.server.savedWardrobe.look, [slot]: piece } }), [])

  const api = useMemo<PlayerApi>(
    () => ({
      ...state,
      clock: server.profile.clock,
      claimQuest,
      markAllRead,
      markRead,
      abandonRun: () => engine.abandonRun?.(),
      wear,
      wearOutfit: (outfit) => saveWardrobe({ look: outfit.pieces }),
      bareAll: () => saveWardrobe({ look: {} }),
      buySkin: (key) => latest.current.purchases.buySkin(key),
      wearSkin: (weapon, skin) => void latest.current.server.skins.wear(weapon, skin),
      buyOutfit: (outfit) => latest.current.purchases.buyOutfit(outfit),
      buyPiece: (piece) => latest.current.purchases.buyPiece(piece),
      mountAttachment: (weapon, mount, id) => latest.current.purchases.mountAttachment(weapon, mount, id),
      wearFinish: (_weapon, id) => latest.current.purchases.wearFinish(id),
      buyAttachment: (id) => latest.current.purchases.buyAttachment(id),
      openCrate: (crate) => latest.current.purchases.openCrate(crate),
      setSetting: (id, value) => latest.current.catalogue.setSetting(id, value),
      resetSettings: (category) => latest.current.catalogue.resetSettings(category),
      placeHud: (zone, placed) => latest.current.catalogue.placeHud(zone, placed),
      resetHud: () => latest.current.catalogue.resetHud(),
      chooseHud: (preset) => latest.current.catalogue.chooseHud(preset),
      resetProgress: () => forgetProgression(),
    }),
    [state, server.profile.clock, claimQuest, markAllRead, markRead, engine, wear],
  )

  return <PlayerContext.Provider value={api}>{children}</PlayerContext.Provider>
}

export const usePlayer = () => {
  const api = useContext(PlayerContext)
  if (!api) throw new Error("usePlayer needs a PlayerProvider")
  return api
}
