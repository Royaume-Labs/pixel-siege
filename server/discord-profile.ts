/*
 * One player as the Discord bot shows them: the counters of the game, alone
 * and in a squad, where they stand, the outfit they wear, the skins on their
 * weapons, what they own and the ROY left on their account. The store alone
 * says what is worn and owned; the portrait is the picture the browser of the
 * player drew of their soldier, kept by the store and read at
 * `/api/portraits/<id>.png`.
 */
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { skinOf, type SkinRarity } from "@/game/data/skins"
import { decodeLook, DEFAULT_LOOK, encodeLook, FREE_PIECES, nameOfPiece, rarityOfPiece, SOLD_OUTFITS, SLOT_LABELS, WARDROBE_RARITIES, type Outfit, type SoldierLook, type WardrobeRarity } from "@/game/data/wardrobe"
import type { PlayMode } from "@/shared/types/telemetry"
import type { Bank } from "./bank.ts"
import type { CountersStore, PortraitStore, SkinsStore, WardrobeStore } from "./game-store.ts"

/** The bank must not hold back the answer Discord waits for. */
const BALANCE_MS = 2500
/** From the commonest to the rarest. */
const RARITIES: readonly WardrobeRarity[] = ["common", "rare", "epic", "legendary", "exclusive"]

export interface WornPiece {
  slot: string
  label: string
  name: string
}

export interface WornSkin {
  weapon: string
  /** Display name of the weapon, as in the game. */
  weaponName: string
  skin: string
  /** Display name of the skin. */
  skinName: string
  rarity: SkinRarity
}

/** What a player did in a mode of play, alone or in a squad. */
export interface ModeStats {
  counters: {
    kills: number
    runs: number
    victories: number
    bestWave: number
  }
  /** 1 is the first of the Discord players in the mode, 0 is nowhere yet. */
  ranks: {
    kills: number
    wave: number
    victories: number
  }
}

export interface PlayerProfile {
  discordId: string
  name: string
  avatarUrl: string
  /** The statistics are kept apart: a wave reached in a squad is not one reached alone. */
  solo: ModeStats
  multiplayer: ModeStats
  /** The whole look as the player last wore it in the game. */
  look: SoldierLook
  /** The outfit the look is, when it is one sold as a whole. */
  outfit: Outfit | null
  /** The pieces that make a difference, those the player paid for or chose. */
  pieces: WornPiece[]
  /** The rarest of the pieces worn, `null` for the base soldier. */
  rarity: WardrobeRarity | null
  /** The portrait of the soldier, where the game is public and the player sent one. */
  portraitUrl: string | null
  weaponSkins: WornSkin[]
  ownedSkins: number
  ownedPieces: number
  /** Outfits given and not taken yet. */
  gifts: number
  balance: number | null
}

/** What the profile needs from the store: the counters of the player, what they wear and own. */
export type ProfileStore = CountersStore & PortraitStore & SkinsStore & WardrobeStore

/**
 * Reads the profile of one Discord player. `who` says their name and avatar as
 * Discord told them: the store knows nothing of that.
 */
export const readProfile = async (
  store: ProfileStore,
  /** The bank, for the currency of the shop and the balance of the player. */
  bank: Pick<Bank, "currency" | "balanceOf" | "selling">,
  /** Where the game is, without a trailing slash: the portrait is read there. */
  publicUrl: string | undefined,
  discordId: string,
  who: {
    name: string
    avatarUrl: string
  },
): Promise<PlayerProfile> => {
  const key = `discord:${discordId}`
  /** What the player did in a mode: their counters, and where they stand. */
  const statsOf = async (mode: PlayMode): Promise<ModeStats> => {
    const [counters, ranks] = await Promise.all([
      store.playerCounters(key, mode),
      store.playerRanks(key, mode),
    ])
    return { counters, ranks }
  }
  const [solo, multiplayer, line, portrait, worn, skinRows, pieceRows, gifts] = await Promise.all([
    statsOf("solo"),
    statsOf("multiplayer"),
    store.wornLook(key),
    store.portrait(key),
    store.wornSkins(key),
    store.skins(key, bank.currency),
    store.wardrobe(key, bank.currency),
    store.wardrobeGifts(key, bank.currency),
  ])

  const wornLine = line ?? encodeLook(DEFAULT_LOOK)
  const look = decodeLook(wornLine)
  const outfit = SOLD_OUTFITS.find(({ pieces }) => encodeLook(pieces) === wornLine) ?? null

  // Only the pieces that say something: the ones the base soldier has not.
  const pieces = Object.entries(look)
    .filter(([, piece]) => piece !== "" && !FREE_PIECES.has(piece))
    .map(([slot, piece]) => ({ slot, label: SLOT_LABELS[slot] ?? slot, name: nameOfPiece(piece) }))

  const rarity = Object.values(look).reduce<WardrobeRarity | null>((best, piece) => {
    const of = piece === "" ? null : rarityOfPiece(piece)

    return of && (!best || RARITIES.indexOf(of) > RARITIES.indexOf(best)) ? of : best
  }, null)

  const weaponSkins = Object.entries(worn).map(([weapon, skin]) => {
    const found = skinOf(weapon, skin)

    return {
      weapon,
      weaponName: KINGDOM_ARMS[weapon]?.name ?? weapon,
      skin,
      skinName: found?.name ?? skin,
      rarity: found?.rarity ?? "common",
    }
  })

  // The bank must not hold back the answer Discord waits for.
  const balance = bank.selling
    ? await Promise.race([
        bank.balanceOf(discordId),
        new Promise<null>((resolve) => setTimeout(resolve, BALANCE_MS)),
      ])
    : null

  return {
    discordId,
    name: who.name,
    avatarUrl: who.avatarUrl,
    solo,
    multiplayer,
    look,
    outfit,
    pieces,
    rarity,
    portraitUrl: portrait && publicUrl ? `${publicUrl.replace(/\/+$/, "")}/api/portraits/${discordId}.png?v=${portrait.at}` : null,
    weaponSkins,
    ownedSkins: skinRows.filter((row) => row.owned).length,
    ownedPieces: pieceRows.filter((row) => row.owned).length,
    gifts: gifts.length,
    balance,
  }
}

/** The colour of the game, `#23010b`: a red near black, as Discord understands it. */
export const GAME_COLOR = 0x23010b

/** The rarity of the profile as a colour Discord understands, the colour of the game when there is none. */
export const profileAccent = (profile: PlayerProfile): number =>
  profile.rarity ? Number.parseInt(WARDROBE_RARITIES[profile.rarity].color.slice(1), 16) : GAME_COLOR
