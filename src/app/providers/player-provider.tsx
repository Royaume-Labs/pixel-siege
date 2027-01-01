import { createContext, useContext, useMemo, type ReactNode } from "react"
import type { BoostId, Notification, Owned, PlayerProfile, RunInProgress } from "@/types/profile"
import type { BestiaryRecord } from "@/types/bestiary"
import type { QuestSeries } from "@/types/quests"
import type { Outfit, SoldierLook, WardrobeSlot } from "@/types/wardrobe"
import type { DifficultyId } from "@/types/releases"
import type { CrateDrop, CrateDropKind, CrateId, SkinKey } from "@/types/shop"
import type { SettingValue, Settings } from "@/types/settings"
import type { AttachmentLoadout, AttachmentMount } from "@/types/loadout"
import type { HudLayout, HudPlaced, HudZone } from "@/types/hud"
import type { ModeId } from "@/types/modes"
import { MODES } from "@/data/modes"
import { ATTACHMENT_LOADOUT, FINISH_LOADOUT, NOTIFICATIONS, PLAYER, QUEST_SERIES, RUN, BESTIARY, OWNED, SKIN_LOADOUT } from "@/data/player"
import { ARMS } from "@/data/shop/arms"
import { CRATES } from "@/data/shop/crates"
import { attachmentOf, placementOf } from "@/data/shop/loadout"
import { openCrate as drawCrate, skinOfDrop } from "@/data/shop/crate/odds"
import { ALL_WEAPONS, skinKey, skinOf, skinPrice } from "@/data/shop/skin-offers"
import { BASE_SOLDIER, outfitDeal, piecePrice } from "@/data/wardrobe"
import { DEFAULT_SETTINGS, PRESET_FIELDS, follows, settingsOfCategory } from "@/data/settings"
import { createStore } from "@/lib/store"
import { addXp } from "@/lib/progression"

export interface PlayerState {
  profile: PlayerProfile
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
  claimQuest: (id: string) => void
  spendRoy: (amount: number) => boolean
  addRoy: (amount: number) => void
  markAllRead: () => void
  markRead: (id: string) => void
  startRun: (difficulty: DifficultyId, mode: ModeId) => void
  abandonRun: () => void
  wear: (slot: WardrobeSlot, piece: string) => void
  wearOutfit: (outfit: Outfit) => void
  bareAll: () => void
  /** Pays a skin of a weapon; `false` when it is held already or cannot be paid. */
  buySkin: (key: SkinKey) => boolean
  wearSkin: (weapon: string, skin: string) => void
  /** Pays a whole outfit, its missing pieces at the share off; `false` when nothing is missing or it cannot be paid. */
  buyOutfit: (outfit: Outfit) => boolean
  buyPiece: (piece: string) => boolean
  /** Mounts an attachment on a weapon in place of what the mount held, or takes the mount's off; `false` when the weapon holds none such, or it is not open to the player. */
  mountAttachment: (weapon: string, mount: AttachmentMount, id: string | null) => boolean
  /** Wears a finish of shot on a weapon, or takes it off; `false` when the player holds it not. */
  wearFinish: (weapon: string, id: string | null) => boolean
  /** Pays an attachment once, for every weapon it is made for; `false` when it is held already, opens by level, or cannot be paid. */
  buyAttachment: (id: string) => boolean
  /** Pays a crate and gives what the server drew in it; `null` when it cannot be paid. */
  openCrate: (crate: CrateId) => CrateDrop[] | null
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
  /** Puts the progression back to zero; the settings are kept. */
  resetProgress: () => void
}

const initial = (): PlayerState => ({
  profile: PLAYER,
  run: RUN,
  quests: QUEST_SERIES,
  notifications: NOTIFICATIONS,
  look: BASE_SOLDIER.pieces,
  bestiary: BESTIARY,
  owned: OWNED,
  skinLoadout: SKIN_LOADOUT,
  attachmentLoadout: ATTACHMENT_LOADOUT,
  finishLoadout: FINISH_LOADOUT,
  settings: DEFAULT_SETTINGS,
  hudLayout: {},
  hudChosen: false,
})
const store = createStore<PlayerState>(initial(), { key: "pixel-siege-ui:player:v10" })

if (store.get().quests.endsAt < Date.now()) store.set(initial())

const claimQuest = (id: string) =>
  store.set((state) => {
    const quest = state.quests.slots.find((slot) => slot.id === id)
    if (!quest || quest.claimed || quest.progress < quest.goal) return state
    const standing = addXp(state.profile.standing, quest.xp)
    const roy = Math.min(state.profile.royCap * 2, state.profile.roy + quest.roy)
    return {
      ...state,
      profile: {
        ...state.profile,
        standing,
        roy,
        xpToday: { ...state.profile.xpToday, earned: state.profile.xpToday.earned + quest.xp },
      },
      quests: { ...state.quests, slots: state.quests.slots.map((slot) => (slot.id === id ? { ...slot, claimed: true } : slot)) },
    }
  })

