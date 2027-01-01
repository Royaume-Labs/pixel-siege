import type { Owned, PlayerProfile, RunInProgress } from "@/types/profile"
import type { QuestCadence, QuestSeries } from "@/types/quests"
import type { DifficultyId } from "@/types/releases"
import type { AttachmentLoadout } from "@/types/loadout"
import type { DiscordProfile } from "@/engine/server/use-discord-session"
import type { Profile, ProfileClass } from "@/engine/server/profile"
import type { QuestsAnswer } from "@/shared/types/quests"
import type { SaveEntry } from "@/engine/server/saved-games"
import type { SkinAccount } from "@/shared/types/skins"
import type { WardrobeAccount } from "@/shared/types/wardrobe"
import { ALL_PIECES } from "@/game/data/wardrobe"
import { ARMS } from "@/data/shop/arms"
import { PLAYER } from "@/data/player"
import { modeOf } from "@/data/modes"
import { WEEKLY_BANK } from "@/data/quests"

/*
 * The player as the screens read him, from what the server said and from
 * what this browser keeps. Nothing is decided here: a value the server has
 * not given yet reads as nothing, and one the game holds no part of keeps
 * what the prototype gave it.
 */

/** What the server said that makes a player: the stable pieces of its state, so that an unchanged player is the same object from one render to the next. */
export interface PlayerFromServer {
  kept: Profile | null
  skins: SkinAccount | null
  wardrobe: { account: WardrobeAccount | null; selling: boolean; owned: ReadonlySet<string> }
  savedGames: readonly SaveEntry[]
  quests: QuestsAnswer | null
  account: DiscordProfile | null
  balance: number | null
}

export interface PlayerStateFromServer {
  profile: PlayerProfile
  run: RunInProgress | null
  quests: QuestSeries
  owned: Owned
  /** The skin worn on each weapon, by weapon id; a weapon left out wears the common one. */
  skinLoadout: Readonly<Record<string, string>>
  /** The attachments mounted on each weapon the classes hold, by weapon id; a weapon left out holds none. */
  attachmentLoadout: Readonly<Record<string, AttachmentLoadout>>
  /** The finish of shot worn, on every weapon: the game holds a single one; none worn, nothing. */
  finishLoadout: Readonly<Record<string, string>>
}

const DIFFICULTIES: readonly DifficultyId[] = ["easy", "normal", "hard", "nightmare"]
/** The mode the game holds: a save never says another. */
const KINGDOM = modeOf("kingdom")
const NOTHING_STANDING: PlayerProfile["standing"] = { level: 0, prestige: 0, into: 0, needed: 0, ready: false }

const cadenceOf = (id: string): QuestCadence => (WEEKLY_BANK.some((quest) => quest.id === id) ? "weekly" : "daily")

/** The pieces the player may wear: none before the server answered, all where nothing is sold, the bought ones otherwise. */
const piecesOf = ({ wardrobe }: PlayerFromServer) => {
  if (!wardrobe.account) return []
  if (!wardrobe.selling) return [...ALL_PIECES]

  return [...wardrobe.owned]
}

/** What the player holds of the shop, as the server writes it down; nothing is held before it answered. */
const ownedOf = (server: PlayerFromServer): Owned => ({
  pieces: piecesOf(server),
  skins: server.skins ? [...server.skins.owned] : [],
  finishes: server.kept ? [...server.kept.finishes.owned] : [],
  attachments: server.kept?.attachments ? [...server.kept.attachments.owned] : [],
})

/** What is mounted on each weapon the classes hold, by weapon: the last class that holds it says. */
const mountedOf = (classes: readonly (ProfileClass | null)[]) =>
  Object.fromEntries(
    classes.flatMap((held) =>
      held
        ? [held.main, held.side].map((weapon) => [
            weapon.id,
            Object.fromEntries(Object.entries(weapon.attachments ?? {}).filter(([, id]) => typeof id === "string")),
          ])
        : [],
    ),
  )

/** A save the player holds, as a run left where it was: the mode of the game, the player alone, and what the entry kept. */
const runOf = (entry: SaveEntry, profile: PlayerProfile): RunInProgress => ({
  id: entry.id,
  mode: KINGDOM.name,
  difficulty: DIFFICULTIES.find((id) => id === entry.difficulty) ?? "normal",
  wave: entry.wave,
  waveCount: KINGDOM.waves ?? 0,
  score: entry.score,
  kills: entry.kills ?? 0,
  startedAt: entry.savedAt,
  players: [{ name: profile.name, level: profile.standing.level, host: true }],
})

/** The quests drawn to the player: none before the server answered, and none it does not open. */
const questsOf = (answer: QuestsAnswer | null): QuestSeries => ({
  drawnAt: answer?.drawnAt ?? 0,
  endsAt: answer?.endsAt ?? 0,
  slots: (answer?.slots ?? []).map((slot) => ({ ...slot, cadence: cadenceOf(slot.id) })),
})

/** What the profile says of a player the server has not told of yet: nothing earned, nothing held. */
const NOTHING_YET: Pick<PlayerProfile, "xpToday" | "boosts"> = { xpToday: { earned: 0, softCap: 0 }, boosts: { stock: [], running: null } }

const profileOf = ({ kept, account, balance }: PlayerFromServer, owned: Owned): PlayerProfile => ({
  id: account?.id ?? "",
  name: account?.name ?? "",
  ...(account?.avatarUrl ? { avatarUrl: account.avatarUrl } : {}),
  // The game holds no title: the prototype's stands.
  title: PLAYER.title,
  standing: kept?.standing ?? NOTHING_STANDING,
  roy: balance,
  royCap: kept?.roy.cap ?? 0,
  xpToday: kept?.xpToday ?? NOTHING_YET.xpToday,
  boosts: kept?.boosts ?? NOTHING_YET.boosts,
  collection: { skins: owned.skins.length, pieces: owned.pieces.length, finishes: owned.finishes.length },
})

export const fromServer = (server: PlayerFromServer): PlayerStateFromServer => {
  const owned = ownedOf(server)
  const profile = profileOf(server, owned)
  const worn = server.kept?.finishes.worn ?? null
  const held = server.savedGames[0]

  return {
    profile,
    run: held ? runOf(held, profile) : null,
    quests: questsOf(server.quests),
    owned,
    skinLoadout: server.skins?.equipped ?? {},
    attachmentLoadout: mountedOf(server.kept?.classes ?? []),
    finishLoadout: worn ? Object.fromEntries(ARMS.map(({ id }) => [id, worn])) : {},
  }
}
