import type { BoostId, Notification } from "@/types/profile"
import type { NoticesRecord } from "@/engine/server/notices"
import type { QuestSlot } from "@/shared/types/quests"
import { levelUpLines, NOTHING_OPENED, unlocksOfLevel } from "@/engine/server/level-up"
import { formatNumber } from "@/lib/format"
import { BOOSTS } from "@/data/boosts"
import { RELEASES } from "@/data/releases"
import { WARDROBE } from "@/data/wardrobe-catalogue"

/*
 * The notices of the bell: what the server holds for the player, a gift to
 * take or a quest whose reward waits, and what this browser remembers, a
 * level passed or a release read. The browser decides none of it.
 */

/** The key the interface of before kept the last release read under: a player who read it there is not told of it again. */
const RELEASE_READ = "pixel-siege:release-read"
const RELEASE_ID = "release:"

/** A boost that ran and came to its end while the page was open. */
export interface EndedBoost {
  id: BoostId
  at: number
}

const keptRelease = () => {
  try {
    return window.localStorage.getItem(RELEASE_READ)
  } catch {
    return null
  }
}

/** The latest release the player read: the one read here, else the one the interface of before kept; a player who never met one has read the latest. */
const releaseReadOf = (notices: NoticesRecord): string =>
  notices.read.find((id) => id.startsWith(RELEASE_ID))?.slice(RELEASE_ID.length) ?? keptRelease() ?? RELEASES[0]?.version ?? ""

const releaseNotice = (version: string): Notification | null => {
  const release = RELEASES.find((entry) => entry.version === version)

  if (!release) return null
  // What is to retain of the release, as the notes say it.
  const said = (release.sections.find((section) => section.kind === "highlights") ?? release.sections[0])?.bullets ?? []

  return {
    id: `${RELEASE_ID}${version}`,
    kind: "release",
    title: "Nouvelle mise à jour",
    detail: `Version ${version}${said.length ? ` : ${said.join(", ")}` : ""}.`,
    at: Date.parse(release.date) || 0,
    read: false,
    link: "updates",
  }
}

const outfitName = (key: string) => {
  const [collection, number] = key.split(":")

  return WARDROBE.find((entry) => entry.id === collection)?.outfits.find((outfit) => outfit.number === Number(number))?.name ?? key
}

/** What the server holds that makes a notice: the gifts not taken, the quests whose reward waits and when theirs were drawn. */
export interface HeldNotices {
  gifts: readonly string[]
  done: readonly QuestSlot[]
  drawnAt: number | null
}

/** The notices of the player, the unread first as they came; `ended` is what the page saw end. */
export const notificationsOf = (held: HeldNotices, notices: NoticesRecord, ended: readonly EndedBoost[]): readonly Notification[] => {
  const latest = RELEASES[0]
  const list: Notification[] = []

  if (latest && latest.version !== releaseReadOf(notices)) {
    const release = releaseNotice(latest.version)
    if (release) list.push(release)
  }

  for (const gift of held.gifts) {
    const id = `gift:${gift}`
    list.push({
      id,
      kind: "gift",
      title: "Cadeau reçu",
      detail: `Un skin vous est offert : ${outfitName(gift)}.`,
      at: 0,
      read: notices.read.includes(id),
      link: "locker-room",
    })
  }

  for (const level of notices.levels) {
    list.push({
      id: `level:${level.level}`,
      kind: "level-up",
      title: `Niveau ${formatNumber(level.level)} atteint`,
      // What the level opens, in the words of the game; nothing when it opens nothing.
      detail: levelUpLines(unlocksOfLevel(level.level)).join(" ") || NOTHING_OPENED,
      at: level.at,
      read: level.read,
    })
  }

  for (const quest of held.done) {
    list.push({
      id: `quest:${quest.id}`,
      kind: "quest",
      title: "Quête terminée",
      detail: `${quest.label} : la récompense vous attend.`,
      at: held.drawnAt ?? 0,
      read: false,
    })
  }

  for (const boost of ended) {
    const id = `boost:${boost.id}:${boost.at}`
    list.push({
      id,
      kind: "boost",
      title: "Boost terminé",
      detail: `Votre boost d’XP ${BOOSTS[boost.id].short} a pris fin.`,
      at: boost.at,
      read: notices.read.includes(id),
    })
  }

  return list
}