const spendRoy = (amount: number) => {
  if (store.get().profile.roy < amount) return false
  store.set((state) => ({
    ...state,
    profile: { ...state.profile, roy: state.profile.roy - amount },
  }))
  return true
}

const addRoy = (amount: number) =>
  store.set((state) => ({
    ...state,
    profile: { ...state.profile, roy: state.profile.roy + amount },
  }))

const markAllRead = () => store.set((state) => ({ ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) }))
const markRead = (id: string) => store.set((state) => ({ ...state, notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }))

const startRun = (difficulty: DifficultyId, mode: ModeId) =>
  store.set((state) => ({
    ...state,
    run: {
      id: `run-${Date.now()}`,
      mode: MODES[mode].name,
      difficulty,
      wave: 1,
      waveCount: MODES[mode].waves ?? 0,
      score: 0,
      kills: 0,
      startedAt: Date.now(),
      players: [{ name: state.profile.name, level: state.profile.standing.level, host: true }],
    },
  }))

const abandonRun = () => store.set((state) => ({ ...state, run: null }))

const wear = (slot: WardrobeSlot, piece: string) =>
  store.set((state) => ({
    ...state,
    look: { ...state.look, [slot]: piece },
  }))
const wearOutfit = (outfit: Outfit) => store.set((state) => ({ ...state, look: outfit.pieces }))
const bareAll = () =>
  store.set((state) => ({
    ...state,
    look: {},
  }))

/** The price of a skin written as ownership is, `null` when no weapon of the game knows it. */
const priceOfSkin = (key: SkinKey) => {
  const [weapon, id] = key.split(":")
  const arm = weapon === ALL_WEAPONS ? ARMS[0] : ARMS.find((entry) => entry.id === weapon)
  const skin = arm ? skinOf(arm.model, id ?? "") : undefined
  return arm && skin ? skinPrice(arm, skin) : null
}

/** Pays `price` and records what was bought, in one move; `false` when the ROY are missing. */
const pay = (price: number, bought: (state: PlayerState) => Partial<PlayerState>) => {
  const state = store.get()
  if (state.profile.roy < price) return false
  store.set({
    ...state,
    profile: { ...state.profile, roy: state.profile.roy - price },
    ...bought(state),
  })
  return true
}

const buySkin = (key: SkinKey) => {
  if (store.get().owned.skins.includes(key)) return false
  const price = priceOfSkin(key)
  return price === null
    ? false
    : pay(price, (state) => ({
        owned: {
          ...state.owned,
          skins: [...state.owned.skins, key],
        },
      }))
}

const wearSkin = (weapon: string, skin: string) =>
  store.set((state) => ({
    ...state,
    skinLoadout: { ...state.skinLoadout, [weapon]: skin },
  }))

const buyOutfit = (outfit: Outfit) => {
  const deal = outfitDeal(outfit, store.get().owned.pieces)
  if (deal.missing.length === 0) return false
  return pay(deal.price, (state) => ({
    owned: {
      ...state.owned,
      pieces: [...state.owned.pieces, ...deal.missing],
    },
  }))
}

const buyPiece = (piece: string) => {
  const price = piecePrice(piece)
  if (price === null || store.get().owned.pieces.includes(piece)) return false
  return pay(price, (state) => ({
    owned: {
      ...state.owned,
      pieces: [...state.owned.pieces, piece],
    },
  }))
}

/** Whether the player already holds what a drop is. */
const isOwned = (drop: CrateDrop) => {
  const { owned } = store.get()
  if (drop.kind === "skin") return owned.skins.includes(skinKey(skinOfDrop(drop).arm, skinOfDrop(drop).skin))
  if (drop.kind === "piece") return owned.pieces.includes(drop.id)
  if (drop.kind === "finish") return owned.finishes.includes(drop.id)
  return false
}

/** One more boost in the stock, or a line more for one not there yet. */
const stocked = (stock: PlayerProfile["boosts"]["stock"], id: string) => {
  const known = stock.find((entry) => entry.id === id)
  return known ? stock.map((entry) => (entry.id === id ? { ...entry, count: entry.count + 1 } : entry)) : [...stock, { id: id as BoostId, count: 1 }]
}

const openCrate = (crate: CrateId) => {
  const state = store.get()
  if (state.profile.roy < CRATES[crate].price) return null
  const drops = drawCrate(crate, Math.random, isOwned)
  const of = (kind: CrateDropKind) => drops.filter((drop) => drop.kind === kind)
  const skins = of("skin").map((drop) => {
    const { arm, skin } = skinOfDrop(drop)
    return skinKey(arm, skin)
  })
  store.set({
    ...state,
    profile: {
      ...state.profile,
      roy: state.profile.roy - CRATES[crate].price,
      boosts: { ...state.profile.boosts, stock: of("boost").reduce((stock, drop) => stocked(stock, drop.id), state.profile.boosts.stock) },
    },
    owned: {
      pieces: [...state.owned.pieces, ...of("piece").map((drop) => drop.id)],
      skins: [...state.owned.skins, ...skins],
      finishes: [...state.owned.finishes, ...of("finish").map((drop) => drop.id)],
      attachments: state.owned.attachments,
    },
  })
  return drops
}

/** The attachment open to the player: reached by level, or bought; `undefined` for any other case. */
const openAttachment = (id: string) => {
  const attachment = attachmentOf(id)
  const { profile, owned } = store.get()
  if (!attachment) return undefined
  const open = "level" in attachment.unlock ? attachment.unlock.level <= profile.standing.level : owned.attachments.includes(id)
  return open ? attachment : undefined
}

const mountAttachment = (weapon: string, mount: AttachmentMount, id: string | null) => {
  if (
    id !== null &&
    (!openAttachment(id) || attachmentOf(id)?.mount !== mount || !placementOf(ARMS.find((arm) => arm.id === weapon)?.model ?? "", id))
  ) return false
  store.set((state) => {
    const held = { ...state.attachmentLoadout[weapon] }
    if (id === null) delete held[mount]
    else held[mount] = id
    return {
      ...state,
      attachmentLoadout: { ...state.attachmentLoadout, [weapon]: held },
    }
  })
  return true
}

const wearFinish = (weapon: string, id: string | null) => {
  if (id !== null && !store.get().owned.finishes.includes(id)) return false
  const finishLoadout = { ...store.get().finishLoadout }
  if (id === null) delete finishLoadout[weapon]
  else finishLoadout[weapon] = id
  store.set((state) => ({ ...state, finishLoadout }))
  return true
}

const buyAttachment = (id: string) => {
  const attachment = attachmentOf(id)
  const state = store.get()
  if (!attachment || "level" in attachment.unlock || state.owned.attachments.includes(id)) return false
  return pay(attachment.unlock.price, (current) => ({
    owned: {
      ...current.owned,
      attachments: [...current.owned.attachments, id],
    },
  }))
}

const setSetting = (id: string, value: SettingValue) =>
  store.set((state) => {
    const settings: Record<string, SettingValue> = { ...state.settings, [id]: value }
    const followed = follows(id, value)
    if (followed) Object.assign(settings, followed)
    else if (PRESET_FIELDS.includes(id)) settings["graphics.preset"] = "custom"
    return { ...state, settings }
  })

const resetSettings = (category: string) =>
  store.set((state) => {
    const settings: Record<string, SettingValue> = { ...state.settings }
    for (const setting of settingsOfCategory(category)) if (setting.kind !== "reset") settings[setting.id] = setting.default
    return { ...state, settings }
  })

const resetProgress = () => store.set((state) => ({ ...initial(), settings: state.settings, hudLayout: state.hudLayout, hudChosen: state.hudChosen }))

const placeHud = (zone: HudZone, placed: HudPlaced | null) =>
  store.set((state) => {
    const hudLayout = { ...state.hudLayout }
    if (placed === null) delete hudLayout[zone]
    else hudLayout[zone] = placed
    return { ...state, hudLayout }
  })

const resetHud = () =>
  store.set((state) => ({
    ...state,
    hudLayout: {},
  }))

const chooseHud = (preset: string) =>
  store.set((state) => ({
    ...state,
    hudChosen: true,
    settings: { ...state.settings, "hud.preset": preset },
  }))

const PlayerContext = createContext<PlayerApi | null>(null)

export const PlayerProvider = ({ children }: { children: ReactNode }) => {
  const state = store.use()
  const api = useMemo<PlayerApi>(() => ({
    ...state,
    claimQuest,
    spendRoy,
    addRoy,
    markAllRead,
    markRead,
    startRun,
    abandonRun,
    wear,
    wearOutfit,
    bareAll,
    buySkin,
    wearSkin,
    buyOutfit,
    buyPiece,
    mountAttachment,
    wearFinish,
    buyAttachment,
    openCrate,
    setSetting,
    resetSettings,
    resetProgress,
    placeHud,
    resetHud,
    chooseHud,
  }), [state])
  return (
    <PlayerContext.Provider value={api}>
      {children}
    </PlayerContext.Provider>
  )
}

export const usePlayer = () => {
  const api = useContext(PlayerContext)
  if (!api) throw new Error("usePlayer needs a PlayerProvider")
  return api
}
